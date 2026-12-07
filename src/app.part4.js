/* ============================================================
   Parte 4: editores, eventos, persistencia y arranque
   ============================================================ */

const EDIT_SCHEMAS = {
  milestone: {
    title: "hito", singular: "Hito", collection: "milestones",
    defaults: { id: "", name: "", description: "", start: todayISO(), end: todayISO(), owner: "admin05", status: "Pendiente", progress: 0, deliverable: "" },
    fields: [
      { key: "id", label: "ID", type: "text", placeholder: "Automático (H7)" },
      { key: "name", label: "Nombre", type: "text", required: true },
      { key: "description", label: "Descripción", type: "textarea", full: true, rows: 2 },
      { key: "start", label: "Inicio", type: "date" },
      { key: "end", label: "Fin", type: "date" },
      { key: "owner", label: "Responsable", type: "text" },
      { key: "status", label: "Estado", type: "select", options: ["Completada", "En curso", "Pendiente", "Bloqueada"] },
      { key: "progress", label: "Avance (%)", type: "number", min: 0, max: 100 },
      { key: "deliverable", label: "Entregable verificable", type: "textarea", full: true, rows: 2 }
    ]
  },
  task: {
    title: "tarea", singular: "Tarea", collection: "tasks",
    defaults: { id: "", name: "", milestone: "H1", role: "Administración", responsible: "admin05", start: todayISO(), end: todayISO(), dependency: "-", status: "Pendiente", progress: 0, evidence: "" },
    fields: [
      { key: "id", label: "ID", type: "text", placeholder: "Automático (T-29)" },
      { key: "name", label: "Nombre de la tarea", type: "text", required: true, full: true },
      { key: "milestone", label: "Hito", type: "select", options: () => (state.milestones || []).map((m) => ({ value: m.id, label: `${m.id} · ${m.name}` })) },
      { key: "role", label: "Rol", type: "select", options: ["Administración", "Desarrollo", "Auditoría"] },
      { key: "responsible", label: "Responsable", type: "text" },
      { key: "start", label: "Inicio", type: "date" },
      { key: "end", label: "Fin", type: "date" },
      { key: "dependency", label: "Dependencia", type: "text" },
      { key: "status", label: "Estado", type: "select", options: ["Completada", "En curso", "Pendiente", "Bloqueada"] },
      { key: "progress", label: "Avance (%)", type: "number", min: 0, max: 100 },
      { key: "evidence", label: "Evidencia", type: "text", full: true }
    ]
  },
  requirement: {
    title: "requerimiento", singular: "Requerimiento", collection: "requirements",
    defaults: { id: "", type: "RF", category: "Funcional", description: "", priority: "Media", criteria: "", nist: "", status: "Pendiente" },
    fields: [
      { key: "id", label: "ID", type: "text", placeholder: "Automático (RF-09)" },
      { key: "type", label: "Tipo", type: "select", options: ["RF", "RNF"] },
      { key: "category", label: "Categoría", type: "text", placeholder: "Funcional, Seguridad, Disponibilidad..." },
      { key: "priority", label: "Prioridad", type: "select", options: ["Alta", "Media", "Baja"] },
      { key: "description", label: "Descripción", type: "textarea", full: true, required: true, rows: 3 },
      { key: "criteria", label: "Criterio de aceptación", type: "textarea", full: true, rows: 2 },
      { key: "nist", label: "Control NIST", type: "text", placeholder: "AC-3, SC-7" },
      { key: "status", label: "Estado", type: "select", options: ["Implementado", "Parcial", "Pendiente"] }
    ]
  },
  alternative: {
    title: "alternativa cloud", singular: "Alternativa cloud", collection: "alternatives",
    defaults: { name: "", service: "", security: "", availability: "", cost: "", costSource: "", benefits: [], limitations: [], risks: [], selected: false },
    fields: [
      { key: "name", label: "Proveedor / alternativa", type: "text", required: true, full: true },
      { key: "service", label: "Servicios equivalentes", type: "text", full: true },
      { key: "security", label: "Seguridad", type: "textarea", full: true, rows: 2 },
      { key: "availability", label: "Disponibilidad", type: "textarea", full: true, rows: 2 },
      { key: "cost", label: "Costo mensual", type: "text", placeholder: "USD 21,90 mensual estimado" },
      { key: "costSource", label: "Fuente del costo", type: "text" },
      { key: "benefits", label: "Beneficios (uno por línea)", type: "lines", full: true, rows: 3 },
      { key: "limitations", label: "Limitaciones (una por línea)", type: "lines", full: true, rows: 3 },
      { key: "risks", label: "Riesgos (uno por línea)", type: "lines", full: true, rows: 3 },
      { key: "selected", label: "Marcar como alternativa seleccionada", type: "checkbox", full: true }
    ]
  },
  nist: {
    title: "control NIST", singular: "Control NIST", collection: "nist",
    defaults: { code: "", family: "", name: "", risk: "", point: "", layer: "Identidad", requirement: "", implemented: false, evidence: "" },
    fields: [
      { key: "code", label: "Código", type: "text", required: true, placeholder: "AC-6" },
      { key: "family", label: "Familia", type: "text", placeholder: "Control de acceso" },
      { key: "name", label: "Nombre del control", type: "text", required: true, full: true },
      { key: "risk", label: "Riesgo mitigado", type: "textarea", full: true, rows: 2 },
      { key: "point", label: "Punto de aplicación", type: "textarea", full: true, rows: 2 },
      { key: "layer", label: "Capa", type: "select", options: ["Identidad", "Red", "Aplicación", "Sistema operativo", "Proveedor"] },
      { key: "requirement", label: "Requerimiento asociado", type: "text", placeholder: "RNF-01, RF-08" },
      { key: "implemented", label: "Implementado", type: "checkbox" },
      { key: "evidence", label: "Evidencia", type: "text", full: true }
    ]
  },
  log: {
    title: "registro de bitácora", singular: "Registro", collection: "logbook",
    defaults: { date: todayISO(), title: "", responsible: "admin05", role: "Administración", description: "", evidence: "", task: "", nist: "" },
    fields: [
      { key: "date", label: "Fecha", type: "date" },
      { key: "title", label: "Título", type: "text", required: true, full: true },
      { key: "responsible", label: "Responsable", type: "text" },
      { key: "role", label: "Rol", type: "select", options: ["Administración", "Desarrollo", "Auditoría"] },
      { key: "description", label: "Descripción de la configuración", type: "textarea", full: true, rows: 3, required: true },
      { key: "evidence", label: "Evidencia", type: "text" },
      { key: "task", label: "Tarea asociada", type: "text", placeholder: "T-16" },
      { key: "nist", label: "Control NIST", type: "text", placeholder: "AC-2, IA-2" }
    ]
  },
  test: {
    title: "prueba", singular: "Prueba", collection: "tests",
    defaults: { id: "", name: "", objective: "", command: "", expected: "", obtained: "", result: "Pendiente", evidence: "", nist: "", date: todayISO() },
    fields: [
      { key: "id", label: "ID", type: "text", placeholder: "Automático (P14)" },
      { key: "date", label: "Fecha", type: "date" },
      { key: "name", label: "Nombre", type: "text", required: true, full: true },
      { key: "objective", label: "Objetivo", type: "textarea", full: true, rows: 2 },
      { key: "command", label: "Comando o procedimiento", type: "textarea", full: true, rows: 2 },
      { key: "expected", label: "Resultado esperado", type: "textarea", rows: 2 },
      { key: "obtained", label: "Resultado obtenido", type: "textarea", rows: 2 },
      { key: "result", label: "Resultado", type: "select", options: ["Aprobada", "Fallida", "Pendiente"] },
      { key: "evidence", label: "Evidencia", type: "text" },
      { key: "nist", label: "Control NIST", type: "text", full: true }
    ]
  },
  finding: {
    title: "hallazgo", singular: "Hallazgo", collection: "findings",
    defaults: { id: "", title: "", type: "Falla", description: "", requirement: "", nist: "", impact: "", action: "", status: "Abierto", date: todayISO(), evidence: "" },
    fields: [
      { key: "id", label: "ID", type: "text", placeholder: "Automático (H-08)" },
      { key: "date", label: "Fecha", type: "date" },
      { key: "title", label: "Título", type: "text", required: true, full: true },
      { key: "type", label: "Clasificación", type: "select", options: ["Falla", "Desviación", "Comportamiento esperado", "Riesgo"] },
      { key: "status", label: "Estado", type: "select", options: ["Abierto", "Mitigado", "Corregido", "Cerrado"] },
      { key: "description", label: "Descripción", type: "textarea", full: true, rows: 2 },
      { key: "impact", label: "Impacto", type: "textarea", full: true, rows: 2 },
      { key: "action", label: "Acción de corrección o mejora", type: "textarea", full: true, rows: 2 },
      { key: "requirement", label: "Requerimiento", type: "text" },
      { key: "nist", label: "Control NIST", type: "text" },
      { key: "evidence", label: "Evidencia", type: "text", full: true }
    ]
  },
  risk: {
    title: "riesgo residual", singular: "Riesgo residual", collection: "residualRisks",
    defaults: { id: "", risk: "", probability: 3, impact: 3, level: "Medio", control: "", action: "", owner: "admin05", status: "Abierto" },
    fields: [
      { key: "id", label: "ID", type: "text", placeholder: "Automático (R-09)" },
      { key: "level", label: "Nivel", type: "select", options: ["Alto", "Medio", "Bajo"] },
      { key: "risk", label: "Riesgo", type: "textarea", full: true, required: true, rows: 2 },
      { key: "probability", label: "Probabilidad (1-5)", type: "number", min: 1, max: 5 },
      { key: "impact", label: "Impacto (1-5)", type: "number", min: 1, max: 5 },
      { key: "control", label: "Control compensatorio", type: "textarea", full: true, rows: 2 },
      { key: "action", label: "Acción de tratamiento", type: "textarea", full: true, rows: 2 },
      { key: "owner", label: "Responsable", type: "text" },
      { key: "status", label: "Estado", type: "select", options: ["Abierto", "Mitigado", "Cerrado"] }
    ]
  },
  improvement: {
    title: "acción de mejora", singular: "Mejora", collection: "improvements",
    defaults: { id: "", action: "", risk: "", nist: "", impact: "", status: "Planificada", evidence: "" },
    fields: [
      { key: "id", label: "ID", type: "text", placeholder: "Automático (M-07)" },
      { key: "action", label: "Acción", type: "textarea", full: true, required: true, rows: 2 },
      { key: "risk", label: "Riesgo asociado", type: "text" },
      { key: "nist", label: "Control NIST", type: "text" },
      { key: "impact", label: "Impacto esperado", type: "textarea", full: true, rows: 2 },
      { key: "status", label: "Estado", type: "select", options: ["Planificada", "En evaluación", "En curso", "Implementada", "Implementada parcialmente"] },
      { key: "evidence", label: "Evidencia", type: "text", full: true }
    ]
  },
  evidence: {
    title: "evidencia", singular: "Evidencia", collection: "evidences",
    defaults: { id: "", title: "", description: "", ref: "", task: "", nist: "", type: "Captura" },
    fields: [
      { key: "id", label: "ID", type: "text", placeholder: "Automático (E-16)" },
      { key: "type", label: "Tipo", type: "select", options: ["Captura", "Comando", "Configuración", "PDF", "JSON"] },
      { key: "title", label: "Título", type: "text", required: true, full: true },
      { key: "description", label: "Descripción", type: "textarea", full: true, rows: 2 },
      { key: "ref", label: "Referencia / archivo", type: "text", full: true, placeholder: "capturas/15-ejemplo.png" },
      { key: "task", label: "Tarea", type: "text" },
      { key: "nist", label: "Control NIST", type: "text" }
    ]
  },
  governance: {
    title: "práctica de Gobierno TI", singular: "Práctica de Gobierno TI", collection: "governance",
    defaults: { domain: "", practice: "", evidence: "", alignment: "", metric: "" },
    fields: [
      { key: "domain", label: "Dominio", type: "text", required: true },
      { key: "metric", label: "Métrica", type: "text" },
      { key: "practice", label: "Práctica", type: "textarea", full: true, rows: 2 },
      { key: "evidence", label: "Evidencia / NIST", type: "textarea", full: true, rows: 2 },
      { key: "alignment", label: "Alineación con Gobierno TI", type: "textarea", full: true, rows: 2 }
    ]
  },
  cia: {
    title: "dimensión CIA", singular: "Dimensión CIA", collection: "cia",
    defaults: { dimension: "", controls: "", impact: "" },
    fields: [
      { key: "dimension", label: "Dimensión", type: "text", required: true, full: true },
      { key: "controls", label: "Controles", type: "textarea", full: true, rows: 3 },
      { key: "impact", label: "Impacto operativo", type: "textarea", full: true, rows: 3 }
    ]
  },
  problem: {
    title: "problemática", singular: "Problemática", collection: null, object: true,
    fields: [
      { key: "title", label: "Título de la problemática", type: "text", required: true, full: true },
      { key: "context", label: "Contexto", type: "textarea", full: true, rows: 4 },
      { key: "actors", label: "Actores (uno por línea)", type: "lines", full: true, rows: 3 },
      { key: "processes", label: "Procesos afectados (uno por línea)", type: "lines", full: true, rows: 3 },
      { key: "needs", label: "Necesidades críticas (una por línea)", type: "lines", full: true, rows: 3 },
      { key: "dependencies", label: "Dependencias (una por línea)", type: "lines", full: true, rows: 3 },
      { key: "limitations", label: "Limitaciones (una por línea)", type: "lines", full: true, rows: 3 }
    ]
  }
};

