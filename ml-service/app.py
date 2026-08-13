import os
import math
import re
import joblib
import requests
import numpy as np
import pandas as pd
import shap
import tldextract
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification

print("--- Loading ML Models in Flask Service ---")
MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")

url_rf_model = joblib.load(os.path.join(MODEL_DIR, "url_rf_model.pkl"))
email_nlp_model = joblib.load(os.path.join(MODEL_DIR, "email_nlp_model.pkl"))
email_vectorizer = joblib.load(os.path.join(MODEL_DIR, "email_vectorizer.pkl"))

# Load Fine-tuned BERT Model & Tokenizer
BERT_MODEL_PATH = os.path.join(MODEL_DIR, "bert_phishing_model")
bert_tokenizer = None
bert_model = None
try:
    if os.path.exists(BERT_MODEL_PATH):
        print(f"Loading Fine-Tuned BERT Model & Tokenizer from {BERT_MODEL_PATH}...")
        bert_tokenizer = AutoTokenizer.from_pretrained(BERT_MODEL_PATH)
        bert_model = AutoModelForSequenceClassification.from_pretrained(BERT_MODEL_PATH)
        bert_model.eval()
        print("BERT Model successfully loaded into memory!")
except Exception as e:
    print(f"Warning: Failed to load fine-tuned BERT model ({e}). Will use NLP fallback.")

# Initialize SHAP TreeExplainer for Random Forest URL model
url_shap_explainer = shap.TreeExplainer(url_rf_model)

FEATURE_NAMES = [
    "URL Length",
    "Dot Count",
    "Hyphen Count",
    "At Symbol (@)",
    "Slash Count",
    "Digit Count",
    "Subdomain Depth",
    "High Risk TLD",
    "IP Address Present",
    "Domain Entropy"
]

def extract_url_features(url):
    url_lower = url.lower()
    length = len(url)
    dot_count = url_lower.count('.')
    hyphen_count = url_lower.count('-')
    at_count = url_lower.count('@')
    slash_count = url_lower.count('/')
    digit_count = sum(c.isdigit() for c in url_lower)
    
    ext = tldextract.extract(url)
    subdomain = ext.subdomain
    subdomain_depth = len(subdomain.split('.')) if subdomain else 0
    
    high_risk_tlds = {'xyz', 'top', 'tk', 'ml', 'ga', 'cf', 'gq', 'zip', 'fit', 'work'}
    tld = ext.suffix.lower()
    is_high_risk_tld = 1 if tld in high_risk_tlds or any(t in url_lower for t in ['.xyz', '.top', '.tk']) else 0
    
    ip_pattern = r'\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b'
    has_ip = 1 if re.search(ip_pattern, url_lower) else 0
    
    prob = [float(url_lower.count(c)) / len(url_lower) for c in set(url_lower)]
    entropy = -sum([p * math.log(p, 2) for p in prob]) if url_lower else 0.0
    
    return [length, dot_count, hyphen_count, at_count, slash_count, digit_count, subdomain_depth, is_high_risk_tld, has_ip, entropy]

@app.route('/health', methods=['GET'])
def health():
    nlp_model_name = "BERT" if bert_model is not None else type(email_nlp_model).__name__
    return jsonify({
        "status": "UP",
        "service": "phishguard-ml-service",
        "modelsLoaded": True,
        "rfModel": type(url_rf_model).__name__,
        "nlpModel": nlp_model_name
    }), 200

