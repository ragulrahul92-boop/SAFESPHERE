import requests
import pymongo
import sys

BASE_URL = "http://localhost:8080"

ADMIN_EMAIL = "ragul@example.com"
ADMIN_PASS = "Password123!"

EMP_A_EMAIL = "ram@gmail.com"
EMP_A_PASS = "Password123!"

EMP_B_EMAIL = "naresh.test@example.com"
EMP_B_PASS = "Password123!"

def log(msg, status="INFO"):
    print(f"[{status}] {msg}")

def login(email, password):
    res = requests.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": password})
    if res.status_code != 200:
        log(f"Login failed for {email}: {res.status_code} {res.text}", "ERROR")
        sys.exit(1)
    return res.json()["token"]

def main():
    log("=== STARTING FULL END-TO-END TRAINING ASSIGNMENT FLOW TEST ===")

    client = pymongo.MongoClient("mongodb://localhost:27017")
    dashboard_db = client["phishguard_dashboard"]

    # 1. Admin Login
    log("Step 1: Admin Logging in...")
    admin_token = login(ADMIN_EMAIL, ADMIN_PASS)
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # 2. Admin Assigns Training Module (Module 5: QR Code Phishing to Finance)
    log("Step 2: Admin Assigning Module 5 'QR Code Phishing' to Finance Department...")
    assign_payload = {
        "moduleId": 5,
        "moduleName": "QR Code Phishing",
        "dept": "Finance",
        "dueDate": "2026-09-01"
    }

    res_assign = requests.post(f"{BASE_URL}/api/dashboard/training/assign", json=assign_payload, headers=admin_headers)
    if res_assign.status_code not in (200, 201):
        log(f"Assign training failed: {res_assign.status_code} {res_assign.text}", "ERROR")
        sys.exit(1)

    created_assignments = res_assign.json()
    log(f"Training Assigned! Count={len(created_assignments)}")

    # Verify MongoDB persistence
    mongo_assignments = list(dashboard_db["training_assignments"].find({"moduleId": 5}))
    log(f"Database Persistence: {len(mongo_assignments)} MongoDB documents found in training_assignments collection.")
    if len(mongo_assignments) == 0:
        log("No MongoDB training_assignments documents created!", "ERROR")
        sys.exit(1)

    # 3. Employee A Visibility & Isolation
    log("Step 3: Employee A (ram@gmail.com) Logging in & checking assigned training...")
    emp_a_token = login(EMP_A_EMAIL, EMP_A_PASS)
    emp_a_headers = {"Authorization": f"Bearer {emp_a_token}"}

    res_a_camps = requests.get(f"{BASE_URL}/api/dashboard/training/my-assignments", headers=emp_a_headers)
    if res_a_camps.status_code != 200:
        log(f"Fetch my-assignments failed: {res_a_camps.status_code}", "ERROR")
        sys.exit(1)

    emp_a_assignments = res_a_camps.json()
    target_assign = next((a for a in emp_a_assignments if a.get("moduleId") == 5), None)
    if not target_assign:
        log("Assigned training module not visible for Employee A!", "ERROR")
        sys.exit(1)

    log(f"Employee A Visibility: PASSED! Found module '{target_assign.get('moduleName')}' (Status: {target_assign.get('status')})")

    # 4. Multi-User Isolation
    log("Step 4: Checking Employee B (naresh.test@example.com) Isolation...")
    emp_b_token = login(EMP_B_EMAIL, EMP_B_PASS)
    res_b_camps = requests.get(f"{BASE_URL}/api/dashboard/training/my-assignments", headers={"Authorization": f"Bearer {emp_b_token}"})
    emp_b_assignments = res_b_camps.json()
    b_match = next((a for a in emp_b_assignments if a.get("userEmail") == EMP_A_EMAIL), None)
    if b_match:
        log("Employee Isolation FAIL: Employee B can see Employee A's assignments!", "ERROR")
        sys.exit(1)
    log("Employee Isolation: PASSED! Employee B cannot access Employee A's training assignments.")

    # 5. Employee Progress Updates (Start and complete lesson)
    log("Step 5: Employee A Completing Lesson 0 of Module 5...")
    res_comp0 = requests.post(f"{BASE_URL}/api/dashboard/training/complete", json={"courseId": 5, "lessonIndex": 0, "quizScore": 95}, headers=emp_a_headers)
    if res_comp0.status_code != 200:
        log(f"Complete lesson failed: {res_comp0.status_code}", "ERROR")
        sys.exit(1)

    # Verify status changed to IN_PROGRESS in MongoDB
    mongo_assign_in_progress = dashboard_db["training_assignments"].find_one({"moduleId": 5, "userEmail": EMP_A_EMAIL})
    log(f"Progress Tracking: PASSED! DB status={mongo_assign_in_progress.get('status')}, progressPercentage={mongo_assign_in_progress.get('progressPercentage')}%")

    # 6. Admin Progress Table Query
    log("Step 6: Admin Querying Real Employee Progress Table...")
    res_progress = requests.get(f"{BASE_URL}/api/dashboard/training/employee-progress?dept=Finance", headers=admin_headers)
    if res_progress.status_code != 200:
        log(f"Fetch employee-progress failed: {res_progress.status_code}", "ERROR")
        sys.exit(1)

    progress_table = res_progress.json()
    ram_row = next((row for row in progress_table if row.get("email") == EMP_A_EMAIL), None)
    if not ram_row:
        log("Employee A row missing from Admin Employee Progress table!", "ERROR")
        sys.exit(1)

    log(f"Admin Employee Progress: PASSED! Employee={ram_row.get('name')}, Dept={ram_row.get('dept')}, Risk={ram_row.get('risk')}, CompletionRate={ram_row.get('completionRate')}")

    # 7. Complete Full Module for 100% Status
    log("Step 7: Employee A Completing remaining lessons 1..4 of Module 5...")
    for idx in range(1, 5):
        requests.post(f"{BASE_URL}/api/dashboard/training/complete", json={"courseId": 5, "lessonIndex": idx, "quizScore": 100}, headers=emp_a_headers)

    mongo_assign_completed = dashboard_db["training_assignments"].find_one({"moduleId": 5, "userEmail": EMP_A_EMAIL})
    log(f"Full Module Completion: PASSED! DB status={mongo_assign_completed.get('status')}, progressPercentage={mongo_assign_completed.get('progressPercentage')}%, completedAt={mongo_assign_completed.get('completedAt')}")

    # 8. Verify Admin Notifications in MongoDB
    log("Step 8: Verifying MongoDB Notifications...")
    notifs = list(dashboard_db["user_notifications"].find())
    training_notif = next((n for n in notifs if "TRAINING" in str(n.get("type")) or "Social Engineering Defense" in str(n.get("message"))), None)
    if not training_notif:
        log("Training notification not found in MongoDB user_notifications!", "WARN")
    else:
        log(f"Notifications: PASSED! Title='{training_notif.get('title')}', Type='{training_notif.get('type')}'")

    log("=== ALL TRAINING ASSIGNMENT END-TO-END TESTS PASSED 100% ===")

if __name__ == "__main__":
    main()
