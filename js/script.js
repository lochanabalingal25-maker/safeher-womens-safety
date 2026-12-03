const API_HOST = window.location.protocol === "file:" ? "http://localhost" : `${window.location.protocol}//${window.location.hostname}`;
const API_BASE_URL = `${API_HOST}:5000/api`;
const CURRENT_USER_ID = 101;
let currentCoords = { lat: 17.6599, lng: 75.9064 }; // Default: Solapur, Maharashtra

let map;
let userMarker;
let gpsWatchId = null;
let redZoneLayers = [];

const fallbackStates = [
  { state_id: 1, state_name: "Maharashtra", zone: "West", cctv_density_per_sqkm: 22.5, avg_police_response_time_mins: 9, total_cases: 695, identified_high_risk_hotspots: 14 },
  { state_id: 2, state_name: "Delhi NCT", zone: "North", cctv_density_per_sqkm: 31.0, avg_police_response_time_mins: 8, total_cases: 680, identified_high_risk_hotspots: 26 },
  { state_id: 3, state_name: "Karnataka", zone: "South", cctv_density_per_sqkm: 24.8, avg_police_response_time_mins: 10, total_cases: 350, identified_high_risk_hotspots: 12 },
  { state_id: 4, state_name: "Uttar Pradesh", zone: "North", cctv_density_per_sqkm: 12.4, avg_police_response_time_mins: 15, total_cases: 720, identified_high_risk_hotspots: 31 },
  { state_id: 5, state_name: "Tamil Nadu", zone: "South", cctv_density_per_sqkm: 26.2, avg_police_response_time_mins: 8, total_cases: 290, identified_high_risk_hotspots: 9 },
  { state_id: 6, state_name: "West Bengal", zone: "East", cctv_density_per_sqkm: 15.1, avg_police_response_time_mins: 14, total_cases: 495, identified_high_risk_hotspots: 19 }
];

const fallbackCategories = [
  { category_id: 1, category_name: "Street Harassment & Stalking", severity_name: "High", target_response_sla_mins: 10, emergency_helpline: "1091", precaution_guideline: "Prefer well-lit public routes and share your planned trip with someone you trust." },
  { category_id: 2, category_name: "Unsafe Public Transit / Cab Route", severity_name: "Critical", target_response_sla_mins: 8, emergency_helpline: "112", precaution_guideline: "Verify vehicle registration before boarding, sit behind the driver, and keep GPS tracking active." },
  { category_id: 3, category_name: "Isolated Path / Poor Lighting Zone", severity_name: "High", target_response_sla_mins: 10, emergency_helpline: "181", precaution_guideline: "Move toward a staffed, well-lit public place and contact someone you trust." },
  { category_id: 4, category_name: "Cyber Stalking & Location Tracking", severity_name: "Moderate", target_response_sla_mins: 15, emergency_helpline: "1930", precaution_guideline: "Review app location permissions, secure accounts, and report to the 1930 Cyber Helpline." }
];

const fallbackDangerZones = [
  { zone_name: "Kegaon Highway (NH-65 Stretch)", latitude: 17.7185, longitude: 75.8472, radius_meters: 700, risk_score: 29, risk_reason: "Quiet highway stretch at night • Low street lighting", source_type: "DEMO_SAMPLE_ZONE" },
  { zone_name: "Solapur Railway Station Outer Underpass", latitude: 17.6655, longitude: 75.8952, radius_meters: 500, risk_score: 32, risk_reason: "High late-night transit footfall & low CCTV coverage", source_type: "DEMO_SAMPLE_ZONE" },
  { zone_name: "Old Pune-Solapur Highway Bypass Junction", latitude: 17.6812, longitude: 75.8824, radius_meters: 650, risk_score: 36, risk_reason: "Poor street lighting & delayed patrol SLA", source_type: "DEMO_SAMPLE_ZONE" },
  { zone_name: "Akkalkot Road Industrial Stretch", latitude: 17.6510, longitude: 75.9325, radius_meters: 550, risk_score: 41, risk_reason: "Isolated evening route • Low commercial activity", source_type: "DEMO_SAMPLE_ZONE" },
  { zone_name: "Hotgi Road Outer Ring Stretch", latitude: 17.6385, longitude: 75.9180, radius_meters: 480, risk_score: 52, risk_reason: "Moderate evening traffic • Keep GPS tracking active", source_type: "DEMO_SAMPLE_ZONE" }
];

