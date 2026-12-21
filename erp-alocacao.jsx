// =============================================================
//  Alocação de pessoal
//  -------------------------------------------------------------
//  Quem atende o quê: cada área tem uma dupla fixa, com alguém de
//  Projetos e Processos e alguém de Performance e Dados.
//  As duplas ficam em DUPLAS_AREA (erp-shared.jsx).
// =============================================================

const { useState: useStateAL, useMemo: useMemoAL } = React;

function AlocacaoPage({ projects, onEditActivity }) {
  const areas = window.AREAS || [];

  // Quantos projetos cada área tem hoje no portfólio.
  const projetosPorArea = useMemoAL(() => {
    const conta = {};
    projects.forEach(p => { if (p.area) conta[p.area] = (conta[p.area] || 0) + 1; });
    return conta;
  }, [projects]);

  return (
    <>
      {/* ---------- Duplas por área ---------- */}
      <section className="erp-panel">
        <div className="erp-panel-head">
          <h2>Duplas por área</h2>
          <div className="erp-panel-head-actions">
            <div className="erp-legenda">
              {TIMES_LISTA.map(t => (
                <span key={t.id} className="erp-legenda-item">
                  <span className="time-dot" style={{ background: t.cor }} aria-hidden="true" />
                  {t.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Área</th>
                <th>Projetos e Processos</th>
                <th>Performance e Dados</th>
                <th className="num">Projetos</th>
              </tr>
            </thead>
            <tbody>
              {areas.map(area => {
                const dupla = DUPLAS_AREA[area] || { projetos: "", dados: "" };
                return (
                  <tr key={area}>
                    <td className="strong">{area}</td>
                    <td>
                      {dupla.projetos
                        ? <span className="al-pessoa">
                            <span className="time-dot" style={{ background: TIMES.projetos.cor }} aria-hidden="true" />
                            {dupla.projetos}
                          </span>
                        : <span className="erp-chip neutral">A definir</span>}
                    </td>
                    <td>
                      {dupla.dados
                        ? <span className="al-pessoa">
                            <span className="time-dot" style={{ background: TIMES.dados.cor }} aria-hidden="true" />
                            {dupla.dados}
                          </span>
                        : <span className="erp-chip neutral">A definir</span>}
                    </td>
                    <td className="num">{projetosPorArea[area] || 0}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* ---------- Agenda das duplas ---------- */}
      <section className="erp-panel" style={{overflow:"visible", background:"transparent", border:0, boxShadow:"none"}}>
        <div className="erp-panel-head" style={{paddingLeft:0, paddingRight:0, borderBottom:0}}>
          <h2>Agenda das duplas</h2>
          <span className="erp-panel-sub">quem está alocado em cada dia do mês</span>
        </div>
      </section>

      <AgendaDuplas projects={projects} onEditActivity={onEditActivity} />
    </>
  );
}

window.AlocacaoPage = AlocacaoPage;
