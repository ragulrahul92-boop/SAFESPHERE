# PhishGuard — AI/ML-Based Phishing Detection System

A full-stack phishing detection platform built on a Spring Boot microservices
backend (Eureka + API Gateway + JWT auth) with an existing React/TypeScript
frontend ("SafeSphere") connected to it.

---

## 1. Project Overview

PhishGuard lets a signed-in user submit a URL and get back an AI/ML-style
classification (`SAFE` / `SUSPICIOUS` / `PHISHING`) with a risk score,
a confidence percentage, human-readable reasons, and a recommendation.
Every scan is durably recorded in a scan-history service the user can
browse and manage later.

> **Note on scope vs. the uploaded frontend:** the uploaded UI ("SafeSphere")
> is a broader security-awareness-training product (campaigns, training
> modules, an Email Scanner page, admin analytics, etc). This project wires
> up everything the backend spec actually asks for — **authentication,
> URL phishing detection, and scan history** — end to end. Pages outside
> that scope (`Email Scanner`, phishing-campaign/training pages, admin
> analytics) remain the original frontend-only demo data, since no backend
> capability for them was requested. The Employee Portal did not previously
> have a login/registration screen at all (it went straight to the
> dashboard) — a new `EmployeeLogin` screen was added so registration and
> login are real, wired flows.

---

## 2. System Architecture

```
                    ┌──────────────────┐
                    │     FRONTEND     │
                    │  React + Vite    │
                    └────────┬─────────┘
                             │  HTTP (only talks to the Gateway)
                             ▼
                    ┌──────────────────┐
                    │   API GATEWAY    │
                    │   Port: 8080     │
                    └────────┬─────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
        ▼                    ▼                    ▼
┌───────────────┐   ┌────────────────┐   ┌────────────────┐
│ AUTH-SERVICE  │   │ PHISHING-      │   │ HISTORY-       │
│ :8081         │   │ SERVICE :8082  │──▶│ SERVICE :8083  │
│ Users + JWT   │   │ AI/ML scan     │   │ Scan records   │
└───────┬───────┘   └────────────────┘   └───────┬────────┘
        │                                         │
        ▼                                         ▼
 phishguard_auth (MySQL)                phishguard_history (MySQL)

        ▲                    ▲                    ▲
        └────────────────────┴────────────────────┘
                             │ registers with
                    ┌──────────────────┐
                    │ EUREKA DISCOVERY │
                    │ SERVER  :8761    │
                    └──────────────────┘
```

The frontend never calls a microservice directly — every request goes
through the API Gateway, which resolves `AUTH-SERVICE`, `PHISHING-SERVICE`
and `HISTORY-SERVICE` via Eureka and load-balances to them.

---

## 3. Microservices Explanation

| Service | Port | Responsibility |
|---|---|---|
| `discovery-server` | 8761 | Eureka registry all other services register with |
| `api-gateway` | 8080 | Single entry point; routes `/api/auth/**`, `/api/phishing/**`, `/api/history/**`; central CORS; JWT check on protected routes |
| `auth-service` | 8081 | Register, login, profile, BCrypt hashing, JWT issuance. Owns `phishguard_auth` |
| `phishing-service` | 8082 | Stateless AI/ML-style URL classification pipeline. Calls `history-service` via OpenFeign to persist each result |
| `history-service` | 8083 | Stores/retrieves/deletes scan history, scoped to the authenticated user. Owns `phishguard_history` |

Each service owns its own database/schema and is never queried directly by
another service's JPA layer — communication happens over HTTP (OpenFeign),
using logical service names resolved through Eureka rather than hard-coded
`host:port` values.

---

## 4. AI/ML Phishing Detection Explanation

`phishing-service` implements a realistic ML-style pipeline:

```
URL → Feature Extraction → Feature Vector → Prediction/Risk Scoring → Classification
```

- **`ml/FeatureExtractor.java`** parses the raw URL into a `UrlFeatures`
  vector: length, HTTP vs HTTPS, dot/hyphen/digit counts, subdomain count,
  `@` symbol, IP-address host, suspicious keywords (`login`, `verify`,
  `secure`, …), URL encoding/punycode, redirect-style parameters,
  brand-impersonation/typosquatting patterns, risky TLDs, non-standard
  ports, and more.
- **`ml/HeuristicPhishingPredictor.java`** is a weighted feature-scoring
  engine (a `PhishingPredictor` implementation) that combines those
  features into a 0–100 risk score the same way a logistic-regression-style
  classifier combines weighted inputs — but every fired rule is kept as a
  plain-English "reason," so the result stays explainable.