const fallbackDbRows = [
  { record_id: 1, state_name: "Maharashtra", zone: "West", year_id: 2025, category_name: "Street Harassment & Stalking", severity_name: "High", reported_cases: 410, avg_police_response_time_mins: 9, cctv_density_per_sqkm: "22.50", identified_high_risk_hotspots: 14 },
  { record_id: 2, state_name: "Maharashtra", zone: "West", year_id: 2025, category_name: "Unsafe Public Transit / Cab Route", severity_name: "Critical", reported_cases: 285, avg_police_response_time_mins: 8, cctv_density_per_sqkm: "22.50", identified_high_risk_hotspots: 11 },
  { record_id: 3, state_name: "Delhi NCT", zone: "North", year_id: 2025, category_name: "Street Harassment & Stalking", severity_name: "High", reported_cases: 680, avg_police_response_time_mins: 8, cctv_density_per_sqkm: "31.00", identified_high_risk_hotspots: 26 },
  { record_id: 4, state_name: "Karnataka", zone: "South", year_id: 2025, category_name: "Street Harassment & Stalking", severity_name: "High", reported_cases: 350, avg_police_response_time_mins: 10, cctv_density_per_sqkm: "24.80", identified_high_risk_hotspots: 12 },
  { record_id: 5, state_name: "Uttar Pradesh", zone: "North", year_id: 2025, category_name: "Street Harassment & Stalking", severity_name: "High", reported_cases: 720, avg_police_response_time_mins: 15, cctv_density_per_sqkm: "12.40", identified_high_risk_hotspots: 31 },
  { record_id: 6, state_name: "Tamil Nadu", zone: "South", year_id: 2025, category_name: "Street Harassment & Stalking", severity_name: "High", reported_cases: 290, avg_police_response_time_mins: 8, cctv_density_per_sqkm: "26.20", identified_high_risk_hotspots: 9 },
  { record_id: 7, state_name: "West Bengal", zone: "East", year_id: 2025, category_name: "Street Harassment & Stalking", severity_name: "High", reported_cases: 495, avg_police_response_time_mins: 14, cctv_density_per_sqkm: "15.10", identified_high_risk_hotspots: 19 }
];

let fallbackContacts = JSON.parse(localStorage.getItem("safeher_contacts") || "[]");
let checkInTimer = null;
let checkInDeadline = null;

document.addEventListener("DOMContentLoaded", async () => {
  if (document.getElementById("safeher-map")) {
    initLiveMap();
    detectLiveLocation();
  }
  if (document.getElementById("state-select")) {
    await loadFilters();
    await updateSafetyScore();
  }
  if (document.getElementById("guardian-list")) {
    await loadContacts();
  }
  if (document.getElementById("zone-bars")) {
    await renderEDADVChart();
  }
  if (document.getElementById("db-records-tbody")) {
    await renderDatabaseTable();
  }
});

// 1. Live Map & Danger Zones
function initLiveMap() {
  const mapContainer = document.getElementById("safeher-map");
  if (!mapContainer || typeof L === "undefined") return;

  map = L.map("safeher-map").setView([currentCoords.lat, currentCoords.lng], 12);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors | SafeHer"
  }).addTo(map);

  userMarker = L.circleMarker([currentCoords.lat, currentCoords.lng], {
    radius: 10, fillColor: "#2563eb", color: "#ffffff", weight: 3, fillOpacity: 1
  }).addTo(map).bindPopup("<strong>📍 Your Live Location</strong><br/>SafeHer GPS Tracking Active").openPopup();

  renderRedAlertZones();
  setTimeout(() => map.invalidateSize(), 300);
}

