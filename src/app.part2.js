/* ============================================================
   Parte 2: NIST, bitácora, validación y datos
   ============================================================ */

/* ---------- controles NIST ---------- */
function renderNist() {
  const c = calc();
  byId("navNistCount").textContent = c.controlsTotal;
  byId("nistKpis").innerHTML = [
    kpiTile({ label: "Controles registrados", value: c.controlsTotal, tone: "blue", iconName: "shield", foot: "NIST SP 800-53 Rev. 5" }),
    kpiTile({ label: "Implementados", value: c.implemented, suffix: `/ ${c.controlsTotal}`, tone: "", iconName: "check-circle", trend: `${c.controlPct}%`, trendTone: c.controlPct >= 90 ? "" : "warn", foot: "Con evidencia declarada" }),
    kpiTile({ label: "Capas cubiertas", value: (state.layers || []).length, tone: "amber", iconName: "layers", foot: "Identidad, red, app, SO y proveedor" }),
    kpiTile({ label: "Requerimientos enlazados", value: c.requirementTotal, tone: "", iconName: "link", foot: `${c.rf} RF y ${c.rnf} RNF trazados` })
  ].join("");

  byId("nistCount").textContent = `${c.implemented} de ${c.controlsTotal} implementados (${c.controlPct}%)`;
  renderNistTable();

  byId("layerCards").innerHTML = (state.layers || []).map((l) => {
    const info = c.byLayer[l.name] || { total: 0, done: 0 };
    return `<div style="padding:12px;border:1px solid var(--border);border-radius:12px;background:var(--surface-2)">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <strong style="font-size:12.5px">${esc(l.name)}</strong>
        ${badge(`${info.done}/${info.total}`, info.done === info.total && info.total ? "ok" : "warn", true)}
      </div>
      <p class="small muted mt-1">${esc(l.objective)}</p>
      <p class="small mt-1"><strong>Rol técnico:</strong> ${esc(l.technicalRole)}</p>
      <div class="tag-list mt-1">${(l.controls || []).map((code) => `<span class="chip mono">${esc(code)}</span>`).join("")}</div>
    </div>`;
  }).join("") || `<p class="muted small">Sin capas registradas.</p>`;
}

function renderNistTable() {
  const layer = byId("filterNistLayer").value;
  const status = byId("filterNistStatus").value;
  const rows = (state.nist || []).map((n, i) => ({ n, i })).filter(({ n }) => {
    if (layer && n.layer !== layer) return false;
    if (status && String(n.implemented) !== status) return false;
    return true;
  });
  byId("nistTable").innerHTML = `<div class="table-wrap"><table>
    <caption>${rows.length} control(es) visibles. La columna de estado se puede actualizar directamente.</caption>
    <thead><tr><th>Código</th><th>Control</th><th>Riesgo mitigado</th><th>Punto de aplicación</th><th>Capa</th><th>Requerimiento</th><th>Evidencia</th><th>Estado</th><th class="num">Acciones</th></tr></thead>
    <tbody>${rows.map(({ n, i }) => `
      <tr>
        <td class="cell-title tight mono">${esc(n.code)}</td>
        <td><div class="cell-title">${esc(n.name)}</div><div class="cell-sub">${esc(n.family)}</div></td>
        <td class="small">${esc(n.risk)}</td>
        <td class="small">${esc(n.point)}</td>
        <td>${badge(n.layer, n.layer === "Identidad" ? "info" : n.layer === "Red" ? "teal" : n.layer === "Sistema operativo" ? "warn" : "", true)}</td>
        <td class="mono tight">${esc(n.requirement)}</td>
        <td class="small">${esc(n.evidence)}</td>
        <td>
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700">
            <input type="checkbox" data-quick="nist-impl" data-index="${i}" ${n.implemented ? "checked" : ""} aria-label="Implementación de ${esc(n.code)}">
            ${n.implemented ? "Implementado" : "Pendiente"}
          </label>
        </td>
        <td>${actionButtons("nist", i, n.code)}</td>
      </tr>`).join("") || emptyRow(9)}</tbody>
  </table></div>`;
}