- **`ml/ModelService.java`** orchestrates extraction → prediction and is
  the only thing the controller/service layer talks to.

No public pre-trained phishing-URL dataset/model ships with this project,
so the scoring engine above stands in for it. **The architecture is built
so it's a drop-in swap**: implement `PhishingPredictor` against a real
trained model (a local ONNX/PMML model, or an HTTP call out to a Python
FastAPI/Flask microservice serving a scikit-learn/TensorFlow model) and
mark that bean `@Primary` — nothing else in the codebase needs to change.

Thresholds used by the bundled engine: risk score **≥ 60 → PHISHING**,
**30–59 → SUSPICIOUS**, **< 30 → SAFE**.

---

## 5. Technology Stack

**Backend:** Java 21, Spring Boot 3.3.4, Spring Cloud 2023.0.3 (Eureka,
Gateway, OpenFeign), Spring Security, Spring Data JPA, MySQL 8, JJWT 0.12,
Lombok, Maven.

**Frontend:** React + TypeScript, Vite (as in the uploaded project).

**Infra:** Docker & docker-compose (optional).

---

## 6. Frontend Setup

```bash
cd frontend
cp .env.example .env        # VITE_API_BASE_URL=http://localhost:8080
pnpm install                 # or: npm install
pnpm dev                     # or: npm run dev
```

Runs on `http://localhost:5173` by default. It talks only to the API
Gateway at the URL configured in `VITE_API_BASE_URL`.

---

## 7. Backend Setup (local, no Docker)

Requires **Java 21** and **Maven**, plus a running MySQL 8 instance
(see section 8).

Build and run **each service in its own terminal**, in this order:

```bash
# 1. Discovery server first - everything else registers with it
cd backend/discovery-server && mvn spring-boot:run

# 2. Then the three business services (any order, once Eureka is up)
cd backend/auth-service      && mvn spring-boot:run
cd backend/phishing-service  && mvn spring-boot:run
cd backend/history-service   && mvn spring-boot:run

# 3. Gateway last, so it can discover the others
cd backend/api-gateway       && mvn spring-boot:run
```

Check `http://localhost:8761` — all four services should appear as `UP`
in the Eureka dashboard before you use the app.

---

## 8. MySQL Installation & Setup

Install MySQL 8 locally (or run it via Docker: `docker run -d -p 3306:3306
-e MYSQL_ROOT_PASSWORD=122800rl mysql:8.0`).

`auth-service` and `history-service` are configured with
`createDatabaseIfNotExist=true` and `spring.jpa.hibernate.ddl-auto=update`,
so **the schemas and tables are created automatically on first boot** —
you do not need to run the SQL files manually. They're provided under
`/database` purely for reference and so you can seed/inspect data by hand.

- `database/phishguard_auth.sql` — `users` table
- `database/phishguard_history.sql` — `phishing_scan_history` +
  `scan_history_reasons` tables
- `database/phishguard_detection.sql` — placeholder; `phishing-service`
  is stateless and persists nothing itself (see section 4)

---

## 9. Database Configuration & Environment Variables

Each service reads its DB/JWT config from environment variables with
sensible local-dev defaults baked into `application.yml`:

| Variable | Default | Used by |
|---|---|---|
| `DB_HOST` | `localhost` | auth-service, history-service |
| `DB_PORT` | `3306` | auth-service, history-service |
| `DB_USERNAME` | `root` | auth-service, history-service |
| `DB_PASSWORD` | `122800rl` | auth-service, history-service |
| `JWT_SECRET` | a placeholder dev secret | gateway, auth, phishing, history |

**Set real values via environment variables in any non-local environment**
— never commit a production `JWT_SECRET` or `DB_PASSWORD`. No service ever
returns DB credentials or password hashes in an API response.

---

## 10–16. How to Run Each Service

See section 7 for the exact commands. Ports: discovery-server `8761`,
api-gateway `8080`, auth-service `8081`, phishing-service `8082`,
history-service `8083`. There is no separate ML microservice in this
build — the AI/ML layer lives inside `phishing-service` (see section 4)
so there's nothing extra to run for it.

---

## 17. API Documentation

All requests below go through the gateway: `http://localhost:8080`.

### Auth

**POST `/api/auth/register`**
```json
{ "name": "Ragul", "email": "ragul@example.com", "password": "password123" }
```
→ `201` with the created user (no password field).