async function renderRedAlertZones() {
  if (!map) return;
  redZoneLayers.forEach((layer) => map.removeLayer(layer));
  redZoneLayers = [];

  let zones = fallbackDangerZones;
  try {
    const res = await fetch(`${API_BASE_URL}/danger-zones`);
    if (res.ok) zones = await res.json();
  } catch (e) {}

  zones.forEach((zone) => {
    const score = Number(zone.risk_score);
    const isRed = score < 45;
    const circle = L.circle([Number(zone.latitude), Number(zone.longitude)], {
      color: isRed ? "#dc2626" : "#d97706",
      fillColor: isRed ? "#ef4444" : "#f59e0b",
      fillOpacity: isRed ? 0.38 : 0.22,
      weight: 2,
      radius: Number(zone.radius_meters) || 550
    }).addTo(map);

    circle.bindPopup(`
      <div style="min-width:210px">
        <strong style="color:${isRed ? "#dc2626" : "#b45309"}">${isRed ? "🚨 RED ALERT" : "⚠️ MODERATE"}: ${zone.zone_name}</strong><br/>
        <span>Safety Score: <strong>${score}/100</strong></span><br/>
        <small>${zone.risk_reason}</small>
      </div>
    `);
    redZoneLayers.push(circle);
  });
}

function centerMapOnUser() {
  if (!map) return;
  map.setView([currentCoords.lat, currentCoords.lng], 13);
  if (userMarker) userMarker.openPopup();
}

function dropSOSPinOnMap(sosId, lat, lng) {
  if (!map) return;
  L.circleMarker([lat, lng], {
    radius: 13, fillColor: "#dc2626", color: "#fef08a", weight: 4, fillOpacity: 0.95
  }).addTo(map).bindPopup(`<strong>🚨 SOS EVENT #${sosId}</strong><br/>Emergency pin recorded.`).openPopup();
  map.setView([lat, lng], 14);
}

