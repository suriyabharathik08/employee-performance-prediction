const EDU_BONUS = { Diploma: 0.0, Bachelor: 2.0, Master: 4.0, PhD: 5.0 };
const DEPARTMENTS = ["Engineering", "Sales", "Marketing", "HR", "Finance", "Operations"];
const EDU_LEVELS = ["Diploma", "Bachelor", "Master", "PhD"];

const RATING_COLORS = {
  High: "#22c55e",
  Medium: "#f59e0b",
  Low: "#ef4444",
};

const PRESETS = {
  high: {
    department: "Engineering",
    education_level: "Master",
    age: 34,
    experience_years: 11,
    projects_completed: 18,
    training_hours: 90,
    attendance_pct: 98.0,
    overtime_hours: 8,
    job_satisfaction: 5,
    work_life_balance: 5,
  },
  medium: {
    department: "Marketing",
    education_level: "Bachelor",
    age: 29,
    experience_years: 5,
    projects_completed: 9,
    training_hours: 40,
    attendance_pct: 88.0,
    overtime_hours: 18,
    job_satisfaction: 3,
    work_life_balance: 3,
  },
  low: {
    department: "Operations",
    education_level: "Diploma",
    age: 24,
    experience_years: 1,
    projects_completed: 3,
    training_hours: 12,
    attendance_pct: 74.0,
    overtime_hours: 36,
    job_satisfaction: 1,
    work_life_balance: 2,
  },
};

const DEFAULTS = {
  department: "Engineering",
  education_level: "Bachelor",
  age: 30,
  experience_years: 6,
  projects_completed: 12,
  training_hours: 48,
  attendance_pct: 94.0,
  overtime_hours: 10,
  job_satisfaction: 4,
  work_life_balance: 4,
};

const SLIDER_IDS = [
  "age",
  "experience_years",
  "projects_completed",
  "training_hours",
  "attendance_pct",
  "overtime_hours",
  "job_satisfaction",
  "work_life_balance",
];

const form = document.getElementById("prediction-form");
const gaugeProgress = document.getElementById("gauge-progress");
const CIRCUMFERENCE = 2 * Math.PI * 50;

let datasetRows = [];
let trendHistory = [];
let feedEvents = [];
let simTimer = null;
let simCounter = 250;

function readInputs() {
  return {
    department: document.getElementById("department").value,
    education_level: document.getElementById("education_level").value,
    age: Number(document.getElementById("age").value),
    experience_years: Number(document.getElementById("experience_years").value),
    projects_completed: Number(document.getElementById("projects_completed").value),
    training_hours: Number(document.getElementById("training_hours").value),
    attendance_pct: Number(document.getElementById("attendance_pct").value),
    overtime_hours: Number(document.getElementById("overtime_hours").value),
    job_satisfaction: Number(document.getElementById("job_satisfaction").value),
    work_life_balance: Number(document.getElementById("work_life_balance").value),
  };
}

function applyValues(values, sourceText = "Manual input — updates instantly", recordEvent = false) {
  Object.entries(values).forEach(([key, val]) => {
    const el = document.getElementById(key);
    if (el) el.value = String(val);
  });
  syncSliderLabels();
  const result = updatePrediction(sourceText);
  if (recordEvent) {
    recordTrendPoint(result.score, result.rating, values);
  }
}

function syncSliderLabels() {
  SLIDER_IDS.forEach((id) => {
    const el = document.getElementById(id);
    const out = document.getElementById(`val-${id}`);
    if (!el || !out) return;
    out.textContent = id === "attendance_pct" ? `${Number(el.value).toFixed(1)}%` : el.value;
  });
}

function erf(x) {
  const sign = x >= 0 ? 1 : -1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return sign * y;
}

function normalCdf(x, mean, std) {
  return 0.5 * (1 + erf((x - mean) / (std * Math.SQRT2)));
}

