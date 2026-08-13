import requests
import json
import sys

BASE_URL = "http://localhost:8080"

def log(msg, status="INFO"):
    print(f"[{status}] {msg}")

def main():
    log("=== STARTING MULTI-LANGUAGE (i18n) E2E VERIFICATION ===")

    # 1. Login User A (ragul@example.com)
    log("Logging in as User A (ragul@example.com)...")
    res = requests.post(f"{BASE_URL}/api/auth/login", json={"email": "ragul@example.com", "password": "Password123!"})
    if res.status_code != 200:
        log(f"User A login failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    token_a = res.json().get("token")
    headers_a = {"Authorization": f"Bearer {token_a}", "Content-Type": "application/json"}
    log("User A login successful.")

    # 2. Get User A initial settings
    res = requests.get(f"{BASE_URL}/api/auth/settings", headers=headers_a)
    if res.status_code != 200:
        log(f"GET /api/auth/settings failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    settings_a = res.json()
    log(f"User A Initial Settings Language: {settings_a.get('language')}")

    # 3. Test Spanish (SPANISH)
    log("Setting User A language to SPANISH...")
    settings_a["language"] = "SPANISH"
    res = requests.put(f"{BASE_URL}/api/auth/settings", json=settings_a, headers=headers_a)
    if res.status_code != 200:
        log(f"PUT /api/auth/settings failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    
    res = requests.get(f"{BASE_URL}/api/auth/settings", headers=headers_a)
    lang_res = res.json().get("language")
    if lang_res != "SPANISH":
        log(f"ERROR: Expected SPANISH in MongoDB, got {lang_res}", "ERROR")
        sys.exit(1)
    log("SPANISH persistence in MongoDB: VERIFIED 100%")

    # 4. Test French (FRENCH)
    log("Setting User A language to FRENCH...")
    settings_a["language"] = "FRENCH"
    res = requests.put(f"{BASE_URL}/api/auth/settings", json=settings_a, headers=headers_a)
    if res.status_code != 200:
        log(f"PUT /api/auth/settings failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    
    res = requests.get(f"{BASE_URL}/api/auth/settings", headers=headers_a)
    lang_res = res.json().get("language")
    if lang_res != "FRENCH":
        log(f"ERROR: Expected FRENCH in MongoDB, got {lang_res}", "ERROR")
        sys.exit(1)
    log("FRENCH persistence in MongoDB: VERIFIED 100%")

    # 5. Test German (GERMAN)
    log("Setting User A language to GERMAN...")
    settings_a["language"] = "GERMAN"
    res = requests.put(f"{BASE_URL}/api/auth/settings", json=settings_a, headers=headers_a)
    if res.status_code != 200:
        log(f"PUT /api/auth/settings failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    
    res = requests.get(f"{BASE_URL}/api/auth/settings", headers=headers_a)
    lang_res = res.json().get("language")
    if lang_res != "GERMAN":
        log(f"ERROR: Expected GERMAN in MongoDB, got {lang_res}", "ERROR")
        sys.exit(1)
    log("GERMAN persistence in MongoDB: VERIFIED 100%")

    # 6. Test Japanese (JAPANESE)
    log("Setting User A language to JAPANESE...")
    settings_a["language"] = "JAPANESE"
    res = requests.put(f"{BASE_URL}/api/auth/settings", json=settings_a, headers=headers_a)
    if res.status_code != 200:
        log(f"PUT /api/auth/settings failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    
    res = requests.get(f"{BASE_URL}/api/auth/settings", headers=headers_a)
    lang_res = res.json().get("language")
    if lang_res != "JAPANESE":
        log(f"ERROR: Expected JAPANESE in MongoDB, got {lang_res}", "ERROR")
        sys.exit(1)
    log("JAPANESE persistence in MongoDB: VERIFIED 100%")

    # 7. Test Multi-User Isolation with User B (admin@phishguard.com)
    log("Logging in as User B (admin@phishguard.com)...")
    res = requests.post(f"{BASE_URL}/api/auth/login", json={"email": "admin@phishguard.com", "password": "AdminPassword123!"})
    if res.status_code != 200:
        log(f"User B login failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    token_b = res.json().get("token")
    headers_b = {"Authorization": f"Bearer {token_b}", "Content-Type": "application/json"}

    res = requests.get(f"{BASE_URL}/api/auth/settings", headers=headers_b)
    settings_b = res.json()
    settings_b["language"] = "SPANISH"
    res = requests.put(f"{BASE_URL}/api/auth/settings", json=settings_b, headers=headers_b)
    
    # Verify User B language is SPANISH and User A language remains JAPANESE
    res_b = requests.get(f"{BASE_URL}/api/auth/settings", headers=headers_b).json().get("language")
    res_a = requests.get(f"{BASE_URL}/api/auth/settings", headers=headers_a).json().get("language")

    if res_b != "SPANISH" or res_a != "JAPANESE":
        log(f"ERROR: Multi-user isolation failed! User A={res_a}, User B={res_b}", "ERROR")
        sys.exit(1)
    log("Multi-User Language Isolation: VERIFIED 100% (User A=JAPANESE, User B=SPANISH)")

    # 8. Reset User A to Defaults (ENGLISH)
    log("Resetting User A settings to default...")
    res = requests.post(f"{BASE_URL}/api/auth/settings/reset", headers=headers_a)
    if res.status_code != 200:
        log(f"POST /api/auth/settings/reset failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    
    res = requests.get(f"{BASE_URL}/api/auth/settings", headers=headers_a)
    reset_lang = res.json().get("language")
    if reset_lang != "ENGLISH":
        log(f"ERROR: Expected ENGLISH after reset, got {reset_lang}", "ERROR")
        sys.exit(1)
    log("English default reset: VERIFIED 100%")

    log("=== ALL MULTI-LANGUAGE BACKEND & MONGO E2E VERIFICATIONS PASSED 100% ===")

if __name__ == "__main__":
    main()
