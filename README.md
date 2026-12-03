# SafeHer — Smart Women's Safety & Analytics Platform

## Architecture Overview
3-Tier Architecture: HTML/CSS/JS Frontend -> Node.js Express REST API -> MySQL 8.0+ BCNF Database.

## Database Normalization (BCNF)
Separated lookup attributes into states_ut, reporting_years, severity_levels, and crime_categories to eliminate transitive dependencies.