/* ---------- utilidades de UI ---------- */
function toast(message, type = "") {
  const region = byId("toastRegion");
  if (!region) return;
  const el = document.createElement("div");
  el.className = "toast " + type;
  el.innerHTML = `${icon(type === "error" ? "alert" : "check-circle", 17)}<span>${esc(message)}</span>`;
  region.appendChild(el);
  window.setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(6px)";
    el.style.transition = "opacity .2s ease, transform .2s ease";
    window.setTimeout(() => el.remove(), 230);
  }, type === "error" ? 6500 : 4000);
}

function navigate(view, updateHash = true) {
  const name = VIEW_META[view] ? view : "panel";
  $$(".view").forEach((section) => section.classList.toggle("active", section.id === `view-${name}`));
  $$(".nav-item").forEach((btn) => {
    if (btn.dataset.view === name) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });
  const meta = VIEW_META[name];
  byId("pageTitle").textContent = meta.title;
  byId("pageEyebrow").textContent = meta.eyebrow;
  document.title = `${meta.title} · TI3062-05`;
  document.body.classList.remove("nav-open");
  const menu = byId("menuBtn");
  if (menu) menu.setAttribute("aria-expanded", "false");
  if (updateHash) {
    try { history.replaceState(null, "", `#${name}`); } catch (err) { /* file:// sin historial */ }
  }
  window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  if (name === "doc") renderDoc();
  // Los gráficos creados en una vista oculta miden 0 px. Se recrean con la
  // vista ya visible para que Chart.js calcule el tamaño correcto.
  renderCharts();
}

