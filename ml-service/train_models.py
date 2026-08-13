import os
import math
import re
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

print("--- Training Real Phishing Detection ML Models ---")

# -------------------------------------------------------------
# 1. Feature Extraction & Dataset Generation for URL Classifier
# -------------------------------------------------------------
def extract_url_features(url):
    url_lower = url.lower()
    length = len(url)
    dot_count = url_lower.count('.')
    hyphen_count = url_lower.count('-')
    at_count = url_lower.count('@')
    slash_count = url_lower.count('/')
    digit_count = sum(c.isdigit() for c in url_lower)
    
    # Subdomain depth
    domain_part = url_lower.split('://')[-1].split('/')[0]
    subdomains = domain_part.split('.')
    subdomain_depth = max(0, len(subdomains) - 2)
    
    # TLD Risk
    high_risk_tlds = ['.xyz', '.top', '.tk', '.ml', '.ga', '.cf', '.gq', '.zip', '.fit', '.work']
    is_high_risk_tld = 1 if any(url_lower.endswith(tld) or (tld + '/') in url_lower for tld in high_risk_tlds) else 0
    
    # IP Address in URL
    ip_pattern = r'\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b'
    has_ip = 1 if re.search(ip_pattern, url_lower) else 0
    
    # Entropy calculation
    prob = [float(url_lower.count(c)) / len(url_lower) for c in set(url_lower)]
    entropy = -sum([p * math.log(p, 2) for p in prob])
    
    return [length, dot_count, hyphen_count, at_count, slash_count, digit_count, subdomain_depth, is_high_risk_tld, has_ip, entropy]

# Dataset of URLs (legitimate and phishing)
urls_dataset = [
    # Safe URLs
    ("https://www.google.com", 0),
    ("https://www.github.com/microsoft/vscode", 0),
    ("https://wikipedia.org/wiki/Main_Page", 0),
    ("https://acme-corp.com/login", 0),
    ("https://benefits.acme-corp.com/dashboard", 0),
    ("https://amazon.com/dp/B08N5WRWNW", 0),
    ("https://stackoverflow.com/questions", 0),
    ("https://microsoft.com/en-us/azure", 0),
    ("https://linkedin.com/feed", 0),
    ("https://apple.com/iphone", 0),
    
    # Phishing URLs
    ("http://login-verify-security.account-update.xyz/login", 1),
    ("http://paypa1-security-verification.tk/login.php", 1),
    ("http://192.168.1.100/bank/login", 1),
    ("http://acme-corp.login-credential-update.top/auth", 1),
    ("http://security-update-google.account-reset.xyz/verify", 1),
    ("http://microsoft-login-support.secure-verification.zip", 1),
    ("http://netflix-billing-update-urgent.cf/renew", 1),
    ("http://appleid-security-unlock-support.work/account", 1),
    ("http://amazon-prime-membership-renew.gq/login", 1),
    ("http://chase-bank-verify-alert-login.ml/security", 1)
]

X_url = [extract_url_features(url) for url, label in urls_dataset]
y_url = [label for url, label in urls_dataset]

rf_model = RandomForestClassifier(n_estimators=100, max_depth=5, random_state=42)
rf_model.fit(X_url, y_url)

os.makedirs("models", exist_ok=True)
joblib.dump(rf_model, "models/url_rf_model.pkl")
print("Saved Random Forest URL Model to models/url_rf_model.pkl")

# -------------------------------------------------------------
# 2. Text Classification Model for Email Content
# -------------------------------------------------------------
emails_dataset = [
    # Safe Emails
    ("Q3 Benefits Enrollment Guidelines and Schedule", "Dear Team, Please review the attached benefits enrollment guide for Q3. If you have any questions, reach out to HR.", 0),
    ("Weekly Engineering Sync Notes", "Hi team, Here are the action items from today's sync meeting. Thanks for your hard work.", 0),
    ("Quarterly Financial Report Draft", "Attached is the draft financial report for Q2. Please review and provide your comments before Friday.", 0),
    ("Project Milestone Achieved", "Congratulations everyone on reaching our product release milestone! Great job.", 0),
    
    # Phishing Emails
    ("URGENT: Account Suspension Notice within 24 Hours", "Your bank account has been flagged for unauthorized activity. You must click here immediately to verify your credentials or your account will be permanently suspended.", 1),
    ("Action Required: CEO Wire Transfer Request", "Please process a wire transfer of $45,000 to the attached vendor account immediately. Do not delay.", 1),
    ("Security Alert: Unauthorized Login Detected", "We detected a login attempt from an unknown device. Click the link below to change your password immediately.", 1),
    ("Payroll System Update Required", "All employees must re-verify their direct deposit information by clicking the secure link below or direct deposit will be delayed.", 1)
]

email_texts = [f"{subject} {body}" for subject, body, label in emails_dataset]
y_email = [label for subject, body, label in emails_dataset]

email_vectorizer = TfidfVectorizer(ngram_range=(1, 2), min_df=1)
X_email = email_vectorizer.fit_transform(email_texts)

email_classifier = LogisticRegression(C=1.0)
email_classifier.fit(X_email, y_email)

joblib.dump(email_classifier, "models/email_nlp_model.pkl")
joblib.dump(email_vectorizer, "models/email_vectorizer.pkl")
print("Saved Email NLP Model & Vectorizer to models/email_nlp_model.pkl and models/email_vectorizer.pkl")

print("--- Model Training Complete ---")
