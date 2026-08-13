import requests
import pymongo
import sys

BASE_URL = "http://localhost:8080"

ADMIN_EMAIL = "ragul@gmail.com"
ADMIN_PASS = "password"

EMP_EMAIL = "naresh.test@example.com"
EMP_PASS = "Password123!"

def log(msg, status="INFO"):
    print(f"[{status}] {msg}")

def login_raw(email, password):
    return requests.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": password})

def main():
    log("=== STARTING ACCOUNT-STATUS BASED LOGIN CONTROL E2E TEST ===")

    client = pymongo.MongoClient("mongodb://localhost:27017")
    auth_db = client["phishguard_auth"]

    # Step 1: Active User Login
    log("Step 1: Testing Login for ACTIVE Employee (naresh.test@example.com)...")
    res_active = login_raw(EMP_EMAIL, EMP_PASS)
    if res_active.status_code != 200 or "token" not in res_active.json():
        log(f"Active user login failed: {res_active.status_code} {res_active.text}", "ERROR")
        sys.exit(1)
    
    emp_user_id = res_active.json()["user"]["id"]
    log(f"Active User Login: PASSED! JWT Token issued. User ID={emp_user_id}")

    # Step 2: Admin Login
    log("Step 2: Admin Logging in...")
    res_admin = login_raw(ADMIN_EMAIL, ADMIN_PASS)
    if res_admin.status_code != 200:
        log(f"Admin login failed: {res_admin.status_code} {res_admin.text}", "ERROR")
        sys.exit(1)
    admin_token = res_admin.json()["token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # Step 3: Admin Suspends User
    log("Step 3: Admin Suspending Employee Account...")
    res_suspend = requests.put(
        f"{BASE_URL}/api/auth/users/{emp_user_id}/status",
        json={"status": "Suspended"},
        headers=admin_headers
    )
    if res_suspend.status_code != 200:
        log(f"Suspend user status API call failed: {res_suspend.status_code} {res_suspend.text}", "ERROR")
        sys.exit(1)

    mongo_user_suspended = auth_db["users"].find_one({"email": EMP_EMAIL})
    if mongo_user_suspended.get("status") not in ("Suspended", "SUSPENDED"):
        log(f"MongoDB Status check failed! Status is {mongo_user_suspended.get('status')}", "ERROR")
        sys.exit(1)

    log("Admin Suspend Action: PASSED! Database status updated to 'Suspended'")

    # Step 4: Suspended User Login Attempt
    log("Step 4: Attempting Login with SUSPENDED Account...")
    res_susp_login = login_raw(EMP_EMAIL, EMP_PASS)
    if res_susp_login.status_code != 403:
        log(f"Suspended login FAIL: Expected HTTP 403, got {res_susp_login.status_code} {res_susp_login.text}", "ERROR")
        sys.exit(1)

    resp_json = res_susp_login.json()
    err_msg = resp_json.get("message", "")
    if "suspended" not in err_msg.lower():
        log(f"Suspended error message FAIL: Expected suspension message, got '{err_msg}'", "ERROR")
        sys.exit(1)

    if "token" in resp_json:
        log("Security Violation! JWT token was issued for a suspended user!", "ERROR")
        sys.exit(1)

    log(f"Suspended User Login Rejection: PASSED! HTTP {res_susp_login.status_code} returned with message: '{err_msg}'")

    # Step 5: Admin Reinstates User
    log("Step 5: Admin Reinstating Employee Account...")
    res_reinstate = requests.put(
        f"{BASE_URL}/api/auth/users/{emp_user_id}/status",
        json={"status": "Active"},
        headers=admin_headers
    )
    if res_reinstate.status_code != 200:
        log(f"Reinstate user status API call failed: {res_reinstate.status_code} {res_reinstate.text}", "ERROR")
        sys.exit(1)

    mongo_user_active = auth_db["users"].find_one({"email": EMP_EMAIL})
    if mongo_user_active.get("status") not in ("Active", "ACTIVE"):
        log(f"MongoDB Status check failed! Status is {mongo_user_active.get('status')}", "ERROR")
        sys.exit(1)

    log("Admin Reinstate Action: PASSED! Database status updated to 'Active'")

    # Step 6: Reinstated User Login
    log("Step 6: Attempting Login with REINSTATED Account...")
    res_reinst_login = login_raw(EMP_EMAIL, EMP_PASS)
    if res_reinst_login.status_code != 200 or "token" not in res_reinst_login.json():
        log(f"Reinstated login failed: {res_reinst_login.status_code} {res_reinst_login.text}", "ERROR")
        sys.exit(1)

    log("Reinstated User Login: PASSED! User can log in normally again.")

    log("=== ALL ACCOUNT SUSPENSION E2E TESTS PASSED 100% ===")

if __name__ == "__main__":
    main()