function renderAll() {
  renderPanel();
  renderPlan();
  renderProblem();
  renderCloud();
  renderNist();
  renderLog();
  renderValidation();
  renderDoc();
  renderData();
  renderCharts();
  const stamp = byId("lastUpdated");
  if (stamp) stamp.textContent = lastSaved ? fmtDateTime(lastSaved) : "sesión actual";
}

/* ---------- editor genérico ---------- */
function getCollection(kind) {
  if (kind === "alternative") return state.cloud.alternatives;
  const schema = EDIT_SCHEMAS[kind];
  return schema && schema.collection ? state[schema.collection] : null;
}

const COLLECTION_TO_KIND = {
  milestones: "milestone",
  tasks: "task",
  requirements: "requirement",
  alternatives: "alternative",
  nist: "nist",
  logbook: "log",
  tests: "test",
  findings: "finding",
  residualRisks: "risk",
  improvements: "improvement",
  evidences: "evidence",
  governance: "governance",
  cia: "cia"
};

function collectionKeyToKind(collection) {
  return COLLECTION_TO_KIND[collection] || collection;
}

function nextId(collection, item = {}) {
  const rules = {
    tasks: { prefix: "T", dash: true },
    milestones: { prefix: "H", dash: false },
    requirements: { prefix: item.type === "RNF" ? "RNF" : "RF", dash: true },
    tests: { prefix: "P", dash: false },
    findings: { prefix: "H", dash: true },
    residualRisks: { prefix: "R", dash: true },
    improvements: { prefix: "M", dash: true },
    evidences: { prefix: "E", dash: true }
  };
  const rule = rules[collection] || { prefix: "X", dash: true };
  const arr = state[collection] || [];
  const numbers = arr.map((x) => {
    const match = String(x.id || "").match(/(\d+)\s*$/);
    return match ? Number(match[1]) : 0;
  });
  const next = Math.max(0, ...numbers) + 1;
  return `${rule.prefix}${rule.dash ? "-" : ""}${String(next).padStart(2, "0")}`;
}

