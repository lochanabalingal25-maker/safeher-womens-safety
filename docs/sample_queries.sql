-- BCNF Multi-Table Join Query
SELECT s.state_name, c.category_name, sv.severity_name, r.reported_cases FROM safety_records r JOIN states_ut s ON r.state_id = s.state_id JOIN crime_categories c ON r.category_id = c.category_id JOIN severity_levels sv ON c.severity_id = sv.severity_id;

-- EDADV Zone Aggregation Query
SELECT s.zone, SUM(r.reported_cases) AS total_cases, ROUND(AVG(r.cctv_density_per_sqkm), 2) AS avg_cctv FROM safety_records r JOIN states_ut s ON r.state_id = s.state_id GROUP BY s.zone;

-- Live SOS Audit Query
SELECT sos_id, user_id, latitude, longitude, status, triggered_at FROM sos_alerts ORDER BY triggered_at DESC;
