// =============================================================
//  Gerar Report — Resumo Executivo (.pptx)
//  Reproduz fielmente o "Modelo Apresentação - Report" da Rede D'Or.
//  Canvas 13.333" x 7.5" (16:9). Fonte base: Verdana.
// =============================================================

// Paleta corporativa (extraída do tema do modelo)
const RPT = {
  title:  "004593", // azul do título "RESUMO EXECUTIVO"
  blue:   "005EB8", // azul das barras de cabeçalho / eixo (tx2/dk2)
  navy:   "002855", // azul-escuro (dk1)
  green:  "00B34A", // concluído / no prazo
  greenChk:"00B050",// verde do "check" (concluído)
  red:    "FF0000", // fora do prazo
  amber:  "FFC000", // risco de atraso / ponto crítico
  ink:    "000000", // texto preto do corpo
  white:  "FFFFFF",
  boxFill:"F2F2F2", // caixas do cabeçalho (bg1 lumMod 95%)
  boxBord:"A6A6A6", // borda das caixas
  border: "808080", // bordas dos cabeçalhos das colunas
  tab:    "808080", // aba cinza "Cronograma:" (bg1 lumMod 50%)
  track:  "D9D9D9", // trilho do cronograma (bg1 lumMod 85%)
  muted:  "595959",
};

// Cor do círculo de Status (Wingdings ● do modelo)
const RPT_STATUS_COLOR = {
  backlog:              "9AA6B8",
  mapeamento:           "71C5E8",
  desenvolvimento:      "005EB8",
  qa:                   "8E72DD",
  homologacao:          "009681",
  "operacao-assistida": "2CD5C4",
  atrasado:             "FF0000",
  pausado:              "FFFFFF",
  despriorizado:        "A99FB3",
  descontinuado:        "B89A93",
  concluido:            "00B34A",
};

const FONT = "Verdana";

// ---- helpers ----
async function rptLoadImage(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => resolve(null);
      fr.readAsDataURL(blob);
    });
  } catch (e) { return null; }
}

