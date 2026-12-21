// =============================================================
//  Alocação de pessoal
//  -------------------------------------------------------------
//  Cada área tem uma dupla fixa: alguém de Projetos e Processos e
//  alguém de Performance e Dados. Esta tela mostra, dia a dia, o
//  que cada metade da dupla está tocando nos projetos da sua área.
//
//  As pessoas vêm dos projetos (responsáveis e donos de atividade);
//  o único dado próprio é o time de quem não está nas duplas,
//  guardado no bloco compartilhado "board-alocacao".
// =============================================================

const { useState: useStateAL, useEffect: useEffectAL, useMemo: useMemoAL } = React;

const AL_DOC_KEY = "board-alocacao";
const AL_HOJE = () => new Date().toISOString().slice(0, 10);

function alNomes(valor) {
  return String(valor || "")
    .split(/[\/,;]| e /)
    .map(s => s.trim())
    .filter(n => n && n.length > 1);
}

// Dois nomes se referem à mesma pessoa? (compara nome inteiro ou primeiro nome)
function alMesmaPessoa(a, b) {
  if (!a || !b) return false;
  const x = a.trim().toLowerCase(), y = b.trim().toLowerCase();
  if (x === y) return true;
  return x.split(" ")[0] === y.split(" ")[0];
}

function alAtivaEm(a, dataISO) {
  const d = parseLocalDate(dataISO);
  if (!d) return false;
  const ini = parseLocalDate(a.start);
  const fim = parseLocalDate(a.end || a.start);
  if (!ini) return false;
  if (a.type === "milestone") return ini.getTime() === d.getTime();
  return ini <= d && d <= (fim || ini);
}

function alAtrasada(a, dataISO) {
  const d = parseLocalDate(dataISO);
  const fim = parseLocalDate(a.end || a.start);
  return !!(fim && d && fim < d && a.status !== "concluido");
}

