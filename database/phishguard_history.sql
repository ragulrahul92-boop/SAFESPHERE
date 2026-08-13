-- PhishGuard | history-service database
-- Created automatically by Hibernate (spring.jpa.hibernate.ddl-auto=update)
-- the first time history-service starts. Provided here for reference and
-- manual setup.

CREATE DATABASE IF NOT EXISTS phishguard_history
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE phishguard_history;

CREATE TABLE IF NOT EXISTS phishing_scan_history (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id       BIGINT        NOT NULL,
  scanned_url   VARCHAR(2048) NOT NULL,
  result        VARCHAR(50)   NOT NULL,
  risk_score    INT           NOT NULL,
  confidence    DOUBLE        NOT NULL,
  recommendation VARCHAR(1000),
  scanned_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_history_user_id (user_id)
);

-- Reasons are stored as a one-to-many @ElementCollection table.
CREATE TABLE IF NOT EXISTS scan_history_reasons (
  history_id BIGINT       NOT NULL,
  reason     VARCHAR(500),
  FOREIGN KEY (history_id) REFERENCES phishing_scan_history(id) ON DELETE CASCADE
);

-- Note: user_id references auth-service's users.id by value only.
-- Microservices never share a database or a foreign key across services -
-- history-service has no FK to the users table because that table lives
-- in a completely separate MySQL schema (phishguard_auth) owned by
-- auth-service.
