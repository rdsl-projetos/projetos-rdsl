// =============================================================
//  Chamados — registros abertos junto à TI da Rede D'Or
//  (Protheus e HIS). A lista por projeto é a mesma do painel;
//  aqui ela ganha uma visão consolidada de todos os projetos.
// =============================================================

const { useState: useStateCH, useMemo: useMemoCH } = React;

// Dias entre abertura e fechamento de um chamado.
function chDiasAberto(t) {
  const ini = parseLocalDate(t.openedAt);
  if (!ini) return null;
  const fim = t.closedAt ? parseLocalDate(t.closedAt) : new Date();
  if (!fim) return null;
  return Math.max(0, Math.round((fim - ini) / 86400000));
}

function ChamadosPage({ projects, selectedId, onSelect, onUpdateProject }) {
  const [filtros, setFiltros] = useStateCH({ q: "", situacao: "", projetoId: "" });

  const projetoAtual = projects.find(p => p.id === selectedId) || projects[0];

  // Todos os chamados, de todos os projetos.
  const todos = useMemoCH(() => projects.flatMap(p =>
    (p.tasks || []).map(t => ({ ...t, projetoId: p.id, projetoNome: p.name }))
  ), [projects]);

  const filtrados = useMemoCH(() => {
    const q = filtros.q.trim().toLowerCase();
    return todos.filter(t => {
      if (filtros.situacao === "abertos" && t.done) return false;
      if (filtros.situacao === "concluidos" && !t.done) return false;
      if (filtros.projetoId && t.projetoId !== filtros.projetoId) return false;
      if (q && !(`${t.name || ""} ${t.code || ""} ${t.action || ""} ${t.projetoNome}`).toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => {
      if (!!a.done !== !!b.done) return a.done ? 1 : -1;
      return String(b.openedAt || "").localeCompare(String(a.openedAt || ""));
    });
  }, [todos, filtros]);

  const kpis = useMemoCH(() => {
    const abertos = todos.filter(t => !t.done);
    const fechados = todos.filter(t => t.done && t.openedAt && t.closedAt);
    const dias = fechados.map(chDiasAberto).filter(d => d !== null);
    const media = dias.length ? Math.round(dias.reduce((a, b) => a + b, 0) / dias.length) : null;
    const antigos = abertos
      .map(t => chDiasAberto(t))
      .filter(d => d !== null && d > 30).length;
    return { total: todos.length, abertos: abertos.length, concluidos: todos.length - abertos.length, media, antigos };
  }, [todos]);

  return (
    <>
      <div className="erp-note">
        <I.ticket size={16} />
        <div>
          <strong>Chamados abertos com a TI da Rede D'Or.</strong> Esta aba registra as
          solicitações feitas aos times de sistema — <strong>Protheus</strong> e <strong>HIS</strong> —
          a partir das necessidades dos projetos. Cada chamado fica vinculado ao projeto que o originou.
        </div>
      </div>

      <div className="erp-kpis">
        <div className="erp-kpi">
          <div className="erp-kpi-label">Em aberto</div>
          <div className="erp-kpi-value">{kpis.abertos}</div>
          <div className="erp-kpi-hint">de {kpis.total} registrados</div>
        </div>
        <div className="erp-kpi ok">
          <div className="erp-kpi-label">Concluídos</div>
          <div className="erp-kpi-value">{kpis.concluidos}</div>
          <div className="erp-kpi-hint">já fechados pela TI</div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">Tempo médio</div>
          <div className="erp-kpi-value">{kpis.media === null ? "—" : kpis.media + "d"}</div>
          <div className="erp-kpi-hint">da abertura ao fechamento</div>
        </div>
        <div className={"erp-kpi" + (kpis.antigos ? " warn" : "")}>
          <div className="erp-kpi-label">Abertos há mais de 30 dias</div>
          <div className="erp-kpi-value">{kpis.antigos}</div>
          <div className="erp-kpi-hint">vale cobrar a TI</div>
        </div>
      </div>

      {/* Consolidado de todos os projetos */}
      <section className="erp-panel">
        <div className="erp-toolbar">
          <div className="erp-field">
            <I.search size={13} className="erp-field-ico" />
            <input type="text" value={filtros.q} aria-label="Buscar chamado"
                   onChange={(e) => setFiltros(f => ({ ...f, q: e.target.value }))}
                   placeholder="Buscar por chamado, código ou descrição…" />
          </div>
          <div className="erp-field">
            <select aria-label="Situação" value={filtros.situacao}
                    onChange={(e) => setFiltros(f => ({ ...f, situacao: e.target.value }))}>
              <option value="">Todas as situações</option>
              <option value="abertos">Só em aberto</option>
              <option value="concluidos">Só concluídos</option>
            </select>
          </div>
          <div className="erp-field">
            <select aria-label="Projeto" value={filtros.projetoId}
                    onChange={(e) => setFiltros(f => ({ ...f, projetoId: e.target.value }))}>
              <option value="">Todos os projetos</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        </div>

        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Chamado</th>
                <th>Código</th>
                <th>Descrição</th>
                <th>Projeto</th>
                <th>Abertura</th>
                <th>Fechamento</th>
                <th className="num">Dias</th>
                <th>Situação</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map(t => {
                const dias = chDiasAberto(t);
                const velho = !t.done && dias !== null && dias > 30;
                return (
                  <tr key={t.projetoId + t.id}>
                    <td className="strong">{t.name || <span style={{color:"var(--text-3)"}}>Sem título</span>}</td>
                    <td style={{fontFamily:"var(--font-mono)", fontSize:12}}>{t.code || "—"}</td>
                    <td>{t.action || "—"}</td>
                    <td>{t.projetoNome}</td>
                    <td>{fmtDate(t.openedAt) || "—"}</td>
                    <td>{fmtDate(t.closedAt) || "—"}</td>
                    <td className="num">
                      {dias === null ? "—" : <span className={velho ? "erp-chip warn" : ""}>{dias}</span>}
                    </td>
                    <td>
                      {t.done
                        ? <span className="erp-chip ok">Concluído</span>
                        : <span className="erp-chip accent">Em aberto</span>}
                    </td>
                  </tr>
                );
              })}
              {!filtrados.length && (
                <tr><td colSpan={8} className="erp-empty">
                  {todos.length ? "Nenhum chamado com esses filtros." : "Nenhum chamado registrado ainda."}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Lançamento por projeto — mesma lista que ficava no painel */}
      <section className="erp-panel" style={{overflow:"visible"}}>
        <div className="erp-panel-head">
          <h2>Lançar chamados do projeto</h2>
          <div className="erp-panel-head-actions">
            <ProjetoSeletor projects={projects} selectedId={projetoAtual?.id} onSelect={onSelect} />
          </div>
        </div>
      </section>

      {projetoAtual
        ? <ProjectTaskList project={projetoAtual} onUpdate={onUpdateProject} />
        : <SemProjeto texto="Cadastre um projeto no portfólio para registrar chamados." />}
    </>
  );
}

window.ChamadosPage = ChamadosPage;