/* ---------- bitácora ---------- */
function renderLog() {
  const role = byId("filterLogRole").value;
  const all = state.logbook || [];
  const rows = all.map((l, i) => ({ l, i })).filter(({ l }) => !role || l.role === role).sort((a, b) => String(b.l.date).localeCompare(String(a.l.date)));

  byId("logCount").textContent = `${rows.length} de ${all.length} registros`;
  byId("logTimeline").innerHTML = `<div class="timeline">${rows.map(({ l, i }) => `
    <div class="timeline-item">
      <div class="timeline-date">${esc(fmtDate(l.date))} · ${esc(l.task || "General")}</div>
      <h4>${esc(l.title)}</h4>
      <p>${esc(l.description)}</p>
      <div class="meta">${roleChip(l.role)} · ${esc(l.responsible)} · ${badge(l.nist || "Sin NIST", "info", true)} · Evidencia: ${esc(l.evidence)}</div>
      <div class="mt-1">
        <button class="btn btn-sm btn-subtle" type="button" data-edit="logbook" data-index="${i}">${icon("edit", 13)} Editar</button>
        <button class="btn btn-sm btn-danger" type="button" data-del="logbook" data-index="${i}">${icon("trash", 13)} Eliminar</button>
      </div>
    </div>`).join("") || `<p class="muted small">Sin registros para el filtro.</p>`}</div>`;

  const roles = ["Administración", "Desarrollo", "Auditoría"];
  const max = Math.max(...roles.map((r) => all.filter((l) => l.role === r).length), 1);
  byId("logSummary").innerHTML = roles.map((r) => {
    const count = all.filter((l) => l.role === r).length;
    return `<div class="metric-row">
      <div><span>${esc(r)}</span><div class="mini-bars mt-1">${Array.from({ length: 5 }).map((_, i) => `<i class="${i < Math.round((count / max) * 5) ? "on" : ""}"></i>`).join("")}</div></div>
      <strong>${count}</strong>
    </div>`;
  }).join("") + `<div class="metric-row"><span>Último registro</span><strong style="font-size:13px">${esc(fmtDate(all[all.length - 1]?.date))}</strong></div>
  <div class="metric-row"><span>Evidencias declaradas</span><strong style="font-size:13px">${all.filter((l) => l.evidence).length}</strong></div>`;
}

