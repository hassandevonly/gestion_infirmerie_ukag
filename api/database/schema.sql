CREATE DATABASE IF NOT EXISTS infirmerie_ukag
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE infirmerie_ukag;

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  nom VARCHAR(120) NOT NULL DEFAULT '',
  prenom VARCHAR(120) NOT NULL DEFAULT '',
  contact VARCHAR(40) NULL,
  genre VARCHAR(20) NULL,
  matricule VARCHAR(60) NULL,
  type_compte VARCHAR(40) NOT NULL DEFAULT 'Admin',
  status VARCHAR(40) NOT NULL DEFAULT 'Actif',
  date_inscription DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS medicaments (
  id VARCHAR(64) PRIMARY KEY,
  nom_commercial VARCHAR(190) NULL,
  nom_generique VARCHAR(190) NULL,
  categorie VARCHAR(120) NULL,
  forme VARCHAR(120) NULL,
  dosage TEXT NULL,
  quantite_dispo INT NOT NULL DEFAULT 0,
  seuil_minimum INT NOT NULL DEFAULT 0,
  date_peremption VARCHAR(40) NULL,
  date_entree_stock VARCHAR(40) NULL,
  date_approvisionnement VARCHAR(40) NULL,
  nom_fournisseur VARCHAR(190) NULL,
  contact VARCHAR(80) NULL,
  adresse_email VARCHAR(190) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS consultations (
  id VARCHAR(64) PRIMARY KEY,
  nom VARCHAR(120) NULL,
  prenom VARCHAR(120) NULL,
  matricule VARCHAR(60) NULL,
  age INT NULL,
  type_patient VARCHAR(60) NULL,
  sexe VARCHAR(20) NULL,
  telephone VARCHAR(40) NULL,
  motif TEXT NULL,
  date_consultation VARCHAR(40) NULL,
  heure_consultation VARCHAR(20) NULL,
  diagnostic TEXT NULL,
  traitement TEXT NULL,
  praticien VARCHAR(190) NULL,
  quantite VARCHAR(120) NULL,
  nom_medecin VARCHAR(190) NULL,
  contact VARCHAR(80) NULL,
  email VARCHAR(190) NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS histo_approvisionnement (
  id VARCHAR(64) PRIMARY KEY,
  nom_utilisateur VARCHAR(190) NULL,
  utilisateur_id VARCHAR(64) NULL,
  date_action VARCHAR(40) NULL,
  type_action VARCHAR(40) NULL,
  texte_sur_action TEXT NULL,
  nom_medicament VARCHAR(190) NULL,
  medicament_id VARCHAR(64) NULL,
  quantite INT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR(64) PRIMARY KEY,
  titre VARCHAR(190) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(40) NOT NULL,
  date VARCHAR(40) NOT NULL,
  lu TINYINT(1) NOT NULL DEFAULT 0,
  user_id VARCHAR(64) NULL,
  roles TEXT NULL
) ENGINE=InnoDB;

INSERT INTO users (id, email, password_hash, nom, prenom, contact, genre, type_compte, status)
VALUES (
  'admin-ukag',
  'admin@ukaguinee.org',
  '$2y$10$R2wmSG60iV56ozyUkV5FEOTxomLt3RRfLRNGhEgc9d5hOKz0ERacK',
  'BANCOURA',
  'Hassan',
  '',
  '',
  'Admin',
  'Actif'
)
ON DUPLICATE KEY UPDATE email = email;
