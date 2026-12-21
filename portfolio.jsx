// =============================================================
//  Componentes "core" reutilizáveis
// =============================================================

const { useState, useRef, useEffect, useMemo } = React;

// ------------ Pílulas ------------
function StatusPill({ status }) {
  const s = STATUS_BY_ID[status] || STATUS_BY_ID["backlog"];
  return (
    <span className={`status-pill s-${status}`}>
      <span className="dot" />
      {s.label}
    </span>
  );
}

function AreaTag({ area }) {
  return <span className={`tag area-${(area || "").replace(/[^\w]/g, "")}`}>{area || "—"}</span>;
}

function ProgressBar({ value = 0, status, height }) {
  const cls = ["progress"];
  if (status === "atrasado") cls.push("is-late");
  else if (status === "pausado" || status === "despriorizado" || status === "descontinuado") cls.push("is-muted");
  else if (status === "concluido" || value >= 100) cls.push("is-done");
  return (
    <div className={cls.join(" ")} style={height ? { height } : null}>
      <div className="fill" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

function Person({ name }) {
  if (!name) return <span className="person-empty">—</span>;
  return (
    <span className="person">
      <span className="avatar">{initials(name)}</span>
      <span className="person-name">{name}</span>
    </span>
  );
}

// ------------ KPI HEADER ------------
function KPIRow({ projects }) {
  const total = projects.length;
  const ACTIVE_STAGES = ["mapeamento", "desenvolvimento", "qa", "homologacao", "operacao-assistida"];
  const concl = projects.filter(p => computeOverallStatus(p) === "concluido").length;
  const atras = projects.filter(p => computeOverallStatus(p) === "atrasado").length;
  const andamento = projects.filter(p => ACTIVE_STAGES.includes(computeOverallStatus(p))).length;
  const avg = total ? Math.round(projects.reduce((s, p) => s + computeOverallProgress(p), 0) / total) : 0;

  return (
    <div className="kpi-row">
      <div className="kpi">
        <div className="kpi-label">Projetos ativos</div>
        <div className="kpi-value">{total}</div>
        <div className="kpi-foot">em {new Set(projects.map(p => p.area).filter(Boolean)).size} áreas</div>
      </div>
      <div className="kpi">
        <div className="kpi-label">Avanço médio</div>
        <div className="kpi-value">{avg}<small style={{fontSize:14,color:"var(--text-3)",fontWeight:500}}>%</small></div>
        <div className="kpi-foot"><ProgressBar value={avg} /></div>
      </div>
      <div className="kpi">
        <div className="kpi-label">Em andamento</div>
        <div className="kpi-value" style={{color:"var(--accent)"}}>{andamento}</div>
        <div className="kpi-foot"><span className="dot" style={{background:"var(--accent)"}}/> no fluxo do pipeline</div>
      </div>
      <div className="kpi">
        <div className="kpi-label">Atrasados</div>
        <div className="kpi-value" style={{color:"var(--danger)"}}>{atras}</div>
        <div className="kpi-foot"><span className="dot" style={{background:"var(--danger)"}}/> fora do prazo planejado</div>
      </div>
      <div className="kpi">
        <div className="kpi-label">Concluídos</div>
        <div className="kpi-value" style={{color:"#1f8a5b"}}>{concl}</div>
        <div className="kpi-foot"><span className="dot" style={{background:"#2fa86a"}}/> entregues</div>
      </div>
    </div>
  );
}

// ------------ PORTFOLIO TABLE ------------
function PortfolioTable({ projects, selectedId, onSelect, onEdit, filters, setFilters, onNew, onImport }) {
  const { collapsed, toggle } = useCollapsible();
  const filtered = useMemo(() => {
    const out = projects.filter(p => {
      if (filters.classification && (p.classification || "Projeto") !== filters.classification) return false;
      if (filters.area && p.area !== filters.area) return false;
      if (filters.eficiencia === "sim" && !p.eficiencia) return false;
      if (filters.eficiencia === "nao" && p.eficiencia) return false;
      if (filters.status && computeOverallStatus(p) !== filters.status) return false;
      if (filters.q) {
        const q = filters.q.toLowerCase();
        const hay = `${p.name} ${p.area} ${p.focal} ${p.dataLead} ${p.projectLead}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    // Ordena sempre do maior para o menor % de avanço — vale no estado padrão
    // (todos os status / todas as áreas) e ao selecionar uma área ou status.
    out.sort((a, b) => computeOverallProgress(b) - computeOverallProgress(a));
    return out;
  }, [projects, filters]);

  return (
    <div className={"panel" + (collapsed ? " collapsed" : "")}>
      <div className="panel-header">
        <div className="panel-title">
          Portfólio de Projetos
          <span className="count">· {filtered.length} de {projects.length}</span>
        </div>
        <div className="panel-actions filter-bar">
          <div className="search">
            <I.search />
            <input placeholder="Buscar projeto, área, responsável…"
                   value={filters.q}
                   onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
          </div>
          <select className="chip-select" value={filters.classification}
                  onChange={(e) => setFilters({ ...filters, classification: e.target.value })}>
            <option value="">Projetos e painéis</option>
            <option value="Projeto">Apenas projetos</option>
            <option value="Painel">Apenas painéis</option>
          </select>
          <select className="chip-select" value={filters.area}
                  onChange={(e) => setFilters({ ...filters, area: e.target.value })}>
            <option value="">Todas as áreas</option>
            {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <label className="chip-check">
            <input type="checkbox" checked={filters.eficiencia === "sim"}
                   onChange={(e) => setFilters({ ...filters, eficiencia: e.target.checked ? "sim" : "" })} />
            <span>Eficiência</span>
          </label>
          <select className="chip-select" value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">Todos os status</option>
            {STATUS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
        <CollapseToggle collapsed={collapsed} onToggle={toggle} />
      </div>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th style={{width:340}}>Projeto</th>
              <th style={{width:138}}>Status</th>
              <th style={{width:160}}>Avanço</th>
              <th style={{width:92}}>Ações</th>
              <th style={{width:108}}>Área</th>
              <th style={{width:160}}>Focal</th>
              <th style={{width:150}}>Resp. Projeto</th>
              <th style={{width:150}}>Resp. Dados</th>
              <th style={{width:78}}>Início</th>
              <th style={{width:78}}>Fim</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => {
              const prog = computeOverallProgress(p);
              const st = computeOverallStatus(p);
              return (
                <tr key={p.id}
                    className={p.id === selectedId ? "is-selected" : ""}
                    onClick={() => onSelect(p.id)}>
                  <td>
                    <div className="cell-project">
                      {p.name}
                      <div className="sub">{p.activities?.length || 0} atividades · {p.documents?.length || 0} docs</div>
                    </div>
                  </td>
                  <td><StatusPill status={st} /></td>
                  <td>
                    <div className="progress-row">
                      <ProgressBar value={prog} status={st} />
                      <span className="num">{prog}%</span>
                    </div>
                  </td>
                  <td>
                    <button className="btn open-btn"
                            onClick={(e) => { e.stopPropagation(); onSelect(p.id); onEdit(p); }}
                            title="Abrir e editar este projeto">
                      <I.edit /> Abrir
                    </button>
                  </td>
                  <td><AreaTag area={p.area} /></td>
                  <td><Person name={p.focal} /></td>
                  <td><Person name={p.projectLead} /></td>
                  <td><Person name={p.dataLead} /></td>
                  <td style={{fontVariantNumeric:"tabular-nums", color:"var(--text-2)"}}>{fmtDate(p.startDate)}</td>
                  <td style={{fontVariantNumeric:"tabular-nums", color:"var(--text-2)"}}>{fmtDate(p.endDate)}</td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr><td colSpan={10} className="empty-state">Nenhum projeto corresponde aos filtros.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

window.StatusPill = StatusPill;
window.AreaTag = AreaTag;
window.ProgressBar = ProgressBar;
window.Person = Person;
window.KPIRow = KPIRow;
window.PortfolioTable = PortfolioTable;
