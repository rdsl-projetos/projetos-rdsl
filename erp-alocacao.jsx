// =============================================================
//  Alocação de pessoal
//  -------------------------------------------------------------
//  Cadastro das áreas e da dupla que atende cada uma: alguém de
//  Projetos e Processos e alguém de Performance e Dados.
//  Abaixo, a agenda diária dessas duplas.
//
//  As áreas ficam no bloco compartilhado "board-areas". Salvando,
//  a lista passa a valer em todo o sistema — filtros, cadastro de
//  projeto e agenda.
// =============================================================

const { useState: useStateAL, useEffect: useEffectAL, useMemo: useMemoAL } = React;

const AL_DOC_AREAS = "board-areas";

function AlocacaoPage({ projects, onEditActivity, onAreasChange, onNovaAtividade }) {
  const [lista, setLista] = useStateAL([]);
  const [carregando, setCar] = useStateAL(true);
  const [sujo, setSujo] = useStateAL(false);
  const [salvando, setSalvando] = useStateAL(false);
  const [aviso, setAviso] = useStateAL(null);

  useEffectAL(() => {
    let vivo = true;
    (async () => {
      const d = await BoardStore.loadDoc(AL_DOC_AREAS, null);
      if (!vivo) return;
      setLista(d && Array.isArray(d.areas) && d.areas.length ? d.areas : areasPadrao());
      setCar(false);
    })();
    return () => { vivo = false; };
  }, []);

  const projetosPorArea = useMemoAL(() => {
    const conta = {};
    projects.forEach(p => { if (p.area) conta[p.area] = (conta[p.area] || 0) + 1; });
    return conta;
  }, [projects]);

  const mexer = (i, campo, valor) => {
    setLista(l => l.map((a, j) => j === i ? { ...a, [campo]: valor } : a));
    setSujo(true);
  };

  const novaArea = () => {
    setLista(l => [...l, { nome: "Nova área", projetos: "", dados: "" }]);
    setSujo(true);
  };

  const excluirArea = (i) => {
    setLista(l => l.filter((_, j) => j !== i));
    setSujo(true);
  };

  const salvar = async () => {
    setAviso(null);
    const limpa = lista
      .map(a => ({ ...a, nome: String(a.nome || "").trim() }))
      .filter(a => a.nome);
    const nomes = new Set();
    for (const a of limpa) {
      if (nomes.has(a.nome)) {
        setAviso(`A área "${a.nome}" está repetida. Dê nomes diferentes antes de salvar.`);
        return;
      }
      nomes.add(a.nome);
    }
    if (!limpa.length) { setAviso("Deixe ao menos uma área."); return; }
    setSalvando(true);
    try {
      await BoardStore.saveDoc(AL_DOC_AREAS, { areas: limpa });
      aplicarAreas(limpa);
      setLista(limpa); setSujo(false);
      if (onAreasChange) onAreasChange();
    } catch (e) {
      setAviso("Não foi possível salvar: " + (e.message || e));
    }
    setSalvando(false);
  };

  const descartar = async () => {
    const d = await BoardStore.loadDoc(AL_DOC_AREAS, null);
    setLista(d && Array.isArray(d.areas) && d.areas.length ? d.areas : areasPadrao());
    setSujo(false); setAviso(null);
  };

  if (carregando) return <div className="erp-empty">Carregando áreas…</div>;

  return (
    <>
      <AgendaDuplas projects={projects} onEditActivity={onEditActivity}
                    onNovaAtividade={onNovaAtividade} />

      <BurndownAtividade projects={projects} />

      <section className="erp-panel">
        <div className="erp-panel-head">
          <h2>Áreas e focais</h2>
          <span className="erp-panel-sub">a dupla que atende cada área</span>
          <div className="erp-panel-head-actions">
            <div className="erp-legenda">
              {TIMES_LISTA.map(t => (
                <span key={t.id} className="erp-legenda-item">
                  <span className="time-dot" style={{ background: t.cor }} aria-hidden="true" />
                  {t.label}
                </span>
              ))}
            </div>
            <button className="btn" onClick={novaArea}><I.plus size={13} /> Nova área</button>
            {sujo && <button className="btn" onClick={descartar}>Descartar</button>}
            <button className="btn primary" disabled={!sujo || salvando} onClick={salvar}>
              <I.check size={13} /> {salvando ? "Salvando…" : "Salvar áreas"}
            </button>
          </div>
        </div>

        {aviso && (
          <div className="erp-note warn" style={{margin:"14px 16px 0"}}>
            <I.alert size={16} />
            <div>{aviso}</div>
          </div>
        )}

        {sujo && (
          <div className="erp-note warn" style={{margin:"14px 16px 0"}}>
            <I.alert size={16} />
            <div>
              Alterações ainda não salvas. Ao salvar, a lista passa a valer em todo o
              sistema: filtros do portfólio, cadastro de projeto e agenda.
            </div>
          </div>
        )}

        <div className="erp-table-wrap">
          <table className="erp-table al-areas">
            <thead>
              <tr>
                <th style={{width:"30%"}}>Área</th>
                <th style={{width:"26%"}}>Focal de Projetos e Processos</th>
                <th style={{width:"26%"}}>Focal de Performance e Dados</th>
                <th className="num" style={{width:"78px"}}>Projetos</th>
                <th style={{width:"52px"}} />
              </tr>
            </thead>
            <tbody>
              {lista.map((a, i) => {
                const { cor } = corDaArea(a.nome);
                const usados = projetosPorArea[a.nome] || 0;
                return (
                  <tr key={i}>
                    <td>
                      <div className="al-area-celula">
                        <span className="al-area-cor" style={{ background: cor }} aria-hidden="true" />
                        <input className="al-input" type="text" value={a.nome}
                               onChange={(e) => mexer(i, "nome", e.target.value)}
                               aria-label="Nome da área" />
                      </div>
                    </td>
                    <td>
                      <div className="al-area-celula">
                        <span className="time-dot" style={{ background: TIMES.projetos.cor }} aria-hidden="true" />
                        <input className="al-input" type="text" value={a.projetos || ""}
                               onChange={(e) => mexer(i, "projetos", e.target.value)}
                               placeholder="a definir" aria-label="Focal de Projetos e Processos" />
                      </div>
                    </td>
                    <td>
                      <div className="al-area-celula">
                        <span className="time-dot" style={{ background: TIMES.dados.cor }} aria-hidden="true" />
                        <input className="al-input" type="text" value={a.dados || ""}
                               onChange={(e) => mexer(i, "dados", e.target.value)}
                               placeholder="a definir" aria-label="Focal de Performance e Dados" />
                      </div>
                    </td>
                    <td className="num">{projetosPorArea[a.nome] || 0}</td>
                    <td style={{textAlign:"right", whiteSpace:"nowrap"}}>
                      <BotaoSegurar onConfirm={() => excluirArea(i)}
                                    title={usados
                                      ? `Segure para excluir. A área está em ${usados} projeto(s).`
                                      : "Segure para excluir a área"}
                                    ariaLabel={"Segure para excluir a área " + a.nome}>
                        <I.trash size={13} />
                      </BotaoSegurar>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

window.AlocacaoPage = AlocacaoPage;
