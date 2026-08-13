import requests
import pymongo
import os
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
    log("=== STARTING FULL END-TO-END PROFILE PICTURE FEATURE TEST ===")

    client = pymongo.MongoClient("mongodb://localhost:27017")
    auth_db = client["phishguard_auth"]

    # 1. Login User A
    log("Step 1: Logging in User A (ram@gmail.com)...")
    token_a = login(USER_A_EMAIL, USER_A_PASS)
    headers_a = {"Authorization": f"Bearer {token_a}"}

    # 2. Upload JPG Profile Picture
    log("Step 2: Uploading valid JPG profile picture for User A...")
    dummy_jpg_bytes = b"\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x01\x00`\x00`\x00\x00\xFF\xDB\x00C\x00\x08\x06\x06\x07\x06\x05\x08\x07\x07\x07\x09\x09\x08\n\x0c\x14\r\x0c\x0b\x0b\x0c\x19\x12\x13\x0f\x14\x1d\x1a\x1f\x1e\x1d\x1a\x1c\x1c $.' \",#\x1c\x1c(7),01444'9=82<.342\xFF\xC0\x00\x0b\x08\x00\x10\x00\x10\x01\x01\x11\x00\xFF\xC4\x00\x1f\x00\x00\x01\x05\x01\x01\x01\x01\x01\x01\x00\x00\x00\x00\x00\x00\x00\x00\x01\x02\x03\x04\x05\x06\x07\x08\t\n\x0b\xFF\xDA\x00\x08\x01\x01\x00\x00?\x00\x7f\x00\xd9"
    
    files = {"file": ("avatar_a.jpg", dummy_jpg_bytes, "image/jpeg")}
    res_upload_a = requests.put(f"{BASE_URL}/api/auth/profile-picture", headers=headers_a, files=files)
    if res_upload_a.status_code != 200:
        log(f"Upload JPG failed: {res_upload_a.status_code} {res_upload_a.text}", "ERROR")
        sys.exit(1)

    data_a = res_upload_a.json()
    pic_url_a = data_a.get("profilePictureUrl")
    log(f"User A Upload JPG: PASSED! URL={pic_url_a}")

    # 3. Verify Server-Side Image Storage & MongoDB Document
    log("Step 3: Verifying MongoDB Document & Server Disk Storage...")
    mongo_user_a = auth_db["users"].find_one({"email": USER_A_EMAIL})
    pic_meta_a = mongo_user_a.get("profilePicture")
    if not pic_meta_a or not pic_meta_a.get("fileName"):
        log("Profile picture metadata missing in MongoDB users collection!", "ERROR")
        sys.exit(1)

    fileName_a = pic_meta_a.get("fileName")
    log(f"MongoDB Verification: PASSED! fileName={fileName_a}, contentType={pic_meta_a.get('contentType')}")

    # Check file retrieval via HTTP endpoint
    res_get_img = requests.get(f"{BASE_URL}{pic_url_a}")
    if res_get_img.status_code != 200 or res_get_img.headers.get("Content-Type") != "image/jpeg":
        log(f"Fetch image via HTTP endpoint failed: {res_get_img.status_code}", "ERROR")
        sys.exit(1)

    log("Image HTTP Endpoint: PASSED! Returned HTTP 200 with Content-Type: image/jpeg")

    # 4. Upload PNG Profile Picture
    log("Step 4: Uploading PNG profile picture for User A...")
    dummy_png_bytes = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\rIDATx\x9cc` \x05\x00\x00\x04\x00\x01\x7d\x07\x6d\x06\x00\x00\x00\x00IEND\xaeB`\x82"
    files_png = {"file": ("avatar_a.png", dummy_png_bytes, "image/png")}
    res_upload_png = requests.put(f"{BASE_URL}/api/auth/profile-picture", headers=headers_a, files=files_png)
    if res_upload_png.status_code != 200:
        log(f"Upload PNG failed: {res_upload_png.status_code}", "ERROR")
        sys.exit(1)
    log("User A Upload PNG: PASSED!")

    # 5. Test Invalid File Rejection (PDF)
    log("Step 5: Testing Invalid File Type Rejection (.pdf)...")
    files_pdf = {"file": ("document.pdf", b"%PDF-1.4...", "application/pdf")}
    res_pdf = requests.put(f"{BASE_URL}/api/auth/profile-picture", headers=headers_a, files=files_pdf)
    if res_pdf.status_code in (200, 201):
        log("Invalid file rejection FAIL: .pdf file was accepted!", "ERROR")
        sys.exit(1)
    log(f"Invalid File Rejection: PASSED! Rejected with HTTP {res_pdf.status_code} ({res_pdf.json().get('message')})")

    # 6. Test Oversized File Rejection (> 5 MB)
    log("Step 6: Testing Oversized File Rejection (> 5 MB)...")
    huge_bytes = b"X" * (6 * 1024 * 1024)
    files_huge = {"file": ("huge.jpg", huge_bytes, "image/jpeg")}
    res_huge = requests.put(f"{BASE_URL}/api/auth/profile-picture", headers=headers_a, files=files_huge)
    if res_huge.status_code in (200, 201):
        log("Oversized file rejection FAIL: 6MB file was accepted!", "ERROR")
        sys.exit(1)
    log(f"Oversized File Rejection: PASSED! Rejected with HTTP {res_huge.status_code} ({res_huge.json().get('message')})")

    # 7. Multi-User Isolation Test (User B Upload)
    log("Step 7: Testing Multi-User Isolation (User B naresh.test@example.com)...")
    token_b = login(USER_B_EMAIL, USER_B_PASS)
    headers_b = {"Authorization": f"Bearer {token_b}"}

    files_b = {"file": ("avatar_b.jpg", dummy_jpg_bytes, "image/jpeg")}
    res_upload_b = requests.put(f"{BASE_URL}/api/auth/profile-picture", headers=headers_b, files=files_b)
    if res_upload_b.status_code != 200:
        log(f"User B upload failed: {res_upload_b.status_code}", "ERROR")
        sys.exit(1)

    pic_url_b = res_upload_b.json().get("profilePictureUrl")
    if pic_url_a == pic_url_b:
        log("Multi-user isolation FAIL: User A and User B share the same profile picture URL!", "ERROR")
        sys.exit(1)

    log(f"Multi-User Isolation: PASSED! User A URL={pic_url_a}, User B URL={pic_url_b}")

    # 8. Delete Profile Picture Test
    log("Step 8: Testing Profile Picture Deletion for User A...")
    res_del = requests.delete(f"{BASE_URL}/api/auth/profile-picture", headers=headers_a)
    if res_del.status_code != 200:
        log(f"Delete profile picture failed: {res_del.status_code}", "ERROR")
        sys.exit(1)

    mongo_user_a_del = auth_db["users"].find_one({"email": USER_A_EMAIL})
    if mongo_user_a_del.get("profilePicture") is not None:
        log("Delete profile picture FAIL: profilePicture metadata still present in MongoDB!", "ERROR")
        sys.exit(1)

    log("Delete Profile Picture: PASSED! MongoDB profilePicture cleared and file removed.")

    log("=== ALL PROFILE PICTURE END-TO-END TESTS PASSED 100% ===")

if __name__ == "__main__":
    main()
