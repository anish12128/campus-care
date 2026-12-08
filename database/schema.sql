-- CampusCare Database Schema
-- Smart Campus Complaint & Instant Response Management System

CREATE DATABASE IF NOT EXISTS campuscare_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE campuscare_db;

-- 1. Users table (Only three roles: STUDENT, TECHNICIAN_HEAD, VICE_PRINCIPAL)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  register_number VARCHAR(50) NULL UNIQUE,
  department VARCHAR(100) NOT NULL,
  academic_year VARCHAR(30) NULL,
  mobile VARCHAR(20) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('STUDENT', 'TECHNICIAN_HEAD', 'VICE_PRINCIPAL') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Complaints table
CREATE TABLE IF NOT EXISTS complaints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  complaint_id VARCHAR(30) NOT NULL UNIQUE,
  student_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  category ENUM(
    'Electricity',
    'Water & Plumbing',
    'College Transport',
    'Food & Canteen',
    'Classroom',
    'Washroom & Sanitation',
    'Laboratory',
    'General Maintenance'
  ) NOT NULL,
  location VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  urgency ENUM('LOW', 'MEDIUM', 'HIGH') NOT NULL DEFAULT 'MEDIUM',
  status ENUM('PENDING', 'IN_PROGRESS', 'RESOLVED') NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP NULL DEFAULT NULL,
  CONSTRAINT fk_complaints_student
    FOREIGN KEY (student_id) REFERENCES users(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  INDEX idx_complaints_student (student_id),
  INDEX idx_complaints_status (status),
  INDEX idx_complaints_category (category),
  INDEX idx_complaints_urgency (urgency),
  INDEX idx_complaints_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Complaint Status History table (audit trail)
CREATE TABLE IF NOT EXISTS complaint_status_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  complaint_id INT NOT NULL,
  previous_status ENUM('PENDING', 'IN_PROGRESS', 'RESOLVED') NULL,
  new_status ENUM('PENDING', 'IN_PROGRESS', 'RESOLVED') NOT NULL,
  updated_by INT NOT NULL,
  remarks VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_history_complaint
    FOREIGN KEY (complaint_id) REFERENCES complaints(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_history_user
    FOREIGN KEY (updated_by) REFERENCES users(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  INDEX idx_history_complaint (complaint_id),
  INDEX idx_history_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
