/* ============================================================
   Parte 3: documento técnico, vista previa y PDF dinámico
   ============================================================ */

const DOC_SECTIONS = [
  { n: 0, title: "Portada", id: "doc-portada" },
  { n: 1, title: "Planificación y gestión", id: "doc-1" },
  { n: 2, title: "Problemática y requerimientos", id: "doc-2" },
  { n: 3, title: "Alternativas cloud", id: "doc-3" },
  { n: 4, title: "Controles NIST", id: "doc-4" },
  { n: 5, title: "Implementación", id: "doc-5" },
  { n: 6, title: "Validación", id: "doc-6" },
  { n: 7, title: "Evaluación final", id: "doc-7" }
];

function miniTable(headers, rows, caption = "") {
  const cell = (value) => (value && typeof value === "object" && value.html ? value.html : esc(value).replace(/\n/g, "<br>"));
  return `<div class="table-wrap"><table>${caption ? `<caption>${esc(caption)}</caption>` : ""}
    <thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((row) => `<tr>${row.map((value) => `<td>${cell(value)}</td>`).join("")}</tr>`).join("") || emptyRow(headers.length)}</tbody>
  </table></div>`;
}

function renderDoc() {
  const c = calc();
  const m = state.meta;
  byId("docIndex").innerHTML = DOC_SECTIONS.map((s) => `<li><button type="button" data-doc="${s.id}"><b>${s.n}</b>${esc(s.title)}</button></li>`).join("");

  const cover = `<div class="doc-cover" id="doc-portada">
    <span class="doc-code">TI3062-05 · Evaluación 4 · Secciones 0-7</span>
    <h2>Proyecto Integrador de Seguridad en Infraestructura Cloud y Redes</h2>
    <p>${esc(state.overview.tagline)}. Documento técnico generado automáticamente desde el estado del sistema de gestión.</p>
    <div class="cover-meta">
      <div><span>Estudiante</span><strong>${esc(m.student)}</strong></div>
      <div><span>Número de lista</span><strong>${esc(m.listNumber)}</strong></div>
      <div><span>Asignatura</span><strong>${esc(m.subject)} · ${esc(m.career)}</strong></div>
      <div><span>Docente / sede</span><strong>${esc(m.teacher)} · ${esc(m.sede)}</strong></div>
      <div><span>Fecha de generación</span><strong>${esc(fmtDate(todayISO()))}</strong></div>
      <div><span>Proyecto</span><strong>${esc(m.projectName)} · ${esc(m.projectCode)}</strong></div>
      <div><span>URL del sistema</span><strong>${esc(m.systemUrl)}</strong></div>
      <div><span>Repositorio</span><strong>${esc(m.repoUrl)}</strong></div>
    </div>
  </div>`;

  const s1 = `<section class="doc-section" id="doc-1">
    <h3><span class="n">1</span> Planificación y gestión</h3>
    <p>El proyecto se organiza en ${c.milestonesTotal} hitos y ${c.totalTasks} tareas con responsable, fechas, dependencia, estado y avance. El avance ponderado actual es <strong>${c.avgProgress}%</strong>, con ${c.statusCount["Completada"]} tareas completadas, ${c.statusCount["En curso"]} en curso y ${c.statusCount["Pendiente"]} pendientes. Los roles funcionales son administración, desarrollo y auditoría.</p>
    <h4>Hitos y entregables</h4>
    ${miniTable(["Hito", "Nombre", "Inicio", "Fin", "Estado", "Avance"], (state.milestones || []).map((x) => [x.id, x.name, fmtDate(x.start), fmtDate(x.end), x.status, x.progress + "%"]))}
    <h4>Tareas por rol</h4>
    ${miniTable(["ID", "Tarea", "Rol", "Responsable", "Inicio", "Fin", "Estado", "Avance"], (state.tasks || []).map((t) => [t.id, t.name, t.role, t.responsible, fmtDate(t.start), fmtDate(t.end), t.status, t.progress + "%"]))}
    <h4>Distribución por rol</h4>
    ${miniTable(["Rol", "Tareas", "Avance promedio"], roleStats().map((r) => [r.role, r.count, r.avg + "%"]))}
  </section>`;

  const s2 = `<section class="doc-section" id="doc-2">
    <h3><span class="n">2</span> Problemática y requerimientos</h3>
    <h4>${esc(state.problem.title)}</h4>
    <p>${esc(state.problem.context)}</p>
    <h4>Características clave y decisiones de diseño</h4>
    ${miniTable(["Característica", "Detalle", "Decisión de diseño"], (state.problem.characteristics || []).map((ch) => [ch.title, ch.detail, ch.design]))}
    <h4>Actores, procesos y necesidades</h4>
    ${miniTable(["Actores", "Procesos afectados", "Necesidades críticas"], [["- " + (state.problem.actors || []).join("\n- "), "- " + (state.problem.processes || []).join("\n- "), "- " + (state.problem.needs || []).join("\n- ")]])}
    <h4>Requerimientos funcionales y no funcionales</h4>
    ${miniTable(["ID", "Tipo", "Descripción", "Prioridad", "Criterio de aceptación", "NIST"], (state.requirements || []).map((r) => [r.id, r.type, r.description, r.priority, r.criteria, r.nist]))}
    <h4>Dependencias y limitaciones</h4>
    ${miniTable(["Dependencias", "Limitaciones"], [["- " + (state.problem.dependencies || []).join("\n- "), "- " + (state.problem.limitations || []).join("\n- ")]])}
  </section>`;

  const s3 = `<section class="doc-section" id="doc-3">
    <h3><span class="n">3</span> Alternativas cloud y selección</h3>
    <p>Se evaluaron tres proveedores con servicio equivalente, seguridad, disponibilidad y costo mensual estimado con fuente oficial. La comparación se contrasta contra los requerimientos RF/RNF del proyecto.</p>
    ${miniTable(["Criterio", "AWS", "Microsoft Azure", "Google Cloud"], (state.cloud.criteria || []).map((r) => [r.criterion, r.aws, r.azure, r.gcp]))}
    <h4>Alternativas evaluadas</h4>
    ${miniTable(["Alternativa", "Servicio", "Costo", "Seguridad", "Disponibilidad", "Seleccionada"], (state.cloud.alternatives || []).map((a) => [a.name, a.service, a.cost, a.security, a.availability, a.selected ? "Sí" : "No"]))}
    <h4>Fuente de los costos</h4>
    <p>${(state.cloud.alternatives || []).map((a) => `${esc(a.name)}: ${esc(a.cost)} (${esc(a.costSource)})`).join(" · ")}</p>
    <h4>Justificación de la selección</h4>
    <p>${esc(state.cloud.justification)}</p>
  </section>`;

  const s4 = `<section class="doc-section" id="doc-4">
    <h3><span class="n">4</span> Controles NIST y defensa en profundidad</h3>
    <p>Se registran ${c.controlsTotal} controles aplicables de NIST SP 800-53 Rev. 5, de los cuales ${c.implemented} están implementados (${c.controlPct}%). Cada control declara el riesgo mitigado, el punto de aplicación, la capa y el requerimiento asociado.</p>
    ${miniTable(["Código", "Control", "Riesgo mitigado", "Punto de aplicación", "Capa", "Req.", "Evidencia"], (state.nist || []).map((n) => [n.code, n.name, n.risk, n.point, n.layer, n.requirement, n.evidence]))}
    <h4>Integración por capas</h4>
    ${miniTable(["Capa", "Objetivo", "Rol técnico", "Controles"], (state.layers || []).map((l) => [l.name, l.objective, l.technicalRole, (l.controls || []).join(", ")]))}
  </section>`;

  const sg = state.implementation?.securityGroups || [];
  const hard = state.implementation?.hardening || [];
  const avail = state.implementation?.availability || [];
  const backups = state.implementation?.backups || [];
  const s5 = `<section class="doc-section" id="doc-5">
    <h3><span class="n">5</span> Implementación y evidencias</h3>
    <h4>Topología</h4>
    <p>${esc(state.implementation?.topology || state.overview.architectureSummary)}</p>
    <h4>Security Groups</h4>
    ${miniTable(["Security Group", "Dirección", "Protocolo", "Puerto", "Origen / destino", "Propósito"], sg.map((r) => [r.name, r.direction, r.protocol, r.port, r.source, r.purpose]))}
    <h4>Endurecimiento de los sistemas operativos</h4>
    ${miniTable(["Control", "Configuración", "Evidencia"], hard.map((r) => [r.control, r.config, r.evidence]))}
    <h4>Disponibilidad</h4>
    ${miniTable(["Medida", "Detalle", "Efecto"], avail.map((r) => [r.measure, r.detail, r.effect]))}
    <h4>Respaldos</h4>
    ${miniTable(["Ítem", "Valor"], backups.map((r) => [r.item, r.value]))}
    <h4>Evidencias técnicas</h4>
    ${miniTable(["ID", "Evidencia", "Descripción", "Referencia", "NIST"], (state.evidences || []).map((e) => [e.id, e.title, e.description, e.ref, e.nist]))}
  </section>`;

  const s6 = `<section class="doc-section" id="doc-6">
    <h3><span class="n">6</span> Validación, hallazgos y contraste</h3>
    <p>Se ejecutaron ${c.totalTests} pruebas: ${c.testPassed} aprobadas, ${c.testFailed} fallidas y ${c.testPending} pendientes. Cada prueba registra objetivo, comando, resultado esperado, resultado obtenido, evidencia y control NIST. Los hallazgos se clasifican como falla, desviación, comportamiento esperado o riesgo.</p>
    ${miniTable(["ID", "Prueba", "Comando", "Esperado", "Obtenido", "Resultado", "NIST"], (state.tests || []).map((t) => [t.id, t.name, t.command, t.expected, t.obtained, t.result, t.nist]))}
    <h4>Hallazgos técnicos</h4>
    ${miniTable(["ID", "Hallazgo", "Tipo", "Impacto", "Acción", "Estado"], (state.findings || []).map((f) => [f.id, f.title, f.type, f.impact, f.action, f.status]))}
    <h4>Análisis CIA</h4>
    ${miniTable(["Dimensión", "Controles", "Impacto operativo"], (state.cia || []).map((r) => [r.dimension, r.controls, r.impact]))}
    <h4>Contraste con NIST</h4>
    <p>${esc((state.layers || []).map((l) => `${l.name}: ${(l.controls || []).length} controles (${l.technicalRole})`).join(". "))}.</p>
  </section>`;

  const s7 = `<section class="doc-section" id="doc-7">
    <h3><span class="n">7</span> Evaluación final y continuidad</h3>
    <h4>Riesgos residuales</h4>
    ${miniTable(["ID", "Riesgo", "P", "I", "Nivel", "Control", "Acción", "Estado"], (state.residualRisks || []).map((r) => [r.id, r.risk, r.probability, r.impact, r.level, r.control, r.action, r.status]))}
    <h4>Gobierno TI</h4>
    ${miniTable(["Dominio", "Práctica", "Evidencia / NIST", "Métrica"], (state.governance || []).map((g) => [g.domain, g.practice, g.evidence, g.metric]))}
    <h4>Acciones de mejora</h4>
    ${miniTable(["ID", "Acción", "Riesgo", "NIST", "Impacto", "Estado"], (state.improvements || []).map((i) => [i.id, i.action, i.risk, i.nist, i.impact, i.status]))}
    <h4>Conclusión</h4>
    <p>${esc(state.overview.conclusion)}</p>
    <div class="doc-foot">
      <span>Documento generado desde el estado del sistema. Sin secretos, llaves privadas ni códigos MFA.</span>
      <span>${esc(m.systemUrl)} · ${esc(m.repoUrl)}</span>
    </div>
  </section>`;

  byId("docPaper").innerHTML = cover + s1 + s2 + s3 + s4 + s5 + s6 + s7;
}

