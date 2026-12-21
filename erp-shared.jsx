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

// Uma cor por área, tirada da paleta institucional e das auxiliares.
// "escura" marca os tons que pedem texto branco por cima.
const CORES_AREA = {
  "Contabilidade RDSL":             { cor: "#003DA5", escura: true  },
  "Contabilidade SAS":              { cor: "#71C5E8", escura: false },
  "Fiscal e Tributário":            { cor: "#009681", escura: true  },
  "Planejamento Curto Prazo":       { cor: "#F0B323", escura: false },
  "Planejamento Longo Prazo":       { cor: "#B47E00", escura: true  },
  "Serviços Médicos":               { cor: "#00B74F", escura: true  },
  "Gestão de Processos de Negócio": { cor: "#002855", escura: true  },
  "Controladoria":                  { cor: "#2CD5C4", escura: false },
  "Contabilidade Oncologia":        { cor: "#963821", escura: true  },
  "Jurídico":                       { cor: "#753BBD", escura: true  },
  "Recursos Humanos":               { cor: "#FF8200", escura: true  },
  "Financeiro e Tesouraria":        { cor: "#C6A27C", escura: false },
};
function corDaArea(area) {
  return CORES_AREA[area] || { cor: "var(--neutral)", escura: true };
}

// =============================================================
//  Feriados — nacionais, do estado e da capital de RJ e SP.
//  As datas móveis saem da Páscoa (algoritmo de Meeus/Gauss).
//  Base legal: Lei 662/1949 e 10.607/2002 (nacionais), Lei
//  6.802/1980 (Aparecida), Lei 14.759/2023 (Consciência Negra),
//  Lei estadual RJ 5.198/2008 (São Jorge).
// =============================================================
function pascoaDe(ano) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia);
}

function feriadosDoAno(ano) {
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const desloca = (base, dias) => { const d = new Date(base); d.setDate(d.getDate() + dias); return d; };
  const pascoa = pascoaDe(ano);
  const mapa = {};
  const por = (data, nome, tipo, onde) => { mapa[typeof data === "string" ? `${ano}-${data}` : iso(data)] = { nome, tipo, onde }; };

  // Nacionais de data fixa
  por("01-01", "Confraternização Universal", "nacional", "Brasil");
  por("04-21", "Tiradentes", "nacional", "Brasil");
  por("05-01", "Dia do Trabalho", "nacional", "Brasil");
  por("09-07", "Independência do Brasil", "nacional", "Brasil");
  por("10-12", "Nossa Senhora Aparecida", "nacional", "Brasil");
  por("11-02", "Finados", "nacional", "Brasil");
  por("11-15", "Proclamação da República", "nacional", "Brasil");
  por("11-20", "Zumbi e Consciência Negra", "nacional", "Brasil");
  por("12-25", "Natal", "nacional", "Brasil");

  // Nacionais que dependem da Páscoa
  por(desloca(pascoa, -2),  "Sexta-feira Santa", "nacional", "Brasil");
  por(desloca(pascoa, -48), "Carnaval", "facultativo", "Brasil");
  por(desloca(pascoa, -47), "Carnaval", "facultativo", "Brasil");
  por(desloca(pascoa, -46), "Quarta-feira de Cinzas", "facultativo", "Brasil");
  por(desloca(pascoa,  60), "Corpus Christi", "facultativo", "Brasil");

  // Rio de Janeiro
  por("01-20", "São Sebastião", "local", "cidade do Rio de Janeiro");
  por("03-01", "Aniversário do Rio de Janeiro", "local", "cidade do Rio de Janeiro");
  por("04-23", "São Jorge", "local", "estado do Rio de Janeiro");

  // São Paulo
  por("01-25", "Aniversário de São Paulo", "local", "cidade de São Paulo");
  por("07-09", "Revolução Constitucionalista", "local", "estado de São Paulo");

  return mapa;
}

Object.assign(window, { TIMES, TIMES_LISTA, TimeChip, ProjetoSeletor, SemProjeto, DUPLAS_AREA, timeDaPessoa, CORES_AREA, corDaArea, feriadosDoAno });
