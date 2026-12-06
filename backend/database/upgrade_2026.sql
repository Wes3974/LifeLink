-- LifeLink upgrade migration (MySQL 8 / MariaDB 10.4+)
-- BACK UP the lifelink database before running this file.
-- Run ONCE in phpMyAdmin while connected to the lifelink database.
USE lifelink;

ALTER TABLE users
  MODIFY role ENUM('donor','hospital','admin') NOT NULL DEFAULT 'donor',
  ADD COLUMN location VARCHAR(160) NULL AFTER phone,
  ADD COLUMN last_donation_date DATE NULL AFTER location,
  ADD COLUMN emergency_contact VARCHAR(160) NULL AFTER last_donation_date,
  ADD COLUMN account_status ENUM('pending','approved','suspended','rejected') NOT NULL DEFAULT 'approved' AFTER availability;

ALTER TABLE blood_requests
  ADD COLUMN approval_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'approved' AFTER status;

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  actor_id BIGINT UNSIGNED NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id VARCHAR(80) NOT NULL,
  details JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_created (created_at),
  INDEX idx_audit_entity (entity_type, entity_id),
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Existing users and requests remain approved, preserving current access.
UPDATE users SET account_status='approved';
UPDATE blood_requests SET approval_status='approved';
