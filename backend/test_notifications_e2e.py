import requests
import json
import time
import sys

BASE_URL = "http://localhost:8080"

def log(msg, status="INFO"):
    print(f"[{status}] {msg}")

def main():
    log("=== STARTING NOTIFICATION MODULE E2E VERIFICATION ===")

    # 1. Login User 1 (ragul@example.com)
    login_payload = {
        "email": "ragul@example.com",
        "password": "Password123!"
    }
    log("Logging in as User 1 (ragul@example.com)...")
    res = requests.post(f"{BASE_URL}/api/auth/login", json=login_payload)
    if res.status_code != 200:
        log(f"User 1 login failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    
    token1 = res.json().get("token")
    headers1 = {"Authorization": f"Bearer {token1}", "Content-Type": "application/json"}
    log("User 1 login successful.")

    # 2. Fetch User 1 Notifications
    log("Fetching initial notifications for User 1...")
    res = requests.get(f"{BASE_URL}/api/notifications", headers=headers1)
    if res.status_code != 200:
        log(f"GET /api/notifications failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    
    initial_notifs = res.json()
    log(f"User 1 has {len(initial_notifs)} initial notifications.")

    # 3. Test Email Trigger Endpoint
    log("Testing POST /api/notifications/test-email...")
    res = requests.post(f"{BASE_URL}/api/notifications/test-email", headers=headers1)
    if res.status_code != 200:
        log(f"Test email endpoint failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    test_email_res = res.json()
    log(f"Test email response: {json.dumps(test_email_res)}")

    # 4. Trigger High Risk Phishing Scan to generate THREAT_ALERT
    log("Performing High Risk Phishing Scan to test THREAT_ALERT generation...")
    phish_payload = {"url": "http://paypal-security-login-update-urgent.tk/login"}
    res = requests.post(f"{BASE_URL}/api/phishing/detect", json=phish_payload, headers=headers1)
    if res.status_code != 200:
        log(f"Phishing scan failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    
    scan_res = res.json()
    log(f"Phishing scan complete: Risk Score={scan_res.get('riskScore')}, Level={scan_res.get('result')}")

    time.sleep(1)

    # 5. Fetch Notifications and verify THREAT_ALERT was generated
    log("Fetching updated notifications for User 1...")
    res = requests.get(f"{BASE_URL}/api/notifications", headers=headers1)
    if res.status_code != 200:
        log(f"GET /api/notifications failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    
    notifs1 = res.json()
    threat_alerts = [n for n in notifs1 if n.get("type") == "THREAT_ALERT"]
    if not threat_alerts:
        log("ERROR: Expected THREAT_ALERT notification in MongoDB for high risk scan, but none was found!", "ERROR")
        sys.exit(1)
    
    target_notif = threat_alerts[0]
    notif_id = target_notif.get("id")
    log(f"SUCCESS: THREAT_ALERT notification generated in MongoDB with ID={notif_id}, Title='{target_notif.get('title')}'")

    # 6. Mark Notification as Read
    log(f"Marking notification {notif_id} as read...")
    res = requests.put(f"{BASE_URL}/api/notifications/{notif_id}/read", headers=headers1)
    if res.status_code != 200:
        log(f"PUT /api/notifications/{notif_id}/read failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    
    read_notif = res.json()
    if not read_notif.get("read"):
        log("ERROR: Notification read field is not true!", "ERROR")
        sys.exit(1)
    log("SUCCESS: Notification marked as read.")

    # 7. Test User Isolation with User 2 (admin@phishguard.com)
    log("Logging in as User 2 (admin@phishguard.com) to test user isolation...")
    login2_payload = {"email": "admin@phishguard.com", "password": "AdminPassword123!"}
    res = requests.post(f"{BASE_URL}/api/auth/login", json=login2_payload)
    if res.status_code != 200:
        log(f"User 2 login failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    
    token2 = res.json().get("token")
    headers2 = {"Authorization": f"Bearer {token2}", "Content-Type": "application/json"}
    
    # User 2 tries to fetch notifications
    res = requests.get(f"{BASE_URL}/api/notifications", headers=headers2)
    notifs2 = res.json()
    user2_has_user1_notif = any(n.get("id") == notif_id for n in notifs2)
    if user2_has_user1_notif:
        log("ERROR: User 2 can see User 1's notification! User isolation failed!", "ERROR")
        sys.exit(1)
    log("SUCCESS: User 2 cannot see User 1's notifications.")

    # User 2 tries to mark User 1's notification as read -> should fail with 403 Forbidden
    res = requests.put(f"{BASE_URL}/api/notifications/{notif_id}/read", headers=headers2)
    if res.status_code != 403:
        log(f"ERROR: Expected 403 Forbidden when User 2 accesses User 1's notification, got {res.status_code}", "ERROR")
        sys.exit(1)
    log("SUCCESS: Access denied (403 Forbidden) verified when accessing cross-user notification.")

    # 8. Trigger Weekly Summary Report
    log("Testing POST /api/notifications/trigger-weekly-summary...")
    res = requests.post(f"{BASE_URL}/api/notifications/trigger-weekly-summary", headers=headers1)
    if res.status_code != 200:
        log(f"Trigger weekly summary failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    log(f"Weekly summary trigger result: {res.text}")

    # 9. Delete Notification
    log(f"Deleting notification {notif_id} as User 1...")
    res = requests.delete(f"{BASE_URL}/api/notifications/{notif_id}", headers=headers1)
    if res.status_code not in (200, 204):
        log(f"DELETE /api/notifications/{notif_id} failed: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    log("SUCCESS: Notification deleted.")

    # Verify notification is gone
    res = requests.get(f"{BASE_URL}/api/notifications", headers=headers1)
    remaining = res.json()
    if any(n.get("id") == notif_id for n in remaining):
        log("ERROR: Deleted notification still present in list!", "ERROR")
        sys.exit(1)
    
    log("=== ALL NOTIFICATION MODULE VERIFICATION TESTS PASSED 100% ===")

if __name__ == "__main__":
    main()
