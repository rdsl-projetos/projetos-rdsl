// =============================================================
//  Detalhe do projeto: cabeçalho + atividades + gantt + docs
// =============================================================

const { useState: useStateD, useRef: useRefD, useEffect: useEffectD, useMemo: useMemoD, useLayoutEffect: useLayoutEffectD } = React;

// ------------ Componente "InlineEditable" ------------
function InlineEditable({ value, onChange, placeholder, multiline, style, className }) {
  const ref = useRefD(null);
  return React.createElement(multiline ? "div" : "span", {
    ref,
    className: "inline-edit " + (className || ""),
    contentEditable: true,
    suppressContentEditableWarning: true,
    spellCheck: false,
    style,
    onBlur: (e) => {
      const text = e.currentTarget.innerText;
      if (text !== value) onChange(text);
    },
    onKeyDown: (e) => {
      if (e.key === "Enter" && !multiline) { e.preventDefault(); e.currentTarget.blur(); }
      if (e.key === "Escape") {
        e.currentTarget.innerText = value || "";
        e.currentTarget.blur();
      }
    },
    "data-placeholder": placeholder,
    children: value || placeholder || "",
  });
}

// ------------ Detail Header ------------
function DetailHeader({ project, onEdit, onUpdate, onOpenDrawer, onExportPDF }) {
  const overall = computeOverallProgress(project);
  const status = computeOverallStatus(project);

  const totalDays = daysBetween(project.startDate, project.endDate);
  const hasDates  = !!(project.startDate && project.endDate) && Number.isFinite(totalDays);
  const elapsed   = hasDates ? Math.max(0, Math.min(totalDays, daysBetween(project.startDate, new Date().toISOString().slice(0,10)))) : 0;
  const timePct   = hasDates && totalDays > 0 ? Math.round((elapsed / totalDays) * 100) : 0;

  const done   = (project.activities || []).filter(a => a.status === "concluido").length;
  const total  = (project.activities || []).length;
  const commentsCount = (project.comments || []).length
    + (project.activities || []).reduce((s, a) => s + ((a.comments || []).length), 0);

  return (
    <div className="detail-header">
      <div className="detail-title-block">
        <div className="eyebrow">
          <AreaTag area={project.area} />
          {project.classification && <><span>·</span><span className="class-tag">{project.classification}</span></>}
          <span>·</span>
          <StatusPill status={status} />
          {hasDates && <>
            <span>·</span>
            <span style={{fontVariantNumeric:"tabular-nums"}}>{fmtDateLong(project.startDate)} → {fmtDateLong(project.endDate)}</span>
          </>}
        </div>
        <h2>
          <InlineEditable value={project.name} placeholder="Nome do projeto"
            onChange={(v) => onUpdate({ ...project, name: v || project.name })} />
        </h2>
        <div className="detail-textos">
          <div className="meta-texto">
            <span className="lbl">Descrição</span>
            <div className="desc">
              <InlineEditable value={project.description} placeholder="Adicione uma descrição…" multiline
                onChange={(v) => onUpdate({ ...project, description: v })} />
            </div>
          </div>
          <div className="meta-texto">
            <span className="lbl">Resultado esperado</span>
            <p className={"val-texto" + (project.expectedResult ? "" : " vazio")}>
              {project.expectedResult || "não informado"}
            </p>
          </div>
          <div className="meta-texto">
            <span className="lbl">O que fazer</span>
            <p className={"val-texto" + (project.whatToDo ? "" : " vazio")}>
              {project.whatToDo || "não informado"}
            </p>
          </div>
          <div className="meta-texto">
            <span className="lbl">Como fazer (descritivo técnico)</span>
            <p className={"val-texto" + (project.howToDo ? "" : " vazio")}>
              {project.howToDo || "não informado"}
            </p>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn" onClick={onEdit}><I.edit /> Editar campos do projeto</button>
          <button className="btn" onClick={() => onOpenDrawer("comments")}>
            💬 Comentários
            {commentsCount > 0 && <span style={{
              background:"var(--accent)",color:"#fff",borderRadius:10,padding:"1px 7px",
              fontSize:10,fontWeight:700,marginLeft:4
            }}>{commentsCount}</span>}
          </button>
          <button className="btn" onClick={() => onOpenDrawer("history")}>
            🕘 Histórico
          </button>
        </div>
      </div>

      <div className="detail-meta">
        <div className="meta-field">
          <span className="lbl">Área demandante</span>
          <span className="val"><I.building /> {project.area || "—"}{project.eficiencia && <span className="tag efic" style={{marginLeft:8}}>Eficiência</span>}</span>
        </div>
        <div className="meta-field">
          <span className="lbl">Focal da área</span>
          <span className="val"><Person name={project.focal} /></span>
        </div>
        <div className="meta-field">
          <span className="lbl">Responsável de Projetos</span>
          <span className="val"><Person name={project.projectLead} /></span>
        </div>
        <div className="meta-field">
          <span className="lbl">Responsável de Dados</span>
          <span className="val"><Person name={project.dataLead} /></span>
        </div>
        {project.involvedAreas && (
          <div className="meta-field" style={{gridColumn:"1 / -1"}}>
            <span className="lbl">Áreas envolvidas</span>
            <span className="val">{project.involvedAreas}</span>
          </div>
        )}
        <div className="meta-field">
          <span className="lbl">Data de Início</span>
          <span className="val"><I.calendar /> {fmtDateLong(project.startDate)}</span>
        </div>
        <div className="meta-field">
          <span className="lbl">Data de Fim</span>
          <span className="val"><I.calendar /> {fmtDateLong(project.endDate)}</span>
        </div>

        {/* ----- Caracterização da demanda ----- */}
        <div className="meta-field">
          <span className="lbl">Prioridade</span>
          <span className="val">
            {project.priority
              ? <span className={"erp-chip " + ({ "Crítica": "danger", "Alta": "warn", "Média": "accent", "Baixa": "neutral" }[project.priority] || "neutral")}>
                  {project.priority}
                </span>
              : "—"}
          </span>
        </div>
        <div className="meta-field">
          <span className="lbl">Trimestre de entrega</span>
          <span className="val">{project.deliveryQuarter || "—"}</span>
        </div>
        <div className="meta-field">
          <span className="lbl">Complexidade</span>
          <span className="val">{project.complexity || "—"}</span>
        </div>
        <div className="meta-field">
          <span className="lbl">Tipo de solução</span>
          <span className="val">{project.solutionType || "—"}</span>
        </div>
        <div className="meta-field">
          <span className="lbl">Ferramenta</span>
          <span className="val">{project.tool || "—"}</span>
        </div>
        <div className="meta-field">
          <span className="lbl">Dependência de TI</span>
          <span className="val">{project.itDependency || "—"}</span>
        </div>
        <div className="meta-field">
          <span className="lbl">HCs envolvidos no processo</span>
          <span className="val">{project.headcount || "—"}</span>
        </div>
        <div className="meta-field">
          <span className="lbl">Tempo mensal despendido</span>
          <span className="val">{project.monthlyTime || "—"}</span>
        </div>

      </div>

      <div className="detail-progress-block">
        <div className="detail-progress">
          <div className="kpi-label">Avanço geral</div>
          <div className="num-big">{overall}<small>%</small></div>
          <BarraAvanco valor={overall} altura={9}
                       rotulo="Avanço do projeto"
                       onChange={(v) => onUpdate({ ...project, progress: v })} />
        </div>
        <div className="mini-stat">
          <div className="lbl">Atividades</div>
          <div className="val">{done} <span style={{color:"var(--text-3)",fontWeight:500}}>/ {total}</span></div>
          <div className="sub">concluídas</div>
        </div>
        <div className="mini-stat">
          <div className="lbl">Tempo decorrido</div>
          <div className="val">{hasDates ? timePct + "%" : "—"}</div>
          <div className="sub">{hasDates ? `${elapsed} de ${totalDays} dias` : "sem datas definidas"}</div>
        </div>
        <div className="mini-stat">
          <div className="lbl">Documentos</div>
          <div className="val">{(project.documents || []).length}</div>
          <div className="sub">anexados ao projeto</div>
        </div>
      </div>
    </div>
  );
}

