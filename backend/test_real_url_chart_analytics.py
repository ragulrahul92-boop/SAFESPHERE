import requests
import pymongo
import time
import sys

BASE_URL = "http://localhost:8080"
EMAIL = "ragul@example.com"
PASSWORD = "Password123!"

def log(msg, status="INFO"):
    print(f"[{status}] {msg}")

def main():
    log("=== VERIFYING REAL MONGODB URL SCAN CHART ANALYTICS ===")

    # Connect to Mongo
    client = pymongo.MongoClient("mongodb://localhost:27017")
    db = client["phishguard_dashboard"]
    col = db["dashboard_events"]

    # Count Mongo URL events directly
    mongo_docs = list(col.find())
    mongo_url_events = [
        d for d in mongo_docs 
        if d.get("source") == "URL_SCANNER" or (d.get("scannedUrl") and not d.get("emailSubject"))
    ]
    initial_mongo_total = len(mongo_url_events)
    initial_mongo_phishing = len([
        d for d in mongo_url_events 
        if "PHISHING" in str(d.get("riskLevel")).upper() or "HIGH" in str(d.get("riskLevel")).upper() or "PHISHING" in str(d.get("eventType")).upper()
    ])

    log(f"MongoDB Direct Counts: totalUrlScans={initial_mongo_total}, phishingUrlScans={initial_mongo_phishing}")

    # Login to Gateway
    res_login = requests.post(f"{BASE_URL}/api/auth/login", json={"email": EMAIL, "password": PASSWORD})
    if res_login.status_code != 200:
        log(f"Login failed: {res_login.status_code}", "ERROR")
        sys.exit(1)
    token = res_login.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Fetch Admin Overview
    res_overview = requests.get(f"{BASE_URL}/api/dashboard/overview", headers=headers)
    if res_overview.status_code != 200:
        log(f"Overview GET failed: {res_overview.status_code}", "ERROR")
        sys.exit(1)
    
    url_stats = res_overview.json().get("urlStats", [])
    if not url_stats:
        backend_total = 0
        backend_phishing = 0
    else:
        backend_total = sum(item.get("scans", 0) for item in url_stats)
        backend_phishing = sum(item.get("phishing", 0) for item in url_stats)

    log(f"Backend Overview Counts: totalUrlScans={backend_total}, phishingUrlScans={backend_phishing}")

    # Verify MongoDB count == Backend API count
    if initial_mongo_total != backend_total or initial_mongo_phishing != backend_phishing:
        log(f"Mismatch between Mongo ({initial_mongo_total}/{initial_mongo_phishing}) and Backend ({backend_total}/{backend_phishing})!", "ERROR")
        sys.exit(1)
    log("MongoDB count == Backend API count: VERIFIED 100% MATCH")

    # Perform 1 Real Safe URL Scan
    log("Scanning 1 Real Safe URL (https://www.wikipedia.org)...")
    res_scan = requests.post(
        f"{BASE_URL}/api/phishing/detect",
        json={"url": "https://www.wikipedia.org"},
        headers=headers
    )
    if res_scan.status_code != 200:
        log(f"URL scan failed: {res_scan.status_code}", "ERROR")
        sys.exit(1)
    
    time.sleep(1)

    # Re-verify counts after 1 scan
    res_overview2 = requests.get(f"{BASE_URL}/api/dashboard/overview", headers=headers)
    url_stats2 = res_overview2.json().get("urlStats", [])
    new_backend_total = sum(item.get("scans", 0) for item in url_stats2)
    
    new_mongo_docs = list(col.find())
    new_mongo_url_events = [
        d for d in new_mongo_docs 
        if d.get("source") == "URL_SCANNER" or (d.get("scannedUrl") and not d.get("emailSubject"))
    ]

    log(f"After 1 Safe Scan: Mongo total={len(new_mongo_url_events)}, Backend total={new_backend_total}")
    if new_backend_total != backend_total + 1 or len(new_mongo_url_events) != initial_mongo_total + 1:
        log("Scan increment failed or duplicate events created!", "ERROR")
        sys.exit(1)
    
    log("Scan increment test: PASSED (MongoDB & Backend count increased by exactly 1)")

    # Refresh Test
    res_overview3 = requests.get(f"{BASE_URL}/api/dashboard/overview", headers=headers)
    refresh_total = sum(item.get("scans", 0) for item in res_overview3.json().get("urlStats", []))
    if refresh_total != new_backend_total:
        log("Refresh persistence failed!", "ERROR")
        sys.exit(1)
    
    log("Refresh persistence test: PASSED (Dashboard persistence verified)")
    log("=== ALL REAL MONGODB URL CHART ANALYTICS TESTS PASSED 100% ===")

if __name__ == "__main__":
    main()