/* ---------- validación ---------- */
function renderValidation() {
  const c = calc();
  byId("validationKpis").innerHTML = [
    kpiTile({ label: "Pruebas aprobadas", value: c.testPassed, suffix: `/ ${c.totalTests}`, tone: "", iconName: "check-circle", trend: `${c.testPct}%`, trendTone: c.testPct === 100 ? "" : "warn", foot: `${c.testFailed} fallidas · ${c.testPending} pendientes` }),
    kpiTile({ label: "Hallazgos abiertos", value: c.openFindings, tone: "amber", iconName: "alert", foot: `${c.findingsTotal} hallazgos documentados` }),
    kpiTile({ label: "Riesgos altos", value: c.highRisks, suffix: `/ ${c.totalRisks}`, tone: "red", iconName: "warning", foot: `${c.mediumRisks} riesgos medios` }),
    kpiTile({ label: "Mejoras", value: c.improvementsTotal, suffix: "acciones", tone: "blue", iconName: "refresh", foot: `${c.improvementsDone} en curso o implementadas` })
  ].join("");

  byId("testCount").textContent = `${c.testPassed} aprobadas de ${c.totalTests} pruebas`;
  byId("findingCount").textContent = `${c.findingsTotal} hallazgos · ${c.openFindings} abiertos`;
  byId("riskCount").textContent = `${c.totalRisks} riesgos · ${c.highRisks} altos`;

  renderTestTable();
  renderFindingTable();
  renderRiskTable();
  renderRiskMatrix();

  byId("ciaCards").innerHTML = (state.cia || []).map((row, i) => `
    <div class="card flat" style="background:var(--surface-2);border-radius:12px;padding:16px">
      <div class="card-head" style="margin-bottom:8px">
        <div><h3>${esc(row.dimension)}</h3></div>
        <div class="cell-actions">${actionButtons("cia", i, row.dimension)}</div>
      </div>
      <p class="small"><strong>Controles:</strong> ${esc(row.controls)}</p>
      <p class="small muted mt-1"><strong>Impacto operativo:</strong> ${esc(row.impact)}</p>
    </div>`).join("") || `<p class="muted small">Sin análisis CIA.</p>`;

  byId("governanceTable").innerHTML = `<div class="table-wrap"><table>
    <caption>Coherencia con Gobierno TI y métrica de cumplimiento.</caption>
    <thead><tr><th>Dominio</th><th>Práctica</th><th>Evidencia / NIST</th><th>Métrica</th><th class="num">Acciones</th></tr></thead>
    <tbody>${(state.governance || []).map((g, i) => `
      <tr>
        <td class="cell-title tight">${esc(g.domain)}</td>
        <td class="small">${esc(g.practice)}<div class="cell-sub">${esc(g.alignment)}</div></td>
        <td class="small">${esc(g.evidence)}</td>
        <td class="small">${esc(g.metric)}</td>
        <td>${actionButtons("governance", i, g.domain)}</td>
      </tr>`).join("") || emptyRow(5)}</tbody>
  </table></div>`;

  byId("improvementTable").innerHTML = `<div class="table-wrap"><table>
    <caption>Acciones de mejora vinculadas a riesgos residuales y controles NIST.</caption>
    <thead><tr><th>ID</th><th>Acción e impacto</th><th>Riesgo</th><th>NIST</th><th>Estado</th><th class="num">Acciones</th></tr></thead>
    <tbody>${(state.improvements || []).map((m, i) => `
      <tr>
        <td class="cell-title tight">${esc(m.id)}</td>
        <td><div class="cell-title">${esc(m.action)}</div><div class="cell-sub">${esc(m.impact)}</div></td>
        <td class="tight">${esc(m.risk)}</td>
        <td class="mono tight">${esc(m.nist)}</td>
        <td>${badge(m.status, statusTone(m.status))}</td>
        <td>${actionButtons("improvements", i, m.id)}</td>
      </tr>`).join("") || emptyRow(6)}</tbody>
  </table></div>`;
}

function renderTestTable() {
  const result = byId("filterTestResult").value;
  const q = byId("searchTest").value.trim().toLowerCase();
  const rows = (state.tests || []).map((t, i) => ({ t, i })).filter(({ t }) => {
    if (result && t.result !== result) return false;
    if (q && ![t.id, t.name, t.nist, t.objective, t.command].join(" ").toLowerCase().includes(q)) return false;
    return true;
  });
  byId("testTable").innerHTML = `<div class="table-wrap"><table>
    <caption>${rows.length} prueba(s) visibles. El resultado se actualiza en línea y recalcula los indicadores.</caption>
    <thead><tr><th>ID</th><th>Prueba</th><th>Comando / procedimiento</th><th>Resultado obtenido</th><th>Resultado</th><th>Evidencia</th><th>NIST</th><th class="num">Acciones</th></tr></thead>
    <tbody>${rows.map(({ t, i }) => `
      <tr>
        <td class="cell-title tight">${esc(t.id)}</td>
        <td><div class="cell-title">${esc(t.name)}</div><div class="cell-sub">${esc(t.objective)}</div></td>
        <td class="mono small" style="max-width:260px">${esc(t.command)}</td>
        <td class="small">${esc(t.obtained)}</td>
        <td style="min-width:120px">
          <select class="select" data-quick="test-result" data-index="${i}" aria-label="Resultado de ${esc(t.id)}" style="min-height:32px;padding:4px 8px;font-size:11.5px">
            ${["Aprobada", "Fallida", "Pendiente"].map((s) => `<option ${s === t.result ? "selected" : ""}>${s}</option>`).join("")}
          </select>
        </td>
        <td class="small">${esc(t.evidence)}</td>
        <td class="mono tight">${esc(t.nist)}</td>
        <td>${actionButtons("tests", i, t.id)}</td>
      </tr>`).join("") || emptyRow(8)}</tbody>
  </table></div>`;
}

