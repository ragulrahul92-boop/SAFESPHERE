import requests
import json
import sys

BASE_URL = "http://localhost:8080"
CHROME_ORIGIN = "chrome-extension://hicghflmbghbcbgbfekjplknflahgjic"
REACT_ORIGIN = "http://localhost:8443"

def log(msg, status="INFO"):
    print(f"[{status}] {msg}")

def main():
    log("=== VERIFYING FIX FOR CHROME EXTENSION 403 LOGIN ===")

    # 1. Test React Frontend Login (http://localhost:8443 origin)
    log("TEST A: React Frontend Login (Origin: http://localhost:8443)...")
    res_react = requests.post(
        f"{BASE_URL}/api/auth/login",
        json={"email": "ragul@example.com", "password": "Password123!"},
        headers={"Origin": REACT_ORIGIN, "Content-Type": "application/json"}
    )
    if res_react.status_code != 200:
        log(f"React login failed: {res_react.status_code} {res_react.text}", "ERROR")
        sys.exit(1)
    
    token_react = res_react.json().get("token")
    if not token_react:
        log("No token in React login response!", "ERROR")
        sys.exit(1)
    log("TEST A PASSED 100%: React frontend login HTTP 200 OK")

    # 2. Test Chrome Extension Login (chrome-extension://... origin)
    log("TEST B: Chrome Extension Login (Origin: chrome-extension://...)...")
    res_ext = requests.post(
        f"{BASE_URL}/api/auth/login",
        json={"email": "ragul@example.com", "password": "Password123!"},
        headers={"Origin": CHROME_ORIGIN, "Content-Type": "application/json"}
    )
    if res_ext.status_code != 200:
        log(f"Extension login failed with status {res_ext.status_code}: {res_ext.text}", "ERROR")
        sys.exit(1)
    
    token_ext = res_ext.json().get("token")
    if not token_ext:
        log("No token in Extension login response!", "ERROR")
        sys.exit(1)
    log(f"TEST B PASSED 100%: Extension login HTTP 200 OK! JWT Received: {token_ext[:25]}...")

    # 3. Test JWT Protected URL Scan via Extension
    log("TEST C: Protected URL Scan with Extension JWT...")
    scan_headers = {
        "Authorization": f"Bearer {token_ext}",
        "Origin": CHROME_ORIGIN,
        "Content-Type": "application/json"
    }
    res_scan = requests.post(
        f"{BASE_URL}/api/phishing/detect",
        json={"url": "https://www.google.com"},
        headers=scan_headers
    )
    if res_scan.status_code != 200:
        log(f"Extension URL scan failed with status {res_scan.status_code}: {res_scan.text}", "ERROR")
        sys.exit(1)
    
    scan_data = res_scan.json()
    log(f"Scan Result: result={scan_data.get('result')}, riskScore={scan_data.get('riskScore')}")
    if scan_data.get("result") != "SAFE":
        log(f"Expected SAFE result for Google, got {scan_data.get('result')}", "ERROR")
        sys.exit(1)
    log("TEST C PASSED 100%: Extension URL scan returned SAFE classification from Random Forest ML model!")

    log("=== ALL CHROME EXTENSION AUTHENTICATION & CORS TESTS PASSED 100% ===")

if __name__ == "__main__":
    main()