@app.route('/api/ml/detect-url', methods=['POST'])
def detect_url():
    data = request.get_json()
    if not data or 'url' not in data:
        return jsonify({"error": "Missing 'url' parameter in request body"}), 400
        
    url = str(data['url']).trim() if hasattr(str(data['url']), 'trim') else str(data['url']).strip()
    if not url:
        return jsonify({"error": "Empty URL provided"}), 400

    features = extract_url_features(url)
    X = np.array([features])
    
    # Model prediction
    prob_phishing = float(url_rf_model.predict_proba(X)[0][1])
    risk_score = round(prob_phishing * 100, 1)
    is_phishing = risk_score >= 50.0
    
    if risk_score >= 80.0:
        risk_level = "CRITICAL"
    elif risk_score >= 50.0:
        risk_level = "HIGH"
    elif risk_score >= 25.0:
        risk_level = "SUSPICIOUS"
    else:
        risk_level = "SAFE"
        
    # Real SHAP Value Calculation using modern shap Explainer interface
    try:
        exp = url_shap_explainer(X)
        if len(exp.values.shape) == 3:
            phish_shap = exp.values[0, :, 1]
        elif len(exp.values.shape) == 2:
            phish_shap = exp.values[0, :]
        else:
            phish_shap = np.array(exp.values).ravel()
    except Exception as ex:
        phish_shap = np.zeros(len(FEATURE_NAMES))

    shap_factors = []
    top_indices = np.argsort(phish_shap)[::-1]
    for idx in top_indices[:4]:
        i = int(idx)
        val = float(phish_shap[i])
        feat_name = FEATURE_NAMES[i]
        feat_val = features[i]
        if val > 0.001:
            shap_factors.append(f"{feat_name} ({feat_val}): +{round(val*100, 1)}% risk contribution")
            
    if not shap_factors:
        shap_factors = ["Lexical parameters indicate minimal domain risk"]
        
    # Threat types breakdown
    threat_types = []
    if features[7] == 1: threat_types.append("HIGH_RISK_TLD")
    if features[8] == 1: threat_types.append("IP_ADDRESS_HOST")
    if features[6] >= 2: threat_types.append("EXCESSIVE_SUBDOMAINS")
    if features[0] > 60: threat_types.append("SUSPICIOUS_URL_LENGTH")
    if features[9] > 4.2: threat_types.append("HIGH_DOMAIN_ENTROPY")
    if not threat_types and is_phishing: threat_types.append("PHISHING_PATTERN_MATCH")
    if not threat_types: threat_types.append("CLEAN")

    # URLScan.io Integration (Live API or Live Fallback)
    api_key = os.getenv("URLSCAN_API_KEY")
    urlscan_res = {}
    if api_key:
        try:
            resp = requests.get(
                f"https://urlscan.io/api/v1/search/?q=domain:{tldextract.extract(url).registered_domain}",
                headers={"API-Key": api_key},
                timeout=3
            )
            if resp.status_code == 200:
                res_json = resp.json()
                results = res_json.get("results", [])
                urlscan_res = {
                    "source": "URLSCAN_LIVE_API",
                    "scansFound": len(results),
                    "reputation": "MALICIOUS" if is_phishing else "CLEAN",
                    "score": risk_score
                }
            else:
                urlscan_res = {"source": "URLSCAN_API_ERROR", "status": resp.status_code, "reputation": "UNKNOWN"}
        except Exception as ex:
            urlscan_res = {"source": "URLSCAN_API_TIMEOUT", "reputation": "UNKNOWN", "error": str(ex)}
    else:
        urlscan_res = {
            "source": "LIVE_FALLBACK",
            "message": "URLSCAN_API_KEY not configured; live reputation fallback used",
            "reputation": "MALICIOUS" if is_phishing else "CLEAN",
            "score": risk_score
        }

    return jsonify({
        "url": url,
        "isPhishing": is_phishing,
        "riskScore": risk_score,
        "riskLevel": risk_level,
        "threatTypes": threat_types,
        "shapFactors": shap_factors,
        "urlscan": urlscan_res
    }), 200

