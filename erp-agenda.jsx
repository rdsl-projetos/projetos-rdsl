// =============================================================
//  Agenda das duplas — alocação diária dentro de um mês.
//  -------------------------------------------------------------
//  Uma linha por pessoa, agrupada pela dupla da área. As colunas
//  são os dias do mês, com as semanas marcadas em cima e o fim de
//  semana sombreado. Cada dia mostra se a pessoa tem atividade
//  rodando — e, quando não tem, aparece como dia livre.
//  Abrindo a pessoa, aparecem as atividades uma a uma.
// =============================================================

const { useState: useStateAG, useMemo: useMemoAG } = React;

const AG_SEM_DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const AG_LBL_PADRAO = 208;   // largura da coluna de nomes, em pixels
const AG_LBL_MIN = 140;
const AG_LBL_MAX = 560;

function agISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function agMesAtual() {
  const h = new Date();
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}`;
}
function agDiasDoMes(mes) {
  const [ano, m] = mes.split("-").map(Number);
  const total = new Date(ano, m, 0).getDate();
  const hoje = agISO(new Date());
  const feriados = feriadosDoAno(ano);
  const out = [];
  for (let i = 1; i <= total; i++) {
    const d = new Date(ano, m - 1, i);
    const dow = d.getDay();
    const iso = agISO(d);
    out.push({
      iso, dia: i, dow,
      fds: dow === 0 || dow === 6,
      hoje: iso === hoje,
      feriado: feriados[iso] || null,
    });
  }
  return out;
}
// Dia em que se espera trabalho: nem fim de semana, nem feriado.
function agUtil(d) { return !d.fds && !d.feriado; }
// Agrupa os dias em semanas (segunda a domingo) para a faixa de cima.
function agSemanas(dias) {
  const grupos = [];
  dias.forEach(d => {
    const ultimo = grupos[grupos.length - 1];
    if (!ultimo || d.dow === 1) grupos.push({ dias: [d] });
    else ultimo.dias.push(d);
  });
  return grupos.map((g, i) => ({
    ...g,
    rotulo: `S${i + 1}`,
    titulo: `Semana de ${g.dias[0].dia} a ${g.dias[g.dias.length - 1].dia}`,
  }));
}

function agNomes(valor) {
  return String(valor || "").split(/[\/,;]| e /).map(s => s.trim()).filter(n => n.length > 1);
}
function agMesma(a, b) {
  if (!a || !b) return false;
  const x = a.trim().toLowerCase(), y = b.trim().toLowerCase();
  return x === y || x.split(" ")[0] === y.split(" ")[0];
}
function agAtivaEm(a, iso) {
  const ini = a.start, fim = a.end || a.start;
  if (!ini) return false;
  if (a.type === "milestone") return ini === iso;
  return ini <= iso && iso <= fim;
}

// ---------- Página ----------
// Atividades da pessoa, reunidas por projeto: é o nível que faltava
// entre quem faz e o que está sendo feito.
// Uma atividade só ocupa dia útil: o desenho quebra em trechos e
// pula fim de semana e feriado em vez de atravessá-los.
function agTrechosUteis(a, dias) {
  const fimIso = a.end || a.start;
  const trechos = [];
  let atual = null;
  dias.forEach((d, i) => {
    const dentro = d.iso >= a.start && d.iso <= fimIso && agUtil(d);
    if (dentro) {
      if (atual) atual.ate = i;
      else { atual = { de: i, ate: i }; trechos.push(atual); }
    } else atual = null;
  });
  return trechos;
}

function agPorProjeto(atividades) {
  const mapa = new Map();
  (atividades || []).forEach(a => {
    const id = a.projetoId || "sem-projeto";
    if (!mapa.has(id)) mapa.set(id, { id, nome: a.projetoNome || "Sem projeto", itens: [] });
    mapa.get(id).itens.push(a);
  });
  return [...mapa.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

function AgendaDuplas({ projects, onEditActivity, onNovaAtividade }) {
  const [mes, setMes] = useStateAG(agMesAtual);
  const [areaFiltro, setAreaFiltro] = useStateAG("");
  const [projetoFiltro, setProjetoFiltro] = useStateAG("");
  const [abertas, setAbertas] = useStateAG({});
  const [projAbertos, setProjAbertos] = useStateAG({});   // "area::pessoa" -> true
  const [larguraLbl, setLarguraLbl] = useStateAG(() => {
    const salvo = Number(localStorage.getItem("ag-largura-coluna"));
    return salvo >= AG_LBL_MIN && salvo <= AG_LBL_MAX ? salvo : AG_LBL_PADRAO;
  });
  const arrastando = React.useRef(null);

  const guardarLargura = (px) => {
    setLarguraLbl(px);
    try { localStorage.setItem("ag-largura-coluna", String(px)); } catch (e) {}
  };
  const aoArrastar = (e) => {
    const base = arrastando.current;
    if (!base) return;
    const px = Math.min(AG_LBL_MAX, Math.max(AG_LBL_MIN, base.largura + (e.clientX - base.x)));
    setLarguraLbl(px);
  };
  const soltar = () => {
    if (!arrastando.current) return;
    arrastando.current = null;
    window.removeEventListener("pointermove", aoArrastar);
    window.removeEventListener("pointerup", soltar);
    document.body.style.cursor = "";
    try { localStorage.setItem("ag-largura-coluna", String(larguraLblRef.current)); } catch (e) {}
  };
  const larguraLblRef = React.useRef(larguraLbl);
  larguraLblRef.current = larguraLbl;

  const pegarAlca = (e) => {
    e.preventDefault();
    arrastando.current = { x: e.clientX, largura: larguraLbl };
    document.body.style.cursor = "col-resize";
    window.addEventListener("pointermove", aoArrastar);
    window.addEventListener("pointerup", soltar);
  };
  // Teclado: setas ajustam, Home volta ao padrão.
  const teclaAlca = (e) => {
    if (e.key === "ArrowLeft")  { e.preventDefault(); guardarLargura(Math.max(AG_LBL_MIN, larguraLbl - 16)); }
    if (e.key === "ArrowRight") { e.preventDefault(); guardarLargura(Math.min(AG_LBL_MAX, larguraLbl + 16)); }
    if (e.key === "Home")       { e.preventDefault(); guardarLargura(AG_LBL_PADRAO); }
  };

  const dias = useMemoAG(() => agDiasDoMes(mes), [mes]);
  const semanas = useMemoAG(() => agSemanas(dias), [dias]);
  const diasUteis = useMemoAG(() => dias.filter(agUtil).length, [dias]);
  const areas = window.AREAS || [];

  const mudarMes = (passo) => {
    const [ano, m] = mes.split("-").map(Number);
    const d = new Date(ano, m - 1 + passo, 1);
    setMes(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  };

  const rotuloMes = useMemoAG(() => {
    const [ano, m] = mes.split("-").map(Number);
    const nome = new Date(ano, m - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    return nome.charAt(0).toUpperCase() + nome.slice(1);
  }, [mes]);

  // Monta, por área, as atividades de cada metade da dupla no mês.
  const linhas = useMemoAG(() => {
    const alvo = areaFiltro ? [areaFiltro] : areas;
    return alvo.map(area => {
      const dupla = DUPLAS_AREA[area] || { projetos: "", dados: "" };
      const projetosDaArea = projects.filter(
        p => p.area === area && (!projetoFiltro || p.id === projetoFiltro)
      );
      const todas = projetosDaArea.flatMap(p =>
        (p.activities || []).map(a => ({ ...a, projetoId: p.id, projetoNome: p.name }))
      );
      const doMes = todas.filter(a => {
        const ini = a.start, fim = a.end || a.start;
        return ini && fim && ini <= dias[dias.length - 1].iso && fim >= dias[0].iso;
      });
      const para = (nome) => nome
        ? doMes.filter(a => agNomes(a.owner).some(n => agMesma(n, nome)))
        : [];
      return {
        area,
        dupla,
        nProjetos: projetosDaArea.length,
        pessoas: [
          { lado: "projetos", nome: dupla.projetos, atividades: para(dupla.projetos) },
          { lado: "dados",    nome: dupla.dados,    atividades: para(dupla.dados) },
        ],
      };
    });
  }, [projects, areaFiltro, projetoFiltro, dias, areas]);

  const projetosDoFiltro = useMemoAG(
    () => areaFiltro ? projects.filter(p => p.area === areaFiltro) : projects,
    [projects, areaFiltro]
  );

  const estiloGrade = { gridTemplateColumns: `${larguraLbl}px repeat(${dias.length}, minmax(26px, 1fr))` };

  return (
    <section className="erp-panel" style={{overflow:"visible"}}>
      <div className="erp-toolbar">
        <div className="ag-mes">
          <button className="btn" onClick={() => mudarMes(-1)} aria-label="Mês anterior">‹</button>
          <strong className="ag-mes-nome">{rotuloMes}</strong>
          <button className="btn" onClick={() => mudarMes(1)} aria-label="Próximo mês">›</button>
          <input type="month" className="ag-mes-input" value={mes}
                 onChange={(e) => e.target.value && setMes(e.target.value)}
                 aria-label="Escolher o mês" />
          <button className="btn" onClick={() => setMes(agMesAtual())}
                  disabled={mes === agMesAtual()}>Mês atual</button>
        </div>
        <div className="erp-field">
          <select aria-label="Área" value={areaFiltro}
                  onChange={(e) => { setAreaFiltro(e.target.value); setProjetoFiltro(""); }}>
            <option value="">Todas as áreas</option>
            {areas.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div className="erp-field">
          <select aria-label="Projeto" value={projetoFiltro}
                  onChange={(e) => setProjetoFiltro(e.target.value)}>
            <option value="">Todos os projetos</option>
            {projetosDoFiltro.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div style={{flex:1}} />
        <div className="erp-legenda">
          <span className="erp-legenda-item"><span className="ag-amostra ocupado" aria-hidden="true" /> com atividade</span>
          <span className="erp-legenda-item"><span className="ag-amostra livre" aria-hidden="true" /> dia livre</span>
          <span className="erp-legenda-item"><span className="ag-amostra fds" aria-hidden="true" /> fim de semana</span>
          <span className="erp-legenda-item"><span className="ag-amostra feriado" aria-hidden="true" /> feriado</span>
          <span className="erp-legenda-item"><span className="ag-amostra real" aria-hidden="true" /> realizado</span>
        </div>
      </div>

      <div className="ag-area-rolagem">
        <div className="ag-alca" style={{ left: larguraLbl - 3 }}
             onPointerDown={pegarAlca}
             onDoubleClick={() => guardarLargura(AG_LBL_PADRAO)}
             onKeyDown={teclaAlca}
             role="separator" aria-orientation="vertical" tabIndex={0}
             aria-label="Largura da coluna de nomes. Arraste, use as setas, ou dê dois cliques para voltar ao padrão."
             title="Arraste para alargar a coluna · dois cliques volta ao padrão" />
      <div className="ag-rolagem">
        <div className="ag-grade" style={estiloGrade}>

          {/* Faixa das semanas */}
          <div className="ag-canto ag-topo" />
          {semanas.map((s, i) => (
            <div key={"s" + i} className="ag-semana ag-topo" title={s.titulo}
                 style={{ gridColumn: `span ${s.dias.length}` }}>
              {s.rotulo}
            </div>
          ))}

          {/* Faixa dos dias */}
          <div className="ag-canto ag-dias-head">
            <span className="ag-canto-lbl">Dupla</span>
          </div>
          {dias.map(d => (
            <div key={d.iso}
                 className={"ag-dia-head" + (d.fds ? " fds" : "") + (d.hoje ? " hoje" : "")
                            + (d.feriado ? " feriado" : "")}
                 title={d.feriado
                   ? `${d.dia}/${mes.slice(5)} — ${d.feriado.nome} (${d.feriado.tipo === "facultativo" ? "ponto facultativo" : "feriado"}, ${d.feriado.onde})`
                   : `${d.dia} de ${rotuloMes}`}>
              <span className="ag-dia-num">{d.dia}</span>
              <span className="ag-dia-sem">{d.feriado ? "fer" : AG_SEM_DIAS[d.dow]}</span>
            </div>
          ))}

          {/* Uma área por bloco */}
          {linhas.map(({ area, dupla, nProjetos, pessoas }) => {
            const { cor, escura } = corDaArea(area);
            return (
              <React.Fragment key={area}>
                <div className="ag-area-lbl" style={{ borderLeftColor: cor }}>
                  <span className="ag-area-nome">{area}</span>
                  <span className="ag-area-qtd">{nProjetos}</span>
                </div>
                {dias.map(d => (
                  <div key={area + d.iso}
                       className={"ag-area-faixa" + (d.fds ? " fds" : "") + (d.hoje ? " hoje" : "")
                                  + (d.feriado ? " feriado" : "")} />
                ))}

                {pessoas.map(({ lado, nome, atividades }) => {
                  const chave = area + "::" + lado;
                  const corTime = TIMES[lado].cor;          /* laranja = Projetos e Processos, verde = Performance e Dados */
                  const corBarra = TIMES[lado].forte;       /* tom mais fundo, para o texto branco da barra */
                  const aberta = !!abertas[chave];
                  const porDia = {};
                  dias.forEach(d => {
                    porDia[d.iso] = atividades.filter(a => agAtivaEm(a, d.iso));
                  });
                  const ocupados = dias.filter(d => agUtil(d) && porDia[d.iso].length).length;

                  return (
                    <React.Fragment key={chave}>
                      <button type="button"
                              className={"ag-pessoa-lbl" + (aberta ? " aberta" : "")}
                              aria-expanded={aberta}
                              disabled={!nome}
                              onClick={() => setAbertas(x => ({ ...x, [chave]: !x[chave] }))}>
                        <I.chevR size={11} className={"ag-caret" + (aberta ? " aberta" : "")} aria-hidden="true" />
                        <span className="time-dot" style={{ background: TIMES[lado].cor }} aria-hidden="true" />
                        <span className="ag-pessoa-nome">{nome || "A definir"}</span>
                        {nome && (
                          <span className={"ag-ocup" + (ocupados === 0 ? " ocioso" : "")}
                                title="Dias úteis com atividade, no mês">
                            {ocupados}/{diasUteis}
                          </span>
                        )}
                      </button>

                      {dias.map(d => {
                        const itens = agUtil(d) ? porDia[d.iso] : [];
                        const ocupado = itens.length > 0;
                        const classe = "ag-cel"
                          + (d.fds ? " fds" : "")
                          + (d.feriado ? " feriado" : "")
                          + (d.hoje ? " hoje" : "")
                          + (!nome ? " vazia" : ocupado ? " ocupado" : " livre");
                        return (
                          <div key={chave + d.iso} className={classe}
                               style={ocupado ? { background: corTime } : null}
                               title={d.feriado
                                 ? `${d.dia}: ${d.feriado.nome}`
                                 : ocupado
                                   ? `${nome} · ${d.dia}: ` + itens.map(a => a.name).join(" / ")
                                   : (nome ? `${nome} · ${d.dia}: sem atividade` : "")}>
                            {ocupado && itens.length > 1 && (
                              <span className="ag-cel-n" style={{ color: "#fff" }}>
                                {itens.length}
                              </span>
                            )}
                          </div>
                        );
                      })}

                      {/* Nível do projeto, e dentro dele as atividades */}
                      {aberta && agPorProjeto(atividades).map(grupo => {
                        const chaveP = chave + "::" + grupo.id;
                        const abertoP = !!projAbertos[chaveP];
                        const diasDoProjeto = dias.filter(d => agUtil(d) &&
                          grupo.itens.some(a => agAtivaEm(a, d.iso))).length;
                        return (
                          <React.Fragment key={chaveP}>
                            <button type="button"
                                    className={"ag-proj-lbl" + (abertoP ? " aberta" : "")}
                                    aria-expanded={abertoP}
                                    onClick={() => setProjAbertos(x => ({ ...x, [chaveP]: !x[chaveP] }))}
                                    title={grupo.nome}>
                              <I.chevR size={10} className={"ag-caret" + (abertoP ? " aberta" : "")} aria-hidden="true" />
                              <span className="ag-proj-nome">{grupo.nome}</span>
                              <span className="ag-proj-qtd" title="Dias úteis com atividade deste projeto">
                                {diasDoProjeto}d · {grupo.itens.length}
                              </span>
                            </button>

                            {dias.map(d => {
                              const itens = agUtil(d) ? grupo.itens.filter(a => agAtivaEm(a, d.iso)) : [];
                              const ocupado = itens.length > 0;
                              return (
                                <div key={chaveP + d.iso}
                                     className={"ag-cel ag-cel-proj"
                                       + (d.fds ? " fds" : "") + (d.feriado ? " feriado" : "")
                                       + (d.hoje ? " hoje" : "") + (ocupado ? " ocupado" : " livre")}
                                     style={ocupado ? { background: corTime, opacity: 0.58 } : null}
                                     title={ocupado ? `${grupo.nome} · ${d.dia}: ` + itens.map(a => a.name).join(" / ") : ""} />
                              );
                            })}

                            {abertoP && grupo.itens.map(a => {
                              const trechos = agTrechosUteis(a, dias);
                              const titulo = `${a.name} — ${a.projetoNome} (${ACTIVITY_STATUS_BY_ID[a.status]?.label || a.status})`;
                              const pecas = [];
                              let cursor = 0;
                              trechos.forEach((t, k) => {
                                if (t.de > cursor) pecas.push(
                                  <div key={"v" + k} className="ag-at-vazio"
                                       style={{ gridColumn: `span ${t.de - cursor}` }} />);
                                pecas.push(
                                  <button key={"b" + k} type="button" className="ag-at-barra"
                                          style={{ gridColumn: `span ${t.ate - t.de + 1}`,
                                                   background: corBarra, color: "#fff" }}
                                          onClick={() => onEditActivity(a)} title={titulo}>
                                    {k === 0 && (
                                      <span className="ag-at-txt">
                                        {a.name}{a.type !== "milestone" ? ` — ${a.progress || 0}%` : ""}
                                      </span>
                                    )}
                                  </button>);
                                cursor = t.ate + 1;
                              });
                              if (cursor < dias.length) pecas.push(
                                <div key="fim" className="ag-at-vazio"
                                     style={{ gridColumn: `span ${dias.length - cursor}` }} />);
                              // Realizado: do dia em que a atividade saiu do zero
                              // até o fecho, ou até hoje se ainda está em curso.
                              const hojeIso = new Date().toISOString().slice(0, 10);
                              const temReal = !!a.realStart;
                              const realFim = a.realEnd || hojeIso;
                              const trechosReal = temReal
                                ? agTrechosUteis({ start: a.realStart, end: realFim }, dias) : [];
                              const pecasReal = [];
                              let cReal = 0;
                              trechosReal.forEach((t, k) => {
                                if (t.de > cReal) pecasReal.push(
                                  <div key={"rv" + k} className="ag-at-vazio"
                                       style={{ gridColumn: `span ${t.de - cReal}` }} />);
                                pecasReal.push(
                                  <div key={"rb" + k} className={"ag-real-barra" + (a.realEnd ? " fechada" : "")}
                                       style={{ gridColumn: `span ${t.ate - t.de + 1}`, background: corBarra }}
                                       title={`Realizado: ${fmtDate(a.realStart)} → ${a.realEnd ? fmtDate(a.realEnd) : "em curso"}`} />);
                                cReal = t.ate + 1;
                              });
                              if (temReal && cReal < dias.length) pecasReal.push(
                                <div key="rfim" className="ag-at-vazio"
                                     style={{ gridColumn: `span ${dias.length - cReal}` }} />);

                              return (
                                <React.Fragment key={chaveP + "-" + a.id}>
                                  <div className="ag-at-lbl" title={a.name}>
                                    {a.type === "milestone" && <span className="al-ms" aria-hidden="true">◆</span>}
                                    {a.name}
                                  </div>
                                  {pecas}
                                  {temReal && trechosReal.length > 0 && (
                                    <>
                                      <div className="ag-at-lbl real">realizado</div>
                                      {pecasReal}
                                    </>
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </React.Fragment>
                        );
                      })}

                      {aberta && !atividades.length && (
                        <>
                          <div className="ag-at-lbl vazio">Sem atividade no mês</div>
                          <div className="ag-at-vazio" style={{ gridColumn: `span ${dias.length}` }} />
                        </>
                      )}
                    </React.Fragment>
                  );
                })}
              </React.Fragment>
            );
          })}
        </div>
      </div>
      </div>

      {!linhas.length && <div className="erp-empty">Nenhuma área para mostrar.</div>}
    </section>
  );
}

window.AgendaDuplas = AgendaDuplas;