function renderFindingTable() {
  byId("findingTable").innerHTML = `<div class="table-wrap"><table>
    <caption>Hallazgos clasificados como falla, desviación, comportamiento esperado o riesgo.</caption>
    <thead><tr><th>ID</th><th>Hallazgo</th><th>Tipo</th><th>Descripción</th><th>Impacto</th><th>Acción</th><th>NIST</th><th>Estado</th><th class="num">Acciones</th></tr></thead>
    <tbody>${(state.findings || []).map((f, i) => `
      <tr>
        <td class="cell-title tight">${esc(f.id)}</td>
        <td class="cell-title">${esc(f.title)}</td>
        <td>${badge(f.type, statusTone(f.type), true)}</td>
        <td class="small">${esc(f.description)}</td>
        <td class="small">${esc(f.impact)}</td>
        <td class="small">${esc(f.action)}</td>
        <td class="mono tight">${esc(f.nist)}</td>
        <td>${badge(f.status, statusTone(f.status))}</td>
        <td>${actionButtons("findings", i, f.id)}</td>
      </tr>`).join("") || emptyRow(9)}</tbody>
  </table></div>`;
}

function renderRiskTable() {
  byId("riskTable").innerHTML = `<div class="table-wrap"><table>
    <caption>Riesgos residuales con probabilidad (P), impacto (I), nivel y acción de tratamiento.</caption>
    <thead><tr><th>ID</th><th>Riesgo</th><th class="num">P</th><th class="num">I</th><th>Nivel</th><th>Control compensatorio</th><th>Acción</th><th>Estado</th><th class="num">Acciones</th></tr></thead>
    <tbody>${(state.residualRisks || []).map((r, i) => `
      <tr>
        <td class="cell-title tight">${esc(r.id)}</td>
        <td class="cell-title">${esc(r.risk)}</td>
        <td class="num">${esc(r.probability)}</td>
        <td class="num">${esc(r.impact)}</td>
        <td>${badge(r.level, statusTone(r.level))}</td>
        <td class="small">${esc(r.control)}</td>
        <td class="small">${esc(r.action)}</td>
        <td>${badge(r.status, statusTone(r.status), true)}</td>
        <td>${actionButtons("residualRisks", i, r.id)}</td>
      </tr>`).join("") || emptyRow(9)}</tbody>
  </table></div>`;
}

function renderRiskMatrix() {
  const risks = state.residualRisks || [];
  const cells = [];
  for (let impact = 5; impact >= 1; impact -= 1) {
    for (let probability = 1; probability <= 5; probability += 1) {
      const score = probability * impact;
      const level = score >= 20 ? 5 : score >= 12 ? 4 : score >= 8 ? 3 : score >= 4 ? 2 : 1;
      const items = risks.filter((r) => Number(r.probability) === probability && Number(r.impact) === impact);
      cells.push(`<div class="risk-cell risk-l${level}" title="Probabilidad ${probability} · Impacto ${impact}: ${items.map((r) => r.id).join(", ") || "sin riesgos"}" aria-label="Probabilidad ${probability}, impacto ${impact}, ${items.length} riesgos">${items.length || ""}</div>`);
    }
  }
  byId("riskMatrix").innerHTML = cells.join("");
}