function optionObjects(field) {
  const raw = typeof field.options === "function" ? field.options() : field.options || [];
  return raw.map((opt) => (typeof opt === "object" && opt !== null ? opt : { value: opt, label: opt }));
}

function fieldHTML(field, data) {
  const value = data[field.key] === undefined || data[field.key] === null ? "" : data[field.key];
  const required = field.required ? "required" : "";
  const full = field.full ? " full" : "";
  if (field.type === "checkbox") {
    return `<div class="field${full}">
      <label class="label" for="fld-${field.key}">${esc(field.label)}</label>
      <label style="display:flex;align-items:center;gap:10px;min-height:40px;padding:9px 12px;border:1px solid var(--border);border-radius:9px;background:var(--surface)">
        <input type="checkbox" id="fld-${field.key}" name="${field.key}" ${value === true ? "checked" : ""}>
        <span class="small">${esc(field.label)}</span>
      </label>
    </div>`;
  }
  if (field.type === "select") {
    const options = optionObjects(field);
    return `<div class="field${full}">
      <label for="fld-${field.key}">${esc(field.label)}</label>
      <select class="select" id="fld-${field.key}" name="${field.key}" ${required}>
        ${field.placeholder ? `<option value="">${esc(field.placeholder)}</option>` : ""}
        ${options.map((opt) => `<option value="${esc(opt.value)}" ${String(opt.value) === String(value) ? "selected" : ""}>${esc(opt.label)}</option>`).join("")}
      </select>
    </div>`;
  }
  if (field.type === "textarea" || field.type === "lines") {
    const text = field.type === "lines" && Array.isArray(value) ? value.join("\n") : value;
    return `<div class="field${full}">
      <label for="fld-${field.key}">${esc(field.label)}</label>
      <textarea class="textarea" id="fld-${field.key}" name="${field.key}" rows="${field.rows || 3}" ${required} placeholder="${esc(field.placeholder || "")}">${esc(text)}</textarea>
      ${field.type === "lines" ? `<span class="form-hint">Un elemento por línea.</span>` : ""}
    </div>`;
  }
  const type = field.type === "number" ? "number" : field.type === "date" ? "date" : field.type === "url" ? "url" : "text";
  const attrs = field.type === "number" ? `min="${field.min ?? 0}" max="${field.max ?? 100}" step="1"` : "";
  return `<div class="field${full}">
    <label for="fld-${field.key}">${esc(field.label)}</label>
    <input class="input" id="fld-${field.key}" name="${field.key}" type="${type}" value="${esc(value)}" ${required} ${attrs} placeholder="${esc(field.placeholder || "")}">
  </div>`;
}