**POST `/api/auth/login`**
```json
{ "email": "ragul@example.com", "password": "password123" }
```
→ `200`
```json
{
  "token": "JWT_TOKEN",
  "tokenType": "Bearer",
  "user": { "id": 1, "name": "Ragul", "email": "ragul@example.com", "role": "EMPLOYEE" }
}
```

**GET `/api/auth/profile`** *(requires `Authorization: Bearer <token>`)* → current user.

### Phishing

**POST `/api/phishing/detect`** *(requires auth)*
```json
{ "url": "https://example.com" }
```
→
```json
{
  "url": "https://example.com",
  "result": "SAFE",
  "riskScore": 15,
  "confidence": 92.5,
  "reasons": ["HTTPS is present", "No suspicious URL patterns detected"],
  "recommendation": "This URL appears relatively safe. Always verify a website before entering sensitive information.",
  "scannedAt": "2026-08-10T12:00:00"
}
```

### History *(all require auth)*

- `GET /api/history` → list of the caller's past scans, newest first
- `GET /api/history/{id}` → one record (only if it belongs to the caller)
- `DELETE /api/history/{id}` → `204` on success

### Error format

```json
{ "timestamp": "2026-08-10T12:00:00", "status": 400, "message": "Invalid URL provided" }
```

---

## 18. Project Structure

```
PhishGuard/
├── frontend/                    # React/TS UI (SafeSphere), wired to the gateway
├── backend/
│   ├── discovery-server/        # Eureka
│   ├── api-gateway/             # Spring Cloud Gateway + JWT filter + CORS
│   ├── auth-service/            # Users, BCrypt, JWT
│   ├── phishing-service/        # AI/ML detection pipeline + Feign client
│   └── history-service/         # Scan history CRUD
├── database/                    # Reference SQL (auto-created by Hibernate)
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## 19. Authentication Flow

```
User registers  → POST /api/auth/register  → password BCrypt-hashed, role=EMPLOYEE
User logs in    → POST /api/auth/login     → auth-service issues a JWT (24h expiry)
Frontend stores → localStorage (phishguard.jwt)
Every request   → Authorization: Bearer <JWT>
Gateway         → validates JWT on /api/phishing/** and /api/history/**, 401s if missing/invalid
Each service    → also validates the JWT itself (defense in depth)
```

There is no separate admin-registration flow. To create an admin, register
normally then run the `UPDATE users SET role='ADMIN' …` statement shown in
`database/phishguard_auth.sql`.

---

## 20. Microservice Communication Flow

```
1. Frontend  → API Gateway            POST /api/phishing/detect
2. Gateway   → validates JWT, forwards to phishing-service (via Eureka)
3. phishing-service runs the ML pipeline (Feature Extraction → Scoring → Classification)
4. phishing-service → history-service  POST /api/history   (OpenFeign, forwards caller's JWT)
5. history-service  → validates JWT, saves the record to phishguard_history
6. phishing-service → returns the detection result to the Gateway → Frontend
```

If `history-service` is temporarily unreachable, `phishing-service` logs a
warning and still returns the scan result to the user — a persistence
hiccup never blocks an in-progress scan.

---

## 21. Common Errors & Solutions

| Symptom | Likely cause / fix |
|---|---|
| Services show `DOWN` or don't appear in Eureka | Start `discovery-server` first and wait ~10s before starting the others |
| `401 Missing Authorization header` | Frontend isn't attaching the token — check `localStorage` has `phishguard.jwt`, or that you're logged in |
| `401 Invalid or expired token` | `JWT_SECRET` differs between services, or the token is >24h old — log in again |
| CORS error in the browser console | Add your frontend's origin to `CorsConfig` in `api-gateway`, or run the frontend on one of the pre-configured ports (5173/3000) |
| `Communications link failure` from MySQL | MySQL isn't running, or `DB_HOST`/`DB_PORT`/`DB_PASSWORD` don't match your local setup |
| `409 An account with this email already exists` | Expected — that email is already registered; log in instead |
| Gateway returns `503`/connection refused for a route | The target service hasn't finished registering with Eureka yet — give it a few seconds after startup |

---

## 22. Docker Instructions

Requires Docker & Docker Compose.

```bash
docker compose up --build
```

This builds and starts, in dependency order: MySQL → Eureka →
auth/phishing/history services → the API Gateway → the frontend
(served on `http://localhost:5173` via nginx). Override
`DB_PASSWORD`/`JWT_SECRET` with a `.env` file at the project root if you
don't want the defaults baked into `docker-compose.yml`.

Local (non-Docker) execution as described in sections 6–7 continues to
work independently of Docker and is the faster loop for day-to-day
development.
