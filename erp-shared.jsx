// =============================================================
//  Peças compartilhadas entre os módulos do ERP
// =============================================================

// Os dois times da área. A cor acompanha SEMPRE um rótulo em texto,
// para que a informação não dependa só de enxergar a cor.
const TIMES = {
  projetos: { id: "projetos", label: "Projetos e Processos", curto: "P&P", cor: "var(--time-projetos)", forte: "var(--time-projetos-forte)", soft: "var(--time-projetos-soft)", txt: "var(--time-projetos-txt)" },
  dados:    { id: "dados",    label: "Performance e Dados", curto: "P&D", cor: "var(--time-dados)",    forte: "var(--time-dados-forte)",    soft: "var(--time-dados-soft)",    txt: "var(--time-dados-txt)"    },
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

// Time de uma pessoa, consultando as duplas como estão agora.
function timeDaPessoa(nome) {
  if (!nome) return null;
  const n = nome.trim().toLowerCase();
  const primeiro = n.split(" ")[0];
  let achou = null;
  Object.values(DUPLAS_AREA).forEach(d => {
    [["projetos", d.projetos], ["dados", d.dados]].forEach(([time, valor]) => {
      if (!valor || achou) return;
      const v = valor.trim().toLowerCase();
      if (v === n || v.split(" ")[0] === primeiro) achou = time;
    });
  });
  return achou;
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
// Áreas criadas depois pegam uma cor desta reserva, na ordem.
const CORES_RESERVA = [
  { cor: "#E31C79", escura: true  }, { cor: "#00B74F", escura: true  },
  { cor: "#FA4616", escura: true  }, { cor: "#BB29BB", escura: true  },
  { cor: "#7D2248", escura: true  }, { cor: "#A7E6D7", escura: false },
  { cor: "#F9E547", escura: false }, { cor: "#330072", escura: true  },
];
function corDaArea(area) {
  return CORES_AREA[area] || { cor: "var(--neutral)", escura: true };
}

// ---------- Áreas e duplas, editáveis ----------
// O padrão é o que veio no código; o que o usuário salvar sobrescreve.
function areasPadrao() {
  return (window.AREAS || []).map(nome => ({
    nome,
    projetos: (DUPLAS_AREA[nome] || {}).projetos || "",
    dados:    (DUPLAS_AREA[nome] || {}).dados || "",
    apoio:    [],
  }));
}

// Reescreve AREAS e DUPLAS_AREA NO LUGAR, para que todas as telas que
// já guardaram a referência passem a enxergar a lista nova.
function aplicarAreas(lista) {
  if (!Array.isArray(lista) || !lista.length) return;
  const A = window.AREAS;
  if (Array.isArray(A)) { A.length = 0; lista.forEach(a => A.push(a.nome)); }
  Object.keys(DUPLAS_AREA).forEach(k => delete DUPLAS_AREA[k]);
  lista.forEach((a, i) => {
    DUPLAS_AREA[a.nome] = { projetos: a.projetos || "", dados: a.dados || "", apoio: a.apoio || [] };
    if (!CORES_AREA[a.nome]) CORES_AREA[a.nome] = CORES_RESERVA[i % CORES_RESERVA.length];
  });
}

// =============================================================
//  Dias úteis — fim de semana e feriado não contam
// =============================================================
const FERIADOS_CACHE = {};
function feriadosCache(ano) {
  if (!FERIADOS_CACHE[ano]) FERIADOS_CACHE[ano] = feriadosDoAno(ano) || {};
  return FERIADOS_CACHE[ano];
}
function ehDiaUtil(iso) {
  if (!iso) return false;
  const dow = new Date(iso + "T12:00:00").getDay();
  if (dow === 0 || dow === 6) return false;
  const f = feriadosCache(+iso.slice(0, 4))[iso];
  return !(f && f.tipo !== "facultativo");
}
function isoMais(iso, dias) {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
}
// Primeiro dia útil a partir de uma data (a própria, se já for útil).
function proximoUtil(iso) {
  let cursor = iso, giros = 0;
  while (!ehDiaUtil(cursor) && giros++ < 400) cursor = isoMais(cursor, 1);
  return cursor;
}
// Data de término de uma atividade que começa em `inicio` e leva `n` dias úteis.
function fimEmDiasUteis(inicio, n) {
  if (!inicio || !n || n < 1) return inicio;
  let cursor = proximoUtil(inicio), restam = n - 1, giros = 0;
  while (restam > 0 && giros++ < 2000) {
    cursor = isoMais(cursor, 1);
    if (ehDiaUtil(cursor)) restam--;
  }
  return cursor;
}
// Quantos dias úteis existem entre duas datas, incluindo as pontas.
function diasUteisEntre(ini, fim) {
  if (!ini || !fim || fim < ini) return 0;
  let n = 0, cursor = ini, giros = 0;
  while (cursor <= fim && giros++ < 4000) {
    if (ehDiaUtil(cursor)) n++;
    cursor = isoMais(cursor, 1);
  }
  return n;
}
// Lista dos dias úteis de uma atividade, para desenhar sem pisar no fim de semana.
function diasUteisDe(ini, fim) {
  const saida = [];
  if (!ini) return saida;
  let cursor = ini, giros = 0;
  const limite = fim && fim >= ini ? fim : ini;
  while (cursor <= limite && giros++ < 4000) {
    if (ehDiaUtil(cursor)) saida.push(cursor);
    cursor = isoMais(cursor, 1);
  }
  return saida;
}

// Carimbos de execução: quando a atividade saiu do zero, quando
// fechou, e o rastro de avanço que alimenta o burndown.
function carimbarAtividade(anterior, nova) {
  const hoje = new Date().toISOString().slice(0, 10);
  const out = { ...nova };
  const antes = (anterior && anterior.progress) || 0;
  const agora = out.progress || 0;

  if (!out.realStart && (agora > 0 || out.status === "concluido")) out.realStart = hoje;
  if (out.status === "concluido" && !out.realEnd) out.realEnd = hoje;
  if (out.status !== "concluido" && anterior && anterior.status === "concluido") out.realEnd = "";

  if (!anterior || antes !== agora || !Array.isArray(out.hist) || !out.hist.length) {
    const hist = (Array.isArray(out.hist) ? out.hist : []).filter(h => h.d !== hoje);
    hist.push({ d: hoje, v: agora });
    hist.sort((a, b) => a.d.localeCompare(b.d));
    out.hist = hist.slice(-120);
  }
  return out;
}

// =============================================================
//  Seleção múltipla — filtro com caixas de marcar
//  -------------------------------------------------------------
//  Vazio quer dizer "tudo", e não "nada": é como o usuário lê um
//  filtro em branco. O botão resume a escolha para não virar uma
//  lista de nomes dentro da barra.
// =============================================================
function MultiSelecao({ opcoes, valor, onChange, tudo, plural, rotulo, larguraMin = 168 }) {
  const [aberto, setAberto] = React.useState(false);
  const [pos, setPos] = React.useState(null);
  const caixa = React.useRef(null);
  const lista = React.useRef(null);
  const marcados = valor || [];

  // A lista é desenhada no corpo da página, e não dentro do painel:
  // o painel corta o que passa da borda dele, e a lista sumia ali.
  const medir = React.useCallback(() => {
    const botao = caixa.current;
    if (!botao) return;
    const r = botao.getBoundingClientRect();
    const largura = Math.max(r.width, 200);
    const abaixo = window.innerHeight - r.bottom - 14;
    const acima = r.top - 14;
    const paraCima = abaixo < 200 && acima > abaixo;
    setPos({
      cima: paraCima,
      top: paraCima ? null : Math.round(r.bottom + 5),
      bottom: paraCima ? Math.round(window.innerHeight - r.top + 5) : null,
      left: Math.max(10, Math.round(Math.min(r.left, window.innerWidth - largura - 10))),
      minWidth: Math.round(r.width),
      maxAltura: Math.max(150, Math.round(paraCima ? acima : abaixo)),
    });
  }, []);

  React.useLayoutEffect(() => { if (aberto) medir(); }, [aberto, medir]);

  React.useEffect(() => {
    if (!aberto) return;
    const tecla = (e) => { if (e.key === "Escape") { setAberto(false); } };
    const fora = (e) => {
      const dentroBotao = caixa.current && caixa.current.contains(e.target);
      const dentroLista = lista.current && lista.current.contains(e.target);
      if (!dentroBotao && !dentroLista) setAberto(false);
    };
    const remedir = () => medir();
    window.addEventListener("keydown", tecla);
    window.addEventListener("pointerdown", fora);
    window.addEventListener("resize", remedir);
    window.addEventListener("scroll", remedir, true);
    return () => {
      window.removeEventListener("keydown", tecla);
      window.removeEventListener("pointerdown", fora);
      window.removeEventListener("resize", remedir);
      window.removeEventListener("scroll", remedir, true);
    };
  }, [aberto, medir]);

  const alternar = (id) => onChange(
    marcados.includes(id) ? marcados.filter(x => x !== id) : [...marcados, id]
  );

  const resumo = !marcados.length
    ? tudo
    : marcados.length === 1
      ? (opcoes.find(o => o.id === marcados[0])?.label || marcados[0])
      : marcados.length + " " + (plural || "itens");

  return (
    <div className="multi" ref={caixa} style={{ minWidth: larguraMin }}>
      <button type="button" className={"multi-botao" + (marcados.length ? " ativo" : "")}
              aria-expanded={aberto} aria-haspopup="true"
              aria-label={rotulo + ": " + resumo}
              onClick={() => setAberto(a => !a)}>
        <span className="multi-resumo" title={marcados.length > 1 ? marcados.join(", ") : undefined}>
          {resumo}
        </span>
        <I.chevD size={13} />
      </button>

      {aberto && pos && ReactDOM.createPortal(
        <div className="multi-lista" role="group" aria-label={rotulo} ref={lista}
             style={{
               top: pos.top === null ? undefined : pos.top,
               bottom: pos.bottom === null ? undefined : pos.bottom,
               left: pos.left, minWidth: pos.minWidth, maxHeight: pos.maxAltura,
             }}>
          <div className="multi-topo">
            <span>{rotulo}</span>
            {marcados.length > 0 && (
              <button type="button" className="multi-limpar" onClick={() => onChange([])}>
                Limpar
              </button>
            )}
          </div>
          <div className="multi-itens">
            {opcoes.map(o => (
              <label key={o.id} className={"multi-item" + (marcados.includes(o.id) ? " on" : "")}>
                <input type="checkbox" checked={marcados.includes(o.id)}
                       onChange={() => alternar(o.id)} />
                <span>{o.label}</span>
              </label>
            ))}
            {!opcoes.length && <span className="multi-vazio">Nada para filtrar.</span>}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

// =============================================================
//  Bolha de ajuda — o "?" ao lado do título da ferramenta
//  -------------------------------------------------------------
//  Passar o mouse mostra; clicar fixa, para quem precisa ler com
//  calma ou está no toque, onde não existe passar o mouse.
// =============================================================
function AjudaBolha({ titulo, oque, serve, dica }) {
  const [sobre, setSobre] = React.useState(false);
  const [fixo, setFixo] = React.useState(false);
  const caixa = React.useRef(null);
  const aberto = sobre || fixo;

  React.useEffect(() => {
    if (!fixo) return;
    const tecla = (e) => { if (e.key === "Escape") setFixo(false); };
    const fora = (e) => { if (caixa.current && !caixa.current.contains(e.target)) setFixo(false); };
    window.addEventListener("keydown", tecla);
    window.addEventListener("pointerdown", fora);
    return () => {
      window.removeEventListener("keydown", tecla);
      window.removeEventListener("pointerdown", fora);
    };
  }, [fixo]);

  return (
    <span className="ajuda" ref={caixa}
          onPointerEnter={() => setSobre(true)}
          onPointerLeave={() => setSobre(false)}>
      <button type="button" className={"ajuda-btn" + (aberto ? " ativo" : "")}
              aria-expanded={aberto}
              aria-label={"O que é " + titulo}
              onFocus={() => setSobre(true)}
              onBlur={() => setSobre(false)}
              onClick={() => setFixo(f => !f)}>i</button>
      {aberto && (
        <span className="ajuda-balao" role="tooltip">
          <b className="ajuda-titulo">{titulo}</b>
          <span className="ajuda-linha">{oque}</span>
          {serve && <span className="ajuda-linha"><em>Para que serve.</em> {serve}</span>}
          {dica && <span className="ajuda-dica"><em>Na prática.</em> {dica}</span>}
        </span>
      )}
    </span>
  );
}

// =============================================================
//  Barra de avanço que se arrasta
//  -------------------------------------------------------------
//  O balão tem peso: quando o arrasto é rápido, ele se inclina
//  para trás e volta ao lugar quando a mão desacelera. Quem pede
//  menos movimento na tela recebe a barra sem a inclinação.
// =============================================================
function BarraAvanco({ valor = 0, onChange, altura = 8, cor, rotulo, passo = 5 }) {
  const trilho = React.useRef(null);
  const fisica = React.useRef({ alvo: 0, x: 0, t: 0, raf: null, arrastando: false });
  const [previa, setPrevia] = React.useState(null);
  const [inclinacao, setInclinacao] = React.useState(0);
  const [pegando, setPegando] = React.useState(false);

  const calmo = typeof window.matchMedia === "function" &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const atual = previa !== null ? previa : valor;
  const travado = typeof onChange !== "function";

  const pararAnimacao = React.useCallback(() => {
    if (fisica.current.raf) cancelAnimationFrame(fisica.current.raf);
    fisica.current.raf = null;
  }, []);

  const animar = React.useCallback(() => {
    setInclinacao(atualInc => {
      const alvo = fisica.current.alvo;
      const prox = atualInc + (alvo - atualInc) * 0.2;
      if (Math.abs(prox - alvo) < 0.2) {
        if (!fisica.current.arrastando && Math.abs(alvo) < 0.2) pararAnimacao();
        return alvo;
      }
      return prox;
    });
    if (fisica.current.raf !== null) fisica.current.raf = requestAnimationFrame(animar);
  }, [pararAnimacao]);

  const acordar = React.useCallback(() => {
    if (calmo || fisica.current.raf) return;
    fisica.current.raf = requestAnimationFrame(animar);
  }, [animar, calmo]);

  React.useEffect(() => pararAnimacao, [pararAnimacao]);

  const valorDoPonteiro = (e) => {
    const r = trilho.current.getBoundingClientRect();
    if (!r.width) return atual;
    const fracao = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    return Math.round((fracao * 100) / passo) * passo;
  };

  const aoMover = (e) => {
    if (!fisica.current.arrastando) return;
    const agora = performance.now();
    const dt = Math.max(1, agora - fisica.current.t);
    const velocidade = (e.clientX - fisica.current.x) / dt;    // pixels por ms
    fisica.current.alvo = Math.max(-26, Math.min(26, velocidade * 55));
    fisica.current.x = e.clientX;
    fisica.current.t = agora;
    acordar();
    setPrevia(valorDoPonteiro(e));
  };

  const soltar = (e) => {
    if (!fisica.current.arrastando) return;
    fisica.current.arrastando = false;
    fisica.current.alvo = 0;
    acordar();
    window.removeEventListener("pointermove", aoMover);
    window.removeEventListener("pointerup", soltar);
    window.removeEventListener("pointercancel", soltar);
    document.body.style.cursor = "";
    setPegando(false);
    setPrevia(p => {
      if (p !== null && p !== valor) onChange(p);
      return null;
    });
  };

  const pegar = (e) => {
    if (travado || (e.button !== undefined && e.button !== 0)) return;
    e.preventDefault(); e.stopPropagation();
    fisica.current.arrastando = true;
    fisica.current.x = e.clientX;
    fisica.current.t = performance.now();
    setPegando(true);
    setPrevia(valorDoPonteiro(e));
    document.body.style.cursor = "grabbing";
    window.addEventListener("pointermove", aoMover);
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
  };

  const tecla = (e) => {
    if (travado) return;
    const mapa = { ArrowRight: passo, ArrowUp: passo, ArrowLeft: -passo, ArrowDown: -passo,
                   PageUp: passo * 4, PageDown: -passo * 4 };
    if (e.key === "Home") { e.preventDefault(); onChange(0); return; }
    if (e.key === "End")  { e.preventDefault(); onChange(100); return; }
    const d = mapa[e.key];
    if (d === undefined) return;
    e.preventDefault(); e.stopPropagation();
    onChange(Math.max(0, Math.min(100, valor + d)));
  };

  return (
    <div className={"barra-avanco" + (travado ? " travada" : "") + (pegando ? " pegando" : "")}
         style={{ "--barra-altura": altura + "px", "--barra-cor": cor || "var(--accent)" }}
         ref={trilho}
         onPointerDown={pegar}
         onKeyDown={tecla}
         onClick={(e) => e.stopPropagation()}
         role={travado ? undefined : "slider"}
         tabIndex={travado ? undefined : 0}
         aria-valuemin={travado ? undefined : 0}
         aria-valuemax={travado ? undefined : 100}
         aria-valuenow={travado ? undefined : atual}
         aria-valuetext={travado ? undefined : atual + " por cento"}
         aria-label={travado ? undefined : (rotulo || "Avanço")}>
      <div className="barra-trilho">
        <div className="barra-cheia" style={{ width: atual + "%" }} />
      </div>
      {!travado && (
        <span className="barra-balao"
              style={{ left: atual + "%", transform: `translate(-50%, -50%) rotate(${inclinacao}deg)` }}
              aria-hidden="true">
          <span className="barra-balao-brilho" />
        </span>
      )}
    </div>
  );
}

// =============================================================
//  Botão "segure para excluir"
//  -------------------------------------------------------------
//  Substitui a caixa de confirmação do navegador, que não abre
//  dentro desta página. A ação só dispara depois que o botão é
//  mantido pressionado até a barra encher.
// =============================================================
function BotaoSegurar({ onConfirm, children, className, title, ariaLabel, duracao = 1000 }) {
  const [andamento, setAndamento] = React.useState(0);
  const timer = React.useRef(null);
  const inicio = React.useRef(0);

  const parar = React.useCallback(() => {
    if (timer.current) cancelAnimationFrame(timer.current);
    timer.current = null;
    setAndamento(0);
  }, []);

  React.useEffect(() => parar, [parar]);

  const passo = React.useCallback(() => {
    const fracao = Math.min(1, (performance.now() - inicio.current) / duracao);
    setAndamento(fracao);
    if (fracao >= 1) { timer.current = null; setAndamento(0); onConfirm(); return; }
    timer.current = requestAnimationFrame(passo);
  }, [duracao, onConfirm]);

  const comecar = (e) => {
    if (e && e.button !== undefined && e.button !== 0) return;
    if (timer.current) return;
    inicio.current = performance.now();
    timer.current = requestAnimationFrame(passo);
  };

  const segurando = andamento > 0;
  return (
    <button type="button"
            className={"segurar " + (className || "btn danger") + (segurando ? " ativo" : "")}
            title={title || "Segure para excluir"}
            aria-label={ariaLabel}
            onPointerDown={comecar}
            onPointerUp={parar}
            onPointerLeave={parar}
            onPointerCancel={parar}
            onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); comecar(); } }}
            onKeyUp={(e) => { if (e.key === "Enter" || e.key === " ") parar(); }}
            onBlur={parar}>
      <span className="segurar-fundo" style={{ transform: `scaleX(${andamento})` }} aria-hidden="true" />
      <span className="segurar-conteudo">{children}</span>
    </button>
  );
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

Object.assign(window, { TIMES, TIMES_LISTA, TimeChip, ProjetoSeletor, SemProjeto, DUPLAS_AREA, timeDaPessoa, CORES_AREA, corDaArea, feriadosDoAno, areasPadrao, aplicarAreas, BotaoSegurar, BarraAvanco, AjudaBolha, MultiSelecao, ehDiaUtil, isoMais, proximoUtil,
  fimEmDiasUteis, diasUteisEntre, diasUteisDe, carimbarAtividade });