let lastFocused = null;

function openEditor(kind, index = null) {
  const schema = EDIT_SCHEMAS[kind];
  if (!schema) return;
  const isEdit = index !== null && index !== undefined && Number.isInteger(Number(index));
  const collection = getCollection(kind);
  if (!schema.object && !collection) return;
  const source = schema.object ? state.problem : isEdit ? collection[Number(index)] : (schema.defaults || {});
  const data = clone(source || {});
  modalContext = { kind, schema, index: isEdit ? Number(index) : null, collection };
  lastFocused = document.activeElement;

  byId("modalTitle").textContent = `${isEdit ? "Editar" : "Agregar"} ${schema.singular}`;
  byId("modalSubtitle").textContent = schema.object
    ? "Los cambios se reflejan en la problemática, los requerimientos y el PDF."
    : "Los campos marcados son necesarios. Los identificadores vacíos se generan automáticamente.";
  byId("modalBody").innerHTML = `<div class="form-grid">${schema.fields.map((f) => fieldHTML(f, data)).join("")}</div>`;
  byId("modalBackdrop").classList.add("open");
  document.body.style.overflow = "hidden";
  const first = byId("modalBody").querySelector("input, select, textarea, button");
  if (first) window.setTimeout(() => first.focus(), 40);
}

function closeModal() {
  byId("modalBackdrop").classList.remove("open");
  document.body.style.overflow = "";
  byId("modalForm").reset();
  modalContext = null;
  if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  lastFocused = null;
}

