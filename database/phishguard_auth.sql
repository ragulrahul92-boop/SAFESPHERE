-- PhishGuard | auth-service database
-- Created automatically by Hibernate (spring.jpa.hibernate.ddl-auto=update)
-- the first time auth-service starts. This file is provided for reference,
-- manual setup, and so you can seed an admin account.

CREATE DATABASE IF NOT EXISTS phishguard_auth
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE phishguard_auth;

CREATE TABLE IF NOT EXISTS users (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(255) NOT NULL,
  email      VARCHAR(255) NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,
  role       VARCHAR(50)  NOT NULL DEFAULT 'EMPLOYEE',
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- To promote an account to ADMIN (there is no self-service admin
-- registration in this project), register normally through the frontend
-- or POST /api/auth/register, then run:
--
--   UPDATE users SET role = 'ADMIN' WHERE email = 'admin@your-domain.com';