// ---------- Lista de atividades de uma pessoa ----------
function AlAtividades({ itens, cor, dia, vazio }) {
  if (!itens.length) return <div className="al-vazio">{vazio || "Sem atividade neste dia."}</div>;
  return (
    <ul className="al-lista">
      {itens.map(a => {
        const atrasada = alAtrasada(a, dia);
        return (
          <li key={a.projetoId + a.id} className={atrasada ? "atrasada" : ""}>
            <div className="al-at-nome">
              {a.type === "milestone" && <span className="al-ms" aria-hidden="true">◆</span>}
              {a.name}
            </div>
            <div className="al-at-meta">
              <span className="al-proj">{a.projetoNome}</span>
              <span className="al-sep" aria-hidden="true">·</span>
              <span>{ACTIVITY_STATUS_BY_ID[a.status]?.label || a.status}</span>
              {a.type !== "milestone" && (
                <>
                  <span className="al-sep" aria-hidden="true">·</span>
                  <span>{a.progress || 0}%</span>
                </>
              )}
              {atrasada && <span className="erp-chip danger">Atrasada</span>}
            </div>
            {a.type !== "milestone" && (
              <div className="erp-bar" style={{minWidth:0}}>
                <div className="erp-bar-fill" style={{ width: (a.progress || 0) + "%", background: cor }} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// ---------- Página ----------
function AlocacaoPage({ projects, selectedId, onSelect, onUpdateProject,
                        onAddActivity, onEditActivity, onCommentActivity }) {
  const [doc, setDoc] = useStateAL({ times: {} });
  const [carregando, setCar] = useStateAL(true);
  const [dia, setDia] = useStateAL(AL_HOJE);
  const [soComAtividade, setSoComAtividade] = useStateAL(false);
  const [areaCronograma, setAreaCronograma] = useStateAL("");

  useEffectAL(() => {
    let vivo = true;
    (async () => {
      const d = await BoardStore.loadDoc(AL_DOC_KEY, { times: {} });
      if (!vivo) return;
      setDoc(d && d.times ? d : { times: {} });
      setCar(false);
    })();
    return () => { vivo = false; };
  }, []);

  useEffectAL(() => {
    if (carregando) return;
    return BoardStore.subscribeDoc(AL_DOC_KEY, async () => {
      const d = await BoardStore.loadDoc(AL_DOC_KEY, { times: {} });
      setDoc(d && d.times ? d : { times: {} });
    });
  }, [carregando]);

  const salvar = (next) => { setDoc(next); BoardStore.saveDoc(AL_DOC_KEY, next).catch(e => console.error(e)); };

  // ---- Atividades do dia, por área ----
  const porArea = useMemoAL(() => {
    const areas = window.AREAS || [];
    return areas.map(area => {
      const projetosDaArea = projects.filter(p => p.area === area);
      const doDia = projetosDaArea.flatMap(p =>
        (p.activities || [])
          .filter(a => alAtivaEm(a, dia))
          .map(a => ({ ...a, projetoId: p.id, projetoNome: p.name }))
      );
      const dupla = DUPLAS_AREA[area] || { projetos: "", dados: "" };
      const deProjetos = doDia.filter(a => alNomes(a.owner).some(n => alMesmaPessoa(n, dupla.projetos)));
      const deDados    = doDia.filter(a => alNomes(a.owner).some(n => alMesmaPessoa(n, dupla.dados)));
      const outros     = doDia.filter(a => !deProjetos.includes(a) && !deDados.includes(a));
      return { area, dupla, projetosDaArea, doDia, deProjetos, deDados, outros };
    });
  }, [projects, dia]);

  const areasVisiveis = soComAtividade ? porArea.filter(a => a.doDia.length) : porArea;

  // ---- Pessoas que aparecem nos projetos (para a tabela de equipe) ----
  const pessoas = useMemoAL(() => {
    const mapa = new Map();
    const registrar = (nome) => {
      if (!nome) return null;
      const chave = nome.toLowerCase();
      if (!mapa.has(chave)) mapa.set(chave, { nome, projetos: new Set(), atividades: [] });
      return mapa.get(chave);
    };
    projects.forEach(p => {
      alNomes(p.projectLead).forEach(n => registrar(n)?.projetos.add(p.id));
      alNomes(p.dataLead).forEach(n => registrar(n)?.projetos.add(p.id));
      (p.activities || []).forEach(a => {
        alNomes(a.owner).forEach(n => {
          const reg = registrar(n);
          if (!reg) return;
          reg.projetos.add(p.id);
          reg.atividades.push(a);
        });
      });
    });
    return [...mapa.values()]
      .map(p => ({
        ...p,
        projetos: [...p.projetos],
        time: doc.times[p.nome] || timeDaPessoa(p.nome) || "projetos",
        naDupla: !!timeDaPessoa(p.nome),
      }))
      .sort((a, b) => b.atividades.length - a.atividades.length || a.nome.localeCompare(b.nome));
  }, [projects, doc]);

  const trocarTime = (nome, atual) => {
    const novo = atual === "dados" ? "projetos" : "dados";
    salvar({ ...doc, times: { ...doc.times, [nome]: novo } });
  };

  // ---- Cronograma: projetos filtrados por área ----
  const projetosCronograma = useMemoAL(
    () => areaCronograma ? projects.filter(p => p.area === areaCronograma) : projects,
    [projects, areaCronograma]
  );
  const projetoAtual = projetosCronograma.find(p => p.id === selectedId) || projetosCronograma[0];
  const ehHoje = dia === AL_HOJE();

  if (carregando) return <div className="erp-empty">Carregando alocação…</div>;

  return (
    <>
      {/* ---------- Duplas por área, no dia ---------- */}
      <section className="erp-panel">
        <div className="erp-toolbar">
          <div className="erp-field">
            <label className="erp-field-ico" htmlFor="al-dia"><I.calendar size={13} /></label>
            <input id="al-dia" type="date" value={dia} onChange={(e) => setDia(e.target.value)} />
          </div>
          <button className="btn" onClick={() => setDia(AL_HOJE())} disabled={ehHoje}>Hoje</button>
          <label className="erp-perm" style={{height:32}}>
            <input type="checkbox" checked={soComAtividade}
                   onChange={(e) => setSoComAtividade(e.target.checked)} />
            Só áreas com atividade
          </label>
          <div style={{flex:1}} />
          <div className="erp-legenda">
            {TIMES_LISTA.map(t => (
              <span key={t.id} className="erp-legenda-item">
                <span className="time-dot" style={{ background: t.cor }} aria-hidden="true" />
                {t.label}
              </span>
            ))}
          </div>
        </div>

        <div className="erp-panel-body" style={{display:"flex", flexDirection:"column", gap:12}}>
          {areasVisiveis.map(({ area, dupla, projetosDaArea, doDia, deProjetos, deDados, outros }) => {
            const semDupla = !dupla.projetos && !dupla.dados;
            return (
              <article key={area} className="al-area">
                <header className="al-area-head">
                  <h3>{area}</h3>
                  <span className="al-area-qtd">{projetosDaArea.length} projeto(s)</span>
                  <span className="al-area-dia">
                    {doDia.length ? `${doDia.length} atividade(s) no dia` : "nada no dia"}
                  </span>
                </header>

                {semDupla ? (
                  <div className="al-tbd">
                    <I.alert size={14} aria-hidden="true" />
                    Dupla a definir para esta área.
                  </div>
                ) : (
                  <div className="al-dupla">
                    {[
                      { lado: "projetos", nome: dupla.projetos, itens: deProjetos },
                      { lado: "dados",    nome: dupla.dados,    itens: deDados },
                    ].map(({ lado, nome, itens }) => {
                      const t = TIMES[lado];
                      return (
                        <div key={lado} className="al-metade" style={{ borderTopColor: t.cor }}>
                          <div className="al-metade-head">
                            <span className="al-avatar" style={{ background: t.soft, color: t.txt, borderColor: t.cor }}>
                              {nome ? initials(nome) : "?"}
                            </span>
                            <div className="al-card-id">
                              <strong>{nome || "A definir"}</strong>
                              <TimeChip time={lado} />
                            </div>
                            <span className="al-card-count">{itens.length}</span>
                          </div>
                          <AlAtividades itens={itens} cor={t.cor} dia={dia} />
                        </div>
                      );
                    })}
                  </div>
                )}

                {outros.length > 0 && (
                  <div className="al-outros">
                    <div className="al-outros-lbl">Fora da dupla</div>
                    <AlAtividades itens={outros} cor="var(--neutral)" dia={dia} />
                  </div>
                )}
              </article>
            );
          })}

          {!areasVisiveis.length && (
            <div className="erp-empty">Nenhuma área com atividade neste dia.</div>
          )}
        </div>
      </section>

      {/* ---------- Equipe ---------- */}
      <section className="erp-panel">
        <div className="erp-panel-head">
          <h2>Pessoas nos projetos</h2>
          <span className="erp-panel-sub">quem não está nas duplas pode ser movido de time no clique</span>
        </div>
        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Pessoa</th>
                <th>Time</th>
                <th className="num">Projetos</th>
                <th className="num">Atividades</th>
                <th className="num">Concluídas</th>
              </tr>
            </thead>
            <tbody>
              {pessoas.map(p => {
                const total = p.atividades.length;
                const feitas = p.atividades.filter(a => a.status === "concluido").length;
                return (
                  <tr key={p.nome}>
                    <td className="strong">{p.nome}</td>
                    <td>
                      {p.naDupla
                        ? <TimeChip time={p.time} title="Definido pela dupla da área" />
                        : <TimeChip time={p.time} onClick={() => trocarTime(p.nome, p.time)}
                                    title="Mover para o outro time" />}
                    </td>
                    <td className="num">{p.projetos.length}</td>
                    <td className="num">{total}</td>
                    <td className="num">{feitas}</td>
                  </tr>
                );
              })}
              {!pessoas.length && (
                <tr><td colSpan={5} className="erp-empty">
                  Ninguém vinculado ainda. Preencha os responsáveis nos projetos.
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ---------- Cronograma do projeto ---------- */}
      <section className="erp-panel" style={{overflow:"visible"}}>
        <div className="erp-panel-head">
          <h2>Cronograma e atividades</h2>
          <div className="erp-panel-head-actions">
            <div className="erp-proj-pick">
              <label className="erp-proj-lbl" htmlFor="al-area-cron">Área</label>
              <select id="al-area-cron" className="erp-proj-sel" value={areaCronograma}
                      onChange={(e) => setAreaCronograma(e.target.value)} style={{maxWidth:220}}>
                <option value="">Todas as áreas</option>
                {(window.AREAS || []).map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <ProjetoSeletor projects={projetosCronograma} selectedId={projetoAtual?.id} onSelect={onSelect} />
          </div>
        </div>
      </section>

      {projetoAtual ? (
        <ActivitiesAndGantt
          project={projetoAtual}
          onUpdate={onUpdateProject}
          onAddActivity={onAddActivity}
          onEditActivity={onEditActivity}
          onCommentActivity={onCommentActivity}
        />
      ) : <SemProjeto texto="Nenhum projeto nesta área." />}
    </>
  );
}

window.AlocacaoPage = AlocacaoPage;
