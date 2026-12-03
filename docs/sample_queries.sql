-- BCNF Multi-Table Join Query
SELECT s.state_name, c.category_name, sv.severity_name, r.reported_cases FROM safety_records r JOIN states_ut s ON r.state_id = s.state_id JOIN crime_categories c ON r.category_id = c.category_id JOIN severity_levels sv ON c.severity_id = sv.severity_id;
