const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// MySQL Connection Pool
const pool = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "lochana@2006", // <-- REPLACE THIS with your actual MySQL password
  database: "safeher_db",
  waitForConnections: true,
  connectionLimit: 10
});

// 1. GET Filters (States & Crime Categories)
app.get("/api/filters", async (req, res) => {
  try {
    const [states] = await pool.query("SELECT * FROM states_ut ORDER BY state_name");
    const [categories] = await pool.query(`
      SELECT c.*, s.severity_name, s.target_response_sla_mins
      FROM crime_categories c
      JOIN severity_levels s ON c.severity_id = s.severity_id
      ORDER BY c.category_id
    `);
    res.json({ states, categories });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. GET Area Safety Score & Precaution Details
app.get("/api/safety-score", async (req, res) => {
  const { state_id = 1, category_id = 1, time_of_day = "night" } = req.query;
  try {
    const [rows] = await pool.query(`
      SELECT
        s.state_id, s.state_name, s.zone,
        c.category_id, c.category_name, c.precaution_guideline, c.emergency_helpline,
        sv.severity_name, sv.target_response_sla_mins,
        r.reported_cases, r.avg_police_response_time_mins,
        r.cctv_density_per_sqkm, r.identified_high_risk_hotspots
      FROM safety_records r
      JOIN states_ut s ON r.state_id = s.state_id
      JOIN crime_categories c ON r.category_id = c.category_id
      JOIN severity_levels sv ON c.severity_id = sv.severity_id
      WHERE s.state_id = ? AND c.category_id = ?
      ORDER BY r.year_id DESC
      LIMIT 1
    `, [state_id, category_id]);

    let record = rows[0];
    if (!record) {
      const [fallback] = await pool.query(`
        SELECT s.state_id, s.state_name, s.zone, r.reported_cases,
               r.avg_police_response_time_mins, r.cctv_density_per_sqkm, r.identified_high_risk_hotspots
        FROM safety_records r
        JOIN states_ut s ON r.state_id = s.state_id
        WHERE s.state_id = ? LIMIT 1
      `, [state_id]);
      const [catRows] = await pool.query(`
        SELECT c.*, sv.severity_name, sv.target_response_sla_mins
        FROM crime_categories c
        JOIN severity_levels sv ON c.severity_id = sv.severity_id
        WHERE c.category_id = ?
      `, [category_id]);
      record = { ...fallback[0], ...catRows[0] };
    }

    let score = 55 + Number(record.cctv_density_per_sqkm) * 0.9
                   - Number(record.avg_police_response_time_mins) * 1.4
                   - Number(record.identified_high_risk_hotspots) * 0.35;
    if (time_of_day === "evening") score -= 7;
    if (time_of_day === "night") score -= 16;
    score = Math.max(18, Math.min(95, Math.round(score)));

    res.json({ ...record, safety_score: score, is_unsafe: score < 45 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. GET, POST & DELETE Trusted Parent Contacts
app.get("/api/contacts/:userId", async (req, res) => {
  try {
    const [contacts] = await pool.query(
      "SELECT * FROM trusted_contacts WHERE user_id = ? ORDER BY is_primary DESC, contact_id ASC",
      [req.params.userId]
    );
    res.json(contacts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/contacts", async (req, res) => {
  const { user_id = 101, contact_name, relation, phone_number } = req.body;
  try {
    const [result] = await pool.query(
      "INSERT INTO trusted_contacts (user_id, contact_name, relation, phone_number) VALUES (?, ?, ?, ?)",
      [user_id, contact_name, relation, phone_number]
    );
    res.status(201).json({ contact_id: result.insertId, contact_name, relation, phone_number });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/contacts/:contactId", async (req, res) => {
  try {
    await pool.query("DELETE FROM trusted_contacts WHERE contact_id = ?", [req.params.contactId]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. POST Live SOS Alert
app.post("/api/sos", async (req, res) => {
  const { user_id = 101, state_id = 1, latitude, longitude } = req.body;
  try {
    const [sosResult] = await pool.query(
      "INSERT INTO sos_alerts (user_id, state_id, latitude, longitude, status) VALUES (?, ?, ?, ?, 'ACTIVE')",
      [user_id, state_id, latitude, longitude]
    );
    const [parents] = await pool.query(
      "SELECT contact_name, relation, phone_number FROM trusted_contacts WHERE user_id = ?",
      [user_id]
    );
    res.status(201).json({
      sos_id: sosResult.insertId,
      status: "ACTIVE",
      maps_link: `https://www.google.com/maps?q=${latitude},${longitude}`,
      notified_parents: parents
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. GET EDADV Zone Aggregation Data
app.get("/api/analytics/zones", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        s.state_id, s.state_name, s.zone,
        ROUND(AVG(r.cctv_density_per_sqkm), 2) AS cctv_density,
        ROUND(AVG(r.avg_police_response_time_mins), 1) AS avg_response_mins,
        SUM(r.reported_cases) AS total_cases
      FROM safety_records r
      JOIN states_ut s ON r.state_id = s.state_id
      GROUP BY s.state_id, s.state_name, s.zone
      ORDER BY total_cases DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`SafeHer MySQL Backend running at http://localhost:${PORT}`);
});
// 6. GET Live Red-Alert Danger Zones for Leaflet Map
app.get("/api/danger-zones", async (req, res) => {
  try {
    const [alerts] = await pool.query(`
      SELECT
        CONCAT('Live SOS Hotspot #', sos_id) AS zone_name,
        latitude,
        longitude,
        550 AS radius_meters,
        30 AS risk_score,
        CONCAT('Active SOS alert logged at ', DATE_FORMAT(triggered_at, '%h:%i %p')) AS risk_reason
      FROM sos_alerts
      WHERE status = 'ACTIVE'
    `);
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. GET Full Joined Records Table for database.html
app.get("/api/db-overview", async (req, res) => {
  try {
    const [records] = await pool.query(`
      SELECT
        r.record_id, s.state_name, s.zone, r.year_id,
        c.category_name, sv.severity_name,
        r.reported_cases, r.avg_police_response_time_mins,
        r.cctv_density_per_sqkm, r.identified_high_risk_hotspots
      FROM safety_records r
      JOIN states_ut s ON r.state_id = s.state_id
      JOIN crime_categories c ON r.category_id = c.category_id
      JOIN severity_levels sv ON c.severity_id = sv.severity_id
      ORDER BY r.record_id ASC
    `);
    res.json({ records });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});