-- =========================================================================
-- SafeHer Database Schema (MySQL 8.0+ BCNF Design + Live Website Tables)
-- =========================================================================

DROP DATABASE IF EXISTS safeher_db;
CREATE DATABASE safeher_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE safeher_db;

-- -------------------------------------------------------------------------
-- PART A: 5 NORMALIZED BCNF ANALYTICAL TABLES
-- -------------------------------------------------------------------------

-- 1. states_ut
CREATE TABLE states_ut (
    state_id INT AUTO_INCREMENT PRIMARY KEY,
    state_name VARCHAR(60) NOT NULL UNIQUE,
    region_type VARCHAR(20) NOT NULL DEFAULT 'State' CHECK (region_type IN ('State', 'Union Territory')),
    zone VARCHAR(20) NOT NULL CHECK (zone IN ('North', 'South', 'East', 'West', 'Central', 'North-East'))
);

-- 2. reporting_years
CREATE TABLE reporting_years (
    year_id SMALLINT PRIMARY KEY CHECK (year_id BETWEEN 2015 AND 2035),
    safeher_phase VARCHAR(25) NOT NULL DEFAULT 'Phase-1' CHECK (safeher_phase IN ('Baseline', 'Phase-1', 'Phase-2', 'Projected')),
    is_projection TINYINT(1) NOT NULL DEFAULT 0 CHECK (is_projection IN (0, 1))
);

-- 3. severity_levels
CREATE TABLE severity_levels (
    severity_id INT AUTO_INCREMENT PRIMARY KEY,
    severity_name VARCHAR(20) NOT NULL UNIQUE CHECK (severity_name IN ('Moderate', 'High', 'Critical')),
    priority_rank INT NOT NULL UNIQUE CHECK (priority_rank BETWEEN 1 AND 5),
    target_response_sla_mins INT NOT NULL CHECK (target_response_sla_mins > 0)
);