function estimatePerformance(data) {
  const expPts = data.experience_years * 0.9;
  const projPts = data.projects_completed * 1.4;
  const trainPts = data.training_hours * 0.12;
  const attendPts = (data.attendance_pct - 70.0) * 0.65;
  const satPts = data.job_satisfaction * 3.5;
  const wlbPts = data.work_life_balance * 2.0;
  const eduPts = EDU_BONUS[data.education_level] ?? 0;
  const otPenalty = -Math.max(0, data.overtime_hours - 20) * 0.35;

  const rawScore = 22.0 + expPts + projPts + trainPts + attendPts + satPts + wlbPts + eduPts + otPenalty;
  const score = Math.min(100, Math.max(25, rawScore));

  const std = 5.0;
  const pLow = normalCdf(62, rawScore, std);
  const pHigh = 1 - normalCdf(82, rawScore, std);
  const pMedium = Math.max(0, 1 - pLow - pHigh);

  let rating = "Low";
  if (score >= 82) rating = "High";
  else if (score >= 62) rating = "Medium";

  const drivers = [
    { label: "Projects Completed", value: projPts, max: 35 },
    { label: "Experience", value: expPts, max: 27 },
    { label: "Attendance", value: attendPts, max: 20 },
    { label: "Job Satisfaction", value: satPts, max: 18 },
    { label: "Training Hours", value: trainPts, max: 15 },
    { label: "Work-Life Balance", value: wlbPts, max: 10 },
    { label: "Education Bonus", value: eduPts, max: 5 },
    { label: "Overtime Fatigue", value: otPenalty, max: 9 },
  ];

  return { score, rating, probs: { High: pHigh, Medium: pMedium, Low: pLow }, drivers };
}

function updatePrediction(sourceText = "Manual input — updates instantly") {
  const data = readInputs();
  const result = estimatePerformance(data);

  document.getElementById("active-source").textContent = sourceText;
  document.getElementById("score-value").textContent = result.score.toFixed(1);

  const offset = CIRCUMFERENCE * (1 - result.score / 100);
  gaugeProgress.style.strokeDasharray = String(CIRCUMFERENCE);
  gaugeProgress.style.strokeDashoffset = String(offset);
  gaugeProgress.style.stroke = RATING_COLORS[result.rating];

  const pill = document.getElementById("rating-pill");
  pill.textContent = result.rating;
  pill.className = `rating-pill rating-${result.rating.toLowerCase()}`;

  const titleMap = {
    High: "High Performer",
    Medium: "Solid / Medium Performer",
    Low: "Needs Support (Low)",
  };
  const descMap = {
    High: "Strong delivery, reliable attendance, and healthy engagement metrics indicate high performance.",
    Medium: "Steady output with clear upside from additional training, project ownership, or satisfaction gains.",
    Low: "Key risk signals detected — consider reviewing workload, overtime, attendance, and coaching support.",
  };

  document.getElementById("rating-title").textContent = titleMap[result.rating];
  document.getElementById("rating-description").textContent = descMap[result.rating];

  ["High", "Medium", "Low"].forEach((key) => {
    const pct = (result.probs[key] * 100).toFixed(1);
    const idKey = key.toLowerCase();
    document.getElementById(`prob-${idKey}-text`).textContent = `${pct}%`;
    document.getElementById(`prob-${idKey}-bar`).style.width = `${pct}%`;
  });

  document.getElementById("drivers-list").innerHTML = result.drivers
    .map((d) => {
      const width = Math.min(100, (Math.abs(d.value) / d.max) * 100);
      const isNeg = d.value < 0;
      const sign = d.value > 0 ? "+" : "";
      return `
        <div class="driver-item">
          <span class="driver-name">${d.label}</span>
          <div class="driver-bar-track">
            <div class="driver-bar-fill ${isNeg ? "negative" : ""}" style="width: ${width.toFixed(1)}%"></div>
          </div>
          <span class="driver-pts">${sign}${d.value.toFixed(1)}</span>
        </div>
      `;
    })
    .join("");

  renderScatterChart(data, result);
  return result;
}

function recordTrendPoint(score, rating, data, idLabel = null) {
  const time = new Date().toLocaleTimeString([], { hour12: false, minute: "2-digit", second: "2-digit" });
  const label = idLabel ?? `Manual`;
  trendHistory.push({ label, score, rating, time });
  if (trendHistory.length > 20) trendHistory.shift();

  feedEvents.unshift({ label, dept: data.department, projects: data.projects_completed, att: data.attendance_pct, score, rating, time });
  if (feedEvents.length > 16) feedEvents.pop();

  document.getElementById("stream-count").innerHTML = `Events: <strong>${trendHistory.length}</strong>`;
  renderTrendChart();
  renderFeed();
}