function rptShortDate(iso) {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}`;
}

// Linhas (bullets) de uma coluna a partir de uma lista de atividades
function rptColumnLines(acts, { showProgress } = {}) {
  if (!acts.length) {
    return [{ text: "—", options: { color: RPT.muted, fontSize: 9.5, bullet: false } }];
  }
  const lines = [];
  acts.forEach((a) => {
    let label = a.name || "Atividade";
    if (showProgress && typeof a.progress === "number") label += `  ·  ${a.progress}%`;
    const dt = rptShortDate(a.end || a.start);
    if (dt) label += `   (${dt})`;
    lines.push({
      text: label,
      options: {
        bullet: { code: "2022", indent: 12 },
        fontSize: 9.5,
        color: RPT.ink,
        paraSpaceAfter: 5,
        breakLine: true,
      },
    });
    if (a.notes) {
      lines.push({
        text: a.notes,
        options: { fontSize: 8, color: RPT.muted, indentLevel: 1, paraSpaceAfter: 7, breakLine: true, bullet: false },
      });
    }
  });
  return lines;
}

// =============================================================
//  Monta um slide do report para um projeto
// =============================================================
async function buildReportSlide(pptx, project, logo, mark) {
  const slide = pptx.addSlide();
  slide.background = { color: "FFFFFF" };

  const SW = 13.333;
  const M = 0.27;

  // ---------- Cabeçalho: marca + título + logo ----------
  if (mark) {
    slide.addImage({ data: mark, x: 0.18, y: 0.28, w: 0.50, h: 0.50 });
  }
  slide.addText("RESUMO EXECUTIVO", {
    x: mark ? 0.78 : M, y: 0.28, w: 8, h: 0.50,
    fontFace: FONT, fontSize: 22, bold: true, color: RPT.title, align: "left", valign: "middle",
  });
  if (logo) {
    const lw = 1.70, lh = lw * (145 / 600);
    slide.addImage({ data: logo, x: SW - M - lw, y: 0.34, w: lw, h: lh });
  } else {
    slide.addText("REDE D'OR", { x: SW - M - 2.0, y: 0.34, w: 2.0, h: 0.42, fontFace: FONT, fontSize: 18, bold: true, color: RPT.blue, align: "right", valign: "middle" });
  }

  // ---------- Bloco PROJETO + Data de entrega + Status (3 caixas cinza) ----------
  const blockY = 0.92, blockH = 0.98;
  const projW = 9.14;
  const dataX = 9.47, dataW = 2.09;
  const statusX = 11.63, statusW = SW - M - statusX; // ~1.43

  // caixa do projeto
  slide.addShape(pptx.ShapeType.rect, { x: M, y: blockY, w: projW, h: blockH, fill: { color: RPT.boxFill }, line: { color: RPT.boxBord, width: 1 } });
  slide.addText([
    { text: `PROJETO "${project.name || "Nome do Projeto"}"`, options: { fontSize: 16, bold: true, color: RPT.ink, breakLine: true } },
    { text: (project.description || "Objetivo do projeto"), options: { fontSize: 11, color: RPT.ink, paraSpaceBefore: 3 } },
  ], { x: M + 0.14, y: blockY, w: projW - 0.28, h: blockH, valign: "top", align: "left", fontFace: FONT, margin: [6, 4, 4, 4] });

  // caixa Data de entrega
  const endTxt = project.endDate ? fmtDate(project.endDate) : "A definir";
  slide.addShape(pptx.ShapeType.rect, { x: dataX, y: blockY, w: dataW, h: blockH, fill: { color: RPT.boxFill }, line: { color: RPT.boxBord, width: 1 } });
  slide.addText([
    { text: "Data de entrega:", options: { fontSize: 12, bold: true, color: RPT.ink, breakLine: true } },
    { text: endTxt, options: { fontSize: 13, bold: true, color: RPT.navy, paraSpaceBefore: 6 } },
  ], { x: dataX + 0.12, y: blockY, w: dataW - 0.24, h: blockH, align: "left", valign: "top", fontFace: FONT, margin: [8, 4, 4, 4] });

  // caixa Status (rótulo + círculo colorido)
  const stId = (typeof computeOverallStatus === "function") ? computeOverallStatus(project) : (project.status || "backlog");
  const stColor = RPT_STATUS_COLOR[stId] || RPT.muted;
  slide.addShape(pptx.ShapeType.rect, { x: statusX, y: blockY, w: statusW, h: blockH, fill: { color: RPT.boxFill }, line: { color: RPT.boxBord, width: 1 } });
  slide.addText("Status:", { x: statusX + 0.12, y: blockY + 0.10, w: statusW - 0.24, h: 0.26, fontSize: 12, bold: true, color: RPT.ink, align: "left", valign: "top", fontFace: FONT });
  const cd = 0.40;
  slide.addShape(pptx.ShapeType.ellipse, {
    x: statusX + (statusW - cd) / 2, y: blockY + 0.46, w: cd, h: cd,
    fill: { color: stColor }, line: { color: RPT.border, width: 1 },
  });

  // ---------- 3 colunas ----------
  const acts = (project.activities || []).slice();
  const done = acts.filter(a => a.status === "concluido" || (a.progress || 0) >= 100);
  const critical = acts.filter(a => a.status === "atrasado" || a.status === "pausado");
  const next = acts.filter(a => !done.includes(a) && !critical.includes(a) && a.status !== "despriorizado" && a.status !== "descontinuado");

  const colXs = [0.27, 4.55, 8.83];
  const colW = 4.17;
  const headY = 1.96, headH = 0.50;
  const bodyY = headY + headH;          // 2.46
  const bodyBottom = 5.98;
  const bodyH = bodyBottom - bodyY;

  const cols = [
    { x: colXs[0], title: "Entregue:", sub: "(Ações realizadas para cumprimento do projeto)", lines: rptColumnLines(done) },
    { x: colXs[1], title: "Próximos Passos:", sub: "(Ações necessárias para atingir data do projeto)", lines: rptColumnLines(next, { showProgress: true }) },
    { x: colXs[2], title: "Pontos Críticos:", sub: "(Fatores críticos e impeditivos para o projeto)", lines: rptColumnLines(critical) },
  ];

  cols.forEach(c => {
    // cabeçalho azul
    slide.addShape(pptx.ShapeType.rect, { x: c.x, y: headY, w: colW, h: headH, fill: { color: RPT.blue }, line: { color: RPT.white, width: 0.5 } });
    slide.addText([
      { text: c.title, options: { fontSize: 11, bold: true, color: RPT.white, breakLine: true } },
      { text: c.sub, options: { fontSize: 7, color: RPT.white } },
    ], { x: c.x + 0.10, y: headY, w: colW - 0.20, h: headH, align: "left", valign: "middle", fontFace: FONT });
    // caixa de conteúdo
    slide.addShape(pptx.ShapeType.rect, { x: c.x, y: bodyY, w: colW, h: bodyH, fill: { color: RPT.white }, line: { color: RPT.boxBord, width: 1 } });
    slide.addText(c.lines, { x: c.x + 0.14, y: bodyY + 0.12, w: colW - 0.28, h: bodyH - 0.24, align: "left", valign: "top", fontFace: FONT });
  });

  // ---------- Cronograma ----------
  const bandY = 6.30, bandH = 0.78;
  const labelW = 1.46;
  // aba cinza "Cronograma:"
  slide.addShape(pptx.ShapeType.rect, { x: M, y: bandY, w: labelW, h: bandH, fill: { color: RPT.tab } });
  slide.addText("Cronograma:", { x: M + 0.08, y: bandY, w: labelW - 0.12, h: bandH, fontSize: 11, bold: true, color: RPT.white, align: "left", valign: "middle", fontFace: FONT });
  // trilho cinza-claro
  const trackX = M + labelW + 0.10;          // ~1.83
  const trackW = SW - M - trackX;            // ~11.23
  slide.addShape(pptx.ShapeType.rect, { x: trackX, y: bandY, w: trackW, h: bandH, fill: { color: RPT.track } });

  // Pontos do cronograma: Kick Off (início) + marcos + Entrega (fim)
  const startD = project.startDate ? new Date(project.startDate) : null;
  const endD = project.endDate ? new Date(project.endDate) : null;
  const msActs = acts.filter(a => a.type === "milestone" && (a.start || a.end));

  let points = [];
  if (startD) points.push({ date: startD, label: "Reunião Kick Off" });
  msActs.forEach(a => { const dd = new Date(a.end || a.start); if (!Number.isNaN(dd.getTime())) points.push({ date: dd, label: a.name, status: a.status }); });
  if (endD) points.push({ date: endD, label: "Entrega do projeto", end: true });
  else points.push({ date: null, label: "Entrega do projeto", end: true, tbd: true });

  // eixo azul com seta
  const axisY = bandY + 0.38;                // 6.68
  const axisX0 = trackX + 0.34, axisX1 = SW - M - 0.40;
  const axisW = axisX1 - axisX0;
  slide.addShape(pptx.ShapeType.line, { x: axisX0, y: axisY, w: axisW, h: 0, line: { color: RPT.blue, width: 2.25, endArrowType: "triangle" } });

  const datedPts = points.filter(p => p.date);
  const minT = datedPts.length ? Math.min(...datedPts.map(p => p.date.getTime())) : 0;
  const maxT = datedPts.length ? Math.max(...datedPts.map(p => p.date.getTime())) : 1;
  const span = Math.max(1, maxT - minT);
  const fracOf = (p, i) => {
    if (p.date) return (p.date.getTime() - minT) / span;
    return points.length > 1 ? i / (points.length - 1) : 1;
  };

  points.forEach((p, i) => {
    const frac = Math.min(1, Math.max(0, fracOf(p, i))) * 0.96; // deixa folga p/ a seta
    const cx = axisX0 + frac * axisW;
    const past = p.date && p.date.getTime() <= Date.now();
    const dColor = (p.tbd || (p.end && !past)) ? RPT.white : (past ? RPT.green : RPT.white);
    const ds = 0.17;
    slide.addShape(pptx.ShapeType.diamond, { x: cx - ds / 2, y: axisY - ds / 2, w: ds, h: ds, fill: { color: dColor }, line: { color: RPT.blue, width: 2 } });
    // data acima
    const dTxt = p.tbd ? "TBD" : rptShortDate(p.date.toISOString().slice(0, 10));
    slide.addText(dTxt, { x: cx - 0.6, y: bandY + 0.02, w: 1.2, h: 0.18, fontSize: 7.5, bold: true, color: RPT.navy, align: "center", valign: "middle", fontFace: FONT });
    // nome abaixo
    slide.addText(p.label, { x: cx - 0.9, y: axisY + 0.11, w: 1.8, h: 0.26, fontSize: 7.5, color: RPT.ink, align: "center", valign: "top", fontFace: FONT });
  });

  // Marcador "Estamos aqui" — acima do trilho, na posição do % geral
  const prog = (typeof computeOverallProgress === "function") ? computeOverallProgress(project) : (project.progress || 0);
  const px = axisX0 + (prog / 100) * 0.96 * axisW;
  const labW = 1.6;
  const labX = Math.min(Math.max(px - labW / 2, trackX), SW - M - labW);
  slide.addText(`Estamos aqui · ${prog}%`, { x: labX, y: 6.02, w: labW, h: 0.20, fontSize: 7.5, bold: true, color: RPT.muted, align: "center", valign: "middle", fontFace: FONT });
  slide.addShape(pptx.ShapeType.triangle, { x: px - 0.07, y: 6.20, w: 0.14, h: 0.10, rotate: 180, fill: { color: RPT.muted } });

  // ---------- Legenda ----------
  const legY = 7.16;
  slide.addText("Legenda:", { x: M, y: legY, w: 0.78, h: 0.22, fontSize: 7.5, bold: true, color: RPT.navy, align: "left", valign: "middle", fontFace: FONT });
  const legend = [
    { t: "Concluído", color: RPT.greenChk, check: true },
    { t: "Pausado", color: RPT.boxBord },
    { t: "Não iniciado", color: RPT.navy },
    { t: "No prazo e/ou sem ponto de atenção", color: RPT.green },
    { t: "Fora do prazo", color: RPT.red },
    { t: "Risco de atraso e/ou Ponto crítico", color: RPT.amber },
  ];
  let lx = M + 0.78;
  legend.forEach(item => {
    if (item.check) {
      slide.addText("✔", { x: lx - 0.02, y: legY - 0.03, w: 0.20, h: 0.26, fontSize: 10, bold: true, color: item.color, align: "center", valign: "middle", fontFace: FONT });
    } else {
      slide.addShape(pptx.ShapeType.ellipse, { x: lx + 0.02, y: legY + 0.055, w: 0.11, h: 0.11, fill: { color: item.color }, line: { type: "none" } });
    }
    slide.addText(item.t, { x: lx + 0.17, y: legY, w: 4, h: 0.22, fontSize: 7.5, color: RPT.ink, align: "left", valign: "middle", fontFace: FONT });
    lx += 0.30 + item.t.length * 0.059;
  });

  const safe = (project.name || "Projeto").replace(/[^\w\sÀ-ÿ-]/g, "").trim().slice(0, 60).replace(/\s+/g, "_");
  slide._rptSafeName = safe || "Projeto";
}

// Gera o .pptx — aceita 1 projeto ou uma lista (1 slide por projeto).
async function generateProjectReport(projectsInput) {
  const list = Array.isArray(projectsInput) ? projectsInput.filter(Boolean) : (projectsInput ? [projectsInput] : []);
  if (!list.length) { alert("Selecione ao menos um projeto para gerar o report."); return; }
  if (!window.PptxGenJS) { alert("Biblioteca de PPTX ainda carregando. Tente novamente em instantes."); return; }

  const pptx = new window.PptxGenJS();
  pptx.defineLayout({ name: "RD16x9", width: 13.333, height: 7.5 });
  pptx.layout = "RD16x9";
  pptx.author = "Cockpit de Projetos · GPN";
  pptx.company = "Rede D'Or São Luiz";

  const logoUrl = (window.__resources && window.__resources.rededorLogo) || "assets/rede-dor-logo.png";
  const markUrl = (window.__resources && window.__resources.rededorMark) || "assets/rede-dor-mark.png";
  const logo = await rptLoadImage(logoUrl);
  const mark = await rptLoadImage(markUrl);

  for (const project of list) {
    await buildReportSlide(pptx, project, logo, mark);
  }

  let fileName;
  if (list.length === 1) {
    const safe = (list[0].name || "Projeto").replace(/[^\w\sÀ-ÿ-]/g, "").trim().slice(0, 60).replace(/\s+/g, "_");
    fileName = `Resumo_Executivo_${safe || "Projeto"}.pptx`;
  } else {
    fileName = `Resumo_Executivo_${list.length}_projetos.pptx`;
  }
  await pptx.writeFile({ fileName });
}

window.generateProjectReport = generateProjectReport;
