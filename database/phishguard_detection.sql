-- PhishGuard | phishing-service database
--
-- phishing-service is intentionally STATELESS: it extracts features from
-- a URL, runs the scoring pipeline, and returns a result - it does not
-- persist anything itself. The scan result it produces is durably stored
-- by history-service in the separate phishguard_history database instead.
--
-- This file exists to satisfy the "separate schema per service" structure
-- requested for the project and as a placeholder in case phishing-service
-- later needs its own state (e.g. a cached domain reputation table or a
-- locally-trained model's metadata).

CREATE DATABASE IF NOT EXISTS phishguard_detection
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- No tables yet - intentionally empty.
