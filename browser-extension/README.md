# 🛡️ PhishGuard AI — Chrome Browser Extension (Manifest V3)

The **PhishGuard AI Browser Extension** provides real-time, one-click phishing URL detection directly inside any Chrome/Chromium web browser. It connects directly to the microservice architecture (API Gateway → Phishing Service → Flask ML → Random Forest classifier) and uses server-side AI model inference for zero client-side overhead.

---

## 🚀 Features

- **Manifest V3 Architecture**: Lightweight, secure Manifest V3 service worker implementation.
- **Automatic Tab Domain Detection**: Retrives active tab URL instantly via `chrome.tabs.query`.
- **JWT Storage & Security**: Securely authenticates users via Spring Boot Auth Service and stores tokens in `chrome.storage.local`.
- **Random Forest ML Analysis**: Sends URL to backend API Gateway (`:8080`) for server-side Random Forest model execution.
- **Unsupported URL Protection**: Safely ignores internal browser schemes (`chrome://`, `edge://`, `file://`, `about:`).
- **One-Click Dashboard Access**: Instantly jump to the main PhishGuard React dashboard (`http://localhost:8443`).

---

## 🛠️ How to Load Extension in Chrome

1. Open **Google Chrome** or any Chromium-based browser (Brave, Edge).
2. Navigate to `chrome://extensions` in the address bar.
3. Enable **Developer mode** toggle in the top-right corner.
4. Click **Load unpacked** in the top-left menu.
5. Select the `browser-extension` folder:
   ```
   C:\Users\ragulananthi\.gemini\antigravity\scratch\PhishGuardFinal\browser-extension
   ```
6. The **PhishGuard AI — Web Security Scanner** extension icon will now appear in your browser toolbar!

---

## 🔐 How to Use & Authenticate

1. Click the **PhishGuard AI** shield icon in the Chrome toolbar.
2. Sign in with your PhishGuard employee or admin credentials:
   - **Email**: `ragul@example.com` (or `employee@phishguard.com`)
   - **Password**: `Password123!`
3. After signing in, navigate to any active website (e.g. `https://www.google.com` or `https://www.wikipedia.org`).
4. Click **[SCAN CURRENT WEBSITE]**.
5. The extension displays the backend **SAFE**, **SUSPICIOUS**, or **PHISHING** classification and **Risk Score**!

---

## 🏗️ Architecture & Backend Flow

```
Extension Popup (popup.js)
        │
        ▼  POST /api/phishing/detect (Bearer JWT)
API Gateway (:8080)
        │
        ▼  Load Balanced Route
Phishing Service (:8082)
        │
        ▼  POST /api/ml/detect-url
Flask ML Service (:5000) ──► Random Forest Model + Lexical Features
        │
        ▼
MySQL History DB & MongoDB Analytics DB
```

---

## 🔒 Security & Minimal Permissions

- **Permissions**: `activeTab`, `storage`.
- **No Over-Privileged Permissions**: Does NOT request `history`, `bookmarks`, `cookies`, `downloads`, or web request interception.
- **Zero Local Secrets**: ML models, API keys, database credentials, and secrets remain 100% server-side.
- **Encrypted Local JWT**: Authentication token is stored in Chrome's isolated storage sandbox (`chrome.storage.local`).
