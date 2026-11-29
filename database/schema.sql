-- Esquema de referencia de Lab Planner (MySQL 8).
-- Hibernate lo crea solo con ddl-auto=update; este script sirve para recrear la base a mano.

CREATE DATABASE IF NOT EXISTS task_planner_db
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE task_planner_db;

CREATE TABLE IF NOT EXISTS `task` (
  `id`              INT          NOT NULL AUTO_INCREMENT,
  `assigned_to`     VARCHAR(255) NOT NULL,
  `description`     VARCHAR(255) NOT NULL,
  `due_date`        DATE         NOT NULL,
  `name`            VARCHAR(255) NOT NULL,
  `priority`        ENUM('BAJA','IMPORTANTE','MEDIA','URGENTE') NOT NULL,
  `status`          ENUM('EN_PROCESO','HECHO','POR_HACER','REVISION') NOT NULL,
  -- Estado previo a marcar HECHO (opcional), para restaurarlo al desmarcar
  `previous_status` ENUM('EN_PROCESO','HECHO','POR_HACER','REVISION') NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
