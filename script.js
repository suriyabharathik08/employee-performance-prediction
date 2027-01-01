const EDU_BONUS = {
  Diploma: 0.0,
  Bachelor: 2.0,
  Master: 4.0,
  PhD: 5.0,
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

function applyValues(values) {
  Object.entries(values).forEach(([key, val]) => {
    const el = document.getElementById(key);
    if (el) el.value = String(val);
  });
  syncSliderLabels();
  updatePrediction();
}

function syncSliderLabels() {
  SLIDER_IDS.forEach((id) => {
    const el = document.getElementById(id);
    const out = document.getElementById(`val-${id}`);
    if (!el || !out) return;
    out.textContent = id === "attendance_pct" ? `${Number(el.value).toFixed(1)}%` : el.value;
  });
}

// Normal CDF approximation (matches sigma = 5.0 noise model in src/generate_data.py)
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

  // Class probabilities using the same Gaussian noise std (5.0) as src/generate_data.py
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

function updatePrediction() {
  const data = readInputs();
  const result = estimatePerformance(data);

  document.getElementById("score-value").textContent = result.score.toFixed(1);

  const offset = CIRCUMFERENCE * (1 - result.score / 100);
  gaugeProgress.style.strokeDasharray = String(CIRCUMFERENCE);
  gaugeProgress.style.strokeDashoffset = String(offset);

  const colorMap = {
    High: "var(--high)",
    Medium: "var(--medium)",
    Low: "var(--low)",
  };
  gaugeProgress.style.stroke = colorMap[result.rating];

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

  const driversList = document.getElementById("drivers-list");
  driversList.innerHTML = result.drivers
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
}

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const cols = line.split(",");
    const row = {};
    headers.forEach((h, i) => {
      row[h] = cols[i];
    });
    return row;
  });
}

async function loadDatasetSnapshot() {
  const tbody = document.getElementById("sample-tbody");
  const stats = document.getElementById("dataset-stats");
  try {
    const res = await fetch("./data/employee_performance.csv");
    if (!res.ok) throw new Error("Unable to fetch CSV");
    const rows = parseCsv(await res.text());

    const counts = { High: 0, Medium: 0, Low: 0 };
    rows.forEach((r) => {
      if (counts[r.performance_rating] !== undefined) counts[r.performance_rating] += 1;
    });

    stats.innerHTML = `
      <span class="stat-chip">Total <strong>${rows.length}</strong></span>
      <span class="stat-chip">High <strong>${counts.High}</strong></span>
      <span class="stat-chip">Medium <strong>${counts.Medium}</strong></span>
      <span class="stat-chip">Low <strong>${counts.Low}</strong></span>
    `;

    tbody.innerHTML = rows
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
    stats.innerHTML = `<span class="stat-chip">CSV loads when served over HTTP / GitHub Pages</span>`;
    tbody.innerHTML = `<tr><td colspan="9" style="color: var(--muted);">Open via GitHub Pages or a local server to preview <code>data/employee_performance.csv</code>.</td></tr>`;
  }
}

form.addEventListener("input", () => {
  syncSliderLabels();
  updatePrediction();
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  updatePrediction();
});

document.getElementById("reset-btn").addEventListener("click", () => applyValues(DEFAULTS));

document.querySelectorAll("[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const preset = PRESETS[btn.dataset.preset];
    if (preset) applyValues(preset);
  });
});

syncSliderLabels();
updatePrediction();
loadDatasetSnapshot();