/* ---------- datos ---------- */
function renderData() {
  const m = state.meta;
  const fields = {
    metaStudent: m.student, metaList: m.listNumber, metaProject: m.projectName,
    metaSystemUrl: m.systemUrl, metaRepoUrl: m.repoUrl, metaSubject: m.subject,
    metaTeacher: m.teacher, metaSede: m.sede, metaDefense: m.defenseDate
  };
  Object.entries(fields).forEach(([id, value]) => {
    const el = byId(id);
    if (el && document.activeElement !== el) el.value = value ?? "";
  });

  const c = calc();
  const acceptance = state.acceptance || [];
  const okCount = acceptance.filter((a) => a.status === "Cumple").length;
  byId("acceptanceBadge").textContent = `${okCount} de ${acceptance.length} cumple`;
  byId("acceptanceList").innerHTML = `<div class="list">${acceptance.map((a) => `
    <div class="list-item">
      <span class="list-icon" style="${a.status === "Cumple" ? "background:var(--ok-soft);color:var(--ok)" : "background:var(--danger-soft);color:var(--danger)"}">${icon(a.status === "Cumple" ? "check" : "close", 15)}</span>
      <div class="list-body"><strong>${esc(a.item)}</strong><p>${esc(a.evidence)}</p></div>
      <div class="list-meta">${badge(a.status, a.status === "Cumple" ? "ok" : "bad", true)}</div>
    </div>`).join("") || `<p class="muted small">Sin checklist registrado.</p>`}</div>`;

  const json = JSON.stringify(state, null, 2);
  const preview = byId("jsonPreview");
  if (preview && document.activeElement !== preview) preview.value = json.length > 9000 ? json.slice(0, 9000) + "\n… (vista truncada)" : json;

  byId("evidenceTable").innerHTML = `<div class="table-wrap"><table>
    <caption>Referencias de evidencia que deben acompañar la entrega y el PDF.</caption>
    <thead><tr><th>ID</th><th>Evidencia</th><th>Referencia</th><th>Tarea</th><th>NIST</th><th>Tipo</th><th class="num">Acciones</th></tr></thead>
    <tbody>${(state.evidences || []).map((e, i) => `
      <tr>
        <td class="cell-title tight">${esc(e.id)}</td>
        <td><div class="cell-title">${esc(e.title)}</div><div class="cell-sub">${esc(e.description)}</div></td>
        <td class="mono tight">${esc(e.ref)}</td>
        <td class="tight">${esc(e.task)}</td>
        <td class="mono tight">${esc(e.nist)}</td>
        <td>${badge(e.type, "info", true)}</td>
        <td>${actionButtons("evidences", i, e.id)}</td>
      </tr>`).join("") || emptyRow(7)}</tbody>
  </table></div>`;

  byId("footerStudent").textContent = m.student;
  byId("footerVersion").textContent = m.version;
  byId("footerDate").textContent = fmtDate(todayISO());
  updateStorageInfo();
}

function updateStorageInfo() {
  const box = byId("storageInfo");
  if (!box) return;
  let bytes = 0;
  try { bytes = new Blob([JSON.stringify(state)]).size; } catch (err) { bytes = 0; }
  const c = calc();
  box.innerHTML = `
    <div class="metric-row"><span>Clave local</span><strong class="mono" style="font-size:11px">${esc(STORAGE_KEY)}</strong></div>
    <div class="metric-row"><span>Tamaño del estado</span><strong>${(bytes / 1024).toFixed(1)} KB</strong></div>
    <div class="metric-row"><span>Último guardado</span><strong style="font-size:12px">${lastSaved ? fmtDateTime(lastSaved) : "—"}</strong></div>
    <div class="metric-row"><span>Registros</span><strong>${c.totalTasks + c.controlsTotal + c.totalTests + c.totalRisks + c.evidenceTotal}</strong></div>
    <div class="callout mt-2"><svg aria-hidden="true"><use href="#i-info"/></svg><div class="small">El estado se guarda en <span class="mono">localStorage</span>. Exporte el JSON para respaldarlo o moverlo a otro equipo.</div></div>`;
}