function handleModalSubmit(event) {
  event.preventDefault();
  if (!modalContext) return;
  const { schema, index, collection } = modalContext;
  const formData = new FormData(event.target);
  const item = {};
  schema.fields.forEach((field) => {
    if (field.type === "checkbox") {
      item[field.key] = formData.has(field.key);
    } else if (field.type === "number") {
      item[field.key] = clamp(formData.get(field.key), field.min ?? 0, field.max ?? 100);
    } else if (field.type === "lines") {
      item[field.key] = String(formData.get(field.key) || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    } else {
      item[field.key] = String(formData.get(field.key) || "").trim();
    }
  });

  if (schema.object) {
    state.problem = { ...state.problem, ...item };
    closeModal();
    saveState(true);
    renderAll();
    toast("Problemática actualizada.");
    return;
  }

  if (index === null) {
    if (!item.id) item.id = nextId(schema.collection, item);
    collection.push(item);
    if (schema.collection === "alternatives" && item.selected) {
      collection.forEach((alt, i) => { if (i !== collection.length - 1) alt.selected = false; });
    }
  } else {
    collection[index] = { ...collection[index], ...item };
    if (schema.collection === "alternatives" && item.selected) {
      collection.forEach((alt, i) => { if (i !== index) alt.selected = false; });
    }
  }

  closeModal();
  saveState(true);
  renderAll();
  toast(index === null ? "Registro agregado correctamente." : "Cambios guardados correctamente.");
}

function deleteItem(collectionName, index) {
  const arr = collectionName === "alternatives" ? state.cloud.alternatives : state[collectionName];
  if (!arr || !arr[index]) return;
  const item = arr[index];
  const label = item.id || item.name || item.title || item.risk || item.action || "registro";
  if (!window.confirm(`¿Eliminar ${label}? Esta acción modifica el proyecto y el PDF.`)) return;
  arr.splice(index, 1);
  saveState(true);
  renderAll();
  toast("Registro eliminado.");
}

/* ---------- persistencia ---------- */
function exportJSON() {
  const data = clone(state);
  data.meta.generatedAt = new Date().toISOString();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "proyecto-05.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  toast("JSON exportado como proyecto-05.json.");
}

async function importJSON(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!validateState(parsed)) throw new Error("Estructura incompleta");
    state = normalizeState(parsed);
    saveState(true);
    renderAll();
    navigate("panel");
    toast("Proyecto importado y restaurado desde JSON.");
  } catch (err) {
    console.error(err);
    toast("El archivo no es un proyecto TI3062-05 válido.", "error");
  } finally {
    byId("importFile").value = "";
  }
}

function resetProject() {
  if (!window.confirm("Se reemplazará todo el estado local por los datos de demostración. ¿Continuar?")) return;
  state = normalizeState(clone(window.__SEED__));
  saveState(true);
  renderAll();
  navigate("panel");
  toast("Datos de demostración restaurados.");
}

function copyJSON() {
  const text = JSON.stringify(state, null, 2);
  const fallback = () => {
    const area = byId("jsonPreview");
    area.focus();
    area.select();
    try { document.execCommand("copy"); toast("JSON copiado al portapapeles."); }
    catch (err) { toast("No se pudo copiar automáticamente.", "error"); }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => toast("JSON copiado al portapapeles.")).catch(fallback);
  } else {
    fallback();
  }
}

