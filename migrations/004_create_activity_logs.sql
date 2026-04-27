-- Migration: Créer la table ActivityLogs pour le logging des activités
-- Date: 2026-04-26
-- Description: Table pour enregistrer toutes les activités du système

CREATE TABLE IF NOT EXISTS ActivityLogs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  action ENUM(
    'LOGIN',
    'LOGOUT',
    'CREATE_STUDENT',
    'UPDATE_STUDENT',
    'DELETE_STUDENT',
    'CREATE_GRADE',
    'UPDATE_GRADE',
    'DELETE_GRADE',
    'CREATE_USER',
    'UPDATE_USER',
    'DELETE_USER',
    'CREATE_GROUP',
    'UPDATE_GROUP',
    'DELETE_GROUP',
    'CREATE_SUBJECT',
    'UPDATE_SUBJECT',
    'DELETE_SUBJECT',
    'EXPORT_DATA',
    'IMPORT_DATA',
    'SYSTEM_ERROR',
    'SECURITY_ALERT'
  ) NOT NULL,
  description TEXT NOT NULL,
  userId INT NULL,
  userEmail VARCHAR(255) NULL,
  userRole ENUM('admin', 'secretariat', 'teacher', 'student') NULL,
  targetId INT NULL,
  targetType ENUM('student', 'grade', 'user', 'group', 'subject', 'ue') NULL,
  metadata JSON NULL DEFAULT '{}',
  ipAddress VARCHAR(45) NULL,
  userAgent TEXT NULL,
  severity ENUM('info', 'warning', 'error', 'critical') NOT NULL DEFAULT 'info',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_created_at (createdAt),
  INDEX idx_user_id (userId),
  INDEX idx_action (action),
  INDEX idx_severity (severity),
  INDEX idx_target (targetType, targetId),
  
  FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