function renderFeed() {
  const container = document.getElementById("live-feed");
  if (!feedEvents.length) {
    container.innerHTML = `<p class="feed-empty">No simulated predictions yet. Adjust sliders or click <strong>Start Live Stream</strong> / <strong>Simulate 1 Employee</strong>.</p>`;
    return;
  }
  container.innerHTML = feedEvents
    .map((ev) => {
      const cls = `rating-${ev.rating.toLowerCase()}`;
      return `
        <div class="feed-item">
          <div>
            <div><strong>${ev.label}</strong> · ${ev.dept}</div>
            <div class="feed-meta">${ev.projects} projects · ${ev.att.toFixed(1)}% att · ${ev.time}</div>
          </div>
          <div style="text-align:right">
            <div><strong>${ev.score.toFixed(1)}</strong></div>
            <span class="mini-badge ${cls}">${ev.rating}</span>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderDonutChart(counts) {
  const svg = document.getElementById("donut-chart");
  const legend = document.getElementById("donut-legend");
  const total = counts.High + counts.Medium + counts.Low || 1;
  const r = 64;
  const cx = 90;
  const cy = 90;
  const circ = 2 * Math.PI * r;

  let offset = 0;
  const segments = ["High", "Medium", "Low"].map((key) => {
    const val = counts[key];
    const frac = val / total;
    const len = frac * circ;
    const seg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${RATING_COLORS[key]}" stroke-width="24" stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" />`;
    offset += len;
    return seg;
  });

  svg.innerHTML = `
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(148,163,184,0.12)" stroke-width="24" />
    ${segments.join("")}
    <text x="${cx}" y="${cy - 4}" text-anchor="middle" fill="#e8eefc" font-size="22" font-weight="800">${total}</text>
    <text x="${cx}" y="${cy + 16}" text-anchor="middle" fill="#9aa9c7" font-size="11">Employees</text>
  `;

  legend.innerHTML = ["High", "Medium", "Low"]
    .map((key) => {
      const pct = ((counts[key] / total) * 100).toFixed(1);
      return `
        <div class="legend-row">
          <span class="legend-label"><span class="legend-swatch" style="background:${RATING_COLORS[key]}"></span>${key}</span>
          <strong>${counts[key]} (${pct}%)</strong>
        </div>
      `;
    })
    .join("");
}

function renderDeptChart(rows) {
  const container = document.getElementById("dept-chart");
  const groups = {};
  DEPARTMENTS.forEach((d) => (groups[d] = { sum: 0, count: 0 }));
  rows.forEach((r) => {
    if (groups[r.department]) {
      groups[r.department].sum += Number(r.performance_score);
      groups[r.department].count += 1;
    }
  });

  const ranked = DEPARTMENTS.map((d) => ({
    dept: d,
    avg: groups[d].count ? groups[d].sum / groups[d].count : 0,
  })).sort((a, b) => b.avg - a.avg);

  container.innerHTML = ranked
    .map(
      (item) => `
      <div class="dept-row">
        <span class="dept-name">${item.dept}</span>
        <div class="dept-track">
          <div class="dept-fill" style="width:${Math.min(100, item.avg).toFixed(1)}%"></div>
        </div>
        <span class="dept-score">${item.avg.toFixed(1)}</span>
      </div>
    `
    )
    .join("");
}

function renderScatterChart(currentData, currentResult) {
  const svg = document.getElementById("scatter-chart");
  const w = 460;
  const h = 220;
  const pad = { l: 38, r: 16, t: 16, b: 30 };
  const plotW = w - pad.l - pad.r;
  const plotH = h - pad.t - pad.b;

  const mapX = (proj) => pad.l + (Math.min(25, Math.max(0, proj)) / 25) * plotW;
  const mapY = (score) => pad.t + plotH - ((Math.min(100, Math.max(25, score)) - 25) / 75) * plotH;

  const gridLines = [25, 50, 75, 100]
    .map((val) => {
      const y = mapY(val);
      return `<line x1="${pad.l}" y1="${y}" x2="${w - pad.r}" y2="${y}" stroke="rgba(148,163,184,0.14)" stroke-dasharray="3 3" />
              <text x="${pad.l - 6}" y="${y + 4}" text-anchor="end" fill="#9aa9c7" font-size="10">${val}</text>`;
    })
    .join("");

  const xLabels = [0, 5, 10, 15, 20, 25]
    .map((val) => `<text x="${mapX(val)}" y="${h - 10}" text-anchor="middle" fill="#9aa9c7" font-size="10">${val}</text>`)
    .join("");

  const dots = datasetRows
    .slice(0, 120)
    .map((r) => {
      const cx = mapX(Number(r.projects_completed));
      const cy = mapY(Number(r.performance_score));
      const color = RATING_COLORS[r.performance_rating] ?? "#60a5fa";
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.4" fill="${color}" opacity="0.6" />`;
    })
    .join("");

  const curX = mapX(currentData.projects_completed);
  const curY = mapY(currentResult.score);
  const curColor = RATING_COLORS[currentResult.rating];

  svg.innerHTML = `
    ${gridLines}
    ${xLabels}
    <text x="${pad.l + plotW / 2}" y="${h - 1}" text-anchor="middle" fill="#9aa9c7" font-size="9">Projects Completed</text>
    ${dots}
    <circle cx="${curX.toFixed(1)}" cy="${curY.toFixed(1)}" r="10" fill="${curColor}" opacity="0.26" />
    <circle cx="${curX.toFixed(1)}" cy="${curY.toFixed(1)}" r="5.5" fill="${curColor}" stroke="#fff" stroke-width="2" />
  `;
}