// 2. GPS Detection
function detectLiveLocation() {
  const statusTitle = document.getElementById("gps-status-title");
  const coordText = document.getElementById("gps-coordinates");
  const sosLatLng = document.getElementById("sos-lat-lng");

  if (!navigator.geolocation) {
    if (statusTitle) statusTitle.textContent = "GPS unavailable — using demo location";
    return;
  }
  if (statusTitle) statusTitle.textContent = "Acquiring GPS Signal...";

  gpsWatchId = navigator.geolocation.watchPosition(
    (pos) => {
      currentCoords.lat = Number(pos.coords.latitude.toFixed(5));
      currentCoords.lng = Number(pos.coords.longitude.toFixed(5));
      if (statusTitle) statusTitle.textContent = "Live GPS Locked";
      if (coordText) coordText.textContent = `${currentCoords.lat}° N, ${currentCoords.lng}° E`;
      if (sosLatLng) sosLatLng.textContent = `${currentCoords.lat}° N, ${currentCoords.lng}° E`;
      if (map && userMarker) {
        userMarker.setLatLng([currentCoords.lat, currentCoords.lng]);
        map.setView([currentCoords.lat, currentCoords.lng], 12);
      }
    },
    () => {
      if (statusTitle) statusTitle.textContent = "GPS unavailable — using demo location";
      if (coordText) coordText.textContent = `${currentCoords.lat}° N, ${currentCoords.lng}° E`;
      if (sosLatLng) sosLatLng.textContent = `${currentCoords.lat}° N, ${currentCoords.lng}° E`;
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

// 3. Safety Score Predictor
async function loadFilters() {
  let states = fallbackStates;
  let categories = fallbackCategories;
  try {
    const res = await fetch(`${API_BASE_URL}/filters`);
    if (res.ok) {
      const data = await res.json();
      states = data.states;
      categories = data.categories;
    }
  } catch (e) {}

  const stateSelect = document.getElementById("state-select");
  const catSelect = document.getElementById("category-select");
  if (!stateSelect || !catSelect) return;

  stateSelect.innerHTML = states.map((s) => `<option value="${s.state_id}">${s.state_name} (${s.zone} Zone)</option>`).join("");
  catSelect.innerHTML = categories.map((c) => `<option value="${c.category_id}">${c.category_name} [${c.severity_name}]</option>`).join("");
}

async function updateSafetyScore() {
  const stateEl = document.getElementById("state-select");
  const catEl = document.getElementById("category-select");
  if (!stateEl || !catEl) return;

  const stateId = Number(stateEl.value) || 1;
  const catId = Number(catEl.value) || 1;
  const timeOfDay = document.getElementById("time-select").value;

  let data;
  try {
    const res = await fetch(`${API_BASE_URL}/safety-score?state_id=${stateId}&category_id=${catId}&time_of_day=${timeOfDay}`);
    if (res.ok) data = await res.json();
  } catch (e) {}

  if (!data) {
    const st = fallbackStates.find((s) => s.state_id === stateId) || fallbackStates[0];
    const ct = fallbackCategories.find((c) => c.category_id === catId) || fallbackCategories[0];
    let score = 55 + st.cctv_density_per_sqkm * 0.9 - st.avg_police_response_time_mins * 1.4 - st.identified_high_risk_hotspots * 0.35;
    if (timeOfDay === "evening") score -= 7;
    if (timeOfDay === "night") score -= 16;
    score = Math.max(18, Math.min(95, Math.round(score)));
    data = { ...st, ...ct, safety_score: score };
  }

  document.getElementById("selected-area-title").textContent = `${data.state_name} — ${data.category_name}`;
  document.getElementById("safety-score-value").textContent = data.safety_score;
  document.getElementById("metric-cctv").textContent = `${data.cctv_density_per_sqkm} / sqkm`;
  document.getElementById("metric-response").textContent = `${data.avg_police_response_time_mins} mins`;
  document.getElementById("metric-sla").textContent = `${data.target_response_sla_mins || 10} mins`;
  document.getElementById("metric-helpline").textContent = data.emergency_helpline || "112";
  document.getElementById("precaution-text").textContent = data.precaution_guideline;

  const badge = document.getElementById("risk-badge");
  const circle = document.getElementById("score-circle");
  if (data.safety_score >= 70) {
    badge.textContent = "SAFE ZONE";
    badge.className = "risk-badge safe";
    circle.style.borderColor = "#16a34a";
  } else if (data.safety_score >= 45) {
    badge.textContent = "MODERATE RISK";
    badge.className = "risk-badge moderate";
    circle.style.borderColor = "#d97706";
  } else {
    badge.textContent = "UNSAFE / HIGH RISK";
    badge.className = "risk-badge unsafe";
    circle.style.borderColor = "#dc2626";
    showUnsafeAreaBanner(data.state_name, data.safety_score);
  }
}

function showUnsafeAreaBanner(areaName, score) {
  const banner = document.getElementById("unsafe-banner");
  if (!banner) return;
  document.getElementById("unsafe-banner-text").innerHTML =
    `<strong>HIGH-RISK ZONE ALERT (${areaName}):</strong> Safety score <strong>${score}/100</strong>. Stay on well-lit routes or trigger SOS.`;
  banner.classList.remove("hidden");
}

function dismissBanner() {
  const banner = document.getElementById("unsafe-banner");
  if (banner) banner.classList.add("hidden");
}

function simulateUnsafeArea() {
  document.getElementById("state-select").value = "4";
  document.getElementById("time-select").value = "night";
  updateSafetyScore();
  if (map) map.setView([17.7185, 75.8472], 14);
  showUnsafeAreaBanner("Kegaon Highway (NH-65 Stretch)", 29);
  showToast("Simulated entering high-risk zone.");
}

// 4. SOS & Trusted Contacts
async function triggerSOS() {
  const stateEl = document.getElementById("state-select");
  const stateId = stateEl ? Number(stateEl.value) || 1 : 1;
  let sosId = `LOCAL-${Date.now()}`;
  let savedToDatabase = false;

  try {
    const res = await fetch(`${API_BASE_URL}/sos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: CURRENT_USER_ID, state_id: stateId, latitude: currentCoords.lat, longitude: currentCoords.lng })
    });
    if (res.ok) {
      const data = await res.json();
      sosId = data.sos_id;
      savedToDatabase = true;
    }
  } catch (e) {}

  const mapsLink = `https://www.google.com/maps?q=${currentCoords.lat},${currentCoords.lng}`;
  const contacts = await getTrustedContacts();
  const parentNames = contacts.map((p) => `${escapeHTML(p.contact_name)} (${escapeHTML(p.phone_number)})`).join(", ");
  const logBox = document.getElementById("sos-log-output");
  if (logBox) {
    logBox.classList.remove("hidden");
    logBox.innerHTML = `<strong>🚨 SOS EVENT #${escapeHTML(String(sosId))} (${new Date().toLocaleTimeString()})</strong><br/>` +
      `• <strong>Location:</strong> <a href="${mapsLink}" target="_blank" rel="noopener">Open Google Maps Pin</a><br/>` +
      `• <strong>Database:</strong> ${savedToDatabase ? "Saved in MySQL (sos_alerts)" : "Logged locally (start server.js for MySQL)"}<br/>` +
      `• <strong>Trusted contacts:</strong> ${parentNames || "None saved yet"}<br/>` +
      `<button class="btn-primary" style="margin-top:8px;" type="button" onclick="sendDirectParentMessage()">Open Location SMS</button>`;
  }
  dropSOSPinOnMap(sosId, currentCoords.lat, currentCoords.lng);
  showToast(savedToDatabase ? "SOS logged to MySQL!" : "SOS triggered locally.");
}

async function getTrustedContacts() {
  try {
    const res = await fetch(`${API_BASE_URL}/contacts/${CURRENT_USER_ID}`);
    if (res.ok) {
      const contacts = await res.json();
      localStorage.setItem("safeher_contacts", JSON.stringify(contacts));
      fallbackContacts = contacts;
      return contacts;
    }
  } catch (e) {}
  return fallbackContacts;
}

async function loadContacts() {
  const list = document.getElementById("guardian-list");
  if (!list) return;
  const contacts = await getTrustedContacts();
  list.innerHTML = "";
  if (!contacts.length) {
    list.innerHTML = '<li style="color:#64748b;padding:10px;">No trusted contacts added yet.</li>';
    return;
  }
  contacts.forEach((c) => {
    const li = document.createElement("li");
    li.className = "guardian-item";
    li.dataset.phone = c.phone_number;
    li.innerHTML = `<div><strong>${escapeHTML(c.contact_name)}</strong> <small>(${escapeHTML(c.relation)})</small><br/><span>${escapeHTML(c.phone_number)}</span></div>`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Remove";
    btn.onclick = () => removeContact(c.contact_id);
    li.appendChild(btn);
    list.appendChild(li);
  });
}

const guardianForm = document.getElementById("guardian-form");
if (guardianForm) {
  guardianForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const contact_name = document.getElementById("parent-name").value.trim();
    const phone_number = document.getElementById("parent-phone").value.trim();
    const relation = document.getElementById("parent-relation").value;
    if (!contact_name || !/^\+?[0-9\s()-]{7,20}$/.test(phone_number)) {
      showToast("Enter a valid name and phone number.");
      return;
    }
    let saved = false;
    try {
      const res = await fetch(`${API_BASE_URL}/contacts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: CURRENT_USER_ID, contact_name, relation, phone_number })
      });
      saved = res.ok;
    } catch (err) {}
    if (!saved) {
      fallbackContacts.push({ contact_id: Date.now(), contact_name, relation, phone_number });
      localStorage.setItem("safeher_contacts", JSON.stringify(fallbackContacts));
    }
    e.target.reset();
    await loadContacts();
    showToast(saved ? `${contact_name} saved in MySQL.` : `${contact_name} saved locally.`);
  });
}

async function removeContact(contactId) {
  let removed = false;
  try {
    const res = await fetch(`${API_BASE_URL}/contacts/${contactId}`, { method: "DELETE" });
    removed = res.ok;
  } catch (e) {}
  if (!removed) {
    fallbackContacts = fallbackContacts.filter((c) => String(c.contact_id) !== String(contactId));
    localStorage.setItem("safeher_contacts", JSON.stringify(fallbackContacts));
  }
  await loadContacts();
  showToast("Contact removed.");
}

function sendDirectParentMessage() {
  const firstContact = document.querySelector(".guardian-item");
  if (!firstContact) {
    showToast("Add a trusted contact first.");
    return;
  }
  const phone = (firstContact.dataset.phone || "").replace(/\s+/g, "");
  const msg = `${document.getElementById("custom-parent-msg").value.trim()} https://www.google.com/maps?q=${currentCoords.lat},${currentCoords.lng}`;
  window.location.href = `sms:${phone}?body=${encodeURIComponent(msg)}`;
}

// 5. Personal Safety Toolkit (Share & Check-in Timer)
function shareCurrentLocation() {
  const link = `https://www.google.com/maps?q=${currentCoords.lat},${currentCoords.lng}`;
  const status = document.getElementById("share-status");
  if (navigator.share) {
    navigator.share({ title: "My SafeHer location", text: "Track my current location:", url: link })
      .then(() => { status.textContent = "Share sheet opened."; })
      .catch(() => { status.textContent = "Sharing cancelled."; });
  } else if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(link).then(() => {
      status.textContent = "Google Maps location link copied to clipboard!";
    });
  } else {
    status.innerHTML = `<a href="${link}" target="_blank" rel="noopener">Open your map location</a>`;
  }
}

function startCheckIn() {
  cancelCheckIn();
  const minutes = Number(document.getElementById("checkin-minutes").value) || 10;
  checkInDeadline = Date.now() + minutes * 60 * 1000;
  document.getElementById("cancel-checkin").disabled = false;
  checkInTimer = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((checkInDeadline - Date.now()) / 1000));
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    document.getElementById("checkin-status").textContent = `Check-in countdown: ${mins}:${String(secs).padStart(2, "0")}`;
    if (remaining <= 0) {
      cancelCheckIn(false);
      document.getElementById("checkin-status").textContent = "Time to check in with your trusted contact!";
      showToast("Safety Check-In Reminder: Please message your trusted contact.");
    }
  }, 1000);
}

function cancelCheckIn(resetText = true) {
  if (checkInTimer) clearInterval(checkInTimer);
  checkInTimer = null;
  const cancelBtn = document.getElementById("cancel-checkin");
  if (cancelBtn) cancelBtn.disabled = true;
  if (resetText && document.getElementById("checkin-status")) {
    document.getElementById("checkin-status").textContent = "No reminder is running.";
  }
}

// 6. EDADV Zone Chart (analysis.html) & Database Records Table (database.html)
async function renderEDADVChart() {
  const container = document.getElementById("zone-bars");
  if (!container) return;
  let zones = fallbackStates;
  try {
    const res = await fetch(`${API_BASE_URL}/analytics/zones`);
    if (res.ok) zones = await res.json();
  } catch (e) {}

  container.innerHTML = zones.map((item) => {
    const cctv = Number(item.cctv_density || item.cctv_density_per_sqkm);
    const resp = Number(item.avg_response_mins || item.avg_police_response_time_mins);
    const score = Math.min(95, Math.round(55 + cctv * 0.9 - resp * 1.4));
    const color = score >= 70 ? "#16a34a" : score >= 50 ? "#d97706" : "#dc2626";
    return `
      <div class="bar-row">
        <label>
          <span>${item.state_name} (${item.zone})</span>
          <span>Score: ${score}/100 | Cases: ${item.total_cases} | CCTV: ${cctv}/sqkm</span>
        </label>
        <div class="bar-track"><div class="bar-fill" style="width:${score}%;background:${color};"></div></div>
      </div>`;
  }).join("");
}

async function renderDatabaseTable() {
  const tbody = document.getElementById("db-records-tbody");
  const badge = document.getElementById("db-connection-badge");
  if (!tbody) return;

  let rows = fallbackDbRows;
  let connected = false;
  try {
    const res = await fetch(`${API_BASE_URL}/db-overview`);
    if (res.ok) {
      const data = await res.json();
      if (data.records && data.records.length) {
        rows = data.records;
        connected = true;
      }
    }
  } catch (e) {}

  if (badge) {
    badge.textContent = connected ? "Live MySQL Connected (safeher_db)" : "Sample Dataset Preview (Offline Mode)";
  }

  tbody.innerHTML = rows.map((r) => `
    <tr>
      <td>${r.record_id}</td>
      <td><strong>${escapeHTML(r.state_name)}</strong></td>
      <td>${escapeHTML(r.zone)}</td>
      <td>${r.year_id}</td>
      <td>${escapeHTML(r.category_name)}</td>
      <td>${escapeHTML(r.severity_name)}</td>
      <td>${r.reported_cases}</td>
      <td>${r.avg_police_response_time_mins}</td>
      <td>${r.cctv_density_per_sqkm}</td>
      <td>${r.identified_high_risk_hotspots}</td>
    </tr>
  `).join("");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 4000);
}