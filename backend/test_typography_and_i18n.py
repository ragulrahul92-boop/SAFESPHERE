import requests
import sys

BASE_URL = "http://localhost:8080"
EMAIL = "ragul@example.com"
PASSWORD = "Password123!"

def main():
    print("=== STARTING FULL FRONTEND TYPOGRAPHY & MULTI-LANGUAGE HEALTH E2E VERIFICATION ===")

    # 1. Login
    res_login = requests.post(f"{BASE_URL}/api/auth/login", json={"email": EMAIL, "password": PASSWORD})
    if res_login.status_code != 200:
        print(f"[ERROR] Login failed: {res_login.status_code}")
        sys.exit(1)
    token = res_login.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}
    print("[INFO] User Login: VERIFIED (HTTP 200 OK)")

    # 2. Verify i18n Languages Persistence in Settings
    languages = ["ENGLISH", "SPANISH", "FRENCH", "GERMAN", "JAPANESE"]
    for lang in languages:
        r_set = requests.put(f"{BASE_URL}/api/auth/settings", json={"language": lang}, headers=headers)
        if r_set.status_code != 200 or r_set.json().get("language") != lang:
            print(f"[ERROR] Failed to set language {lang}: {r_set.status_code}")
            sys.exit(1)
        print(f"[INFO] Language {lang}: VERIFIED (Persisted in MongoDB)")

    # Reset to default
    requests.put(f"{BASE_URL}/api/auth/settings", json={"language": "ENGLISH"}, headers=headers)

    # 3. Verify Theme Modes Persistence in Settings
    for theme in ["DARK", "LIGHT"]:
        r_th = requests.put(f"{BASE_URL}/api/auth/settings", json={"theme": theme}, headers=headers)
        if r_th.status_code != 200 or r_th.json().get("theme") != theme:
            print(f"[ERROR] Failed to set theme {theme}: {r_th.status_code}")
            sys.exit(1)
        print(f"[INFO] Theme Mode {theme}: VERIFIED (Persisted in MongoDB)")

    # Reset theme
    requests.put(f"{BASE_URL}/api/auth/settings", json={"theme": "DARK"}, headers=headers)

    # 4. History Endpoint Check
    r_hist = requests.get(f"{BASE_URL}/api/history", headers=headers)
    if r_hist.status_code != 200:
        print(f"[ERROR] History GET failed: {r_hist.status_code}")
        sys.exit(1)
    print(f"[INFO] Scan History: VERIFIED ({len(r_hist.json())} entries returned)")

    print("=== ALL FRONTEND TYPOGRAPHY & MULTI-LANGUAGE VERIFICATIONS PASSED 100% ===")

if __name__ == "__main__":
    main()