function renderTrendChart() {
  const svg = document.getElementById("trend-chart");
  const w = 460;
  const h = 220;
  const pad = { l: 38, r: 16, t: 18, b: 28 };
  const plotW = w - pad.l - pad.r;
  const plotH = h - pad.t - pad.b;

  const mapY = (score) => pad.t + plotH - ((Math.min(100, Math.max(25, score)) - 25) / 75) * plotH;

  const grid = [40, 62, 82, 100]
    .map((val) => {
      const y = mapY(val);
      const col = val === 82 ? "rgba(34,197,94,0.3)" : val === 62 ? "rgba(245,158,11,0.3)" : "rgba(148,163,184,0.14)";
      return `<line x1="${pad.l}" y1="${y}" x2="${w - pad.r}" y2="${y}" stroke="${col}" stroke-dasharray="4 3" />
              <text x="${pad.l - 6}" y="${y + 4}" text-anchor="end" fill="#9aa9c7" font-size="10">${val}</text>`;
    })
    .join("");

  if (trendHistory.length === 0) {
    svg.innerHTML = `${grid}<text x="${w / 2}" y="${h / 2}" text-anchor="middle" fill="#9aa9c7" font-size="12">Waiting for live predictions...</text>`;
    return;
  }

  const pts = trendHistory.map((p, i) => {
    const x =
      trendHistory.length === 1
        ? pad.l + plotW / 2
        : pad.l + (i / (trendHistory.length - 1)) * plotW;
    const y = mapY(p.score);
    return { x, y, ...p };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${pad.t + plotH} L${pts[0].x.toFixed(1)},${pad.t + plotH} Z`;

  const circles = pts
    .map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="${RATING_COLORS[p.rating]}" stroke="#0b1020" stroke-width="1.5" />`)
    .join("");

  svg.innerHTML = `
    <defs>
      <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#60a5fa" stop-opacity="0.35" />
        <stop offset="100%" stop-color="#60a5fa" stop-opacity="0.0" />
      </linearGradient>
    </defs>
    ${grid}
    ${pts.length > 1 ? `<path d="${areaPath}" fill="url(#trendGrad)" />` : ""}
    ${pts.length > 1 ? `<path d="${linePath}" fill="none" stroke="#60a5fa" stroke-width="2.5" stroke-linejoin="round" />` : ""}
    ${circles}
    <text x="${pad.l + plotW / 2}" y="${h - 8}" text-anchor="middle" fill="#9aa9c7" font-size="10">Green line = High (82+) · Amber line = Medium (62+)</text>
  `;
}

function getRatingCounts(rows) {
  const counts = { High: 0, Medium: 0, Low: 0 };
  rows.forEach((r) => {
    if (counts[r.performance_rating] !== undefined) counts[r.performance_rating] += 1;
  });
  return counts;
}

function updateDatasetVisuals() {
  const counts = getRatingCounts(datasetRows);
  document.getElementById("dataset-stats").innerHTML = `
    <span class="stat-chip">Total <strong>${datasetRows.length}</strong></span>
    <span class="stat-chip">High <strong>${counts.High}</strong></span>
    <span class="stat-chip">Medium <strong>${counts.Medium}</strong></span>
    <span class="stat-chip">Low <strong>${counts.Low}</strong></span>
  `;
  renderDonutChart(counts);
  renderDeptChart(datasetRows);
  renderScatterChart(readInputs(), estimatePerformance(readInputs()));
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function simulateEmployee() {
  simCounter += 1;
  const empId = `LIVE${String(simCounter).padStart(4, "0")}`;
  const age = randInt(22, 56);
  const sample = {
    department: DEPARTMENTS[randInt(0, DEPARTMENTS.length - 1)],
    education_level: EDU_LEVELS[randInt(0, EDU_LEVELS.length - 1)],
    age,
    experience_years: randInt(0, Math.min(28, Math.max(0, age - 21))),
    projects_completed: randInt(1, 22),
    training_hours: randInt(8, 115),
    attendance_pct: Math.round((70 + Math.random() * 30) * 2) / 2,
    overtime_hours: randInt(0, 42),
    job_satisfaction: randInt(1, 5),
    work_life_balance: randInt(1, 5),
  };

  Object.entries(sample).forEach(([key, val]) => {
    const el = document.getElementById(key);
    if (el) el.value = String(val);
  });
  syncSliderLabels();
  const result = updatePrediction(`Real-time stream: ${empId} (${sample.department})`);

  datasetRows.push({
    employee_id: empId,
    ...sample,
    performance_score: result.score.toFixed(1),
    performance_rating: result.rating,
  });

  recordTrendPoint(result.score, result.rating, sample, empId);
  updateDatasetVisuals();
}

function toggleSimulation() {
  const btn = document.getElementById("sim-toggle-btn");
  const dot = document.getElementById("live-dot");
  const label = document.getElementById("sim-toggle-label");

  if (simTimer) {
    clearInterval(simTimer);
    simTimer = null;
    btn.classList.remove("running");
    dot.classList.remove("pulsing");
    label.textContent = "Start Live Stream";
    return;
  }

  simulateEmployee();
  simTimer = setInterval(simulateEmployee, 1800);
  btn.classList.add("running");
  dot.classList.add("pulsing");
  label.textContent = "Stop Live Stream";
}

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const cols = line.split(",");
    const row = {};
    headers.forEach((h, i) => (row[h] = cols[i]));
    return row;
  });
}

