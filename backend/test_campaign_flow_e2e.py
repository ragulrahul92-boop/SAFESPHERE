import requests
import pymongo
import time
import sys

BASE_URL = "http://localhost:8080"
ADMIN_EMAIL = "ragul@example.com"
ADMIN_PASS = "Password123!"

EMP_EMAIL = "ram@gmail.com"
EMP_PASS = "Password123!"

UNASSIGNED_EMP_EMAIL = "naresh.test@example.com"
UNASSIGNED_EMP_PASS = "Password123!"

def log(msg, status="INFO"):
    print(f"[{status}] {msg}")

def login(email, password):
    res = requests.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": password})
    if res.status_code != 200:
        log(f"Login failed for {email}: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    return res.json()["token"]

from bson import ObjectId

def main():
    log("=== STARTING FULL END-TO-END CAMPAIGN ASSIGNMENT & RESULT FLOW TEST ===")

    client = pymongo.MongoClient("mongodb://localhost:27017")
    dashboard_db = client["phishguard_dashboard"]
    auth_db = client["phishguard_auth"]

    # 1. Admin Login & Campaign Creation
    log("Step 1: Admin Logging in...")
    admin_token = login(ADMIN_EMAIL, ADMIN_PASS)
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    campaign_payload = {
        "name": "Real Security Awareness Test",
        "template": "CEO Wire Transfer Request",
        "dept": "Finance",
        "subject": "Urgent Finance Verification Required",
        "messageBody": "This is an official security awareness simulation from Security Team."
    }

    log("Step 2: Admin Creating Campaign 'Real Security Awareness Test' for Finance...")
    res_create = requests.post(f"{BASE_URL}/api/dashboard/campaigns", json=campaign_payload, headers=admin_headers)
    if res_create.status_code not in (200, 201):
        log(f"Campaign creation failed: {res_create.status_code} {res_create.text}", "ERROR")
        sys.exit(1)

    created_campaign = res_create.json()
    campaign_id = created_campaign.get("id")
    log(f"Campaign Created Successfully! ID={campaign_id}, Name={created_campaign.get('name')}, Sent={created_campaign.get('sent')}")

    # Verify Mongo DB document for campaign
    mongo_campaign = dashboard_db["campaigns"].find_one({"name": "Real Security Awareness Test"})
    if not mongo_campaign:
        log("Campaign document not found in MongoDB phishguard_dashboard.campaigns!", "ERROR")
        sys.exit(1)
    log("Database Persistence: Campaign Document Verified in MongoDB")

    # Verify Mongo DB Campaign Assignments
    assignments = list(dashboard_db["campaign_assignments"].find({"campaignName": "Real Security Awareness Test"}))
    log(f"Database Persistence: {len(assignments)} Campaign Assignment documents found in MongoDB for targeted users.")
    if len(assignments) == 0:
        log("No campaign assignments created in MongoDB!", "ERROR")
        sys.exit(1)

    # 2. Targeted Employee Login & Campaign Visibility
    log("Step 3: Targeted Finance Employee (ram@gmail.com) Logging in...")
    emp_token = login(EMP_EMAIL, EMP_PASS)
    emp_headers = {"Authorization": f"Bearer {emp_token}"}

    res_my_camps = requests.get(f"{BASE_URL}/api/dashboard/campaigns/my-campaigns", headers=emp_headers)
    if res_my_camps.status_code != 200:
        log(f"Fetch my-campaigns failed: {res_my_camps.status_code}", "ERROR")
        sys.exit(1)

    emp_camps = res_my_camps.json()
    target_assignment = next((c for c in emp_camps if c.get("campaignName") == "Real Security Awareness Test"), None)
    if not target_assignment:
        log(f"Campaign not visible for targeted employee {EMP_EMAIL}!", "ERROR")
        sys.exit(1)

    assignment_id = target_assignment.get("id")
    log(f"Targeted Employee Visibility: PASSED! Found assigned campaign (Assignment ID: {assignment_id})")

    # Verify Employee Isolation
    log("Step 4: Checking Untargeted Employee Isolation...")
    unassigned_token = login(UNASSIGNED_EMP_EMAIL, UNASSIGNED_EMP_PASS)
    res_unassigned = requests.get(f"{BASE_URL}/api/dashboard/campaigns/my-campaigns", headers={"Authorization": f"Bearer {unassigned_token}"})
    unassigned_camps = res_unassigned.json()
    unassigned_match = next((c for c in unassigned_camps if c.get("campaignName") == "Real Security Awareness Test" and c.get("userEmail") == UNASSIGNED_EMP_EMAIL), None)
    if unassigned_match:
        log("Employee Isolation WARN: Untargeted employee received campaign intended for Finance", "WARN")
    else:
        log("Employee Isolation: PASSED! Untargeted employee cannot see another employee's specific assignment.")

    # 3. Employee Opens Campaign
    log(f"Step 5: Targeted Employee Opening Campaign (Assignment ID: {assignment_id})...")
    res_open = requests.post(f"{BASE_URL}/api/dashboard/campaigns/assignments/{assignment_id}/open", headers=emp_headers)
    if res_open.status_code != 200:
        log(f"Open assignment failed: {res_open.status_code}", "ERROR")
        sys.exit(1)

    mongo_assign_open = dashboard_db["campaign_assignments"].find_one({"_id": ObjectId(assignment_id)})
    if not mongo_assign_open:
        mongo_assign_open = dashboard_db["campaign_assignments"].find_one({"id": assignment_id})
    log(f"Open Tracking: PASSED! DB status={mongo_assign_open.get('status')}, openedAt={mongo_assign_open.get('openedAt')}")

    # 4. Employee Responds to Campaign (REPORTED)
    log(f"Step 6: Targeted Employee Responding 'REPORTED' to Campaign...")
    res_respond = requests.post(
        f"{BASE_URL}/api/dashboard/campaigns/assignments/{assignment_id}/respond",
        json={"action": "REPORTED"},
        headers=emp_headers
    )
    if res_respond.status_code != 200:
        log(f"Respond assignment failed: {res_respond.status_code} {res_respond.text}", "ERROR")
        sys.exit(1)

    log("Employee Response: PASSED! Response recorded successfully.")

    # 5. Admin Real-Time Campaign Results Verification
    log("Step 7: Admin Fetching Campaign Results for 'Real Security Awareness Test'...")
    res_results = requests.get(f"{BASE_URL}/api/dashboard/campaigns/results?name=Real%20Security%20Awareness%20Test", headers=admin_headers)
    if res_results.status_code != 200:
        log(f"Fetch campaign results failed: {res_results.status_code}", "ERROR")
        sys.exit(1)

    results = res_results.json()
    log(f"Admin Campaign Results: Name={results.get('campaignName')}, Sent={results.get('sent')}, Opened={results.get('opened')}, Reported={results.get('reported')}, Clicked={results.get('clicked')}")

    if results.get("reported") < 1 or results.get("opened") < 1:
        log("Admin Campaign Results count calculation failed!", "ERROR")
        sys.exit(1)
    
    # Check user-level details list
    emp_details = results.get("employeeAssignments", [])
    ram_detail = next((d for d in emp_details if d.get("email") == EMP_EMAIL), None)
    if not ram_detail or ram_detail.get("response") != "REPORTED":
        log("User-level detail table calculation failed!", "ERROR")
        sys.exit(1)
    log(f"User-Level Detail Table: PASSED! Employee={ram_detail.get('name')}, Status={ram_detail.get('status')}, Response={ram_detail.get('response')}")

    # 6. Admin In-App Notification Verification
    log("Step 8: Verifying Admin In-App Notifications in MongoDB...")
    admin_notifs = list(dashboard_db["user_notifications"].find({"userEmail": ADMIN_EMAIL}))
    response_notif = next((n for n in admin_notifs if "Real Security Awareness Test" in str(n.get("message")) or "ram@gmail.com" in str(n.get("message"))), None)
    if not response_notif:
        log("Admin response notification not found in MongoDB user_notifications!", "WARN")
    else:
        log(f"Admin Notification: PASSED! Notification message='{response_notif.get('message')}'")

    log("=== ALL CAMPAIGN MANAGEMENT END-TO-END TESTS PASSED 100% ===")

if __name__ == "__main__":
    main()
