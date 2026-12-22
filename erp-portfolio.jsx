// =============================================================
//  Portfólio — visão em cartões, agrupada por área.
//  Substitui a tabela larga: cabe na tela sem rolagem lateral e
//  mostra só o essencial (nome, área, status e avanço).
// =============================================================

const { useState: useStatePF, useMemo: useMemoPF } = React;

function PortfolioGrid({ projects, selectedId, onSelect, onOpen, onProgresso, filters, setFilters }) {
  // Guarda o que está ABERTO. Começa vazio: todas as áreas fechadas.
  const [abertos, setAbertos] = useStatePF({});   // { area: true }

  const set = (k) => (e) => setFilters(f => ({ ...f, [k]: e.target.value }));

  // A lista de áreas é a oficial do cadastro (AREAS).
  const opcoes = useMemoPF(() => ({ areas: window.AREAS || [] }), []);

  // Cada projeto com avanço e status já calculados.
  const enriquecidos = useMemoPF(() => projects.map(p => ({
    projeto: p,
    avanco: computeOverallProgress(p),
    status: computeOverallStatus(p),
  })), [projects]);

  const filtrados = useMemoPF(() => {
    const q = filters.q.trim().toLowerCase();
    return enriquecidos.filter(({ projeto: p, status }) => {
      if (filters.area.length && !filters.area.includes(p.area)) return false;
      if (filters.classification && p.classification !== filters.classification) return false;
      if (filters.status.length && !filters.status.includes(status)) return false;
      if (filters.eficiencia && !p.eficiencia) return false;
      if (q) {
        const alvo = `${p.name} ${p.area || ""} ${p.focal || ""} ${p.projectLead || ""} ${p.dataLead || ""} ${p.description || ""}`;
        if (!alvo.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [enriquecidos, filters]);

  // Agrupa por área, com a área vazia por último.
  const grupos = useMemoPF(() => {
    const mapa = new Map();
    filtrados.forEach(item => {
      const chave = item.projeto.area || "Sem área";
      if (!mapa.has(chave)) mapa.set(chave, []);
      mapa.get(chave).push(item);
    });
    return [...mapa.entries()]
      .map(([area, itens]) => ({
        area,
        itens: itens.sort((a, b) => b.avanco - a.avanco || a.projeto.name.localeCompare(b.projeto.name)),
        media: Math.round(itens.reduce((s, i) => s + i.avanco, 0) / itens.length),
        concluidos: itens.filter(i => i.avanco >= 100).length,
      }))
      .sort((a, b) => {
        if (a.area === "Sem área") return 1;
        if (b.area === "Sem área") return -1;
        return b.itens.length - a.itens.length;
      });
  }, [filtrados]);

  const temFiltro = !!(filters.q || filters.area.length || filters.classification ||
                       filters.status.length || filters.eficiencia);
  const limpar = () => setFilters({ q: "", classification: "", area: [], eficiencia: "", status: [] });

  const todosAbertos = grupos.length > 0 && grupos.every(g => abertos[g.area]);
  const alternarTodos = () => {
    if (todosAbertos) return setAbertos({});
    setAbertos(Object.fromEntries(grupos.map(g => [g.area, true])));
  };

  return (
    <section className="erp-panel pf-panel">
      <div className="erp-toolbar">
        <div className="erp-field" style={{flex:"1 1 220px"}}>
          <I.search size={13} className="erp-field-ico" />
          <input type="text" value={filters.q} onChange={set("q")} style={{width:"100%"}}
                 aria-label="Buscar projeto" placeholder="Buscar projeto, área, responsável…" />
        </div>
        <MultiSelecao rotulo="Áreas" tudo="Todas as áreas" plural="áreas"
                      opcoes={opcoes.areas.map(a => ({ id: a, label: a }))}
                      valor={filters.area}
                      onChange={(v) => setFilters(f => ({ ...f, area: v }))} />
        <MultiSelecao rotulo="Status" tudo="Todos os status" plural="status" larguraMin={150}
                      opcoes={(window.STATUS || []).map(s => ({ id: s.id, label: s.label }))}
                      valor={filters.status}
                      onChange={(v) => setFilters(f => ({ ...f, status: v }))} />
        <label className="erp-perm" style={{height:32}}>
          <input type="checkbox" checked={!!filters.eficiencia}
                 onChange={(e) => setFilters(f => ({ ...f, eficiencia: e.target.checked }))} />
          Eficiência
        </label>
        {temFiltro && <button className="btn" onClick={limpar}><I.close size={13} /> Limpar</button>}
        <div style={{flex:1}} />
        <span className="pf-contagem">{filtrados.length} de {projects.length}</span>
        <button className="btn" onClick={alternarTodos}>
          <I.chevD size={13} /> {todosAbertos ? "Recolher áreas" : "Expandir áreas"}
        </button>
      </div>

      <div className="pf-corpo">
        {grupos.map(g => {
          const aberto = !!abertos[g.area];
          return (
            <div key={g.area} className="pf-grupo">
              <button type="button" className="pf-grupo-head" aria-expanded={aberto}
                      onClick={() => setAbertos(r => ({ ...r, [g.area]: !r[g.area] }))}>
                <I.chevR size={13} className={"pf-caret" + (aberto ? " aberto" : "")} aria-hidden="true" />
                <span className="pf-grupo-nome">{g.area}</span>
                <span className="pf-grupo-qtd">{g.itens.length}</span>
              </button>

              {aberto && (
                <div className="pf-lista">
                  {g.itens.map(({ projeto: p, avanco, status }) => (
                    <div key={p.id} className={"pf-linha" + (p.id === selectedId ? " sel" : "")}>
                      <button type="button" className="pf-linha-main"
                              aria-current={p.id === selectedId ? "true" : undefined}
                              onClick={() => onSelect(p.id)}>
                        <span className="pf-linha-status"><StatusPill status={status} /></span>
                        <span className="pf-linha-nome">
                          {p.name}
                          {p.eficiencia && <span className="pf-efic">Eficiência</span>}
                        </span>
                      </button>
                      <div className="pf-linha-bar">
                        <BarraAvanco valor={avanco} altura={6}
                                     rotulo={"Avanço de " + p.name}
                                     onChange={(v) => onProgresso(p, v)} />
                      </div>
                      <span className="pf-linha-pct">{avanco}%</span>
                      <button type="button" className="btn pf-abrir"
                              onClick={() => onOpen(p)}
                              aria-label={"Abrir " + p.name}>
                        <I.edit size={13} /> Abrir
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {!grupos.length && (
          <div className="erp-empty">
            {projects.length ? "Nenhum projeto com esses filtros." : "Nenhum projeto cadastrado ainda."}
          </div>
        )}
      </div>
    </section>
  );
}

window.PortfolioGrid = PortfolioGrid;
