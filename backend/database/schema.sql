CREATE DATABASE IF NOT EXISTS lifelink CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lifelink;

CREATE TABLE IF NOT EXISTS users (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(120) NOT NULL,
 email VARCHAR(190) NOT NULL UNIQUE,
 password_hash VARCHAR(255) NOT NULL,
 role ENUM('donor','hospital','admin') NOT NULL DEFAULT 'donor',
 blood_group ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-') NULL,
 phone VARCHAR(30) NULL,
 location VARCHAR(160) NULL,
 last_donation_date DATE NULL,
 emergency_contact VARCHAR(160) NULL,
 availability BOOLEAN NOT NULL DEFAULT FALSE,
 account_status ENUM('pending','approved','suspended','rejected') NOT NULL DEFAULT 'approved',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS blood_requests (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 created_by BIGINT UNSIGNED NOT NULL,
 facility_name VARCHAR(160) NOT NULL,
 blood_group ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-') NOT NULL,
 units TINYINT UNSIGNED NOT NULL,
 urgency ENUM('routine','high','urgent') NOT NULL DEFAULT 'routine',
 status ENUM('open','in_progress','fulfilled','cancelled') NOT NULL DEFAULT 'open',
 approval_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'approved',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT fk_requests_user FOREIGN KEY (created_by) REFERENCES users(id),
 INDEX idx_requests_status_created (status,created_at),
 INDEX idx_requests_blood_group (blood_group),
 INDEX idx_requests_approval (approval_status,status)
);

CREATE TABLE IF NOT EXISTS request_responses (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 request_id BIGINT UNSIGNED NOT NULL,
 responder_id BIGINT UNSIGNED NOT NULL,
 responder_type ENUM('donor','hospital') NOT NULL,
 response_status ENUM('available','unavailable','withdrawn','accepted','declined') NOT NULL DEFAULT 'available',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY unique_response (request_id,responder_id),
 FOREIGN KEY (request_id) REFERENCES blood_requests(id),
 FOREIGN KEY (responder_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS donation_appointments (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 donor_id BIGINT UNSIGNED NOT NULL,
 hospital_name VARCHAR(160) NOT NULL,
 preferred_date DATE NULL,
 status ENUM('requested','confirmed','completed','cancelled') DEFAULT 'requested',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (donor_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS audit_logs (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 actor_id BIGINT UNSIGNED NULL,
 action VARCHAR(80) NOT NULL,
 entity_type VARCHAR(50) NOT NULL,
 entity_id VARCHAR(80) NOT NULL,
 details JSON NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX idx_audit_created (created_at),
 INDEX idx_audit_entity (entity_type,entity_id),
 CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
);
