# PhishGuard AI Enterprise — Production Startup & Deployment Guide

This document details the exact startup sequence, service ports, health checks, and database dependencies required to run the full **PhishGuard AI Enterprise** stack.

---

## 1. System Requirements & Ports

| Service | Technology | Port | Directory | Health Check / Endpoint |
|---|---|---|---|---|
| **Eureka Discovery Server** | Spring Boot 3.3 / Java 21 | `8761` | `backend/discovery-server` | `http://localhost:8761` |
| **Auth Service** | Spring Boot 3.3 / Java 21 | `8081` | `backend/auth-service` | `http://localhost:8081/actuator/health` |
| **Phishing Service** | Spring Boot 3.3 / Java 21 | `8082` | `backend/phishing-service` | `http://localhost:8082/actuator/health` |
| **History Service** | Spring Boot 3.3 / Java 21 | `8083` | `backend/history-service` | `http://localhost:8083/actuator/health` |
| **Dashboard Service** | Spring Boot 3.3 / Java 21 | `8084` | `backend/dashboard-service` | `http://localhost:8084/actuator/health` |
| **API Gateway** | Spring Cloud Gateway | `8080` | `backend/api-gateway` | `http://localhost:8080/actuator/health` |
| **Python ML AI Service** | Flask / PyTorch / Transformers | `5000` | `ml-service` | `http://localhost:5000/health` |
| **React Frontend** | Vite / React / TypeScript | `8443` | `frontend` | `http://localhost:8443` |

### Database Prerequisites:
- **MySQL Server** (Port `3306`): Database `phishing_db` (Tables: `phishing_scan_history`)
- **MongoDB Server** (Port `27017`): Databases `phishguard_auth` (`users` collection) and `phishguard_dashboard` (`dashboard_events` collection)

---

## 2. Windows Startup Procedure

Follow this exact sequence to ensure Eureka registration and inter-service dependencies settle cleanly.

### Step 1: Start Databases & Python ML AI Service (Port 5000)
Open Command Prompt in `ml-service`:
```cmd
cd C:\Users\ragulananthi\.gemini\antigravity\scratch\PhishGuardFinal\ml-service
.venv\Scripts\python.exe app.py
```
*Verify*: Visit `http://localhost:5000/health`. Should return `{"status": "UP", "nlpModel": "BERT"}`.

### Step 2: Start Eureka Discovery Server (Port 8761)
Open a new Command Prompt:
```cmd
cd C:\Users\ragulananthi\.gemini\antigravity\scratch\PhishGuardFinal\backend\discovery-server
java -jar target\discovery-server-1.0.0.jar
```
*Wait 5 seconds for Eureka initialization.*

### Step 3: Start Backend Microservices (Ports 8081 - 8084)
In separate terminals, run:

1. **Auth Service (8081)**:
   ```cmd
   cd C:\Users\ragulananthi\.gemini\antigravity\scratch\PhishGuardFinal\backend\auth-service
   java -jar target\auth-service-1.0.0.jar
   ```

2. **Phishing Service (8082)**:
   ```cmd
   cd C:\Users\ragulananthi\.gemini\antigravity\scratch\PhishGuardFinal\backend\phishing-service
   java -jar target\phishing-service-1.0.0.jar
   ```

3. **History Service (8083)**:
   ```cmd
   cd C:\Users\ragulananthi\.gemini\antigravity\scratch\PhishGuardFinal\backend\history-service
   java -jar target\history-service-1.0.0.jar
   ```

4. **Dashboard Service (8084)**:
   ```cmd
   cd C:\Users\ragulananthi\.gemini\antigravity\scratch\PhishGuardFinal\backend\dashboard-service
   java -jar target\dashboard-service-1.0.0.jar
   ```

### Step 4: Start API Gateway (Port 8080)
Open a new terminal:
```cmd
cd C:\Users\ragulananthi\.gemini\antigravity\scratch\PhishGuardFinal\backend\api-gateway
java -jar target\api-gateway-1.0.0.jar
```

### Step 5: Start React Frontend Server (Port 8443)
Open a new terminal:
```cmd
cd C:\Users\ragulananthi\.gemini\antigravity\scratch\PhishGuardFinal\frontend
npm run dev
```

---

## 3. Automated End-to-End Verification

To verify full browser-to-database health and admin isolation backend enforcement, run:
```cmd
python C:\Users\ragulananthi\.gemini\antigravity\brain\088f7662-77f0-4c27-97de-9aef45aaf831\scratch\full_e2e_verification.py
python C:\Users\ragulananthi\.gemini\antigravity\brain\088f7662-77f0-4c27-97de-9aef45aaf831\scratch\test_phase_b_admin_isolation.py
```
Both test suites must finish with `0` exit code and report `PASSED`.