/* ---------- eventos ---------- */
function bindEvents() {
  $$(".nav-item").forEach((btn) => btn.addEventListener("click", () => navigate(btn.dataset.view)));
  $$("[data-goto]").forEach((btn) => btn.addEventListener("click", () => navigate(btn.dataset.goto)));

  const menuBtn = byId("menuBtn");
  menuBtn.addEventListener("click", () => {
    const open = document.body.classList.toggle("nav-open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", (event) => {
    if (!document.body.classList.contains("nav-open")) return;
    const sidebar = byId("sidebar");
    if (sidebar.contains(event.target) || menuBtn.contains(event.target)) return;
    document.body.classList.remove("nav-open");
    menuBtn.setAttribute("aria-expanded", "false");
  });

  byId("filterTaskRole").addEventListener("change", renderTaskTable);
  byId("filterTaskStatus").addEventListener("change", renderTaskTable);
  byId("searchTask").addEventListener("input", renderTaskTable);
  byId("filterReqType").addEventListener("change", renderRequirementTable);
  byId("searchReq").addEventListener("input", renderRequirementTable);
  byId("filterNistLayer").addEventListener("change", renderNistTable);
  byId("filterNistStatus").addEventListener("change", renderNistTable);
  byId("filterLogRole").addEventListener("change", renderLog);
  byId("filterTestResult").addEventListener("change", renderTestTable);
  byId("searchTest").addEventListener("input", renderTestTable);

  document.addEventListener("click", (event) => {
    const add = event.target.closest("[data-add]");
    if (add) {
      const kind = add.dataset.add;
      event.preventDefault();
      openEditor(kind);
      return;
    }
    const edit = event.target.closest("[data-edit]");
    if (edit) {
      event.preventDefault();
      openEditor(collectionKeyToKind(edit.dataset.edit), Number(edit.dataset.index));
      return;
    }
    const del = event.target.closest("[data-del]");
    if (del) {
      event.preventDefault();
      deleteItem(del.dataset.del, Number(del.dataset.index));
      return;
    }
    const docBtn = event.target.closest("[data-doc]");
    if (docBtn) {
      const target = byId(docBtn.dataset.doc);
      if (target) target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    }
  });

  document.addEventListener("change", (event) => {
    const quick = event.target.closest("[data-quick]");
    if (!quick) return;
    const index = Number(quick.dataset.index);
    if (quick.dataset.quick === "task-status") {
      state.tasks[index].status = quick.value;
      if (quick.value === "Completada") state.tasks[index].progress = 100;
      saveState(true);
      renderAll();
      toast(`Estado de ${state.tasks[index].id} actualizado.`);
    } else if (quick.dataset.quick === "nist-impl") {
      state.nist[index].implemented = quick.checked;
      saveState(true);
      renderAll();
      toast(`Control ${state.nist[index].code} ${quick.checked ? "implementado" : "marcado pendiente"}.`);
    } else if (quick.dataset.quick === "test-result") {
      state.tests[index].result = quick.value;
      saveState(true);
      renderAll();
      toast(`Resultado de ${state.tests[index].id} actualizado.`);
    }
  });

  byId("editProblemBtn").addEventListener("click", () => openEditor("problem"));

  byId("modalForm").addEventListener("submit", handleModalSubmit);
  byId("modalCloseBtn").addEventListener("click", closeModal);
  byId("modalCancelBtn").addEventListener("click", closeModal);
  byId("modalBackdrop").addEventListener("click", (event) => {
    if (event.target === byId("modalBackdrop")) closeModal();
  });

  byId("metaForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const fd = new FormData(event.target);
    ["student", "listNumber", "projectName", "systemUrl", "repoUrl", "subject", "teacher", "sede", "defenseDate"].forEach((key) => {
      state.meta[key] = String(fd.get(key) || "").trim();
    });
    saveState(true);
    renderAll();
    toast("Metadatos actualizados. La portada del PDF refleja los cambios.");
  });

  ["exportBtn", "exportBtn2"].forEach((id) => byId(id).addEventListener("click", exportJSON));
  ["importBtn", "importBtn2"].forEach((id) => byId(id).addEventListener("click", () => byId("importFile").click()));
  byId("importFile").addEventListener("change", (event) => importJSON(event.target.files[0]));
  byId("resetBtn").addEventListener("click", resetProject);
  byId("copyJsonBtn").addEventListener("click", copyJSON);
  byId("refreshDocBtn").addEventListener("click", () => { renderDoc(); toast("Vista previa regenerada desde el estado."); });

  const pdfButtons = [byId("pdfBtn"), ...$$(".js-pdf")];
  pdfButtons.forEach((btn) => btn.addEventListener("click", () => {
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `${icon("refresh", 16)} Generando…`;
    window.setTimeout(() => {
      try { generatePDF(); }
      catch (err) { console.error(err); toast("Ocurrió un error al generar el PDF. Revisa la consola.", "error"); }
      finally { btn.disabled = false; btn.innerHTML = original; }
    }, 60);
  }));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (byId("modalBackdrop").classList.contains("open")) closeModal();
      document.body.classList.remove("nav-open");
      menuBtn.setAttribute("aria-expanded", "false");
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      saveState();
    }
  });

  window.addEventListener("hashchange", () => navigate(location.hash.slice(1), false));
}

/* ---------- arranque ---------- */
function init() {
  state = loadState();
  const stored = (() => { try { return localStorage.getItem(STORAGE_KEY); } catch (err) { return null; } })();
  if (!stored) saveState(true);
  lastSaved = state.meta.generatedAt ? new Date(state.meta.generatedAt) : null;
  initChartDefaults();
  bindEvents();
  renderAll();
  const hash = location.hash.slice(1);
  navigate(VIEW_META[hash] ? hash : "panel", false);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
