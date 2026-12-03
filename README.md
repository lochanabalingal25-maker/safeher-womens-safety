# SafeHer — Smart Women's Safety & Analytics Platform

## Architecture Overview
3-Tier Architecture: HTML/CSS/JS Frontend -> Node.js Express REST API -> MySQL 8.0+ BCNF Database.

## Database Normalization (BCNF)
Separated lookup attributes into states_ut, reporting_years, severity_levels, and crime_categories to eliminate transitive dependencies.

## Operational Tables
Added users, trusted_contacts, sos_alerts, and self_defense_guides with ON DELETE CASCADE and RESTRICT constraints.

## API Endpoints
- GET /api/filters
- GET /api/safety-score
- GET /api/analytics/zones

- POST /api/sos
- GET/POST/DELETE /api/contacts

## Area Safety Score Formula
Weighted calculation combining CCTV density per sqkm, police SLA response time, hotspot count, and time-of-day risk factor.

## Setup Instructions
1. Run schema.sql in MySQL 8.0+
2. Install dependencies with npm install
3. Start backend with node server.js

## Emergency Helplines Integrated
- National Emergency: 112
- Women Helpline: 1091 / 181
- Cyber Crime Helpline: 1930
