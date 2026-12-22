// =============================================================
//  Dashboard — a leitura do portfólio em uma tela
//  -------------------------------------------------------------
//  Cores: as seis da marca, por situação do projeto. Toda fatia e
//  toda barra carrega rótulo e número ao lado, porque os tons
//  claros da paleta não sustentam leitura só pela cor.
// =============================================================

const { useMemo: useMemoDB, useState: useStateDB } = React;

const DB_SIT = [
  { id: "execucao",  label: "Em execução", cor: "#003DA5", status: ["desenvolvimento", "homologacao", "operacao-assistida"] },
  { id: "mapeamento",label: "Mapeamento",  cor: "#71C5E8", tinta: "#00305e", status: ["mapeamento"] },
  { id: "concluido", label: "Concluído",   cor: "#009681", status: ["concluido"] },
  { id: "atrasado",  label: "Atrasado",    cor: "#963821", status: ["atrasado"] },
  { id: "parado",    label: "Parado",      cor: "#F0B323", tinta: "#4a3100", status: ["pausado", "despriorizado", "descontinuado"] },
  { id: "backlog",   label: "Backlog",     cor: "#9AA6B4", tinta: "#1f2937", status: ["backlog"] },
];
const DB_SIT_POR_STATUS = {};
DB_SIT.forEach(s => s.status.forEach(st => { DB_SIT_POR_STATUS[st] = s; }));
const dbSit = (status) => DB_SIT_POR_STATUS[status] || DB_SIT[5];

const dbHojeIso = () => new Date().toISOString().slice(0, 10);
const dbDias = (de, ate) => Math.round((new Date(ate + "T12:00:00") - new Date(de + "T12:00:00")) / 86400000);
const dbTrimestre = (iso) => iso ? `${iso.slice(2, 4)}/T${Math.floor(+iso.slice(5, 7) / 3.001) + 1}` : null;

// ---------- Peças ----------
function DbCartao({ titulo, legenda, children, largo }) {
  return (
    <section className={"db-cartao" + (largo ? " largo" : "")}>
      <div className="db-cartao-head">
        <h3>{titulo}</h3>
        {legenda && <span className="db-legenda-txt">{legenda}</span>}
      </div>
      {children}
    </section>
  );
}

function DbDestaque({ rotulo, valor, sufixo, nota, cor, fracao }) {
  return (
    <div className="db-destaque">
      <span className="db-destaque-lbl">{rotulo}</span>
      <span className="db-destaque-num" style={{ color: cor }}>
        {valor}{sufixo && <small>{sufixo}</small>}
      </span>
      <span className="db-destaque-barra" aria-hidden="true">
        <span style={{ width: Math.max(2, Math.min(100, fracao)) + "%", background: cor }} />
      </span>
      <span className="db-destaque-nota">{nota}</span>
    </div>
  );
}

