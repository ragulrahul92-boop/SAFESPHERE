import requests
import json
import sys

BASE_URL = "http://localhost:8080"
EMP_EMAIL = "ram@gmail.com"
EMP_PASS = "Password123!"

ADMIN_EMAIL = "ragul@example.com"
ADMIN_PASS = "Password123!"

def log(msg, status="INFO"):
    print(f"[{status}] {msg}")

def main():
    log("=== VERIFYING EMPLOYEE DASHBOARD I18N FIX & CAMPAIGN FUNCTIONALITY ===")

    # 1. Login as Employee
    res_login = requests.post(f"{BASE_URL}/api/auth/login", json={"email": EMP_EMAIL, "password": EMP_PASS})
    if res_login.status_code != 200:
        log(f"Employee login failed: {res_login.status_code}", "ERROR")
        sys.exit(1)

    emp_token = res_login.json()["token"]
    emp_headers = {"Authorization": f"Bearer {emp_token}"}

    # 2. Test Employee Overview Endpoint
    res_emp = requests.get(f"{BASE_URL}/api/dashboard/employee/overview", headers=emp_headers)
    if res_emp.status_code != 200:
        log(f"Employee overview GET failed: {res_emp.status_code}", "ERROR")
        sys.exit(1)

    emp_data = res_emp.json()
    log(f"Employee Overview API: PASSED! Security Score={emp_data.get('securityScore')}, Total Scans={emp_data.get('totalUrlScans')}")

    # 3. Test Assigned Campaigns for Employee
    res_camps = requests.get(f"{BASE_URL}/api/dashboard/campaigns/my-campaigns", headers=emp_headers)
    if res_camps.status_code != 200:
        log(f"My campaigns GET failed: {res_camps.status_code}", "ERROR")
        sys.exit(1)

    my_camps = res_camps.json()
    log(f"Employee Assigned Campaigns: PASSED! Count={len(my_camps)}")

    # 4. Verify all 5 language files exist and contain valid keys
    languages = ['en', 'es', 'fr', 'de', 'ja']
    for lang in languages:
        path = f"../frontend/src/i18n/locales/{lang}.json"
        try:
            with open(path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                dashboard_keys = data.get("dashboard", {})
                if "securityScore" not in dashboard_keys or "phishing" not in dashboard_keys:
                    log(f"Language {lang} missing essential dashboard keys!", "ERROR")
                    sys.exit(1)
                log(f"Language {lang.upper()}: i18n JSON verified ({len(dashboard_keys)} keys)")
        except Exception as e:
            log(f"Failed to read locale {lang}: {e}", "ERROR")
            sys.exit(1)

    log("=== EMPLOYEE DASHBOARD I18N FIX & CAMPAIGN VERIFICATION COMPLETE 100% ===")

if __name__ == "__main__":
    main()
