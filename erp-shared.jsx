// =============================================================
//  Peças compartilhadas entre os módulos do ERP
// =============================================================

// Os dois times da área. A cor acompanha SEMPRE um rótulo em texto,
// para que a informação não dependa só de enxergar a cor.
const TIMES = {
  projetos: { id: "projetos", label: "Projetos e Processos", curto: "P&P", cor: "var(--time-projetos)", soft: "var(--time-projetos-soft)", txt: "var(--time-projetos-txt)" },
  dados:    { id: "dados",    label: "Performance e Dados", curto: "P&D", cor: "var(--time-dados)",    soft: "var(--time-dados-soft)",    txt: "var(--time-dados-txt)"    },
};
const TIMES_LISTA = [TIMES.projetos, TIMES.dados];

function TimeChip({ time, onClick, title }) {
  const t = TIMES[time] || TIMES.projetos;
  const props = {
    className: "time-chip",
    style: { background: t.soft, color: t.txt, borderColor: t.cor },
    title: title || t.label,
  };
  const conteudo = <><span className="time-dot" style={{ background: t.cor }} aria-hidden="true" />{t.label}</>;
  return onClick
    ? <button type="button" {...props} onClick={onClick}>{conteudo}</button>
    : <span {...props}>{conteudo}</span>;
}

// Seletor de projeto usado pelas abas que trabalham sobre UM projeto.
// Fica amarrado ao mesmo projeto selecionado no painel de portfólio.
function ProjetoSeletor({ projects, selectedId, onSelect, rotulo = "Projeto" }) {
  if (!projects.length) return null;
  return (
    <div className="erp-proj-pick">
      <label className="erp-proj-lbl" htmlFor="erp-proj-sel">{rotulo}</label>
      <select id="erp-proj-sel" className="erp-proj-sel" value={selectedId || ""}
              onChange={(e) => onSelect(e.target.value)}>
        {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <span className="erp-proj-hint">
        <I.alert size={12} aria-hidden="true" /> mesmo projeto selecionado no painel
      </span>
    </div>
  );
}

// Aviso padrão de "escolha um projeto".
function SemProjeto({ texto }) {
  return <div className="erp-empty">{texto || "Selecione um projeto no painel de portfólio para começar."}</div>;
}

// Dupla responsável por cada área: um de Projetos e Processos e um de
// Performance e Dados. Vazio = ainda a definir.
const DUPLAS_AREA = {
  "Contabilidade RDSL":             { projetos: "Raissa",   dados: "Paiva" },
  "Contabilidade SAS":              { projetos: "Kathleen", dados: "Luciana Blanco" },
  "Fiscal e Tributário":            { projetos: "Raissa",   dados: "Paiva" },
  "Planejamento Curto Prazo":       { projetos: "Matheus",  dados: "Ramon" },
  "Planejamento Longo Prazo":       { projetos: "Matheus",  dados: "Ramon" },
  "Serviços Médicos":               { projetos: "Suzy",     dados: "Luciana Bentro" },
  "Gestão de Processos de Negócio": { projetos: "Matheus",  dados: "Toledo" },
  "Controladoria":                  { projetos: "Kathleen", dados: "Luciana Blanco" },
  "Contabilidade Oncologia":        { projetos: "Raissa",   dados: "Paiva" },
  "Jurídico":                       { projetos: "",         dados: "" },
  "Recursos Humanos":               { projetos: "",         dados: "" },
  "Financeiro e Tesouraria":        { projetos: "",         dados: "" },
};

// Time de uma pessoa deduzido das duplas (nome exato ou primeiro nome).
const TIME_POR_PESSOA = (() => {
  const mapa = {};
  Object.values(DUPLAS_AREA).forEach(d => {
    if (d.projetos) mapa[d.projetos.toLowerCase()] = "projetos";
    if (d.dados)    mapa[d.dados.toLowerCase()]    = "dados";
  });
  return mapa;
})();

function timeDaPessoa(nome) {
  if (!nome) return null;
  const n = nome.trim().toLowerCase();
  if (TIME_POR_PESSOA[n]) return TIME_POR_PESSOA[n];
  const primeiro = n.split(" ")[0];
  const achou = Object.keys(TIME_POR_PESSOA).find(k => k.split(" ")[0] === primeiro);
  return achou ? TIME_POR_PESSOA[achou] : null;
}

Object.assign(window, { TIMES, TIMES_LISTA, TimeChip, ProjetoSeletor, SemProjeto, DUPLAS_AREA, timeDaPessoa });