// Rosca: cada fatia é um arco, e o rótulo vai na legenda ao lado.
function DbRosca({ fatias, total, centroNum, centroLbl }) {
  const R = 54, C = 2 * Math.PI * R;
  let acumulado = 0;
  return (
    <div className="db-rosca-wrap">
      <svg viewBox="0 0 140 140" className="db-rosca" role="img"
           aria-label={"Distribuição: " + fatias.map(f => `${f.label} ${f.valor}`).join(", ")}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="var(--bg-sunken)" strokeWidth="17" />
        {total > 0 && fatias.filter(f => f.valor > 0).map(f => {
          const parte = f.valor / total;
          const traco = Math.max(0, parte * C - 2);           /* 2px de respiro entre fatias */
          const el = (
            <circle key={f.id} cx="70" cy="70" r={R} fill="none"
                    stroke={f.cor} strokeWidth="17"
                    strokeDasharray={`${traco} ${C - traco}`}
                    strokeDashoffset={-acumulado * C}
                    transform="rotate(-90 70 70)">
              <title>{f.label}: {f.valor} ({Math.round(parte * 100)}%)</title>
            </circle>
          );
          acumulado += parte;
          return el;
        })}
        <text x="70" y="66" className="db-rosca-num">{centroNum}</text>
        <text x="70" y="82" className="db-rosca-lbl">{centroLbl}</text>
      </svg>
      <ul className="db-legenda">
        {fatias.map(f => (
          <li key={f.id}>
            <span className="db-ponto" style={{ background: f.cor }} aria-hidden="true" />
            <span className="db-legenda-nome">{f.label}</span>
            <b>{f.valor}</b>
            <span className="db-legenda-pct">{total ? Math.round(f.valor / total * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function DbBarras({ itens, sufixo = "%", max = 100 }) {
  return (
    <ul className="db-barras">
      {itens.map(it => (
        <li key={it.id}>
          <span className="db-barra-lbl" title={it.label}>{it.label}</span>
          <span className="db-barra-trilho">
            <span className="db-barra-cheia"
                  style={{ width: Math.max(1.5, (it.valor / max) * 100) + "%", background: it.cor }}>
              <title>{it.label}: {it.valor}{sufixo}</title>
            </span>
          </span>
          <b className="db-barra-val">{it.valor}{sufixo}</b>
          {it.nota && <span className="db-barra-nota">{it.nota}</span>}
        </li>
      ))}
      {!itens.length && <li className="db-vazio">Sem dados ainda.</li>}
    </ul>
  );
}

function DbEmpilhada({ grupos, chaves, max }) {
  return (
    <ul className="db-barras empilhada">
      {grupos.map(g => (
        <li key={g.id}>
          <span className="db-barra-lbl">{g.label}</span>
          <span className="db-barra-trilho">
            {chaves.map(k => g.valores[k.id] ? (
              <span key={k.id} className="db-barra-parte"
                    style={{ width: (g.valores[k.id] / max) * 100 + "%", background: k.cor }}>
                <title>{k.label}: {g.valores[k.id]}</title>
              </span>
            ) : null)}
          </span>
          <b className="db-barra-val">{g.total}</b>
        </li>
      ))}
      {!grupos.length && <li className="db-vazio">Nenhum projeto com data de fim.</li>}
    </ul>
  );
}

// ---------- A página ----------
function DashboardPage({ projects, onAbrirProjeto }) {
  const hoje = dbHojeIso();

  const base = useMemoDB(() => (projects || []).map(p => {
    const avanco = computeOverallProgress(p);
    const status = computeOverallStatus(p);
    return {
      p, avanco, status, sit: dbSit(status),
      fim: p.endDate || "",
      restam: p.endDate ? dbDias(hoje, p.endDate) : null,
    };
  }), [projects, hoje]);

  const vivos = base.filter(x => x.status !== "concluido");

  // --- destaques ---
  const avancoMedio = vivos.length
    ? Math.round(vivos.reduce((s, x) => s + x.avanco, 0) / vivos.length) : 0;
  const atrasados = base.filter(x => x.status === "atrasado"
    || (x.fim && x.fim < hoje && x.avanco < 100 && x.status !== "concluido"));
  const noTrimestre = base.filter(x => x.fim && x.restam !== null
    && x.restam >= 0 && x.restam <= 90 && x.status !== "concluido");
  const concluidos = base.filter(x => x.status === "concluido");

  // --- rosca por situação ---
  const fatias = DB_SIT.map(s => ({
    id: s.id, label: s.label, cor: s.cor,
    valor: base.filter(x => x.sit.id === s.id).length,
  })).filter(f => f.valor > 0);

  // --- avanço médio por área ---
  const porArea = useMemoDB(() => {
    const m = {};
    vivos.forEach(x => {
      const a = x.p.area || "Sem área";
      (m[a] = m[a] || []).push(x.avanco);
    });
    return Object.entries(m)
      .map(([area, vals]) => ({
        id: area, label: area,
        valor: Math.round(vals.reduce((s, v) => s + v, 0) / vals.length),
        nota: vals.length + (vals.length === 1 ? " projeto" : " projetos"),
        cor: corDaArea(area).cor,
      }))
      .sort((a, b) => b.valor - a.valor);
  }, [vivos]);

  // --- entregas por trimestre ---
  const porTrimestre = useMemoDB(() => {
    const m = {};
    base.filter(x => x.fim).forEach(x => {
      const t = dbTrimestre(x.fim);
      m[t] = m[t] || { id: t, label: t, valores: {}, total: 0 };
      m[t].valores[x.sit.id] = (m[t].valores[x.sit.id] || 0) + 1;
      m[t].total++;
    });
    return Object.values(m).sort((a, b) => a.id.localeCompare(b.id));
  }, [base]);
  const maxTri = Math.max(1, ...porTrimestre.map(g => g.total));

  // --- risco: pouco avanço e pouco prazo ---
  const risco = useMemoDB(() => base
    .filter(x => x.status !== "concluido" && x.restam !== null && x.restam <= 120)
    .map(x => ({ ...x, pontos: (100 - x.avanco) * (1 - Math.min(1, Math.max(0, x.restam) / 120)) }))
    .sort((a, b) => b.pontos - a.pontos), [base]);

  // --- carga do mês por pessoa ---
  const carga = useMemoDB(() => {
    const mes = hoje.slice(0, 7);
    const feriados = {};
    Object.entries(feriadosDoAno(+mes.slice(0, 4)) || {}).forEach(([iso, f]) => {
      if (f.tipo !== "facultativo") feriados[iso] = true;
    });
    const ultimo = new Date(+mes.slice(0, 4), +mes.slice(5, 7), 0).getDate();
    const uteis = [];
    for (let d = 1; d <= ultimo; d++) {
      const iso = `${mes}-${String(d).padStart(2, "0")}`;
      const dow = new Date(iso + "T12:00:00").getDay();
      if (dow !== 0 && dow !== 6 && !feriados[iso]) uteis.push(iso);
    }
    const pessoas = {};
    (projects || []).forEach(p => (p.activities || []).forEach(a => {
      const nome = (a.owner || "").trim();
      if (!nome) return;
      const fim = a.end || a.start;
      const dias = uteis.filter(iso => a.start <= iso && iso <= fim);
      if (!dias.length) return;
      pessoas[nome] = pessoas[nome] || new Set();
      dias.forEach(iso => pessoas[nome].add(iso));
    }));
    return Object.entries(pessoas)
      .map(([nome, dias]) => {
        const time = timeDaPessoa(nome);
        return {
          id: nome, label: nome, valor: dias.size,
          cor: time ? TIMES[time].cor : "#9AA6B4",
          nota: uteis.length ? Math.round(dias.size / uteis.length * 100) + "% do mês" : "",
        };
      })
      .sort((a, b) => b.valor - a.valor);
  }, [projects, hoje]);
  const maxCarga = Math.max(1, ...carga.map(c => c.valor));

  if (!projects || !projects.length) {
    return <div className="erp-empty">Nenhum projeto cadastrado ainda.</div>;
  }

  return (
    <div className="db-grade">

      <div className="db-destaques">
        <DbDestaque rotulo="Projetos em curso" valor={vivos.length} cor="#003DA5"
                    fracao={base.length ? vivos.length / base.length * 100 : 0}
                    nota={`${base.length} no total · ${concluidos.length} concluídos`} />
        <DbDestaque rotulo="Avanço médio" valor={avancoMedio} sufixo="%" cor="#009681"
                    fracao={avancoMedio}
                    nota="média dos projetos em curso" />
        <DbDestaque rotulo="Atrasados" valor={atrasados.length} cor="#963821"
                    fracao={base.length ? atrasados.length / base.length * 100 : 0}
                    nota={atrasados.length ? "precisam de uma decisão" : "nenhum atrasado"} />
        <DbDestaque rotulo="Vencem em 90 dias" valor={noTrimestre.length} cor="#F0B323"
                    fracao={base.length ? noTrimestre.length / base.length * 100 : 0}
                    nota="com data de fim no período" />
      </div>

      <DbCartao titulo="Carteira por situação" legenda={base.length + " projetos"}>
        <DbRosca fatias={fatias} total={base.length}
                 centroNum={base.length} centroLbl="projetos" />
      </DbCartao>

      <DbCartao titulo="Avanço médio por área" legenda="só projetos em curso">
        <DbBarras itens={porArea} />
      </DbCartao>

      <DbCartao titulo="Entregas por trimestre" legenda="pela data de fim" largo>
        <DbEmpilhada grupos={porTrimestre} chaves={DB_SIT} max={maxTri} />
        <ul className="db-legenda horizontal">
          {DB_SIT.map(s => (
            <li key={s.id}>
              <span className="db-ponto" style={{ background: s.cor }} aria-hidden="true" />
              <span className="db-legenda-nome">{s.label}</span>
            </li>
          ))}
        </ul>
      </DbCartao>

      <DbCartao titulo="Onde olhar primeiro" legenda="pouco avanço, pouco prazo" largo>
        <table className="db-tabela">
          <thead>
            <tr><th scope="col">Projeto</th><th scope="col">Área</th>
                <th scope="col">Situação</th><th scope="col">Avanço</th><th scope="col">Prazo</th></tr>
          </thead>
          <tbody>
            {risco.slice(0, 8).map(x => (
              <tr key={x.p.id} onClick={() => onAbrirProjeto && onAbrirProjeto(x.p)}
                  tabIndex={0} role="button"
                  onKeyDown={(e) => { if (e.key === "Enter") onAbrirProjeto && onAbrirProjeto(x.p); }}>
                <td className="db-td-nome">{x.p.name}</td>
                <td className="db-td-area">
                  <span className="db-ponto" style={{ background: corDaArea(x.p.area).cor }} aria-hidden="true" />
                  {x.p.area || "sem área"}
                </td>
                <td><span className="db-chip" style={{ background: x.sit.cor, color: x.sit.tinta || "#fff" }}>{x.sit.label}</span></td>
                <td className="db-td-num">{x.avanco}%</td>
                <td className={"db-td-num" + (x.restam < 0 ? " vencido" : x.restam <= 15 ? " perto" : "")}>
                  {x.restam < 0 ? `${-x.restam} d. vencido` : `${x.restam} dias`}
                </td>
              </tr>
            ))}
            {!risco.length && <tr><td colSpan={5} className="db-vazio">Nada vencendo nos próximos 120 dias.</td></tr>}
          </tbody>
        </table>
      </DbCartao>

      <DbCartao titulo="Carga do mês por pessoa" legenda="dias úteis com atividade" largo>
        <DbBarras itens={carga} sufixo=" dias" max={maxCarga} />
        <ul className="db-legenda horizontal">
          {Object.entries(TIMES).map(([id, t]) => (
            <li key={id}>
              <span className="db-ponto" style={{ background: t.cor }} aria-hidden="true" />
              <span className="db-legenda-nome">{t.label}</span>
            </li>
          ))}
        </ul>
      </DbCartao>

    </div>
  );
}

window.DashboardPage = DashboardPage;