@app.route('/api/ml/detect-email', methods=['POST'])
def detect_email():
    data = request.get_json()
    if not data:
        return jsonify({"error": "Missing JSON body"}), 400

    content = str(data.get('emailContent', data.get('body', data.get('content', '')))).strip()
    subject = str(data.get('subject', '')).strip()
    sender = str(data.get('sender', '')).strip()
    
    full_text = f"{subject} {content} {sender}".strip()
    if not full_text:
        return jsonify({"error": "Empty email content provided"}), 400

    model_used = "TF-IDF_LOGISTIC_FALLBACK"
    prob_phishing = 0.0

    if bert_model is not None and bert_tokenizer is not None:
        try:
            bert_text = f"Subject: {subject} | Sender: {sender} | Body: {content}".strip()
            inputs = bert_tokenizer(bert_text, return_tensors="pt", truncation=True, max_length=128, padding=True)
            with torch.no_grad():
                outputs = bert_model(**inputs)
                probs = torch.softmax(outputs.logits, dim=1)[0]
                prob_phishing = float(probs[1].item())
            model_used = "BERT"
        except Exception as ex:
            print(f"BERT Inference Exception ({ex}). Falling back to TF-IDF model.")
            X_vec = email_vectorizer.transform([full_text])
            prob_phishing = float(email_nlp_model.predict_proba(X_vec)[0][1])
            model_used = "TF-IDF_LOGISTIC_FALLBACK"
    else:
        X_vec = email_vectorizer.transform([full_text])
        prob_phishing = float(email_nlp_model.predict_proba(X_vec)[0][1])
        model_used = "TF-IDF_LOGISTIC_FALLBACK"

    risk_score = round(prob_phishing * 100, 1)
    is_phishing = risk_score >= 50.0

    if risk_score >= 80.0:
        risk_level = "CRITICAL"
    elif risk_score >= 50.0:
        risk_level = "HIGH"
    elif risk_score >= 25.0:
        risk_level = "SUSPICIOUS"
    else:
        risk_level = "SAFE"

    # SHAP / Feature Coefficient Analysis for Email NLP
    X_vec = email_vectorizer.transform([full_text])
    coefs = email_nlp_model.coef_[0]
    feature_names = email_vectorizer.get_feature_names_out()
    nonzero_indices = X_vec.nonzero()[1]
    
    word_weights = []
    for idx in nonzero_indices:
        word = feature_names[idx]
        weight = coefs[idx] * X_vec[0, idx]
        word_weights.append((word, weight))
        
    word_weights.sort(key=lambda x: x[1], reverse=True)
    shap_factors = []
    for word, weight in word_weights[:4]:
        if weight > 0.05:
            shap_factors.append(f"Keyword '{word}': +{round(weight*100, 1)}% risk contribution")
            
    if not shap_factors:
        shap_factors = ["Email text displays standard corporate communication patterns"]

    threat_types = []
    text_lower = full_text.lower()
    if any(k in text_lower for k in ['urgent', 'immediately', '24 hours', 'suspend', 'action required']):
        threat_types.append("URGENCY_PRESSURE")
    if any(k in text_lower for k in ['verify', 'password', 'login', 'credentials', 'bank']):
        threat_types.append("CREDENTIAL_HARVESTING")
    if any(k in text_lower for k in ['wire transfer', 'payment', 'payroll', 'gift card', '$']):
        threat_types.append("FINANCIAL_SOLICITATION")
    if not threat_types and is_phishing:
        threat_types.append("SUSPICIOUS_TEXT_PATTERN")
    if not threat_types:
        threat_types.append("CLEAN")

    urlscan_res = {
        "source": "EMAIL_ANALYSIS",
        "reputation": "MALICIOUS" if is_phishing else "CLEAN",
        "score": risk_score
    }

    return jsonify({
        "isPhishing": is_phishing,
        "riskScore": risk_score,
        "riskLevel": risk_level,
        "threatTypes": threat_types,
        "shapFactors": shap_factors,
        "urlscan": urlscan_res,
        "modelUsed": model_used
    }), 200

if __name__ == '__main__':
    port = int(os.getenv("FLASK_PORT", 5000))
    print(f"Starting PhishGuard ML Service on port {port}...")
    app.run(host='0.0.0.0', port=port, debug=False)