-- 4. crime_categories
CREATE TABLE crime_categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE,
    severity_id INT NOT NULL,
    precaution_guideline VARCHAR(255) NOT NULL,
    emergency_helpline VARCHAR(10) NOT NULL DEFAULT '112' CHECK (CHAR_LENGTH(emergency_helpline) >= 3),
    CONSTRAINT fk_category_severity FOREIGN KEY (severity_id) REFERENCES severity_levels(severity_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 5. safety_records
CREATE TABLE safety_records (
    record_id INT AUTO_INCREMENT PRIMARY KEY,
    state_id INT NOT NULL,
    year_id SMALLINT NOT NULL,
    category_id INT NOT NULL,
    reported_cases INT NOT NULL CHECK (reported_cases >= 0),
    avg_police_response_time_mins INT NOT NULL CHECK (avg_police_response_time_mins > 0),
    safeher_sos_triggers_simulated INT NOT NULL DEFAULT 0 CHECK (safeher_sos_triggers_simulated >= 0),
    cctv_density_per_sqkm DECIMAL(6, 2) NOT NULL CHECK (cctv_density_per_sqkm >= 0),
    identified_high_risk_hotspots INT NOT NULL DEFAULT 0 CHECK (identified_high_risk_hotspots >= 0),
    CONSTRAINT uq_state_year_category UNIQUE (state_id, year_id, category_id),
    CONSTRAINT fk_records_state FOREIGN KEY (state_id) REFERENCES states_ut(state_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_records_year FOREIGN KEY (year_id) REFERENCES reporting_years(year_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_records_category FOREIGN KEY (category_id) REFERENCES crime_categories(category_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- -------------------------------------------------------------------------
-- PART B: 4 LIVE OPERATIONAL TABLES FOR THE SAFEHER WEBSITE
-- -------------------------------------------------------------------------

-- 6. users
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(80) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL UNIQUE,
    home_state_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_state FOREIGN KEY (home_state_id) REFERENCES states_ut(state_id)
        ON UPDATE CASCADE ON DELETE SET NULL
);

-- 7. trusted_contacts (Parents / Guardians)
CREATE TABLE trusted_contacts (
    contact_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    contact_name VARCHAR(60) NOT NULL,
    relation VARCHAR(30) NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    is_primary TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT fk_contact_user FOREIGN KEY (user_id) REFERENCES users(user_id)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- 8. sos_alerts (Live GPS SOS Dispatches)
CREATE TABLE sos_alerts (
    sos_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    state_id INT,
    latitude DECIMAL(9, 6) NOT NULL,
    longitude DECIMAL(9, 6) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'DISPATCHED', 'RESOLVED')),
    triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sos_user FOREIGN KEY (user_id) REFERENCES users(user_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_sos_state FOREIGN KEY (state_id) REFERENCES states_ut(state_id)
        ON UPDATE CASCADE ON DELETE SET NULL
);

-- 9. self_defense_guides
CREATE TABLE self_defense_guides (
    guide_id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL,
    title VARCHAR(100) NOT NULL,
    quick_steps TEXT NOT NULL,
    estimated_seconds INT NOT NULL DEFAULT 5,
    CONSTRAINT fk_guide_category FOREIGN KEY (category_id) REFERENCES crime_categories(category_id)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- -------------------------------------------------------------------------
-- PART C: SAMPLE DATA SO YOUR WEBSITE WORKS IMMEDIATELY
-- -------------------------------------------------------------------------

INSERT INTO states_ut (state_name, region_type, zone) VALUES
('Maharashtra', 'State', 'West'),
('Delhi NCT', 'Union Territory', 'North'),
('Karnataka', 'State', 'South'),
('Uttar Pradesh', 'State', 'North'),
('Tamil Nadu', 'State', 'South'),
('West Bengal', 'State', 'East');

INSERT INTO reporting_years (year_id, safeher_phase, is_projection) VALUES
(2023, 'Phase-1', 0),
(2024, 'Phase-2', 0),
(2025, 'Phase-2', 0),
(2026, 'Projected', 1);

INSERT INTO severity_levels (severity_name, priority_rank, target_response_sla_mins) VALUES
('Critical', 1, 8),
('High', 2, 10),
('Moderate', 3, 15);

INSERT INTO crime_categories (category_name, severity_id, precaution_guideline, emergency_helpline) VALUES
('Street Harassment & Stalking', 2, 'Stay on well-lit main roads, avoid isolated shortcuts, and share your live SafeHer trip link with your parents.', '1091'),
('Unsafe Public Transit / Cab Route', 1, 'Verify vehicle registration before boarding, sit behind the driver, and keep GPS tracking active until arrival.', '112'),
('Isolated Path / Poor Lighting Zone', 2, 'Walk briskly near open shops or crowded junctions; keep emergency speed-dial ready.', '181'),
('Cyber Stalking & Location Tracking', 3, 'Disable public location sharing on social apps and report suspicious profiles to the 1930 Cyber Helpline.', '1930');

INSERT INTO safety_records
(state_id, year_id, category_id, reported_cases, avg_police_response_time_mins, safeher_sos_triggers_simulated, cctv_density_per_sqkm, identified_high_risk_hotspots)
VALUES
(1, 2025, 1, 410, 9, 120, 22.50, 14),
(1, 2025, 2, 285, 8, 95, 22.50, 11),
(2, 2025, 1, 680, 8, 210, 31.00, 26),
(3, 2025, 1, 350, 10, 88, 24.80, 12),
(4, 2025, 1, 720, 15, 190, 12.40, 31),
(5, 2025, 1, 290, 8, 74, 26.20, 9),
(6, 2025, 1, 495, 14, 140, 15.10, 19);

INSERT INTO users (user_id, full_name, email, phone, home_state_id) VALUES
(101, 'Ananya Sharma', 'ananya@safeher.in', '+919823000101', 1);

INSERT INTO trusted_contacts (user_id, contact_name, relation, phone_number, is_primary) VALUES
(101, 'Mom (Primary)', 'Mother', '+919823011223', 1),
(101, 'Dad', 'Father', '+919823044556', 0);