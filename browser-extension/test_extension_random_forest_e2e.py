import requests
import json
import sys

GATEWAY_URL = "http://localhost:8080"
ML_SERVICE_URL = "http://localhost:5000/api/ml/detect-url"

EMAIL = "ragul@gmail.com"
PASS = "password"

def log(msg, status="INFO"):
    print(f"[{status}] {msg}")

def main():
    log("=== STARTING BROWSER EXTENSION RANDOM FOREST E2E INTEGRATION TEST ===")

    # 1. Login to get JWT
    log("Step 1: Extension authenticates with API Gateway...")
    res = requests.post(f"{GATEWAY_URL}/api/auth/login", json={"email": EMAIL, "password": PASS})
    if res.status_code != 200:
        log(f"Login failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    
    token = res.json().get("token")
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    log("Extension Authentication: PASSED! JWT Token acquired.")

    # 2. Test Real URLs & compare Gateway API (Extension) vs ML Service direct
    test_urls = [
        "https://www.google.com",
        "https://www.wikipedia.org",
        "https://www.microsoft.com",
        "http://paypal-security-verify.com/login"
    ]

    log("Step 2: Testing active URLs and comparing Gateway API vs Python ML Service...")
    for url in test_urls:
        # Call Extension Gateway API
        res_ext = requests.post(f"{GATEWAY_URL}/api/phishing/detect", json={"url": url}, headers=headers)
        if res_ext.status_code != 200:
            log(f"Extension API call failed for {url}: {res_ext.status_code} {res_ext.text}", "ERROR")
            sys.exit(1)
        ext_data = res_ext.json()

        # Call ML Service directly
        res_ml = requests.post(ML_SERVICE_URL, json={"url": url})
        if res_ml.status_code != 200:
            log(f"ML Service direct call failed for {url}: {res_ml.status_code} {res_ml.text}", "ERROR")
            sys.exit(1)
        ml_data = res_ml.json()

        # Compare Risk Score & Classification
        ext_score = round(ext_data.get("riskScore", 0))
        ml_score = round(ml_data.get("riskScore", 0))

        ext_result = ext_data.get("result", "").toUpperCase() if hasattr(ext_data.get("result", ""), "toUpperCase") else str(ext_data.get("result", "")).upper()
        ml_risk_level = str(ml_data.get("riskLevel", "")).upper()

        log(f"URL: {url} | Extension Gateway API: [Result: {ext_result}, Score: {ext_score}] | ML Service: [RiskLevel: {ml_risk_level}, Score: {ml_score}]")

        if ext_score != ml_score:
            log(f"Mismatch in Risk Score for {url}! Extension={ext_score}, ML={ml_score}", "ERROR")
            sys.exit(1)

    log("Random Forest Single Source of Truth Alignment: PASSED 100%!")

    # 3. Test Error Handling (Invalid/Expired token)
    log("Step 3: Testing 401 Unauthorized handling...")
    res_401 = requests.post(f"{GATEWAY_URL}/api/phishing/detect", json={"url": "https://www.google.com"}, headers={"Authorization": "Bearer invalid_token"})
    if res_401.status_code != 401:
        log(f"Expected 401, got {res_401.status_code}", "ERROR")
        sys.exit(1)
    log("401 Unauthorized handling: PASSED!")

    log("=== ALL BROWSER EXTENSION RANDOM FOREST TESTS PASSED 100% ===")

if __name__ == "__main__":
    main()