// ------------ Activities + Gantt ------------
const ROW_H = 48;
const DAY_PX = 6;
// Largura por dia conforme a granularidade do Gantt
const SCALE_PX = { day: 30, week: 12, month: 6 };
const SCALE_LABELS = [
  { id: "day",   label: "Dia" },
  { id: "week",  label: "Semana" },
  { id: "month", label: "Mês" },
];
// Segunda-feira da semana de uma data
const startOfWeek = (dt) => {
  const d2 = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const dow = (d2.getDay() + 6) % 7; // 0 = segunda
  d2.setDate(d2.getDate() - dow);
  return d2;
};

// Caminho ortogonal de uma seta de dependência (Término → Início, estilo MS Project)
function routePath(px, py, sx, sy) {
  const gap = 11;
  if (sx >= px + gap) {
    const midX = px + gap;
    return `M ${px} ${py} H ${midX} V ${sy} H ${sx}`;
  }
  const out  = px + gap;
  const midY = py < sy ? py + ROW_H / 2 : py - ROW_H / 2;
  const back = sx - gap;
  return `M ${px} ${py} H ${out} V ${midY} H ${back} V ${sy} H ${sx}`;
}

function ActivitiesAndGantt({ project, onUpdate, onAddActivity, onEditActivity, onCommentActivity }) {
  // Empilha as atividades em ordem cronológica pela data de entrega:
  // tarefas → data de término (end); marcos → sua data (start).
  const acts = useMemoD(() => {
    const list = project.activities || [];
    const deliveryTs = (a) => {
      const ds = a.type === "milestone" ? a.start : (a.end || a.start);
      const d = parseLocalDate(ds);
      return d ? d.getTime() : Infinity;
    };
    return [...list].sort((a, b) => deliveryTs(a) - deliveryTs(b));
  }, [project.activities]);

  const [scale, setScale] = useStateD(() => {
    try { return localStorage.getItem("gantt-scale") || "month"; } catch { return "month"; }
  });
  const dayPx = SCALE_PX[scale] || SCALE_PX.month;
  const gridPx = scale === "day" ? dayPx : scale === "week" ? dayPx * 7 : dayPx * 30;

  // Alinhamento vertical Gantt ⇄ tabela: as linhas da tabela têm altura
  // variável (nomes longos). Medimos cada linha e aplicamos a mesma altura
  // às linhas do Gantt para que barras e marcos fiquem sempre alinhados.
  const leftBodyRef = useRefD(null);
  const [rowHeights, setRowHeights] = useStateD([]);
  useLayoutEffectD(() => {
    const tb = leftBodyRef.current;
    if (!tb) return;
    const measure = () => {
      const trs = Array.from(tb.querySelectorAll("tr"));
      const hs = trs.map(tr => tr.getBoundingClientRect().height);
      setRowHeights(prev =>
        (prev.length === hs.length && prev.every((v, i) => Math.abs(v - hs[i]) < 0.5))
          ? prev : hs);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(tb);
    Array.from(tb.querySelectorAll("tr")).forEach(tr => ro.observe(tr));
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, [acts, scale, project.id]);

  // Topo acumulado de cada linha (usa alturas medidas; fallback ROW_H).
  const rowGeom = useMemoD(() => {
    const tops = []; let acc = 0;
    for (let i = 0; i < acts.length; i++) {
      tops.push(acc);
      acc += rowHeights[i] || ROW_H;
    }
    return { tops, total: acc || acts.length * ROW_H };
  }, [rowHeights, acts.length]);
  const rowTopOf = (i) => (rowGeom.tops[i] ?? i * ROW_H);
  const rowHOf   = (i) => (rowHeights[i] || ROW_H);
  const setScalePersist = (s) => {
    setScale(s);
    try { localStorage.setItem("gantt-scale", s); } catch {}
  };

  const range = useMemoD(() => {
    let min = parseLocalDate(project.startDate);
    let max = parseLocalDate(project.endDate);
    if (!min || !max) {
      const t = new Date(); t.setHours(0,0,0,0);
      if (!min) min = new Date(t);
      if (!max) max = new Date(t.getFullYear(), t.getMonth() + 3, 0);
    }
    for (const a of acts) {
      const s = parseLocalDate(a.start), e = parseLocalDate(a.end || a.start);
      if (s && s < min) min = s;
      if (e && e > max) max = e;
    }
    const start = new Date(min.getFullYear(), min.getMonth(), 1);
    const end   = new Date(max.getFullYear(), max.getMonth() + 1, 0);
    return { start, end };
  }, [acts, project.startDate, project.endDate]);

  const totalDays = Math.max(1, Math.round((range.end - range.start) / (1000*60*60*24)) + 1);
  const widthPx = totalDays * dayPx;

  const todayDate = new Date(); todayDate.setHours(0,0,0,0);
  const todayOffsetDays = Math.round((todayDate - range.start) / (1000*60*60*24));
  const todayPx = todayOffsetDays * dayPx;
  const todayInRange = todayDate >= range.start && todayDate <= range.end;
  const todayMonth = todayDate.getMonth();
  const todayYear  = todayDate.getFullYear();

  // Colunas do cabeçalho conforme a granularidade (dia / semana / mês)
  const columns = useMemoD(() => {
    const out = [];
    const MS = 1000*60*60*24;
    if (scale === "month") {
      let cur = new Date(range.start);
      while (cur <= range.end) {
        const monthStart = new Date(cur.getFullYear(), cur.getMonth(), 1);
        const monthEnd   = new Date(cur.getFullYear(), cur.getMonth() + 1, 0);
        const startInRange = monthStart < range.start ? range.start : monthStart;
        const endInRange   = monthEnd   > range.end   ? range.end   : monthEnd;
        const days = Math.round((endInRange - startInRange) / MS) + 1;
        out.push({
          label: monthStart.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }).replace(".", "").toUpperCase(),
          widthPx: days * dayPx,
          isToday: (monthStart.getFullYear() === todayYear && monthStart.getMonth() === todayMonth),
        });
        cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
      }
    } else if (scale === "week") {
      let cur = startOfWeek(range.start);
      const todayWk = startOfWeek(todayDate).getTime();
      while (cur <= range.end) {
        const wkStart = cur < range.start ? range.start : cur;
        const wkEndRaw = new Date(cur); wkEndRaw.setDate(wkEndRaw.getDate() + 6);
        const wkEnd = wkEndRaw > range.end ? range.end : wkEndRaw;
        const days = Math.round((wkEnd - wkStart) / MS) + 1;
        out.push({
          label: cur.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", ""),
          widthPx: days * dayPx,
          isToday: cur.getTime() === todayWk,
        });
        cur = new Date(cur); cur.setDate(cur.getDate() + 7);
      }
    } else { // day
      let cur = new Date(range.start);
      const todayTs = todayDate.getTime();
      while (cur <= range.end) {
        const isFirst = cur.getDate() === 1 || out.length === 0;
        out.push({
          label: isFirst
            ? cur.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "")
            : String(cur.getDate()).padStart(2, "0"),
          widthPx: dayPx,
          isToday: cur.getTime() === todayTs,
          strong: cur.getDate() === 1,
        });
        cur = new Date(cur); cur.setDate(cur.getDate() + 1);
      }
    }
    return out;
  }, [range, scale, dayPx]);

  // Numeração das atividades (referência tipo MS Project) + setas de dependência
  const numById = {};
  acts.forEach((a, i) => { numById[a.id] = i + 1; });

  const links = useMemoD(() => {
    const idxById = {};
    acts.forEach((a, i) => { idxById[a.id] = i; });
    const msHalf = 9;
    const geom = (a, i) => {
      const start = parseLocalDate(a.start);
      const offsetDays = Math.round((start - range.start) / (1000*60*60*24));
      const left = offsetDays * dayPx;
      const y = rowTopOf(i) + rowHOf(i) / 2;
      if (a.type === "milestone") return { startX: left - msHalf, finishX: left + msHalf, y };
      const end = parseLocalDate(a.end || a.start);
      const lenDays = Math.max(1, Math.round((end - start) / (1000*60*60*24)) + 1);
      return { startX: left, finishX: left + lenDays * dayPx, y };
    };
    const out = [];
    acts.forEach((a, si) => {
      (a.predecessors || []).forEach(pid => {
        const pi = idxById[pid];
        if (pi === undefined) return;
        const p = acts[pi];
        const pg = geom(p, pi);
        const sg = geom(a, si);
        const conflict = parseLocalDate(a.start) < parseLocalDate(p.end || p.start);
        out.push({ key: `${pid}-${a.id}`, d: routePath(pg.finishX, pg.y, sg.startX - 3, sg.y), conflict });
      });
    });
    return out;
  }, [acts, range, dayPx, rowGeom, rowHeights]);

  const ganttScrollRef = useRefD(null);
  useEffectD(() => {
    if (ganttScrollRef.current && todayInRange) {
      const el = ganttScrollRef.current;
      el.scrollLeft = Math.max(0, todayPx - el.clientWidth * 0.4);
    }
  }, [project.id, scale]); // eslint-disable-line

  const updateAct = (id, patch) => {
    onUpdate({
      ...project,
      activities: acts.map(a => a.id === id ? { ...a, ...patch } : a),
    });
  };

  const deleteAct = (id) => {
    const target = acts.find(a => a.id === id);
    if (!target) return;
    onUpdate({
      ...project,
      activities: acts.filter(a => a.id !== id),
    });
  };

  const { collapsed, toggle } = useCollapsible();

  return (
    <div className={"panel" + (collapsed ? " collapsed" : "")} style={{marginTop:0}}>
      <div className="panel-header">
        <div className="panel-title">
          Cronograma e Atividades
          <span className="count">· {acts.length} atividades</span>
        </div>
        <div className="gantt-scale" role="group" aria-label="Granularidade do cronograma">
          {SCALE_LABELS.map(s => (
            <button key={s.id}
                    className={"scale-btn" + (scale === s.id ? " on" : "")}
                    onClick={() => setScalePersist(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="panel-actions">
          <button className="btn" onClick={() => onAddActivity("milestone")}>◆ Novo marco</button>
          <button className="btn primary" onClick={() => onAddActivity("task")}><I.plus /> Nova atividade</button>
        </div>
        <CollapseToggle collapsed={collapsed} onToggle={toggle} />
      </div>

      <div className="activities-grid" style={{"--row-h": ROW_H + "px"}}>
        {/* LEFT: tabela de atividades */}
        <div className="left">
          <table className="act-tbl">
            <thead>
              <tr>
                <th style={{width:"5%", textAlign:"center"}}>#</th>
                <th style={{width:"29%"}}>Atividade</th>
                <th style={{width:"18%"}}>Responsável</th>
                <th style={{width:"17%"}}>Avanço</th>
                <th style={{width:"15%"}}>Status</th>
                <th style={{width:"16%", textAlign:"center"}}>Ações</th>
              </tr>
            </thead>
            <tbody ref={leftBodyRef}>
              {acts.map((a, idx) => {
                const isLate = a.status === "atrasado";
                const isMs = a.type === "milestone";
                const cls = [];
                if (isLate) cls.push("is-late");
                if (isMs) cls.push("is-milestone");
                const predNums = (a.predecessors || [])
                  .map(id => numById[id]).filter(Boolean).sort((x, y) => x - y);
                return (
                  <tr key={a.id} className={cls.join(" ")}>
                    <td style={{textAlign:"center"}}>
                      <span className="act-num">{idx + 1}</span>
                    </td>
                    <td>
                      <div className="act-name">
                        {a.name}
                        <div className="sub" style={{fontVariantNumeric:"tabular-nums"}}>
                          {isMs ? fmtDate(a.start) : `${fmtDate(a.start)} → ${fmtDate(a.end)}`}
                        </div>
                        {predNums.length > 0 && (
                          <div className="pred-line" title="Predecessoras (Término → Início)">
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                 strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M9 14 4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>
                            </svg>
                            {predNums.join(", ")}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <Person name={a.owner} />
                    </td>
                    <td>
                      {isMs ? (
                        <span style={{color:"var(--text-3)", fontSize:11.5}}>—</span>
                      ) : (
                        <div className="progress-edit">
                          <input type="range" min="0" max="100" step="5"
                                 value={a.progress || 0}
                                 onChange={(e) => {
                                   const v = parseInt(e.target.value, 10);
                                   const patch = { progress: v };
                                   if (v === 100 && a.status !== "concluido") patch.status = "concluido";
                                   if (v < 100 && a.status === "concluido") patch.status = "em-andamento";
                                   updateAct(a.id, patch);
                                 }} />
                          <span className="num">{a.progress || 0}%</span>
                        </div>
                      )}
                    </td>
                    <td>
                      <select className={`inline-select status-pill s-${a.status}`}
                              value={a.status}
                              onChange={(e) => updateAct(a.id, { status: e.target.value })}>
                        {ACTIVITY_STATUS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                      </select>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="iconbtn" title="Comentar"
                                onClick={() => onCommentActivity(a)}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                               stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>
                          </svg>
                          {(a.comments?.length > 0) && (
                            <span className="badge-count">{a.comments.length}</span>
                          )}
                        </button>
                        <button className="iconbtn" title="Editar atividade" onClick={() => onEditActivity(a)}>
                          <I.edit size={14} />
                        </button>
                        <BotaoSegurar className="iconbtn danger" onConfirm={() => deleteAct(a.id)}
                                      title="Segure para excluir a atividade"
                                      ariaLabel={"Segure para excluir " + a.name}>
                          <I.trash size={14} />
                        </BotaoSegurar>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {acts.length === 0 && (
                <tr><td colSpan={6} className="empty-state">Nenhuma atividade. Clique em "Nova atividade" para começar.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* RIGHT: Gantt */}
        {acts.length === 0 ? (
          <div className="gantt-scroll">
            <div className="empty-state" style={{padding:"40px 24px", textAlign:"center"}}>
              Sem cronograma. Adicione atividades para visualizar a linha do tempo.
            </div>
          </div>
        ) : (
        <div className="gantt-scroll" ref={ganttScrollRef}>
          <div style={{ width: widthPx, minWidth: "100%" }}>
            <div className={"gantt-header gantt-header-" + scale}>
              {columns.map((m, i) => (
                <div key={i}
                     className={"gantt-month " + (m.isToday ? "today-month " : "") + (m.strong ? "is-strong" : "")}
                     style={{ width: m.widthPx }}>
                  {m.label}
                </div>
              ))}
            </div>
            <div className="gantt-body" style={{
                   height: rowGeom.total, position: "relative",
                   background: `repeating-linear-gradient(to right, transparent 0, transparent ${gridPx - 1}px, var(--divider) ${gridPx - 1}px, var(--divider) ${gridPx}px)`,
                 }}>
              <svg className="gantt-links" width={widthPx} height={rowGeom.total}
                   style={{position:"absolute", top:0, left:0, overflow:"visible", pointerEvents:"none"}}>
                <defs>
                  <marker id="dep-arrow" markerWidth="9" markerHeight="9" refX="6" refY="3"
                          orient="auto" markerUnits="userSpaceOnUse">
                    <path d="M0,0 L6,3 L0,6 Z" fill="#6c7689" />
                  </marker>
                  <marker id="dep-arrow-late" markerWidth="9" markerHeight="9" refX="6" refY="3"
                          orient="auto" markerUnits="userSpaceOnUse">
                    <path d="M0,0 L6,3 L0,6 Z" fill="#B47E00" />
                  </marker>
                </defs>
                {links.map(l => (
                  <path key={l.key} d={l.d} fill="none"
                        stroke={l.conflict ? "#B47E00" : "#6c7689"}
                        strokeWidth={l.conflict ? 1.6 : 1.3}
                        strokeDasharray={l.conflict ? "4 3" : "none"}
                        markerEnd={`url(#${l.conflict ? "dep-arrow-late" : "dep-arrow"})`} />
                ))}
              </svg>
              {acts.map((a, idx) => {
                const start = parseLocalDate(a.start);
                const isMs = a.type === "milestone";
                const offsetDays = Math.round((start - range.start) / (1000*60*60*24));
                if (isMs) {
                  const left = offsetDays * dayPx;
                  const cls = ["gantt-milestone"];
                  if (a.status === "concluido") cls.push("is-done");
                  else if (a.status === "atrasado") cls.push("is-late");
                  return (
                    <div key={a.id} className="gantt-row" style={{ height: rowHOf(idx) }}>
                      <div className={cls.join(" ")}
                           style={{ left }}
                           onClick={() => onEditActivity(a)}
                           title={`${a.name} · ${fmtDate(a.start)}`}>
                        <span className="ms-label">{a.name}</span>
                      </div>
                    </div>
                  );
                }
                const end = parseLocalDate(a.end);
                const lenDays = Math.max(1, Math.round((end - start) / (1000*60*60*24)) + 1);
                const left = offsetDays * dayPx;
                const w    = lenDays * dayPx;
                return (
                  <div key={a.id} className="gantt-row" style={{ height: rowHOf(idx) }}>
                    <div className={`gantt-bar s-${a.status}`}
                         style={{ left, width: w, "--p": `${a.progress || 0}%` }}
                         onClick={() => onEditActivity(a)}
                         title={`${a.name} · ${fmtDate(a.start)} → ${fmtDate(a.end)} · ${a.progress}%`}>
                      <div className="bar-fill" />
                      <span className="bar-label">{a.name} — {a.progress || 0}%</span>
                    </div>
                  </div>
                );
              })}
              {todayInRange && (
                <div className="gantt-today-line" style={{ left: todayPx }} />
              )}
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}

// ------------ Lista de chamados (por projeto) ------------
function ProjectTaskList({ project, onUpdate }) {
  const tasks = project.tasks || [];

  const update = (id, patch) =>
    onUpdate({ ...project, tasks: tasks.map(t => t.id === id ? { ...t, ...patch } : t) });

  const addTask = () =>
    onUpdate({ ...project, tasks: [...tasks, { id: newId(), action: "", name: "", code: "", openedAt: "", closedAt: "", done: false }] });

  const removeTask = (id) => {
    const t = tasks.find(x => x.id === id);
    onUpdate({ ...project, tasks: tasks.filter(x => x.id !== id) });
  };

  const doneCount = tasks.filter(t => t.done).length;

  const { collapsed, toggle } = useCollapsible();

  return (
    <div className={"panel" + (collapsed ? " collapsed" : "")}>
      <div className="panel-header">
        <div className="panel-title">
          Lista de Chamados
          <span className="count">· {tasks.length} {tasks.length === 1 ? "registro" : "registros"}{doneCount > 0 ? ` · ${doneCount} concluído${doneCount === 1 ? "" : "s"}` : ""}</span>
        </div>
        <div className="panel-actions">
          <button className="btn primary" onClick={addTask}><I.plus /> Novo chamado</button>
        </div>
        <CollapseToggle collapsed={collapsed} onToggle={toggle} />
      </div>

      <div style={{ padding: "0 20px 18px" }}>
        <table className="act-tbl tickets-tbl">
          <thead>
            <tr>
              <th style={{ width: "22%" }}>Chamado</th>
              <th style={{ width: "16%" }}>Código</th>
              <th style={{ width: "26%" }}>Descrição</th>
              <th style={{ width: "14%" }}>Data da abertura</th>
              <th style={{ width: "14%" }}>Data de fechamento</th>
              <th style={{ width: "8%", textAlign: "center" }}>Concluído</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map(t => (
              <tr key={t.id} className={t.done ? "is-done-row" : ""}>
                <td>
                  <input className="tk-input" type="text" placeholder="Descreva o chamado…"
                         value={t.name || ""} onChange={(e) => update(t.id, { name: e.target.value })} />
                </td>
                <td>
                  <input className="tk-input tk-mono" type="text" placeholder="#0000"
                         value={t.code || ""} onChange={(e) => update(t.id, { code: e.target.value })} />
                </td>
                <td>
                  <input className="tk-input" type="text" placeholder="Descrição…"
                         value={t.action || ""} onChange={(e) => update(t.id, { action: e.target.value })} />
                </td>
                <td>
                  <input className="tk-input tk-date" type="date"
                         value={t.openedAt || ""} onChange={(e) => update(t.id, { openedAt: e.target.value })} />
                </td>
                <td>
                  <input className="tk-input tk-date" type="date"
                         value={t.closedAt || ""} onChange={(e) => update(t.id, { closedAt: e.target.value })} />
                </td>
                <td style={{ textAlign: "center" }}>
                  <div className="tk-actions">
                    <button className={"tk-check" + (t.done ? " on" : "")}
                            title={t.done ? "Marcar como pendente" : "Marcar como concluído"}
                            onClick={() => update(t.id, { done: !t.done })}>
                      {t.done ? "✅" : ""}
                    </button>
                    <BotaoSegurar className="iconbtn danger" title="Segure para excluir o chamado"
                            onConfirm={() => removeTask(t.id)}>
                      <I.trash size={14} />
                    </BotaoSegurar>
                  </div>
                </td>
              </tr>
            ))}
            {tasks.length === 0 && (
              <tr><td colSpan={6} className="empty-state">Nenhum chamado. Clique em "Novo chamado" para começar.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ------------ Matriz GUT ------------
function gutBand(score) {
  if (score >= 100) return { key: "crit", label: "Crítica" };
  if (score >= 50)  return { key: "alta", label: "Alta" };
  if (score >= 20)  return { key: "media", label: "Média" };
  return { key: "baixa", label: "Baixa" };
}
const GUT_DIMS = [
  { key: "g", label: "G", full: "Gravidade", opts: [
    "1 - Sem Gravidade", "2 - Pouco Grave", "3 - Grave", "4 - Muito Grave", "5 - Extremamente grave",
  ] },
  { key: "u", label: "U", full: "Urgência", opts: [
    "1 - Sem Urgência", "2 - Pouco Urgente", "3 - Urgente", "4 - Muito Urgente", "5 - Extremamente urgente",
  ] },
  { key: "t", label: "T", full: "Tendência", opts: [
    "1 - Sem tendência de piorar", "2 - Piora no longo prazo", "3 - Piora no médio prazo", "4 - Piora no curto prazo", "5 - Piora rapidamente",
  ] },
];
function GUTMatrix({ project, onUpdate }) {
  const { collapsed, toggle } = useCollapsible();

  const rows = useMemo(() => {
    const fromActs = (project.activities || [])
      .filter(a => a.inGut)
      .map(a => ({ id: a.id, src: "act", name: a.name, type: a.type, gut: a.gut }));
    const fromGut = (project.gutItems || [])
      .map(it => ({ id: it.id, src: "gut", name: it.name, type: "gut", gut: it.gut }));
    return [...fromActs, ...fromGut].map(r => {
      const g = r.gut?.g || 1, u = r.gut?.u || 1, t = r.gut?.t || 1;
      return { ...r, g, u, t, score: g * u * t };
    }).sort((x, y) => y.score - x.score);
  }, [project.activities, project.gutItems]);

  const setGut = (row, dim, val) => {
    if (row.src === "act") {
      onUpdate({
        ...project,
        activities: (project.activities || []).map(a => {
          if (a.id !== row.id) return a;
          const cur = a.gut || {};
          return { ...a, gut: { g: cur.g || 1, u: cur.u || 1, t: cur.t || 1, [dim]: val } };
        }),
      });
    } else {
      onUpdate({
        ...project,
        gutItems: (project.gutItems || []).map(it => {
          if (it.id !== row.id) return it;
          const cur = it.gut || {};
          return { ...it, gut: { g: cur.g || 1, u: cur.u || 1, t: cur.t || 1, [dim]: val } };
        }),
      });
    }
  };

  const renameGut = (id, name) => onUpdate({
    ...project,
    gutItems: (project.gutItems || []).map(it => it.id === id ? { ...it, name } : it),
  });

  const removeRow = (row) => {
    if (row.src === "gut") {
      onUpdate({ ...project, gutItems: (project.gutItems || []).filter(it => it.id !== row.id) });
    } else {
      // desmarca a atividade da matriz (não exclui a atividade)
      onUpdate({
        ...project,
        activities: (project.activities || []).map(a => a.id === row.id ? { ...a, inGut: false } : a),
      });
    }
  };

  const addItem = () => onUpdate({
    ...project,
    gutItems: [...(project.gutItems || []), { id: newId(), name: "", gut: { g: 1, u: 1, t: 1 } }],
  });

  return (
    <div className={"panel" + (collapsed ? " collapsed" : "")}>
      <div className="panel-header">
        <div className="panel-title">
          Matriz de Priorização GUT
          <span className="count">· {rows.length} {rows.length === 1 ? "item" : "itens"}</span>
        </div>
        <div className="gut-legend">
          {["crit","alta","media","baixa"].map(k => (
            <span key={k} className={"gut-leg gut-" + k}>{gutBand(k==="crit"?125:k==="alta"?60:k==="media"?30:5).label}</span>
          ))}
        </div>
        <div className="panel-actions">
          <button className="btn primary" onClick={addItem}><I.plus /> Adicionar item</button>
        </div>
        <CollapseToggle collapsed={collapsed} onToggle={toggle} />
      </div>
      <div style={{ padding: "0 20px 18px" }}>
        <table className="act-tbl gut-tbl">
          <thead>
            <tr>
              <th style={{ width: "36px", textAlign: "center" }}>#</th>
              <th>Item</th>
              {GUT_DIMS.map(d => <th key={d.key} style={{ width: "190px" }} title={d.full}>{d.full}</th>)}
              <th style={{ width: "104px", textAlign: "center" }}>Score</th>
              <th style={{ width: "40px" }}></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const band = gutBand(r.score);
              return (
                <tr key={r.src + r.id}>
                  <td style={{ textAlign: "center", color: "var(--text-3)", fontVariantNumeric: "tabular-nums" }}>{i + 1}</td>
                  <td>
                    {r.src === "gut" ? (
                      <input className="tk-input" type="text" placeholder="Descreva o item…"
                             value={r.name || ""} onChange={(e) => renameGut(r.id, e.target.value)} />
                    ) : (
                      <span>{r.type === "milestone" && <I.target size={12} className="gut-ms-ico" />}{r.name || <span style={{ color: "var(--text-3)" }}>Sem título</span>}</span>
                    )}
                  </td>
                  {GUT_DIMS.map(d => (
                    <td key={d.key}>
                      <select className="gut-select" value={r[d.key]}
                              onChange={(e) => setGut(r, d.key, parseInt(e.target.value, 10))}>
                        {d.opts.map((lbl, oi) => <option key={oi} value={oi + 1}>{lbl}</option>)}
                      </select>
                    </td>
                  ))}
                  <td style={{ textAlign: "center" }}>
                    <span className={"gut-score gut-" + band.key}>{r.score}<em>{band.label}</em></span>
                  </td>
                  <td style={{ textAlign: "center" }}>
                    <BotaoSegurar className={"iconbtn" + (r.src === "gut" ? " danger" : "")}
                            title={r.src === "gut" ? "Segure para excluir o item" : "Segure para remover da matriz"}
                            onConfirm={() => removeRow(r)}>
                      {r.src === "gut" ? <I.trash size={14} /> : <I.close size={14} />}
                    </BotaoSegurar>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr><td colSpan={7} className="empty-state">Nenhum item na matriz. Marque atividades com "Acrescentar à matriz GUT" no editor, ou clique em "Adicionar item".</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ------------ Kanban ------------
// Ordem das colunas (pipeline → estados fora do fluxo → concluído)
const KANBAN_ORDER = [
  "nao-iniciado", "em-andamento", "em-homologacao", "concluido",
];

function KanbanBoard({ project, onUpdate, onEditActivity }) {
  const acts = project.activities || [];
  const [dragId, setDragId] = useStateD(null);
  const [overCol, setOverCol] = useStateD(null);

  // Colunas na ordem definida; ignora status desconhecidos jogando-os ao fim.
  const columns = useMemoD(() => {
    const order = KANBAN_ORDER.filter(id => ACTIVITY_STATUS_BY_ID[id]);
    const extra = ACTIVITY_STATUS.map(s => s.id).filter(id => !order.includes(id));
    return [...order, ...extra].map(id => ({
      id,
      label: ACTIVITY_STATUS_BY_ID[id]?.label || id,
      items: acts.filter(a => (a.status || "backlog") === id),
    }));
  }, [acts]);

  const moveTo = (id, status) => {
    const a = acts.find(x => x.id === id);
    if (!a || a.status === status) return;
    const patch = { status };
    // Mantém a coerência com o avanço: concluído = 100%, sair de concluído reduz.
    if (status === "concluido") patch.progress = 100;
    else if (a.status === "concluido" && (a.progress || 0) >= 100) patch.progress = 90;
    onUpdate({
      ...project,
      activities: acts.map(x => x.id === id ? { ...x, ...patch } : x),
    });
  };

  const { collapsed, toggle } = useCollapsible();

  return (
    <div className={"panel" + (collapsed ? " collapsed" : "")}>
      <div className="panel-header">
        <div className="panel-title">
          Kanban de Atividades
          <span className="count">· {acts.length} atividades</span>
        </div>
        <div className="kanban-hint">Arraste os cartões entre as colunas para mudar o status</div>
        <CollapseToggle collapsed={collapsed} onToggle={toggle} />
      </div>

      {acts.length === 0 ? (
        <div className="empty-state" style={{padding:"32px 24px", textAlign:"center"}}>
          Nenhuma atividade. Adicione atividades no cronograma para vê-las no Kanban.
        </div>
      ) : (
        <div className="kanban-scroll">
          <div className="kanban">
            {columns.map(col => (
              <div key={col.id}
                   className={"kanban-col" + (overCol === col.id ? " is-over" : "")}
                   onDragOver={(e) => { e.preventDefault(); if (overCol !== col.id) setOverCol(col.id); }}
                   onDragLeave={(e) => { if (e.currentTarget === e.target) setOverCol(null); }}
                   onDrop={(e) => { e.preventDefault(); if (dragId) moveTo(dragId, col.id); setOverCol(null); setDragId(null); }}>
                <div className={`kanban-col-head s-${col.id}`}>
                  <span className="dot" />
                  <span className="kanban-col-title">{col.label}</span>
                  <span className="kanban-col-count">{col.items.length}</span>
                </div>
                <div className="kanban-col-body">
                  {col.items.map(a => {
                    const isMs = a.type === "milestone";
                    return (
                      <div key={a.id}
                           className={"kanban-card" + (dragId === a.id ? " dragging" : "") + (isMs ? " is-milestone" : "")}
                           draggable
                           onDragStart={(e) => { setDragId(a.id); e.dataTransfer.effectAllowed = "move"; }}
                           onDragEnd={() => { setDragId(null); setOverCol(null); }}
                           onClick={() => onEditActivity(a)}>
                        <div className="kanban-card-name">
                          {isMs && <span className="ms-mark">◆</span>}
                          {a.name}
                        </div>
                        <div className="kanban-card-dates">
                          <I.calendar size={11} />
                          {isMs ? fmtDate(a.start) : `${fmtDate(a.start)} → ${fmtDate(a.end)}`}
                        </div>
                        <div className="kanban-card-meta">
                          <Person name={a.owner} />
                          {!isMs && <span className="kanban-card-pct">{a.progress || 0}%</span>}
                        </div>
                        {!isMs && (
                          <div className="kanban-card-bar">
                            <span style={{ width: `${a.progress || 0}%` }} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {col.items.length === 0 && (
                    <div className="kanban-empty">—</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ------------ Documents ------------
const FILE_TYPE_MAP = {
  pdf: "pdf",
  xls: "xls", xlsx: "xls", csv: "xls",
  ppt: "ppt", pptx: "ppt",
  doc: "doc", docx: "doc",
  png: "img", jpg: "img", jpeg: "img", gif: "img", svg: "img", webp: "img",
};

const fileTypeFromName = (name) => {
  const ext = name.split(".").pop().toLowerCase();
  return FILE_TYPE_MAP[ext] || "txt";
};

const fmtSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024*1024) return `${(bytes/1024).toFixed(1)} KB`;
  return `${(bytes/(1024*1024)).toFixed(1)} MB`;
};

function Documents({ project, onUpdate }) {
  const [url, setUrl] = useStateD("");
  const [label, setLabel] = useStateD("");
  const [srcChoice, setSrcChoice] = useStateD("auto");

  const detectSource = (u) => {
    const s = (u || "").toLowerCase();
    if (s.includes("drive.google") || s.includes("docs.google") || s.includes("sheets.google") || s.includes("slides.google")) return "drive";
    if (s.includes("-my.sharepoint.com") || s.includes("onedrive") || s.includes("1drv.ms")) return "onedrive";
    if (s.includes("sharepoint.com") || s.includes("office.com")) return "sharepoint";
    if (s.includes("dropbox.com")) return "dropbox";
    return "link";
  };
  const SOURCE_LABEL = { sharepoint: "SharePoint", drive: "Google Drive", onedrive: "OneDrive", dropbox: "Dropbox", link: "Link" };
  const SOURCE_OPTIONS = ["sharepoint", "drive", "onedrive", "dropbox", "link"];

  const niceUrl = (u) => {
    try { const o = new URL(u); return o.hostname.replace(/^www\./, "") + (o.pathname !== "/" ? o.pathname : ""); }
    catch { return u; }
  };

  const isValid = /^https?:\/\/\S+/i.test(url.trim());

  const addLink = () => {
    const u = url.trim();
    if (!isValid) return;
    const src = srcChoice === "auto" ? detectSource(u) : srcChoice;
    let name = label.trim();
    if (!name) {
      try { const o = new URL(u); const seg = decodeURIComponent(o.pathname.split("/").filter(Boolean).pop() || ""); name = seg || o.hostname.replace(/^www\./, ""); }
      catch { name = u; }
    }
    const newDoc = { id: newId(), name, url: u, source: src, addedAt: new Date().toISOString().slice(0, 10) };
    onUpdate({ ...project, documents: [...(project.documents || []), newDoc] });
    setUrl(""); setLabel(""); setSrcChoice("auto");
  };

  const setDocSource = (id, src) => {
    onUpdate({ ...project, documents: (project.documents || []).map(d => d.id === id ? { ...d, source: src } : d) });
  };

  const removeDoc = (id) => {
    onUpdate({ ...project, documents: (project.documents || []).filter(d => d.id !== id) });
  };

  const docs = project.documents || [];
  const { collapsed, toggle } = useCollapsible();

  return (
    <div className={"panel" + (collapsed ? " collapsed" : "")}>
      <div className="panel-header">
        <div className="panel-title">
          Documentos
          <span className="count">· {docs.length}</span>
        </div>
        <CollapseToggle collapsed={collapsed} onToggle={toggle} />
      </div>
      <div className="docs-links">
        <div className="link-form">
          <input className="link-url" type="url" placeholder="Cole o link do SharePoint, Google Drive…"
                 value={url} onChange={(e) => setUrl(e.target.value)}
                 onKeyDown={(e) => { if (e.key === "Enter") addLink(); }} />
          <input className="link-label" type="text" placeholder="Nome (opcional)"
                 value={label} onChange={(e) => setLabel(e.target.value)}
                 onKeyDown={(e) => { if (e.key === "Enter") addLink(); }} />
          <select className="link-source" value={srcChoice} onChange={(e) => setSrcChoice(e.target.value)}
                  title="Origem do documento">
            <option value="auto">Detectar origem</option>
            {SOURCE_OPTIONS.map(s => <option key={s} value={s}>{SOURCE_LABEL[s]}</option>)}
          </select>
          <button className="btn primary" onClick={addLink} disabled={!isValid}>
            <I.plus /> Adicionar link
          </button>
        </div>
        <div className="help">
          Vincule documentos por link (SharePoint, Google Drive, OneDrive…). Os links ficam salvos no navegador e abrem em uma nova aba.
        </div>

        <div className="doc-list">
          {docs.length === 0 ? (
            <div className="empty-state">Nenhum link adicionado ainda.</div>
          ) : docs.map(doc => {
            const src = doc.source || "link";
            return (
              <div className="doc-row" key={doc.id}>
                <select className={`src-badge src-select ${src}`} value={src}
                        onChange={(e) => setDocSource(doc.id, e.target.value)}
                        title="Alterar origem">
                  {SOURCE_OPTIONS.map(s => <option key={s} value={s}>{SOURCE_LABEL[s]}</option>)}
                </select>
                {doc.url ? (
                  <a className="name link" href={doc.url} target="_blank" rel="noopener noreferrer" title={doc.url}>{doc.name}</a>
                ) : (
                  <div className="name" title={doc.name}>{doc.name}</div>
                )}
                <div className="meta url-meta" title={doc.url}>{doc.url ? niceUrl(doc.url) : "—"}</div>
                <div className="meta">{fmtDate(doc.addedAt || doc.uploadedAt)}</div>
                <BotaoSegurar className="del" onConfirm={() => removeDoc(doc.id)}
                              title="Segure para remover o link"
                              ariaLabel={"Segure para remover " + doc.name}>
                  <I.trash size={14} />
                </BotaoSegurar>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

window.InlineEditable = InlineEditable;
window.DetailHeader = DetailHeader;
window.ActivitiesAndGantt = ActivitiesAndGantt;
window.ProjectTaskList = ProjectTaskList;
window.KanbanBoard = KanbanBoard;
window.GUTMatrix = GUTMatrix;
window.Documents = Documents;
