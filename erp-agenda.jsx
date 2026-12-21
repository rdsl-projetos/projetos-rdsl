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
function AgendaDuplas({ projects, onEditActivity }) {
  const [mes, setMes] = useStateAG(agMesAtual);
  const [areaFiltro, setAreaFiltro] = useStateAG("");
  const [projetoFiltro, setProjetoFiltro] = useStateAG("");
  const [abertas, setAbertas] = useStateAG({});   // "area::pessoa" -> true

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

  const estiloGrade = { gridTemplateColumns: `208px repeat(${dias.length}, minmax(26px, 1fr))` };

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
        </div>
      </div>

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
                        const itens = porDia[d.iso];
                        const ocupado = itens.length > 0;
                        const classe = "ag-cel"
                          + (d.fds ? " fds" : "")
                          + (d.feriado ? " feriado" : "")
                          + (d.hoje ? " hoje" : "")
                          + (!nome ? " vazia" : ocupado ? " ocupado" : " livre");
                        return (
                          <div key={chave + d.iso} className={classe}
                               style={ocupado ? { background: cor, opacity: (d.fds || d.feriado) ? 0.42 : 1 } : null}
                               title={d.feriado
                                 ? `${d.dia}: ${d.feriado.nome}`
                                 : ocupado
                                   ? `${nome} · ${d.dia}: ` + itens.map(a => a.name).join(" / ")
                                   : (nome ? `${nome} · ${d.dia}: sem atividade` : "")}>
                            {ocupado && itens.length > 1 && (
                              <span className="ag-cel-n" style={{ color: escura ? "#fff" : "#002855" }}>
                                {itens.length}
                              </span>
                            )}
                          </div>
                        );
                      })}

                      {/* Nível inferior: as atividades, uma a uma */}
                      {aberta && atividades.map(a => {
                        const ini = dias.findIndex(d => d.iso >= a.start);
                        const fimIso = a.end || a.start;
                        let fim = dias.length - 1;
                        for (let i = dias.length - 1; i >= 0; i--) {
                          if (dias[i].iso <= fimIso) { fim = i; break; }
                        }
                        const de = ini < 0 ? 0 : ini;
                        const ate = Math.max(de, fim);
                        return (
                          <React.Fragment key={chave + "-" + a.id}>
                            <div className="ag-at-lbl" title={a.projetoNome}>
                              {a.type === "milestone" && <span className="al-ms" aria-hidden="true">◆</span>}
                              {a.name}
                            </div>
                            {de > 0 && <div style={{ gridColumn: `span ${de}` }} className="ag-at-vazio" />}
                            <button type="button" className="ag-at-barra"
                                    style={{ gridColumn: `span ${ate - de + 1}`, background: cor,
                                             color: escura ? "#fff" : "#002855" }}
                                    onClick={() => onEditActivity(a)}
                                    title={`${a.name} — ${a.projetoNome} (${ACTIVITY_STATUS_BY_ID[a.status]?.label || a.status})`}>
                              <span className="ag-at-txt">
                                {a.name}{a.type !== "milestone" ? ` — ${a.progress || 0}%` : ""}
                              </span>
                            </button>
                            {ate < dias.length - 1 && (
                              <div style={{ gridColumn: `span ${dias.length - 1 - ate}` }} className="ag-at-vazio" />
                            )}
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

      {!linhas.length && <div className="erp-empty">Nenhuma área para mostrar.</div>}
    </section>
  );
}

window.AgendaDuplas = AgendaDuplas;
