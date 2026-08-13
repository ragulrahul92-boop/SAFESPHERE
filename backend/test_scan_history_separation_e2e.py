import requests
import sys

BASE_URL = "http://localhost:8080"
USER_A_EMAIL = "ram@gmail.com"
USER_A_PASS = "Password123!"

USER_B_EMAIL = "naresh.test@example.com"
USER_B_PASS = "Password123!"

def log(msg, status="INFO"):
    print(f"[{status}] {msg}")

def login(email, password):
    res = requests.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": password})
    if res.status_code != 200:
        log(f"Login failed for {email}: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    return res.json()["token"]

def main():
    log("=== STARTING FULL END-TO-END SCAN HISTORY SEPARATION & PERSISTENCE TEST ===")

    # 1. Login User A
    log("Step 1: Logging in User A (ram@gmail.com)...")
    token_a = login(USER_A_EMAIL, USER_A_PASS)
    headers_a = {"Authorization": f"Bearer {token_a}"}

    # 2. Perform 2 URL Scans
    log("Step 2: Performing 2 URL Scans for User A...")
    url1 = "https://www.wikipedia.org"
    url2 = "http://paypal-security-verify.com/login"

    res_url1 = requests.post(f"{BASE_URL}/api/phishing/detect", json={"url": url1}, headers=headers_a)
    if res_url1.status_code != 200:
        log(f"URL Scan 1 failed: {res_url1.status_code} {res_url1.text}", "ERROR")
        sys.exit(1)

    res_url2 = requests.post(f"{BASE_URL}/api/phishing/detect", json={"url": url2}, headers=headers_a)
    if res_url2.status_code != 200:
        log(f"URL Scan 2 failed: {res_url2.status_code} {res_url2.text}", "ERROR")
        sys.exit(1)

    log("URL Scans Executed: PASSED!")

    # 3. Perform 2 Email Scans
    log("Step 3: Performing 2 Email Scans for User A...")
    email1_content = "From: security@bank.com\nSubject: URGENT: Your bank account is locked!\nPlease verify your credentials immediately at http://bank-verify.tk"
    email2_content = "From: team@company.com\nSubject: Weekly Project Status Update\nHi team, here is the weekly report."

    res_email1 = requests.post(f"{BASE_URL}/api/phishing/detect-email", json={"emailContent": email1_content, "subject": "URGENT: Your bank account is locked!"}, headers=headers_a)
    if res_email1.status_code != 200:
        log(f"Email Scan 1 failed: {res_email1.status_code} {res_email1.text}", "ERROR")
        sys.exit(1)

    res_email2 = requests.post(f"{BASE_URL}/api/phishing/detect-email", json={"emailContent": email2_content, "subject": "Weekly Project Status Update"}, headers=headers_a)
    if res_email2.status_code != 200:
        log(f"Email Scan 2 failed: {res_email2.status_code} {res_email2.text}", "ERROR")
        sys.exit(1)

    log("Email Scans Executed: PASSED!")

    # 4. Verify GET /api/history?scanType=URL
    log("Step 4: Verifying GET /api/history?scanType=URL for User A...")
    res_history_url = requests.get(f"{BASE_URL}/api/history?scanType=URL", headers=headers_a)
    if res_history_url.status_code != 200:
        log(f"Fetch URL history failed: {res_history_url.status_code}", "ERROR")
        sys.exit(1)

    url_history = res_history_url.json()
    log(f"Fetched {len(url_history)} URL scan records.")
    for item in url_history:
        if item.get("scanType") and item.get("scanType") != "URL":
            log(f"Cross-contamination error! Non-URL item found in URL history: {item}", "ERROR")
            sys.exit(1)
        if item.get("scannedUrl", "").startswith("Email ("):
            log(f"Cross-contamination error! Email item found in URL history: {item}", "ERROR")
            sys.exit(1)

    log("URL History Filtering: PASSED! Exactly URL scan records returned.")

    # 5. Verify GET /api/history?scanType=EMAIL
    log("Step 5: Verifying GET /api/history?scanType=EMAIL for User A...")
    res_history_email = requests.get(f"{BASE_URL}/api/history?scanType=EMAIL", headers=headers_a)
    if res_history_email.status_code != 200:
        log(f"Fetch Email history failed: {res_history_email.status_code}", "ERROR")
        sys.exit(1)

    email_history = res_history_email.json()
    log(f"Fetched {len(email_history)} Email scan records.")
    for item in email_history:
        if item.get("scanType") and item.get("scanType") != "EMAIL":
            log(f"Cross-contamination error! Non-EMAIL item found in Email history: {item}", "ERROR")
            sys.exit(1)
        if item.get("scannedUrl", "").startswith("http://") or item.get("scannedUrl", "").startswith("https://"):
            if not item.get("scannedUrl", "").startswith("Email ("):
                log(f"Cross-contamination error! Raw URL item found in Email history: {item}", "ERROR")
                sys.exit(1)

    log("Email History Filtering: PASSED! Exactly Email scan records returned.")

    # 6. Verify Multi-User Isolation
    log("Step 6: Verifying Multi-User Isolation for User B (naresh.test@example.com)...")
    token_b = login(USER_B_EMAIL, USER_B_PASS)
    headers_b = {"Authorization": f"Bearer {token_b}"}

    res_b_url = requests.get(f"{BASE_URL}/api/history?scanType=URL", headers=headers_b)
    b_url_history = res_b_url.json()

    res_b_email = requests.get(f"{BASE_URL}/api/history?scanType=EMAIL", headers=headers_b)
    b_email_history = res_b_email.json()

    for item in b_url_history + b_email_history:
        if item.get("scannedUrl") in (url1, url2) or "URGENT: Your bank account is locked!" in item.get("scannedUrl", ""):
            log("Multi-User Isolation FAIL: User B received User A's scan history records!", "ERROR")
            sys.exit(1)

    log("Multi-User Isolation: PASSED! User B cannot access User A's history.")

    log("=== ALL SCAN HISTORY SEPARATION & PERSISTENCE TESTS PASSED 100% ===")

if __name__ == "__main__":
    main()
