// =============================================================
//  Burndown de atividade — o que foi prometido contra o que saiu
//  -------------------------------------------------------------
//  A linha de referência cai em degraus iguais ao longo dos dias
//  úteis da atividade. A linha do realizado vem dos registros de
//  avanço: cada vez que o avanço muda, fica um ponto no dia.
// =============================================================

const { useState: useStateBD, useMemo: useMemoBD } = React;

const BD_COR_PLANO = "#9AA6B4";
const BD_COR_REAL  = "#003DA5";
const BD_COR_ATRASO = "#963821";

function bdSerieReal(hist, dias, hoje) {
  if (!hist || !hist.length) return [];
  const pontos = [];
  dias.forEach((iso, i) => {
    if (iso > hoje) return;
    const ate = hist.filter(h => h.d <= iso);
    if (!ate.length) return;
    pontos.push({ i, iso, restante: 100 - (ate[ate.length - 1].v || 0) });
  });
  return pontos;
}

function BurndownAtividade({ projects }) {
  const hoje = new Date().toISOString().slice(0, 10);
  const [projetoId, setProjetoId] = useStateBD("");
  const [ativId, setAtivId] = useStateBD("");

  const comAtividade = useMemoBD(
    () => (projects || []).filter(p => (p.activities || []).some(a => a.type !== "milestone")),
    [projects]);
  const projeto = comAtividade.find(p => p.id === projetoId) || comAtividade[0];
  const atividades = (projeto?.activities || []).filter(a => a.type !== "milestone");
  const ativ = atividades.find(a => a.id === ativId) || atividades[0];

  const dados = useMemoBD(() => {
    if (!ativ) return null;
    const dias = diasUteisDe(ativ.start, ativ.end || ativ.start);
    if (!dias.length) return null;
    const plano = dias.map((iso, i) => ({
      i, iso, restante: Math.round(100 - (i / Math.max(1, dias.length - 1)) * 100),
    }));
    const real = bdSerieReal(ativ.hist, dias, hoje);
    const hojeIdx = dias.findIndex(iso => iso >= hoje);
    const esperado = hojeIdx >= 0 ? plano[hojeIdx].restante : (hoje > dias[dias.length - 1] ? 0 : 100);
    const atual = 100 - (ativ.progress || 0);
    return { dias, plano, real, esperado, atual, desvio: Math.round(esperado - atual) };
  }, [ativ, hoje]);

  if (!comAtividade.length) {
    return <div className="erp-empty">Cadastre uma atividade para acompanhar o burndown.</div>;
  }

  const L = 44, R = 14, T = 12, B = 26, W = 620, H = 220;
  const x = (i) => L + (i / Math.max(1, (dados?.dias.length || 2) - 1)) * (W - L - R);
  const y = (v) => T + (1 - v / 100) * (H - T - B);
  const linha = (pts) => pts.map(p => `${x(p.i).toFixed(1)},${y(p.restante).toFixed(1)}`).join(" ");

  return (
    <section className="erp-panel bd-painel">
      <div className="erp-panel-head">
        <h2>Burndown da atividade</h2>
        <span className="erp-panel-sub">o previsto contra o que foi registrado</span>
        <div className="erp-panel-head-actions">
          <div className="erp-field">
            <select aria-label="Projeto" value={projeto?.id || ""}
                    onChange={(e) => { setProjetoId(e.target.value); setAtivId(""); }}>
              {comAtividade.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="erp-field">
            <select aria-label="Atividade" value={ativ?.id || ""}
                    onChange={(e) => setAtivId(e.target.value)}>
              {atividades.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      {!dados ? (
        <div className="erp-empty">Esta atividade não tem dias úteis no período informado.</div>
      ) : (
        <div className="bd-corpo">
          <svg viewBox={`0 0 ${W} ${H}`} className="bd-svg" role="img"
               aria-label={`Burndown de ${ativ.name}: restam ${dados.atual}% contra ${dados.esperado}% previstos para hoje.`}>
            {[0, 25, 50, 75, 100].map(v => (
              <g key={v}>
                <line x1={L} y1={y(v)} x2={W - R} y2={y(v)} className="bd-grade" />
                <text x={L - 7} y={y(v) + 3} className="bd-eixo">{v}%</text>
              </g>
            ))}
            {dados.dias.map((iso, i) => (i === 0 || i === dados.dias.length - 1 ||
              i === Math.floor(dados.dias.length / 2)) ? (
              <text key={iso} x={x(i)} y={H - 8} className="bd-eixo meio">{fmtDate(iso)}</text>
            ) : null)}

            <polyline className="bd-plano" points={linha(dados.plano)} stroke={BD_COR_PLANO} />

            {dados.real.length > 1 && (
              <polyline className="bd-real" points={linha(dados.real)} stroke={BD_COR_REAL} />
            )}
            {dados.real.map(p => (
              <circle key={p.iso} cx={x(p.i)} cy={y(p.restante)} r="4"
                      fill={BD_COR_REAL} stroke="#fff" strokeWidth="2">
                <title>{fmtDate(p.iso)}: restam {p.restante}%</title>
              </circle>
            ))}
            {!dados.real.length && (
              <text x={(W + L) / 2} y={H / 2} className="bd-sem">
                Sem registro de avanço ainda
              </text>
            )}
          </svg>

          <div className="bd-lado">
            <div className="bd-num">
              <span className="bd-num-lbl">Restam hoje</span>
              <b style={{ color: BD_COR_REAL }}>{dados.atual}%</b>
            </div>
            <div className="bd-num">
              <span className="bd-num-lbl">Previsto para hoje</span>
              <b style={{ color: BD_COR_PLANO }}>{dados.esperado}%</b>
            </div>
            <div className={"bd-saldo" + (dados.desvio < 0 ? " atras" : " frente")}>
              {dados.desvio === 0
                ? "No ritmo previsto."
                : dados.desvio < 0
                  ? <><b>{-dados.desvio} pontos atrás</b> do previsto.</>
                  : <><b>{dados.desvio} pontos à frente</b> do previsto.</>}
            </div>
            <ul className="db-legenda">
              <li><span className="bd-amostra plano" aria-hidden="true" />
                  <span className="db-legenda-nome">Referência</span></li>
              <li><span className="bd-amostra real" aria-hidden="true" />
                  <span className="db-legenda-nome">Registrado</span></li>
            </ul>
            <p className="bd-nota">
              O registrado só ganha pontos quando o avanço da atividade muda.
              Atualizando o percentual com alguma frequência, a curva aparece.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

window.BurndownAtividade = BurndownAtividade;
