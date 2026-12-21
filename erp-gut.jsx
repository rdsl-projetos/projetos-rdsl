// =============================================================
//  Matriz GUT — priorização por Gravidade × Urgência × Tendência.
//  A matriz de cada projeto é a mesma do painel; esta aba
//  acrescenta o ranking consolidado de todos os projetos.
// =============================================================

const { useState: useStateGU, useMemo: useMemoGU } = React;

function guFaixa(score) {
  if (score >= 100) return { key: "crit",  label: "Crítica", chip: "danger"  };
  if (score >= 50)  return { key: "alta",  label: "Alta",    chip: "warn"    };
  if (score >= 20)  return { key: "media", label: "Média",   chip: "accent"  };
  return { key: "baixa", label: "Baixa", chip: "neutral" };
}

function MatrizGutPage({ projects, selectedId, onSelect, onUpdateProject }) {
  const [filtroFaixa, setFiltroFaixa] = useStateGU("");
  const [area, setArea] = useStateGU("");

  // O filtro de área vale para o ranking e para a lista do seletor.
  const projetosDaArea = useMemoGU(
    () => area ? projects.filter(p => p.area === area) : projects,
    [projects, area]
  );
  const projetoAtual = projetosDaArea.find(p => p.id === selectedId) || projetosDaArea[0];

  // Itens GUT de todos os projetos: os vindos de atividades marcadas
  // e os itens avulsos criados direto na matriz.
  const todos = useMemoGU(() => projetosDaArea.flatMap(p => {
    const deAtividades = (p.activities || [])
      .filter(a => a.inGut)
      .map(a => ({ id: a.id, nome: a.name, origem: "Atividade", gut: a.gut, projetoId: p.id, projetoNome: p.name }));
    const avulsos = (p.gutItems || [])
      .map(it => ({ id: it.id, nome: it.name, origem: "Item da matriz", gut: it.gut, projetoId: p.id, projetoNome: p.name }));
    return [...deAtividades, ...avulsos];
  }).map(r => {
    const g = r.gut?.g || 1, u = r.gut?.u || 1, t = r.gut?.t || 1;
    return { ...r, g, u, t, score: g * u * t };
  }).sort((a, b) => b.score - a.score), [projetosDaArea]);

  const filtrados = useMemoGU(
    () => filtroFaixa ? todos.filter(r => guFaixa(r.score).key === filtroFaixa) : todos,
    [todos, filtroFaixa]
  );

  return (
    <>
      {/* Ranking consolidado */}
      <section className="erp-panel">
        <div className="erp-toolbar">
          <span className="erp-panel-sub" style={{fontWeight:600, color:"var(--text-1)"}}>
            Ranking consolidado do portfólio
          </span>
          <div className="erp-field">
            <select aria-label="Filtrar por faixa" value={filtroFaixa}
                    onChange={(e) => setFiltroFaixa(e.target.value)}>
              <option value="">Todas as faixas</option>
              <option value="crit">Crítica</option>
              <option value="alta">Alta</option>
              <option value="media">Média</option>
              <option value="baixa">Baixa</option>
            </select>
          </div>
        </div>

        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th className="num">#</th>
                <th>Item</th>
                <th>Projeto</th>
                <th>Origem</th>
                <th className="num">G</th>
                <th className="num">U</th>
                <th className="num">T</th>
                <th className="num">Score</th>
                <th>Prioridade</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((r, i) => {
                const faixa = guFaixa(r.score);
                return (
                  <tr key={r.projetoId + r.id}>
                    <td className="num" style={{color:"var(--text-3)"}}>{i + 1}</td>
                    <td className="strong">{r.nome || <span style={{color:"var(--text-3)"}}>Sem título</span>}</td>
                    <td>{r.projetoNome}</td>
                    <td>{r.origem}</td>
                    <td className="num">{r.g}</td>
                    <td className="num">{r.u}</td>
                    <td className="num">{r.t}</td>
                    <td className="num strong">{r.score}</td>
                    <td><span className={"erp-chip " + faixa.chip}>{faixa.label}</span></td>
                  </tr>
                );
              })}
              {!filtrados.length && (
                <tr><td colSpan={9} className="erp-empty">
                  {todos.length
                    ? "Nenhum item nessa faixa."
                    : "Nenhum item priorizado ainda. Marque atividades com \u201cAcrescentar à matriz GUT\u201d no editor de atividade, ou adicione itens na matriz do projeto abaixo."}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Matriz do projeto */}
      <section className="erp-panel" style={{overflow:"visible"}}>
        <div className="erp-panel-head">
          <h2>Matriz do projeto</h2>
          <div className="erp-panel-head-actions">
            <div className="erp-proj-pick">
              <label className="erp-proj-lbl" htmlFor="gut-area">Área</label>
              <select id="gut-area" className="erp-proj-sel" value={area}
                      onChange={(e) => setArea(e.target.value)} style={{maxWidth:220}}>
                <option value="">Todas as áreas</option>
                {(window.AREAS || []).map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <ProjetoSeletor projects={projetosDaArea} selectedId={projetoAtual?.id} onSelect={onSelect} />
          </div>
        </div>
      </section>

      {projetoAtual
        ? <GUTMatrix project={projetoAtual} onUpdate={onUpdateProject} />
        : <SemProjeto texto="Nenhum projeto nesta área." />}
    </>
  );
}

window.MatrizGutPage = MatrizGutPage;
