-- 3PL Space Management System Database Schema

CREATE DATABASE IF NOT EXISTS `tpl_space_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `tpl_space_db`;

-- 1. Users Table (Single user login system)
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Providers Table (3PL Companies)
CREATE TABLE IF NOT EXISTS `providers` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `contract_pallets` INT NOT NULL DEFAULT 0,
  `contract_cbm` DECIMAL(10, 3) NOT NULL DEFAULT 0.000,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Movements Table (Inbound / Outbound records)
CREATE TABLE IF NOT EXISTS `movements` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `provider_id` INT NOT NULL,
  `type` ENUM('in', 'out') NOT NULL,
  `date` DATE NOT NULL,
  `batch` VARCHAR(50) DEFAULT NULL,
  `pallets` INT NOT NULL DEFAULT 0,
  `boxes` INT NOT NULL DEFAULT 0,
  `cbm` DECIMAL(10, 3) NOT NULL DEFAULT 0.000,
  `note` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_movement_provider`
    FOREIGN KEY (`provider_id`) REFERENCES `providers` (`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- Indexing for performance
CREATE INDEX `idx_movement_date` ON `movements` (`date`);
CREATE INDEX `idx_movement_provider` ON `movements` (`provider_id`);

-- 4. Settings Table
CREATE TABLE IF NOT EXISTS `settings` (
  `id` INT PRIMARY KEY DEFAULT 1,
  `fy_start_month` INT NOT NULL DEFAULT 4,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `chk_fy_month` CHECK (`fy_start_month` BETWEEN 1 AND 12)
) ENGINE=InnoDB;

-- Seed default settings if empty
INSERT IGNORE INTO `settings` (`id`, `fy_start_month`) VALUES (1, 4);