async function loadDatasetSnapshot() {
  const tbody = document.getElementById("sample-tbody");
  try {
    const res = await fetch("./data/employee_performance.csv");
    if (!res.ok) throw new Error("Unable to fetch CSV");
    datasetRows = parseCsv(await res.text());
    updateDatasetVisuals();

    // Seed initial trend with first 6 records so chart looks alive immediately
    datasetRows.slice(0, 6).forEach((r) => {
      trendHistory.push({
        label: r.employee_id,
        score: Number(r.performance_score),
        rating: r.performance_rating,
        time: "CSV",
      });
    });
    document.getElementById("stream-count").innerHTML = `Events: <strong>${trendHistory.length}</strong>`;
    renderTrendChart();

    tbody.innerHTML = datasetRows
      .slice(0, 12)
      .map((r) => {
        const cls = `rating-${r.performance_rating.toLowerCase()}`;
        return `
          <tr>
            <td>${r.employee_id}</td>
            <td>${r.department}</td>
            <td>${r.experience_years} yrs</td>
            <td>${r.education_level}</td>
            <td>${r.projects_completed}</td>
            <td>${r.training_hours} h</td>
            <td>${r.attendance_pct}%</td>
            <td><strong>${r.performance_score}</strong></td>
            <td><span class="mini-badge ${cls}">${r.performance_rating}</span></td>
          </tr>
        `;
      })
      .join("");
  } catch {
    renderDonutChart({ High: 117, Medium: 110, Low: 23 });
    renderTrendChart();
    document.getElementById("dataset-stats").innerHTML = `<span class="stat-chip">CSV loads over HTTP / GitHub Pages</span>`;
    tbody.innerHTML = `<tr><td colspan="9" style="color: var(--muted);">Open via GitHub Pages or a local server to preview <code>data/employee_performance.csv</code>.</td></tr>`;
  }
}

form.addEventListener("input", () => {
  syncSliderLabels();
  updatePrediction("Manual input — updates instantly");
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = readInputs();
  const result = updatePrediction("Manual prediction recorded");
  recordTrendPoint(result.score, result.rating, data, "MANUAL");
});

document.getElementById("reset-btn").addEventListener("click", () => applyValues(DEFAULTS));
document.getElementById("sim-toggle-btn").addEventListener("click", toggleSimulation);
document.getElementById("sim-once-btn").addEventListener("click", simulateEmployee);
document.getElementById("clear-feed-btn").addEventListener("click", () => {
  feedEvents = [];
  trendHistory = [];
  document.getElementById("stream-count").innerHTML = `Events: <strong>0</strong>`;
  renderFeed();
  renderTrendChart();
});

document.querySelectorAll("[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const preset = PRESETS[btn.dataset.preset];
    if (preset) applyValues(preset, `Preset: ${btn.textContent}`, true);
  });
});

syncSliderLabels();
updatePrediction();
renderTrendChart();
loadDatasetSnapshot();