/* ---------- PDF ---------- */
function pdfSafe(value) {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/[—–]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[•▪]/g, "-")
    .replace(/→/g, "->")
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/[^\x00-\xFF]/g, "?");
}

function generatePDF() {
  const ns = window.jspdf;
  if (!ns || !ns.jsPDF) {
    toast("No se pudo cargar jsPDF. Verifique la conexión a Internet e intente nuevamente.", "error");
    return;
  }
  const { jsPDF } = ns;
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  if (typeof doc.autoTable !== "function") {
    toast("No se pudo cargar el complemento de tablas del PDF. Verifique la conexión.", "error");
    return;
  }

  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 15;
  const CW = W - M * 2;
  const meta = state.meta;
  const c = calc();
  const generated = new Date();
  let y = M;

  const safe = pdfSafe;
  const newPage = () => { doc.addPage(); y = M; };
  const ensure = (need = 20) => { if (y + need > H - 18) newPage(); };

  const paragraph = (value, opts = {}) => {
    const size = opts.size || 9.2;
    const color = opts.color || [45, 60, 80];
    const lh = size * 0.47;
    doc.setFont("helvetica", opts.bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(safe(value), CW);
    lines.forEach((line) => {
      if (y + lh > H - 18) {
        newPage();
        doc.setFont("helvetica", opts.bold ? "bold" : "normal");
        doc.setFontSize(size);
        doc.setTextColor(color[0], color[1], color[2]);
      }
      doc.text(line, M, y);
      y += lh;
    });
    y += opts.gap === undefined ? 3 : opts.gap;
  };

  const bulletList = (items) => {
    (items || []).forEach((item) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      const lines = doc.splitTextToSize(safe(item), CW - 5);
      const lh = 4.1;
      if (y + lh * lines.length > H - 18) newPage();
      doc.setTextColor(45, 60, 80);
      doc.text("-", M, y);
      doc.text(lines, M + 4, y);
      y += lines.length * lh + 1.1;
    });
    y += 2.5;
  };

  const heading = (number, title) => {
    ensure(18);
    doc.setFillColor(15, 118, 110);
    doc.roundedRect(M, y, 8, 8, 1.4, 1.4, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(String(number), M + 4, y + 5.6, { align: "center" });
    doc.setTextColor(11, 31, 58);
    doc.setFontSize(15);
    doc.text(safe(title), M + 12, y + 6);
    doc.setDrawColor(217, 243, 239);
    doc.setLineWidth(0.6);
    doc.line(M, y + 10, M + CW, y + 10);
    y += 14;
  };

  const subheading = (title) => {
    ensure(11);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(15, 118, 110);
    doc.text(safe(title), M, y);
    y += 5.3;
  };

  const table = (head, body, options = {}) => {
    const fontSize = options.fontSize || 7.2;
    ensure(26);
    doc.autoTable({
      startY: y,
      head: [head.map(safe)],
      body: (body || []).map((row) => row.map((cell) => safe(cell))),
      theme: "grid",
      styles: {
        font: "helvetica", fontSize, cellPadding: 1.5, textColor: [40, 55, 75],
        lineColor: [214, 223, 234], lineWidth: 0.1, overflow: "linebreak", valign: "top"
      },
      headStyles: { fillColor: [11, 31, 58], textColor: [255, 255, 255], fontStyle: "bold", fontSize, halign: "left" },
      alternateRowStyles: { fillColor: [247, 249, 252] },
      columnStyles: options.columnStyles || {},
      margin: { left: M, right: M, top: M, bottom: 16 }
    });
    y = doc.lastAutoTable.finalY + 4;
    if (y > H - 24) newPage();
  };

  /* -------- Portada (sección 0) -------- */
  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, W, 154, "F");
  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, W, 4, "F");
  doc.setFillColor(20, 184, 166);
  doc.rect(0, 4, 46, 1.2, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(153, 246, 228);
  doc.text("TI3062-05 · EVALUACIÓN 4 · SECCIONES 0 A 7", M, 22);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(23);
  const titleLines = doc.splitTextToSize(safe("Proyecto Integrador de Seguridad en Infraestructura Cloud y Redes"), CW);
  doc.text(titleLines, M, 34);
  let coverY = 34 + titleLines.length * 10.2;

  doc.setFontSize(12.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(169, 191, 214);
  doc.text(safe(`${meta.projectName} · ${meta.projectCode}`), M, coverY + 4);
  doc.setFontSize(9.5);
  doc.text(safe("Documento técnico generado automáticamente desde el estado del sistema de gestión."), M, coverY + 11);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(153, 246, 228);
  doc.text(safe(`Generado el ${fmtDate(todayISO())} · Versión ${meta.version}`), M, 140);

  y = 164;
  doc.autoTable({
    startY: y,
    head: [["Ficha del proyecto", "Detalle"]],
    body: [
      ["Estudiante", safe(meta.student)],
      ["Número de lista", safe(meta.listNumber)],
      ["Carrera", safe(meta.career)],
      ["Asignatura / docente", safe(`${meta.subject} · ${meta.teacher}`)],
      ["Sede", safe(meta.sede)],
      ["Fecha de generación", safe(fmtDateTime(generated))],
      ["URL del sistema", safe(meta.systemUrl)],
      ["Repositorio", safe(meta.repoUrl)]
    ],
    theme: "grid",
    styles: { font: "helvetica", fontSize: 8.5, cellPadding: 2, textColor: [40, 55, 75], lineColor: [214, 223, 234], lineWidth: 0.1 },
    headStyles: { fillColor: [11, 31, 58], textColor: [255, 255, 255], fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 46, fontStyle: "bold" } },
    margin: { left: M, right: M }
  });
  y = doc.lastAutoTable.finalY + 7;

  doc.autoTable({
    startY: y,
    head: [["Avance", "Controles", "Pruebas", "Riesgos altos"]],
    body: [[`${c.avgProgress}%`, `${c.implemented}/${c.controlsTotal} (${c.controlPct}%)`, `${c.testPassed}/${c.totalTests}`, `${c.highRisks}`]],
    theme: "grid",
    styles: { font: "helvetica", fontSize: 9, cellPadding: 2.5, halign: "center", textColor: [11, 31, 58], lineColor: [214, 223, 234], lineWidth: 0.1 },
    headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255], fontStyle: "bold", halign: "center" },
    margin: { left: M, right: M }
  });
  y = doc.lastAutoTable.finalY + 8;
  paragraph("Este documento reemplaza el informe tradicional. Su contenido proviene del estado persistente del sistema de gestión: tareas, requerimientos, controles NIST, bitácora, pruebas, hallazgos y riesgos. Al modificar un dato y regenerar el PDF, el cambio se refleja en las secciones correspondientes.", { size: 8.5, color: [90, 107, 127], gap: 0 });

  newPage();

  /* -------- 1. Planificación -------- */
  heading(1, "Planificación y gestión");
  paragraph(`El proyecto se organiza en ${c.milestonesTotal} hitos y ${c.totalTasks} tareas con responsable, fechas, dependencia, estado y avance. El avance ponderado actual es ${c.avgProgress}%, con ${c.statusCount["Completada"]} tareas completadas, ${c.statusCount["En curso"]} en curso y ${c.statusCount["Pendiente"]} pendientes. Los roles funcionales son administración, desarrollo y auditoría.`);
  subheading("Hitos y entregables");
  table(["Hito", "Nombre", "Inicio", "Fin", "Estado", "Avance"], (state.milestones || []).map((x) => [x.id, x.name, fmtDate(x.start), fmtDate(x.end), x.status, x.progress + "%"]), { fontSize: 7.2 });
  subheading("Tareas por rol");
  table(["ID", "Tarea", "Rol", "Responsable", "Inicio", "Fin", "Estado", "Avance"], (state.tasks || []).map((t) => [t.id, t.name, t.role, t.responsible, fmtDate(t.start), fmtDate(t.end), t.status, t.progress + "%"]), { fontSize: 6.7 });
  subheading("Distribución por rol");
  table(["Rol", "Tareas", "Avance promedio"], roleStats().map((r) => [r.role, r.count, r.avg + "%"]), { fontSize: 7.4 });

  /* -------- 2. Problemática -------- */
  heading(2, "Problemática y requerimientos");
  subheading(state.problem.title);
  paragraph(state.problem.context);
  subheading("Características clave y decisiones de diseño");
  table(["Característica", "Detalle", "Decisión de diseño"], (state.problem.characteristics || []).map((ch) => [ch.title, ch.detail, ch.design]), { fontSize: 6.8 });
  subheading("Actores, procesos y necesidades");
  table(["Actores", "Procesos afectados", "Necesidades críticas"], [[(state.problem.actors || []).join("\n"), (state.problem.processes || []).join("\n"), (state.problem.needs || []).join("\n")]], { fontSize: 6.8 });
  subheading("Requerimientos funcionales y no funcionales");
  table(["ID", "Tipo", "Descripción", "Prioridad", "Criterio de aceptación", "NIST"], (state.requirements || []).map((r) => [r.id, r.type, r.description, r.priority, r.criteria, r.nist]), { fontSize: 6.6 });
  subheading("Dependencias del proyecto");
  bulletList(state.problem.dependencies);
  subheading("Limitaciones del entorno");
  bulletList(state.problem.limitations);

  /* -------- 3. Cloud -------- */
  heading(3, "Alternativas cloud y selección");
  paragraph("Se evaluaron tres proveedores con servicio equivalente, seguridad, disponibilidad y costo mensual estimado con fuente oficial. La comparación se contrasta contra los requerimientos RF/RNF del proyecto.");
  table(["Criterio", "AWS", "Microsoft Azure", "Google Cloud"], (state.cloud.criteria || []).map((r) => [r.criterion, r.aws, r.azure, r.gcp]), { fontSize: 6.6 });
  subheading("Alternativas evaluadas");
  table(["Alternativa", "Servicio", "Costo", "Seguridad", "Disponibilidad", "Seleccionada"], (state.cloud.alternatives || []).map((a) => [a.name, a.service, a.cost, a.security, a.availability, a.selected ? "Sí" : "No"]), { fontSize: 6.6 });
  subheading("Fuente de los costos");
  paragraph((state.cloud.alternatives || []).map((a) => `${a.name}: ${a.cost} (${a.costSource})`).join(". ") + ".");
  subheading("Justificación de la selección");
  paragraph(state.cloud.justification);

  /* -------- 4. NIST -------- */
  heading(4, "Controles NIST y defensa en profundidad");
  paragraph(`Se registran ${c.controlsTotal} controles aplicables de NIST SP 800-53 Rev. 5, de los cuales ${c.implemented} están implementados (${c.controlPct}%). Cada control declara el riesgo mitigado, el punto de aplicación, la capa y el requerimiento asociado.`);
  table(["Código", "Control", "Riesgo mitigado", "Punto de aplicación", "Capa", "Req.", "Evidencia"], (state.nist || []).map((n) => [n.code, n.name, n.risk, n.point, n.layer, n.requirement, n.evidence]), { fontSize: 6.3 });
  subheading("Integración por capas");
  table(["Capa", "Objetivo", "Rol técnico", "Controles"], (state.layers || []).map((l) => [l.name, l.objective, l.technicalRole, (l.controls || []).join(", ")]), { fontSize: 6.9 });

  /* -------- 5. Implementación -------- */
  heading(5, "Implementación y evidencias");
  subheading("Topología");
  paragraph(state.implementation?.topology || state.overview.architectureSummary);
  subheading("Security Groups");
  table(["Security Group", "Dirección", "Protocolo", "Puerto", "Origen / destino", "Propósito"], (state.implementation?.securityGroups || []).map((r) => [r.name, r.direction, r.protocol, r.port, r.source, r.purpose]), { fontSize: 6.8 });
  subheading("Endurecimiento de los sistemas operativos");
  table(["Control", "Configuración", "Evidencia"], (state.implementation?.hardening || []).map((r) => [r.control, r.config, r.evidence]), { fontSize: 6.6 });
  subheading("Disponibilidad");
  table(["Medida", "Detalle", "Efecto"], (state.implementation?.availability || []).map((r) => [r.measure, r.detail, r.effect]), { fontSize: 6.8 });
  subheading("Respaldos");
  table(["Ítem", "Valor"], (state.implementation?.backups || []).map((r) => [r.item, r.value]), { fontSize: 7.2 });
  subheading("Evidencias técnicas");
  table(["ID", "Evidencia", "Descripción", "Referencia", "NIST"], (state.evidences || []).map((e) => [e.id, e.title, e.description, e.ref, e.nist]), { fontSize: 6.7 });

  /* -------- 6. Validación -------- */
  heading(6, "Validación, hallazgos y contraste");
  paragraph(`Se ejecutaron ${c.totalTests} pruebas: ${c.testPassed} aprobadas, ${c.testFailed} fallidas y ${c.testPending} pendientes. Cada prueba registra objetivo, comando, resultado esperado, resultado obtenido, evidencia y control NIST. Los hallazgos se clasifican como falla, desviación, comportamiento esperado o riesgo.`);
  table(["ID", "Prueba", "Comando", "Esperado", "Obtenido", "Resultado", "NIST"], (state.tests || []).map((t) => [t.id, t.name, t.command, t.expected, t.obtained, t.result, t.nist]), { fontSize: 6.3 });
  subheading("Hallazgos técnicos");
  table(["ID", "Hallazgo", "Tipo", "Impacto", "Acción", "Estado"], (state.findings || []).map((f) => [f.id, f.title, f.type, f.impact, f.action, f.status]), { fontSize: 6.5 });
  subheading("Análisis CIA");
  table(["Dimensión", "Controles", "Impacto operativo"], (state.cia || []).map((r) => [r.dimension, r.controls, r.impact]), { fontSize: 6.8 });
  subheading("Contraste con NIST");
  paragraph((state.layers || []).map((l) => `${l.name}: ${(l.controls || []).length} controles (${l.technicalRole})`).join(". ") + ".");

  /* -------- 7. Evaluación final -------- */
  heading(7, "Evaluación final y continuidad");
  subheading("Riesgos residuales");
  table(["ID", "Riesgo", "P", "I", "Nivel", "Control", "Acción", "Estado"], (state.residualRisks || []).map((r) => [r.id, r.risk, r.probability, r.impact, r.level, r.control, r.action, r.status]), { fontSize: 6.4 });
  subheading("Gobierno TI");
  table(["Dominio", "Práctica", "Evidencia / NIST", "Métrica"], (state.governance || []).map((g) => [g.domain, g.practice, g.evidence, g.metric]), { fontSize: 6.7 });
  subheading("Acciones de mejora");
  table(["ID", "Acción", "Riesgo", "NIST", "Impacto", "Estado"], (state.improvements || []).map((i) => [i.id, i.action, i.risk, i.nist, i.impact, i.status]), { fontSize: 6.6 });
  subheading("Conclusión");
  paragraph(state.overview.conclusion);
  paragraph(`Documento generado el ${fmtDateTime(generated)} desde ${meta.systemUrl}. Repositorio: ${meta.repoUrl}. No contiene llaves privadas, secretos MFA ni códigos de emergencia.`, { size: 8.2, color: [90, 107, 127] });

  /* -------- pie de página -------- */
  const pages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= pages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(216, 224, 234);
    doc.setLineWidth(0.2);
    doc.line(M, H - 13, W - M, H - 13);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(120, 135, 155);
    doc.text(safe(`TI3062-05 · ${meta.projectName} · ${meta.student}`), M, H - 8);
    doc.text(`Página ${p} de ${pages}`, W - M, H - 8, { align: "right" });
    if (p > 1) {
      doc.text(safe(`Documento técnico generado por el sistema · ${meta.systemUrl}`), M, 9);
      doc.setDrawColor(235, 240, 246);
      doc.line(M, 11, W - M, 11);
    }
  }

  doc.save(`TI3062-05_Documento_Tecnico_${todayISO()}.pdf`);
  toast("Documento PDF generado desde el estado actual.");
}
