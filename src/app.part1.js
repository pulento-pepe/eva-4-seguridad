"use strict";

/* ============================================================
   TI3062-05 · Sistema de gestión
   Parte 1: estado, cálculos, gráficos y módulos de gestión
   ============================================================ */

const STORAGE_KEY = "ti3062-05:state:v1";
const VIEW_META = {
  panel: { title: "Panel de resumen", eyebrow: "Proyecto integrador · TI3062" },
  plan: { title: "Planificación", eyebrow: "Gestión y planificación" },
  problem: { title: "Problemática y requerimientos", eyebrow: "Análisis del problema" },
  cloud: { title: "Análisis cloud", eyebrow: "Evaluación multicloud" },
  nist: { title: "Controles NIST", eyebrow: "Seguridad y cumplimiento" },
  log: { title: "Bitácora", eyebrow: "Evidencia de implementación" },
  validation: { title: "Validación", eyebrow: "Pruebas y cierre" },
  doc: { title: "Documento y PDF", eyebrow: "Documento técnico" },
  data: { title: "Datos del sistema", eyebrow: "Persistencia y entrega" }
};
const STATUS_TONES = {
  "Completada": "ok", "Aprobada": "ok", "Implementado": "ok", "Cumple": "ok",
  "Corregido": "ok", "Cerrado": "ok", "Mitigado": "ok", "Bajo": "ok",
  "En curso": "warn", "Parcial": "warn", "En evaluación": "warn",
  "Implementada parcialmente": "warn", "Abierto": "warn", "Medio": "warn",
  "Pendiente": "", "Planificada": "", "Bloqueada": "bad", "Fallida": "bad",
  "Alto": "bad", "Desviación": "info", "Falla": "bad",
  "Comportamiento esperado": "info", "Riesgo": "warn"
};
const ROLE_CLASS = { "Administración": "role-admin", "Desarrollo": "role-dev", "Auditoría": "role-audit" };
const PALETTE = {
  navy: "#0b1f3a", teal: "#0f766e", teal2: "#14b8a6", amber: "#d97706",
  red: "#b42318", green: "#157347", blue: "#1d4ed8", grey: "#94a3b8",
  line: "#d8e0ea", surface: "#ffffff"
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = (v) => (typeof structuredClone === "function" ? structuredClone(v) : JSON.parse(JSON.stringify(v)));
const clamp = (n, min, max) => Math.min(max, Math.max(min, Number(n) || 0));
const pct = (n, d) => (d ? Math.round((Number(n) / Number(d)) * 100) : 0);
const byId = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let state;
let charts = {};
let lastSaved = null;
let modalContext = null;

/* ---------- utilidades de formato ---------- */
function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(String(iso).length <= 10 ? String(iso) + "T00:00:00" : iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("es-CL", { day: "2-digit", month: "short", year: "numeric" });
}
function fmtDateTime(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-CL", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function todayISO() { return new Date().toISOString().slice(0, 10); }
function money(value) {
  const s = String(value ?? "");
  const m = s.replace(/\./g, "").replace(",", ".").match(/\d+(\.\d+)?/);
  return m ? Number(m[0]) : 0;
}
function statusTone(status) { return STATUS_TONES[status] ?? ""; }
function badge(text, tone = "", plain = false) {
  const cls = ["badge", tone, plain ? "plain" : ""].filter(Boolean).join(" ");
  return `<span class="${cls}">${esc(text)}</span>`;
}
function roleChip(role) {
  return `<span class="chip ${ROLE_CLASS[role] || ""}">${esc(role || "Sin rol")}</span>`;
}
function progressBar(value, tone = "") {
  return `<div class="progress ${tone}" role="progressbar" aria-valuenow="${clamp(value, 0, 100)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${clamp(value, 0, 100)}%"></span></div>`;
}
function icon(id, size = 18) {
  return `<svg width="${size}" height="${size}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
}
function emptyRow(cols, message = "Sin registros para el filtro seleccionado.") {
  return `<tr><td colspan="${cols}"><div class="table-empty">${esc(message)}</div></td></tr>`;
}
function actionButtons(collection, index, label = "registro") {
  return `<div class="cell-actions">
    <button class="icon-btn" type="button" data-edit="${collection}" data-index="${index}" aria-label="Editar ${esc(label)}" title="Editar">${icon("edit", 15)}</button>
    <button class="icon-btn danger" type="button" data-del="${collection}" data-index="${index}" aria-label="Eliminar ${esc(label)}" title="Eliminar">${icon("trash", 15)}</button>
  </div>`;
}
function listItems(items, iconName = "check") {
  return items.map((t) => `<div class="list-item"><span class="list-icon">${icon(iconName, 15)}</span><div class="list-body"><p>${esc(t)}</p></div></div>`).join("") || `<p class="small muted">Sin registros.</p>`;
}

/* ---------- estado ---------- */
function validateState(value) {
  return Boolean(value && typeof value === "object" && value.meta && Array.isArray(value.tasks) &&
    value.problem && Array.isArray(value.requirements) && Array.isArray(value.nist) &&
    Array.isArray(value.tests) && Array.isArray(value.residualRisks));
}

function normalizeState(value) {
  const defaults = {
    milestones: [], tasks: [], requirements: [], cloud: { criteria: [], alternatives: [], justification: "" },
    nist: [], layers: [], logbook: [], tests: [], findings: [], cia: [], residualRisks: [],
    governance: [], improvements: [], evidences: [], acceptance: [], implementation: { securityGroups: [], hardening: [], availability: [], backups: [] }
  };
  Object.keys(defaults).forEach((key) => {
    if (value[key] === undefined || value[key] === null) value[key] = clone(defaults[key]);
  });
  if (!value.cloud.alternatives) value.cloud.alternatives = [];
  if (!Array.isArray(value.cloud.criteria)) value.cloud.criteria = [];
  if (!value.implementation) value.implementation = clone(defaults.implementation);
  if (!value.meta.generatedAt) value.meta.generatedAt = new Date().toISOString();
  return value;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (validateState(parsed)) return normalizeState(parsed);
    }
  } catch (err) {
    console.warn("No se pudo leer el estado local:", err);
  }
  return normalizeState(clone(window.__SEED__));
}

function saveState(silent = false) {
  state.meta.generatedAt = new Date().toISOString();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    lastSaved = new Date();
    if (!silent) toast("Cambios guardados en el navegador.");
  } catch (err) {
    console.error(err);
    toast("No se pudo guardar: almacenamiento lleno o bloqueado.", "error");
  }
  updateStorageInfo();
}

/* ---------- cálculos ---------- */
function calc() {
  const tasks = state.tasks || [];
  const totalTasks = tasks.length;
  const progressSum = tasks.reduce((acc, t) => acc + clamp(t.progress, 0, 100), 0);
  const avgProgress = totalTasks ? Math.round(progressSum / totalTasks) : 0;
  const statusCount = { "Completada": 0, "En curso": 0, "Pendiente": 0, "Bloqueada": 0 };
  tasks.forEach((t) => { if (statusCount[t.status] !== undefined) statusCount[t.status] += 1; });

  const controls = state.nist || [];
  const implemented = controls.filter((c) => c.implemented === true).length;
  const byLayer = {};
  controls.forEach((c) => {
    if (!byLayer[c.layer]) byLayer[c.layer] = { total: 0, done: 0 };
    byLayer[c.layer].total += 1;
    if (c.implemented === true) byLayer[c.layer].done += 1;
  });

  const tests = state.tests || [];
  const testPassed = tests.filter((t) => t.result === "Aprobada").length;
  const testFailed = tests.filter((t) => t.result === "Fallida").length;
  const testPending = tests.length - testPassed - testFailed;

  const risks = state.residualRisks || [];
  const highRisks = risks.filter((r) => r.level === "Alto").length;
  const mediumRisks = risks.filter((r) => r.level === "Medio").length;

  const findings = state.findings || [];
  const openFindings = findings.filter((f) => !["Cerrado", "Corregido"].includes(f.status)).length;

  const milestones = state.milestones || [];
  const milestonesDone = milestones.filter((m) => m.status === "Completada").length;

  const requirements = state.requirements || [];
  const rf = requirements.filter((r) => r.type === "RF").length;
  const rnf = requirements.filter((r) => r.type === "RNF").length;

  const evidences = state.evidences || [];
  const improvements = state.improvements || [];
  const improvementsDone = improvements.filter((i) => i.status === "Implementada" || i.status === "Implementada parcialmente").length;

  return {
    totalTasks, avgProgress, statusCount, controlsTotal: controls.length, implemented,
    controlPct: pct(implemented, controls.length), byLayer,
    totalTests: tests.length, testPassed, testFailed, testPending, testPct: pct(testPassed, tests.length),
    totalRisks: risks.length, highRisks, mediumRisks, openFindings,
    milestonesTotal: milestones.length, milestonesDone,
    rf, rnf, requirementTotal: requirements.length,
    evidenceTotal: evidences.length, improvementsTotal: improvements.length, improvementsDone,
    findingsTotal: findings.length
  };
}

function progressSeries() {
  const tasks = state.tasks || [];
  const total = tasks.length || 1;
  const start = new Date((state.meta.startDate || todayISO()) + "T00:00:00");
  const end = new Date((state.meta.endDate || todayISO()) + "T00:00:00");
  const span = Math.max(end.getTime() - start.getTime(), 86400000);
  const labels = [];
  const planned = [];
  const real = [];
  for (let i = 0; i < 6; i += 1) {
    const d = new Date(start.getTime() + (span * i) / 5);
    labels.push(d.toLocaleDateString("es-CL", { day: "2-digit", month: "short" }));
    const due = tasks.filter((t) => new Date(t.end + "T00:00:00") <= d);
    planned.push(Math.round((due.length / total) * 100));
    real.push(Math.round(due.reduce((acc, t) => acc + clamp(t.progress, 0, 100), 0) / total));
  }
  return { labels, planned, real };
}

function roleStats() {
  const roles = ["Administración", "Desarrollo", "Auditoría"];
  return roles.map((role) => {
    const items = state.tasks.filter((t) => t.role === role);
    return {
      role,
      count: items.length,
      avg: items.length ? Math.round(items.reduce((a, t) => a + clamp(t.progress, 0, 100), 0) / items.length) : 0
    };
  });
}

/* ---------- gráficos ---------- */
function chartsAvailable() { return typeof window.Chart !== "undefined"; }

function initChartDefaults() {
  if (!chartsAvailable()) return;
  Chart.defaults.font.family = '"Manrope", "Segoe UI", system-ui, sans-serif';
  Chart.defaults.font.size = 11;
  Chart.defaults.color = "#5a6b7f";
  Chart.defaults.borderColor = "#e3e9f1";
  Chart.defaults.animation = reducedMotion ? false : { duration: 850, easing: "easeOutQuart" };
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.boxWidth = 8;
  Chart.defaults.plugins.legend.labels.boxHeight = 8;
  Chart.defaults.plugins.tooltip.backgroundColor = "#0b1f3a";
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
  Chart.defaults.plugins.tooltip.titleFont = { weight: "700" };
}

function makeChart(id, config) {
  const el = byId(id);
  if (!el || !chartsAvailable()) return;
  if (charts[id]) charts[id].destroy();
  charts[id] = new Chart(el, config);
}

function renderCharts() {
  const cards = $$(".chart-box");
  cards.forEach((box) => {
    const card = box.closest(".card");
    if (card) card.classList.toggle("no-chart", !chartsAvailable());
  });
  if (!chartsAvailable()) return;

  const progress = progressSeries();
  makeChart("chartProgress", {
    type: "line",
    data: {
      labels: progress.labels,
      datasets: [
        { label: "Planificado", data: progress.planned, borderColor: PALETTE.grey, backgroundColor: "rgba(148,163,184,.12)", borderDash: [6, 5], fill: true, tension: .35, pointRadius: 3, pointBackgroundColor: PALETTE.grey },
        { label: "Real", data: progress.real, borderColor: PALETTE.teal, backgroundColor: "rgba(15,118,110,.12)", fill: true, tension: .35, pointRadius: 3, pointBackgroundColor: PALETTE.teal, borderWidth: 2.5 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      scales: {
        y: { beginAtZero: true, max: 100, ticks: { callback: (v) => v + "%" }, grid: { color: "#eef2f7" } },
        x: { grid: { display: false } }
      },
      plugins: { legend: { position: "bottom" } }
    }
  });

  const c = calc();
  makeChart("chartTasks", {
    type: "doughnut",
    data: {
      labels: Object.keys(c.statusCount),
      datasets: [{ data: Object.values(c.statusCount), backgroundColor: [PALETTE.green, PALETTE.teal2, PALETTE.grey, PALETTE.red], borderWidth: 0, hoverOffset: 5 }]
    },
    options: { responsive: true, maintainAspectRatio: false, cutout: "66%", plugins: { legend: { position: "bottom" } } }
  });

  const layers = Object.keys(c.byLayer);
  makeChart("chartLayers", {
    type: "bar",
    data: {
      labels: layers,
      datasets: [
        { label: "Implementados", data: layers.map((l) => c.byLayer[l].done), backgroundColor: PALETTE.teal, borderRadius: 5, maxBarThickness: 22 },
        { label: "Pendientes", data: layers.map((l) => c.byLayer[l].total - c.byLayer[l].done), backgroundColor: "#dbe3ed", borderRadius: 5, maxBarThickness: 22 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, beginAtZero: true, ticks: { precision: 0 }, grid: { color: "#eef2f7" } } },
      plugins: { legend: { position: "bottom" } }
    }
  });

  makeChart("chartTests", {
    type: "doughnut",
    data: {
      labels: ["Aprobadas", "Fallidas", "Pendientes"],
      datasets: [{ data: [c.testPassed, c.testFailed, c.testPending], backgroundColor: [PALETTE.teal, PALETTE.red, "#cbd5e1"], borderWidth: 0, hoverOffset: 5 }]
    },
    options: { responsive: true, maintainAspectRatio: false, cutout: "68%", plugins: { legend: { position: "bottom" } } }
  });

  const roles = roleStats();
  makeChart("chartRoleLoad", {
    type: "bar",
    data: {
      labels: roles.map((r) => r.role),
      datasets: [{ label: "Tareas", data: roles.map((r) => r.count), backgroundColor: [PALETTE.blue, PALETTE.teal, PALETTE.amber], borderRadius: 6, maxBarThickness: 42 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, indexAxis: "y",
      scales: { x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: "#eef2f7" } }, y: { grid: { display: false } } },
      plugins: { legend: { display: false } }
    }
  });

  const alternatives = state.cloud.alternatives || [];
  makeChart("chartCloudCost", {
    type: "bar",
    data: {
      labels: alternatives.map((a) => a.name.replace(" Academy Learner Lab", "")),
      datasets: [{ label: "USD / mes", data: alternatives.map((a) => money(a.cost)), backgroundColor: alternatives.map((a) => (a.selected ? PALETTE.teal : "#cbd5e1")), borderRadius: 6, maxBarThickness: 56 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, ticks: { callback: (v) => "USD " + v }, grid: { color: "#eef2f7" } }, x: { grid: { display: false } } },
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => "USD " + ctx.parsed.y.toFixed(2) + " / mes" } } }
    }
  });

  const layerNames = (state.layers || []).map((l) => l.name);
  makeChart("chartNistLayer", {
    type: "bar",
    data: {
      labels: layerNames,
      datasets: [
        { label: "Implementados", data: layerNames.map((l) => (c.byLayer[l] || {}).done || 0), backgroundColor: PALETTE.teal, borderRadius: 4 },
        { label: "Pendientes", data: layerNames.map((l) => ((c.byLayer[l] || {}).total || 0) - ((c.byLayer[l] || {}).done || 0)), backgroundColor: "#dbe3ed", borderRadius: 4 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, beginAtZero: true, ticks: { precision: 0 }, grid: { color: "#eef2f7" } } },
      plugins: { legend: { position: "bottom" } }
    }
  });
}

/* ---------- panel ---------- */
function kpiTile({ label, value, suffix = "", foot = "", tone = "", iconName = "activity", trend = "", trendTone = "" }) {
  return `<div class="kpi">
    <div class="kpi-top">
      <span class="kpi-icon ${tone}">${icon(iconName, 19)}</span>
      ${trend ? `<span class="trend ${trendTone}">${esc(trend)}</span>` : ""}
    </div>
    <div class="kpi-label mt-1">${esc(label)}</div>
    <div class="kpi-value">${esc(value)}${suffix ? `<small>${esc(suffix)}</small>` : ""}</div>
    <div class="kpi-foot">${esc(foot)}</div>
  </div>`;
}

function healthItem(label, value, target, detail) {
  let tone = "";
  if (value >= target) tone = "ok";
  else if (value >= target - 15) tone = "warn";
  else tone = "bad";
  return `<div class="metric-row">
    <div style="min-width:0">
      <strong style="display:block">${esc(value)}%</strong>
      <span>${esc(label)} · meta ${target}%</span>
    </div>
    <div style="width:46%">
      ${progressBar(value, tone === "ok" ? "" : tone === "warn" ? "amber" : "red")}
      <div class="small muted right mt-1">${esc(detail)}</div>
    </div>
  </div>`;
}

function renderPanel() {
  const c = calc();
  byId("kpiGrid").innerHTML = [
    kpiTile({
      label: "Avance del proyecto", value: c.avgProgress, suffix: "%", tone: "",
      iconName: "target", trend: `${c.statusCount["Completada"]}/${c.totalTasks} tareas`, trendTone: "neutral",
      foot: `${c.milestonesDone} de ${c.milestonesTotal} hitos completados`
    }),
    kpiTile({
      label: "Controles implementados", value: c.implemented, suffix: `/ ${c.controlsTotal}`, tone: "blue",
      iconName: "shield", trend: `${c.controlPct}%`, trendTone: c.controlPct >= 90 ? "" : "warn",
      foot: "Cobertura NIST SP 800-53 Rev. 5"
    }),
    kpiTile({
      label: "Pruebas aprobadas", value: c.testPassed, suffix: `/ ${c.totalTests}`, tone: "amber",
      iconName: "check-circle", trend: `${c.testPct}%`, trendTone: c.testPct >= 90 ? "" : "warn",
      foot: `${c.openFindings} hallazgo(s) abierto(s) · ${c.testFailed} fallida(s)`
    }),
    kpiTile({
      label: "Riesgos residuales", value: c.totalRisks, suffix: "registrados", tone: "red",
      iconName: "alert", trend: `${c.highRisks} altos`, trendTone: c.highRisks > 0 ? "bad" : "",
      foot: `${c.mediumRisks} medios · ${c.totalRisks - c.highRisks - c.mediumRisks} bajos`
    })
  ].join("");

  byId("progressBadge").textContent = `${c.avgProgress}% de avance`;
  byId("panelHealth").innerHTML = [
    healthItem("Avance ponderado", c.avgProgress, 90, `${c.statusCount["En curso"]} tareas en curso`),
    healthItem("Controles NIST", c.controlPct, 95, `${c.implemented} de ${c.controlsTotal} implementados`),
    healthItem("Pruebas aprobadas", c.testPct, 100, `${c.testPassed} de ${c.totalTests} evidenciadas`),
    healthItem("Cierre de hallazgos", pct(c.findingsTotal - c.openFindings, c.findingsTotal), 85, `${c.openFindings} pendientes de cierre`)
  ].join("");

  const milestones = state.milestones || [];
  byId("panelMilestones").innerHTML = `<div class="timeline">${milestones.map((m) => {
    const tone = statusTone(m.status);
    return `<div class="timeline-item ${m.status === "Completada" ? "" : "pending"}">
      <div class="timeline-date">${esc(m.id)} · ${esc(fmtDate(m.end))}</div>
      <h4>${esc(m.name)}</h4>
      <p>${esc(m.description)}</p>
      <div class="meta">${badge(m.status, tone)} · ${esc(m.progress)}% · ${esc(m.owner)}</div>
    </div>`;
  }).join("")}</div>`;

  const findings = (state.findings || []).slice().reverse().slice(0, 5);
  byId("panelFindings").innerHTML = `<div class="list">${findings.map((f) => `
    <div class="list-item">
      <span class="list-icon">${icon(f.type === "Falla" ? "alert" : f.type === "Riesgo" ? "warning" : "info", 15)}</span>
      <div class="list-body">
        <strong>${esc(f.id)} · ${esc(f.title)}</strong>
        <p>${esc(f.type)} · ${esc(f.nist)}</p>
      </div>
      <div class="list-meta">${badge(f.status, statusTone(f.status), true)}</div>
    </div>`).join("")}</div>`;

  byId("lastUpdated").textContent = lastSaved ? fmtDateTime(lastSaved) : "sesión actual";
}

/* ---------- planificación ---------- */
function renderPlan() {
  const c = calc();
  byId("planKpis").innerHTML = [
    kpiTile({ label: "Tareas totales", value: c.totalTasks, tone: "", iconName: "calendar", foot: `${c.milestonesTotal} hitos definidos` }),
    kpiTile({ label: "Completadas", value: c.statusCount["Completada"], tone: "blue", iconName: "check-circle", foot: `${pct(c.statusCount["Completada"], c.totalTasks)}% del plan` }),
    kpiTile({ label: "En curso", value: c.statusCount["En curso"], tone: "amber", iconName: "activity", foot: `${c.statusCount["Pendiente"]} pendientes` }),
    kpiTile({ label: "Avance promedio", value: c.avgProgress, suffix: "%", tone: "", iconName: "target", foot: "Calculado desde el progreso de cada tarea" })
  ].join("");

  byId("navPlanCount").textContent = c.totalTasks;
  byId("milestoneCount").textContent = `${c.milestonesDone} de ${c.milestonesTotal} completados`;
  byId("milestoneTable").innerHTML = `<div class="table-wrap"><table>
    <caption>Hitos con entregable verificable, responsable y avance.</caption>
    <thead><tr><th>Hito</th><th>Descripción y entregable</th><th>Inicio</th><th>Fin</th><th>Responsable</th><th>Estado</th><th class="num">Avance</th><th class="num">Acciones</th></tr></thead>
    <tbody>${(state.milestones || []).map((m, i) => `
      <tr>
        <td class="cell-title tight">${esc(m.id)}</td>
        <td><div class="cell-title">${esc(m.name)}</div><div class="cell-sub">${esc(m.description)}</div><div class="cell-sub"><strong>Entregable:</strong> ${esc(m.deliverable)}</div></td>
        <td class="tight">${esc(fmtDate(m.start))}</td>
        <td class="tight">${esc(fmtDate(m.end))}</td>
        <td class="tight">${esc(m.owner)}</td>
        <td>${badge(m.status, statusTone(m.status))}</td>
        <td class="num" style="min-width:90px">${esc(m.progress)}%${progressBar(m.progress)}</td>
        <td>${actionButtons("milestones", i, "hito " + m.id)}</td>
      </tr>`).join("") || emptyRow(8)}</tbody>
  </table></div>`;

  byId("taskCount").textContent = `${c.totalTasks} tareas · ${c.avgProgress}% de avance`;
  byId("filterTaskRole").value = byId("filterTaskRole").value || "";
  byId("filterTaskStatus").value = byId("filterTaskStatus").value || "";
  renderTaskTable();
}

function renderTaskTable() {
  const role = byId("filterTaskRole").value;
  const status = byId("filterTaskStatus").value;
  const q = byId("searchTask").value.trim().toLowerCase();
  const rows = (state.tasks || []).map((t, i) => ({ t, i })).filter(({ t }) => {
    if (role && t.role !== role) return false;
    if (status && t.status !== status) return false;
    if (q) {
      const hay = [t.id, t.name, t.responsible, t.role, t.evidence, t.dependency].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  byId("taskTable").innerHTML = `<div class="table-wrap"><table>
    <caption>${rows.length} tarea(s) visibles. El estado y el avance alimentan los indicadores y el PDF.</caption>
    <thead><tr><th>ID</th><th>Tarea</th><th>Rol</th><th>Responsable</th><th>Inicio</th><th>Fin</th><th>Dependencia</th><th>Estado</th><th class="num">Avance</th><th class="num">Acciones</th></tr></thead>
    <tbody>${rows.map(({ t, i }) => `
      <tr>
        <td class="cell-title tight">${esc(t.id)}</td>
        <td><div class="cell-title">${esc(t.name)}</div><div class="cell-sub">Evidencia: ${esc(t.evidence)}</div></td>
        <td>${roleChip(t.role)}</td>
        <td class="tight">${esc(t.responsible)}</td>
        <td class="tight">${esc(fmtDate(t.start))}</td>
        <td class="tight">${esc(fmtDate(t.end))}</td>
        <td class="tight">${esc(t.dependency)}</td>
        <td style="min-width:130px">
          <select class="select" data-quick="task-status" data-index="${i}" aria-label="Estado de ${esc(t.id)}" style="min-height:32px;padding:4px 8px;font-size:11.5px">
            ${["Completada", "En curso", "Pendiente", "Bloqueada"].map((s) => `<option ${s === t.status ? "selected" : ""}>${s}</option>`).join("")}
          </select>
        </td>
        <td class="num" style="min-width:86px">${esc(t.progress)}%${progressBar(t.progress, Number(t.progress) >= 100 ? "" : "amber")}</td>
        <td>${actionButtons("tasks", i, "tarea " + t.id)}</td>
      </tr>`).join("") || emptyRow(10)}</tbody>
  </table></div>`;
}

/* ---------- problemática ---------- */
function renderProblem() {
  const p = state.problem;
  byId("problemHeading").textContent = p.title || "Problemática";
  byId("problemContext").textContent = p.context || "";
  byId("characteristics").innerHTML = (p.characteristics || []).map((ch) => `
    <div class="list-item">
      <span class="list-icon">${icon("target", 15)}</span>
      <div class="list-body">
        <strong>${esc(ch.title)}</strong>
        <p>${esc(ch.detail)}</p>
        <div class="callout mt-1" style="padding:8px 10px;font-size:11.5px"><strong>Diseño:</strong> ${esc(ch.design)}</div>
      </div>
    </div>`).join("") || `<p class="small muted">Sin características registradas.</p>`;

  byId("actorsList").innerHTML = listItems(p.actors || [], "users");
  byId("processesList").innerHTML = listItems(p.processes || [], "activity");
  byId("needsList").innerHTML = listItems(p.needs || [], "check-circle");
  byId("dependenciesList").innerHTML = listItems(p.dependencies || [], "link");
  byId("limitationsList").innerHTML = listItems(p.limitations || [], "warning");

  const c = calc();
  byId("requirementCount").textContent = `${c.requirementTotal} requerimientos · ${c.rf} RF · ${c.rnf} RNF`;
  renderRequirementTable();
}

function renderRequirementTable() {
  const type = byId("filterReqType").value;
  const q = byId("searchReq").value.trim().toLowerCase();
  const rows = (state.requirements || []).map((r, i) => ({ r, i })).filter(({ r }) => {
    if (type && r.type !== type) return false;
    if (q && ![r.id, r.description, r.nist, r.category, r.criteria].join(" ").toLowerCase().includes(q)) return false;
    return true;
  });
  byId("requirementTable").innerHTML = `<div class="table-wrap"><table>
    <caption>${rows.length} requerimiento(s). Cada fila enlaza prioridad, criterio de aceptación y control NIST.</caption>
    <thead><tr><th>ID</th><th>Tipo</th><th>Descripción y criterio</th><th>Prioridad</th><th>NIST</th><th>Estado</th><th class="num">Acciones</th></tr></thead>
    <tbody>${rows.map(({ r, i }) => `
      <tr>
        <td class="cell-title tight">${esc(r.id)}</td>
        <td>${badge(r.type, r.type === "RNF" ? "info" : "teal", true)}</td>
        <td><div class="cell-title">${esc(r.description)}</div><div class="cell-sub"><strong>Criterio:</strong> ${esc(r.criteria)}</div></td>
        <td>${badge(r.priority, r.priority === "Alta" ? "warn" : "", true)}</td>
        <td class="mono tight">${esc(r.nist)}</td>
        <td>${badge(r.status, statusTone(r.status))}</td>
        <td>${actionButtons("requirements", i, r.id)}</td>
      </tr>`).join("") || emptyRow(7)}</tbody>
  </table></div>`;
}

/* ---------- cloud ---------- */
function renderCloud() {
  byId("cloudJustification").textContent = state.cloud.justification || "";
  const criteria = state.cloud.criteria || [];
  byId("cloudComparison").innerHTML = `<div class="table-wrap"><table>
    <caption>Comparación de capacidades equivalentes y costo mensual estimado, con fuente oficial.</caption>
    <thead><tr><th>Criterio</th><th>AWS</th><th>Microsoft Azure</th><th>Google Cloud</th></tr></thead>
    <tbody>${criteria.map((row) => `
      <tr>
        <td class="cell-title">${esc(row.criterion)}</td>
        <td><strong>${esc(row.aws)}</strong></td>
        <td>${esc(row.azure)}</td>
        <td>${esc(row.gcp)}</td>
      </tr>`).join("") || emptyRow(4)}</tbody>
  </table></div>`;

  byId("cloudAlternatives").innerHTML = (state.cloud.alternatives || []).map((a, i) => `
    <article class="card ${a.selected ? "" : "flat"}" style="${a.selected ? "border-color:#7dd3c8;box-shadow:0 8px 24px rgba(15,118,110,.12)" : ""}">
      <div class="card-head">
        <div>
          <div class="tag-list mb-2">${a.selected ? badge("Seleccionada", "ok") : badge("Alternativa evaluada", "", true)}</div>
          <h3>${esc(a.name)}</h3>
          <p>${esc(a.service)}</p>
        </div>
        <div class="cell-actions">${actionButtons("alternatives", i, a.name)}</div>
      </div>
      <div class="metric-row"><span>Costo mensual</span><strong>USD ${money(a.cost).toFixed(2)}</strong></div>
      <div class="metric-row"><span>Fuente</span><span class="small right">${esc(a.costSource)}</span></div>
      <div class="mt-2">
        <div class="label">Seguridad</div>
        <p class="small muted">${esc(a.security)}</p>
      </div>
      <div class="mt-2">
        <div class="label">Disponibilidad</div>
        <p class="small muted">${esc(a.availability)}</p>
      </div>
      <div class="mt-2">
        <div class="label">Beneficios</div>
        <div class="tag-list">${(a.benefits || []).map((b) => `<span class="chip">${esc(b)}</span>`).join("")}</div>
      </div>
      <div class="mt-2">
        <div class="label">Limitaciones y riesgos</div>
        <div class="tag-list">${(a.limitations || []).map((b) => `<span class="chip" style="background:var(--amber-soft);color:#7a4305">${esc(b)}</span>`).join("")}${(a.risks || []).map((b) => `<span class="chip" style="background:var(--danger-soft);color:#7a1b12">${esc(b)}</span>`).join("")}</div>
      </div>
    </article>`).join("") || `<div class="card"><p class="muted">Sin alternativas registradas.</p></div>`;
}
