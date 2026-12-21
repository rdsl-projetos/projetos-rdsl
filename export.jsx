// =============================================================
//  Exports — XLSX (planilha) + PDF (one-page via print)
// =============================================================

// Constrói o histórico legível
function pushHistory(project, entry) {
  const h = project.history || [];
  return {
    ...project,
    history: [
      { id: newId(), at: new Date().toISOString(), author: "Você", ...entry },
      ...h,
    ].slice(0, 200), // mantém histórico enxuto
  };
}

// ---------- Exportar planilha XLSX ----------
// Rótulos: a planilha deve refletir EXATAMENTE o que o board mostra.
// Projeto -> lista STATUS; Atividade -> lista ACTIVITY_STATUS (listas distintas).
const projStatusLabel = (p) => {
  const id = (p.status && STATUS_BY_ID[p.status]) ? p.status : computeOverallStatus(p);
  return STATUS_BY_ID[id]?.label || id || "";
};
const actStatusLabel = (a) =>
  ACTIVITY_STATUS_BY_ID[a.status]?.label || STATUS_BY_ID[a.status]?.label || a.status || "";

function exportToXLSX(projects) {
  const XLSX = window.XLSX;

  // Aba 1 — Projetos (cabeçalho, uma linha por projeto)
  const projRows = projects.map(p => ({
    "Projeto":         p.name,
    "Descrição":       p.description || "",
    "Área":            p.area,
    "Focal":           p.focal,
    "Resp. Projetos":  p.projectLead,
    "Resp. Dados":     p.dataLead,
    "Data Início":     p.startDate,
    "Data Fim":        p.endDate,
    "% Avanço":        computeOverallProgress(p),
    "Status":          projStatusLabel(p),
    "Atividades":      (p.activities || []).length,
    "Documentos":      (p.documents || []).length,
  }));

  // Aba 2 — Atividades (uma linha por atividade)
  const actRows = [];
  for (const p of projects) {
    const acts = p.activities || [];
    const numById = {};
    acts.forEach((a, i) => { numById[a.id] = i + 1; });
    acts.forEach((a, i) => {
      actRows.push({
        "Projeto":      p.name,
        "Área":         p.area,
        "#":            i + 1,
        "Atividade":    a.name,
        "Tipo":         a.type === "milestone" ? "Marco" : "Tarefa",
        "Responsável":  a.owner || "",
        "Início":       a.start,
        "Fim":          a.end,
        "% Avanço":     a.progress || 0,
        "Status":       actStatusLabel(a),
        "Predecessoras":(a.predecessors || []).map(id => numById[id]).filter(Boolean).sort((x, y) => x - y).join(", "),
        "Notas":        a.notes || "",
        "Comentários":  (a.comments || []).length,
      });
    });
  }

  // Aba 3 — Documentos
  const docRows = [];
  for (const p of projects) {
    for (const doc of (p.documents || [])) {
      docRows.push({
        "Projeto":     p.name,
        "Área":        p.area,
        "Documento":   doc.name,
        "Tipo":        doc.type,
        "Tamanho (KB)":Math.round((doc.size || 0)/1024),
        "Anexado em":  doc.uploadedAt,
      });
    }
  }

  const wb = XLSX.utils.book_new();
  const wsP = XLSX.utils.json_to_sheet(projRows);
  const wsA = XLSX.utils.json_to_sheet(actRows);
  const wsD = XLSX.utils.json_to_sheet(docRows);

  // Larguras razoáveis
  wsP["!cols"] = [{wch:40},{wch:50},{wch:16},{wch:20},{wch:20},{wch:20},{wch:12},{wch:12},{wch:10},{wch:14},{wch:11},{wch:11}];
  wsA["!cols"] = [{wch:40},{wch:16},{wch:38},{wch:10},{wch:20},{wch:12},{wch:12},{wch:10},{wch:14},{wch:40},{wch:12}];
  wsD["!cols"] = [{wch:40},{wch:16},{wch:38},{wch:8},{wch:12},{wch:12}];

  XLSX.utils.book_append_sheet(wb, wsP, "Projetos");
  XLSX.utils.book_append_sheet(wb, wsA, "Atividades");
  XLSX.utils.book_append_sheet(wb, wsD, "Documentos");

  const today = new Date().toISOString().slice(0,10);
  XLSX.writeFile(wb, `Board_de_Projetos_${today}.xlsx`);
}

// ---------- Exportar one-page report PDF ----------
function exportOnePageReport(project) {
  if (!project) return;
  // Marca body para esconder elementos fora do report; o relatório usa o próprio HTML
  document.body.classList.add("printing");
  // Garante que o painel atual fica visível: marca-o com "print-keep"
  document.querySelectorAll(".panel").forEach(p => p.classList.remove("print-keep"));
  // Os 3 painéis do projeto selecionado (header, atividades, docs) são os filhos diretos depois da tabela
  // Aqui marcamos KPIs + detalhe + cronograma + docs como mantidos
  const main = document.querySelector(".workspace");
  if (main) {
    // Mantém apenas os blocos do detalhe e KPIs
    [...main.children].forEach(child => {
      if (child.classList?.contains("kpi-row")) child.classList.add("print-keep-parent");
    });
    // Esconde tabela de portfólio
    const portfolio = main.querySelector(".panel:nth-child(2)");
    if (portfolio) portfolio.classList.add("print-hide");
    // Marca como print-keep os 3 painéis do detalhe (após a tabela)
    const panels = [...main.querySelectorAll(".panel")];
    panels.forEach((p, i) => { if (i > 0) p.classList.add("print-keep"); });
  }
  // injeta cabeçalho de relatório
  let header = document.querySelector(".report-header");
  if (!header) {
    header = document.createElement("div");
    header.className = "report-header";
    document.querySelector(".workspace")?.prepend(header);
  }
  header.innerHTML = `
    <div>
      <h1>Cockpit · ${project.name}</h1>
      <div style="font-size:11px;color:#44546a;margin-top:2px">
        ${project.area} · Focal: ${project.focal || "—"} · Resp. Projetos: ${project.projectLead || "—"}
      </div>
    </div>
    <div class="meta" style="text-align:right">
      <div style="font-size:13px;font-weight:600;color:#005EB8">${computeOverallProgress(project)}% concluído</div>
      <div>Relatório gerado em ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}</div>
    </div>
  `;

  // chama print e remove a classe quando terminar
  const restore = () => {
    document.body.classList.remove("printing");
    document.querySelector(".panel.print-hide")?.classList.remove("print-hide");
    document.querySelectorAll(".panel.print-keep").forEach(p => p.classList.remove("print-keep"));
    window.removeEventListener("afterprint", restore);
  };
  window.addEventListener("afterprint", restore);

  setTimeout(() => window.print(), 100);
}

window.pushHistory = pushHistory;
window.exportToXLSX = exportToXLSX;
window.exportOnePageReport = exportOnePageReport;
