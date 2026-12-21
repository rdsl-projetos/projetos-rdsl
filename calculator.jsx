// =============================================================
//  Calculadora de Viabilidade de Projetos — rota #calculadora
//  TMA · VPL · TIR · IL · Payback (simples e descontado)
// =============================================================

const { useState: useStateC, useEffect: useEffectC, useMemo: useMemoC, useRef: useRefC } = React;

const VIAB_LS_KEY = "board-viab";

const VIAB_DEFAULTS = {
  modo: "assistido",    // "assistido" | "avancado"
  refBase: "Selic",     // referência da taxa livre de risco
  refOutro: "",         // rótulo quando "Outro"
  riscoNivel: "medio",  // nível de risco escolhido no wizard
  liqNivel: "medio",    // nível de liquidez escolhido no wizard
  oportunidade: 15,     // custo de oportunidade (Selic/CDI) % a.a.
  risco: 5,             // prêmio de risco %
  liquidez: 0.75,       // prêmio de liquidez %
  metodo: "simples",    // "simples" | "composto"
  capex: 500000,        // investimento inicial R$
  fluxoAnual: 150000,   // fluxo de caixa por período R$
  horizonte: 5,         // duração (em anos ou meses, conforme 'unidade')
  unidade: "anos",      // "anos" | "meses" — unidade do horizonte
  custom: false,        // usar fluxo por período
  fluxos: [],           // fluxo de cada ano (quando custom)
};

// Níveis de risco do projeto (Modo Assistido)
const RISK_LEVELS = [
  { id: "baixo",     label: "Baixo",      range: [1, 3],   mid: 2,    desc: "Melhoria incremental sobre algo que já existe e funciona." },
  { id: "medio",     label: "Médio",      range: [4, 6],   mid: 5,    desc: "Funcionalidade ou sistema novo, aposta controlada, com riscos de implantação e adoção." },
  { id: "alto",      label: "Alto",       range: [7, 12],  mid: 9.5,  desc: "Produto novo, incerteza de adoção, dependência técnica relevante." },
  { id: "muitoalto", label: "Muito alto", range: [13, 20], mid: 16,   desc: "Inovação, receita incerta, forte dependência externa." },
];
const RISK_BY_ID = Object.fromEntries(RISK_LEVELS.map(r => [r.id, r]));

// Níveis de liquidez (Modo Assistido)
const LIQ_LEVELS = [
  { id: "nao",   label: "Não / pouco",        val: 0,    hint: "0%",      sub: "Retorno rápido, capital pouco preso." },
  { id: "medio", label: "Sim, médio prazo",   val: 0.75, hint: "0,5–1%",  sub: "Capital imobilizado por alguns anos." },
  { id: "longo", label: "Sim, longo prazo",   val: 1.5,  hint: "1,5%+",   sub: "Capital preso por muito tempo." },
];
const LIQ_BY_ID = Object.fromEntries(LIQ_LEVELS.map(l => [l.id, l]));

// Conceitos didáticos — embutidos nos próprios resultados (clique no ⓘ).
// term: título · short: 1 linha · full: explicação · formula: opcional · regra: como ler
const CONCEITOS = {
  tma: {
    term: "TMA — Taxa Mínima de Atratividade",
    short: "O retorno mínimo que o projeto precisa entregar para valer a pena.",
    full: "É a sua régua de decisão. Junta o que o dinheiro renderia numa aplicação segura (custo de oportunidade), mais um prêmio pelo risco do projeto e um prêmio por deixar o capital preso (liquidez).",
    formula: "TMA = Custo de Oportunidade + Prêmio de Risco + Prêmio de Liquidez",
    regra: "Se a TIR do projeto for maior que a TMA, o projeto compensa o risco.",
  },
  vpl: {
    term: "VPL — Valor Presente Líquido",
    short: "Quanto de valor, em reais de hoje, o projeto cria depois de pagar o investimento.",
    full: "Traz todos os fluxos futuros para o valor de hoje usando a TMA e desconta o investimento inicial. É o ganho líquido do projeto em dinheiro de hoje.",
    formula: "VPL = VP dos fluxos − Investimento Inicial",
    regra: "VPL > 0 → o projeto cria valor. VPL < 0 → destrói valor.",
  },
  tir: {
    term: "TIR — Taxa Interna de Retorno",
    short: "A rentabilidade anual do projeto, em %.",
    full: "É a taxa que faz o VPL ficar igual a zero — ou seja, o quanto o projeto rende por ano. Você a compara com a TMA.",
    regra: "TIR > TMA → projeto atrativo. TIR < TMA → não compensa o risco.",
  },
  il: {
    term: "IL — Índice de Lucratividade",
    short: "Quanto o projeto devolve para cada R$ 1,00 investido.",
    full: "Divide o valor presente dos fluxos pelo investimento. Um IL de 1,30 significa que cada R$ 1,00 investido volta como R$ 1,30 em valor de hoje.",
    formula: "IL = VP dos fluxos / Investimento Inicial",
    regra: "IL > 1 → viável (retorna mais do que custou). IL < 1 → inviável.",
  },
  vp: {
    term: "VP — Valor Presente dos fluxos",
    short: "Quanto valem hoje todas as entradas futuras, ainda sem descontar o investimento.",
    full: "Soma de cada fluxo de caixa futuro trazido para o valor de hoje pela TMA. É a base do VPL e do IL.",
    formula: "VP = Σ [ FCₜ / (1 + TMA)ᵗ ]",
    regra: "Quanto maior o VP frente ao investimento, melhor o projeto.",
  },
  pbs: {
    term: "Payback Simples",
    short: "Em quanto tempo o projeto devolve o dinheiro investido.",
    full: "Conta quanto tempo os fluxos de caixa levam para somar o valor do investimento inicial. Não considera a TMA — trata um real de amanhã como igual a um real de hoje.",
    regra: "Quanto menor o tempo, mais rápido você recupera o capital.",
  },
  pbd: {
    term: "Payback Descontado",
    short: "O tempo de retorno, já considerando o valor do dinheiro no tempo (TMA).",
    full: "Igual ao payback simples, mas usando os fluxos já descontados pela TMA. É sempre igual ou maior que o simples — e mais realista.",
    regra: "Se nem o descontado recupera dentro do horizonte, o projeto é arriscado.",
  },
  capex: {
    term: "CAPEX — Investimento inicial",
    short: "O desembolso de implantação do projeto, no ano 0.",
    full: "É todo o dinheiro gasto para colocar o projeto de pé antes de ele começar a gerar retorno. Entra na conta como saída no momento zero.",
    regra: "É o valor que precisa ser recuperado pelos fluxos futuros.",
  },
  custoop: {
    term: "Custo de oportunidade",
    short: "O retorno que você abre mão na alternativa segura ao investir no projeto.",
    full: "Se o capital fosse para uma aplicação segura (Selic, CDI), renderia essa taxa sem risco. Esse é o piso da TMA: o projeto precisa render pelo menos isso.",
    regra: "É o ponto de partida da TMA, somado aos prêmios de risco e liquidez.",
  },
  fc: {
    term: "Fluxo de Caixa (FC)",
    short: "As entradas e saídas de dinheiro do projeto em cada ano.",
    full: "No ano 0 costuma ser negativo (o investimento). Nos anos seguintes, é a entrada líquida — receita ou economia gerada pelo projeto.",
    regra: "São esses valores que, descontados, formam o VPL.",
  },
  fcacum: {
    term: "Fluxo de Caixa Acumulado",
    short: "A soma dos fluxos ano após ano.",
    full: "Vai somando os fluxos de caixa. Quando passa de negativo para positivo, é o ano em que o investimento foi recuperado — a base do payback simples.",
    regra: "O ano em que vira positivo marca o payback simples.",
  },
  fcdesc: {
    term: "Fluxo de Caixa Descontado",
    short: "O fluxo de cada ano trazido para o valor de hoje pela TMA.",
    full: "Um real recebido daqui a 3 anos vale menos que um real hoje. O desconto pela TMA corrige isso, ano a ano.",
    formula: "FCdₜ = FCₜ / (1 + TMA)ᵗ",
    regra: "Quanto mais distante o ano, mais o fluxo encolhe ao ser descontado.",
  },
  fcdescacum: {
    term: "Fluxo Descontado Acumulado",
    short: "A soma progressiva dos fluxos já descontados.",
    full: "Acumula os fluxos descontados. Quando fica positivo, é o ano do payback descontado; o valor final é o próprio VPL.",
    regra: "O ano em que vira positivo marca o payback descontado.",
  },
  roi: {
    term: "ROI — Retorno sobre o Investimento",
    short: "O ganho percentual total do projeto sobre o valor investido.",
    full: "Soma todas as entradas do projeto, subtrai o investimento e divide pelo investimento. Diferente do IL e do VPL, o ROI não considera o tempo nem a TMA — é uma visão bruta do retorno acumulado.",
    formula: "ROI = (Soma dos fluxos − Investimento) ÷ Investimento",
    regra: "ROI > 0 → o projeto devolve mais do que custou. Não considera o valor do dinheiro no tempo — use junto com VPL e TIR.",
  },
  valuation: {
    term: "Valuation — Valor do projeto (perpetuidade)",
    short: "Quanto valeria o projeto se sua geração de caixa continuasse para sempre.",
    full: "Estima o valor do projeto como um ativo perpétuo, pelo modelo de Gordon sem crescimento: pega um fluxo representativo por período e o divide pela taxa do período. Responde \"se eu fosse vender este projeto hoje, quanto ele valeria?\".",
    formula: "Valuation = Fluxo por período ÷ Taxa do período",
    regra: "É uma referência de valor de mercado do projeto. Quanto maior frente ao CAPEX, mais atrativo. Assume fluxo constante e perpétuo — uma simplificação.",
  },
};

function loadViab() {
  try {
    const raw = localStorage.getItem(VIAB_LS_KEY);
    if (raw) return { ...VIAB_DEFAULTS, ...JSON.parse(raw) };
  } catch (e) {}
  return { ...VIAB_DEFAULTS };
}
function saveViab(v) { try { localStorage.setItem(VIAB_LS_KEY, JSON.stringify(v)); } catch (e) {} }

const brl = (n) => (isFinite(n) ? n : 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const brl2 = (n) => (isFinite(n) ? n : 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (n) => (isFinite(n) ? n : 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "%";

// VPL de uma série [CF0, CF1, ...] a uma taxa (decimal)
function npv(rate, cfs) {
  return cfs.reduce((s, cf, t) => s + cf / Math.pow(1 + rate, t), 0);
}
// TIR por bisseção; retorna null se não convergir
function irr(cfs) {
  let lo = -0.9999, hi = 10;
  const fLo = npv(lo, cfs), fHi = npv(hi, cfs);
  if (fLo * fHi > 0) return null; // sem troca de sinal no intervalo
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const f = npv(mid, cfs);
    if (Math.abs(f) < 1e-6) return mid;
    if (fLo * f < 0) { hi = mid; } else { lo = mid; }
  }
  return (lo + hi) / 2;
}
// payback a partir do vetor de acumulados (índice 0 = momento do investimento)
function paybackFrom(cumArr, flowArr) {
  for (let i = 1; i < cumArr.length; i++) {
    if (cumArr[i] >= 0) {
      const need = -cumArr[i - 1];
      const frac = flowArr[i] > 0 ? need / flowArr[i] : 0;
      return (i - 1) + frac;
    }
  }
  return null; // não recupera no horizonte
}
function anosMeses(p) {
  if (p == null) return "Não recupera no horizonte";
  const anos = Math.floor(p);
  const meses = Math.round((p - anos) * 12);
  const m = meses === 12 ? 0 : meses;
  const a = meses === 12 ? anos + 1 : anos;
  return `${a} ano${a === 1 ? "" : "s"}${m > 0 ? ` e ${m} mês${m === 1 ? "" : "es"}` : ""}`;
}

// ---- pequenas peças de UI ----
function NumField({ label, hint, value, onChange, suffix, money, concept }) {
  return (
    <div className="tma-field">
      <label className="tma-field-lbl">{label}{concept && <InfoPop k={concept} />}</label>
      {hint && <span className="tma-field-hint">{hint}</span>}
      <div className="tma-input-wrap">
        {money && <span className="tma-prefix">R$</span>}
        <input className={"tma-input" + (money ? " wide" : "")} type="number" step={money ? "1000" : "0.1"} inputMode="decimal"
               value={value}
               onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} />
        {suffix && <span className="tma-suffix">{suffix}</span>}
      </div>
    </div>
  );
}

// Botão ⓘ que abre um popover didático ancorado no próprio número.
function InfoPop({ k, align, memo }) {
  const c = CONCEITOS[k];
  const [open, setOpen] = useStateC(false);
  const ref = useRefC(null);
  useEffectC(() => {
    if (!open) return;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onEsc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onEsc);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onEsc); };
  }, [open]);
  if (!c) return null;
  return (
    <span className="infop" ref={ref}>
      <button type="button" className={"infop-btn" + (open ? " on" : "")}
              aria-label={"O que é " + c.term}
              onClick={(e) => { e.stopPropagation(); setOpen(o => !o); }}>i</button>
      {open && (
        <div className={"infop-card" + (align === "right" ? " right" : "")} role="dialog">
          <div className="infop-term">{c.term}</div>
          <div className="infop-short">{c.short}</div>
          <p className="infop-full">{c.full}</p>
          {c.formula && (
            <div className="infop-block">
              <span className="infop-block-tag formula">Fórmula</span>
              <code className="infop-formula">{c.formula}</code>
            </div>
          )}
          {memo && (
            <div className="infop-block">
              <span className="infop-block-tag memo">Memória de cálculo</span>
              <div className="infop-memo">{memo}</div>
            </div>
          )}
          <div className="infop-regra"><span className="infop-regra-tag">Como ler</span> {c.regra}</div>
        </div>
      )}
    </span>
  );
}

function CalculadoraPage() {
  const [v, setV] = useStateC(loadViab);
  useEffectC(() => { saveViab(v); }, [v]);
  const set = (patch) => setV(s => ({ ...s, ...patch }));

  const op = Number(v.oportunidade) || 0;
  const ri = Number(v.risco) || 0;
  const li = Number(v.liquidez) || 0;
  const capex = Number(v.capex) || 0;
  // Unidade do horizonte: anos ou meses. A TMA é sempre anual; quando o
  // projeto é medido em meses, ela é convertida para a taxa mensal equivalente.
  const unidade = v.unidade === "meses" ? "meses" : "anos";
  const perAno = unidade === "meses" ? 12 : 1;
  const maxPer = unidade === "meses" ? 120 : 10;
  const periodoLbl = unidade === "meses" ? "Mês" : "Ano";
  const periodoLblPl = unidade === "meses" ? "meses" : "anos";
  const horizonte = Math.max(1, Math.min(maxPer, Number(v.horizonte) || 1));
  const fluxoAnual = Number(v.fluxoAnual) || 0;

  // TMA
  const tma = v.metodo === "composto"
    ? ((1 + op / 100) * (1 + ri / 100) * (1 + li / 100) - 1) * 100
    : op + ri + li;
  const tmaDec = tma / 100;
  // Taxa por período de desconto: mensal equivalente quando em meses.
  const ratePer = unidade === "meses" ? Math.pow(1 + tmaDec, 1 / 12) - 1 : tmaDec;
  const ratePerPct = pct(ratePer * 100);

  // Fluxos por período (1..horizonte)
  const fluxos = useMemoC(() => {
    const arr = [];
    for (let t = 1; t <= horizonte; t++) {
      const cv = v.custom && v.fluxos && v.fluxos[t - 1] != null && v.fluxos[t - 1] !== ""
        ? Number(v.fluxos[t - 1]) : fluxoAnual;
      arr.push(cv);
    }
    return arr;
  }, [v.custom, v.fluxos, horizonte, fluxoAnual]);

  // Tabela de fluxos com acumulados
  const tabela = useMemoC(() => {
    const rows = [];
    let cum = -capex, cumD = -capex;
    rows.push({ ano: 0, fc: -capex, cum, fcd: -capex, cumD });
    for (let t = 1; t <= horizonte; t++) {
      const fc = fluxos[t - 1];
      const fcd = fc / Math.pow(1 + ratePer, t);
      cum += fc; cumD += fcd;
      rows.push({ ano: t, fc, cum, fcd, cumD });
    }
    return rows;
  }, [fluxos, capex, ratePer, horizonte]);

  const cfs = useMemoC(() => [-capex, ...fluxos], [capex, fluxos]);
  const vp = tabela.slice(1).reduce((s, r) => s + r.fcd, 0);
  const vpl = vp - capex;
  const il = capex > 0 ? vp / capex : 0;
  // ROI nominal: retorno total (sem desconto) sobre o investimento
  const totalEntradas = fluxos.reduce((s, f) => s + f, 0);
  const roi = capex > 0 ? (totalEntradas - capex) / capex : 0;
  const roiPct = roi * 100;
  // Valuation por perpetuidade (Gordon sem crescimento): fluxo médio por período ÷ taxa do período
  const fluxoRepr = horizonte > 0 ? totalEntradas / horizonte : 0;
  const valuation = ratePer > 0 ? fluxoRepr / ratePer : 0;
  const tir = useMemoC(() => irr(cfs), [cfs]); // TIR por período
  // Anualiza a TIR periódica para comparar com a TMA (anual)
  const tirAnual = tir == null ? null : (Math.pow(1 + tir, perAno) - 1);
  const tirPct = tirAnual == null ? null : tirAnual * 100;

  // Converte uma duração em períodos para texto "anos e meses"
  const fmtDur = (p) => anosMeses(p == null ? null : (unidade === "meses" ? p / 12 : p));

  const pbSimples = paybackFrom(tabela.map(r => r.cum), [0, ...fluxos]);
  const pbDesc = paybackFrom(tabela.map(r => r.cumD), [0, ...tabela.slice(1).map(r => r.fcd)]);
  const pbRowIdx = tabela.findIndex((r, i) => i > 0 && r.cum >= 0);

  const erro = capex <= 0 ? "Informe um investimento inicial maior que zero." : null;
  const vantajoso = !erro && tir != null && tirPct >= tma && vpl > 0;
  const margem = tirPct == null ? null : tirPct - tma;

  const ilTxt = il.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // ---- Memórias de cálculo (números reais substituídos na fórmula) ----
  const memFormula = v.metodo === "composto"
    ? `[(1 + ${pct(op)}) × (1 + ${pct(ri)}) × (1 + ${pct(li)})] − 1`
    : `${pct(op)} + ${pct(ri)} + ${pct(li)}`;
  const sumDesc = tabela.slice(1).map(r => brl(r.fcd)).join("  +  ");
  const memos = {
    tma: (
      <div>
        <div className="mc-line">{memFormula}</div>
        <div className="mc-eq">= <strong>{pct(tma)}</strong> ao ano</div>
        <div className="mc-note">{v.metodo === "composto" ? "Método composto: os prêmios incidem uns sobre os outros." : "Método simples: os três componentes são somados."}</div>
      </div>
    ),
    vpl: (
      <div>
        <div className="mc-line">VPL = VP dos fluxos − CAPEX</div>
        <div className="mc-line">VPL = {brl(vp)} − {brl(capex)}</div>
        <div className="mc-eq">= <strong>{brl(vpl)}</strong></div>
        <div className="mc-note">{vpl >= 0 ? "Positivo: o projeto cria valor além de devolver o investimento." : "Negativo: o projeto não devolve o investimento em valor de hoje."}</div>
      </div>
    ),
    tir: (
      <div>
        <div className="mc-line">Acha-se a taxa r que zera o VPL:</div>
        <div className="mc-line">−{brl(capex)} + Σ FCₜ ÷ (1+r)ᵗ = 0</div>
        <div className="mc-eq">{unidade === "meses" && tir != null
          ? <span>r = <strong>{pct(tir * 100)}</strong> ao mês → <strong>{tirPct == null ? "n/d" : pct(tirPct)}</strong> ao ano</span>
          : <span>r = <strong>{tirPct == null ? "n/d" : pct(tirPct)}</strong> ao ano</span>}</div>
        <div className="mc-note">{tirPct == null ? "O fluxo não troca de sinal, então não há TIR calculável." : `${unidade === "meses" ? "A taxa mensal é anualizada para comparar com a TMA. " : ""}Comparada à TMA de ${pct(tma)}: a TIR ${tirPct >= tma ? "supera" : "fica abaixo"} da régua.`}</div>
      </div>
    ),
    il: (
      <div>
        <div className="mc-line">IL = VP dos fluxos ÷ CAPEX</div>
        <div className="mc-line">IL = {brl(vp)} ÷ {brl(capex)}</div>
        <div className="mc-eq">= <strong>{ilTxt}</strong></div>
        <div className="mc-note">{il >= 1 ? `Cada R$ 1,00 investido volta como R$ ${ilTxt} em valor de hoje.` : `Cada R$ 1,00 investido volta como apenas R$ ${ilTxt} — abaixo de 1.`}</div>
      </div>
    ),
    roi: (
      <div>
        <div className="mc-line">ROI = (Soma dos fluxos − CAPEX) ÷ CAPEX</div>
        <div className="mc-line">ROI = ({brl(totalEntradas)} − {brl(capex)}) ÷ {brl(capex)}</div>
        <div className="mc-eq">= <strong>{pct(roiPct)}</strong></div>
        <div className="mc-note">{roi >= 0 ? `No total do horizonte, o projeto devolve ${pct(roiPct)} a mais que o investido — sem descontar o tempo.` : "No total do horizonte, o projeto devolve menos do que o investido."}</div>
      </div>
    ),
    valuation: (
      <div>
        <div className="mc-line">Valuation = Fluxo por {unidade === "meses" ? "mês" : "ano"} ÷ Taxa do período</div>
        <div className="mc-line">{brl(fluxoRepr)} ÷ {ratePerPct} = {brl(valuation)}</div>
        <div className="mc-eq">= <strong>{brl(valuation)}</strong></div>
        <div className="mc-note">Fluxo representativo = média dos fluxos ({brl(totalEntradas)} ÷ {horizonte} {periodoLblPl}). {unidade === "meses" ? `Taxa mensal de ${ratePerPct} (TMA anual ${pct(tma)}).` : `Taxa de ${ratePerPct}.`}</div>
      </div>
    ),
    vp: (
      <div>
        <div className="mc-line">VP = soma dos fluxos descontados pela taxa do período ({ratePerPct}):</div>
        <div className="mc-line">{sumDesc}</div>
        <div className="mc-eq">= <strong>{brl(vp)}</strong></div>
        <div className="mc-note">{unidade === "meses" ? `Taxa mensal equivalente à TMA anual de ${pct(tma)}.` : "Ainda não desconta o investimento — isso é o VPL."}</div>
      </div>
    ),
    pbs: (
      <div>
        <div className="mc-line">Soma-se o Fluxo Acumulado até cobrir o CAPEX de {brl(capex)}.</div>
        <div className="mc-eq">{pbSimples == null ? <strong>Não recupera em {horizonte} {periodoLblPl}</strong> : <span>Investimento recuperado em <strong>{fmtDur(pbSimples)}</strong></span>}</div>
        <div className="mc-note">Sem considerar a TMA — um real de cada período conta igual.</div>
      </div>
    ),
    pbd: (
      <div>
        <div className="mc-line">Igual ao simples, mas com os fluxos já descontados pela taxa do período ({ratePerPct}).</div>
        <div className="mc-eq">{pbDesc == null ? <strong>Não recupera em {horizonte} {periodoLblPl}</strong> : <span>Investimento recuperado em <strong>{fmtDur(pbDesc)}</strong></span>}</div>
        <div className="mc-note">Mais rigoroso: costuma ser maior que o payback simples.</div>
      </div>
    ),
    fc: (
      <div>
        <div className="mc-line">{periodoLbl} 0: −{brl(capex)} (o investimento)</div>
        <div className="mc-line">{periodoLbl} 1: {brl(fluxos[0])} (entrada líquida)</div>
        <div className="mc-note">Valores informados nos parâmetros, período a período.</div>
      </div>
    ),
    fcacum: (
      <div>
        <div className="mc-line">{periodoLbl} 1 = {periodoLbl} 0 + {periodoLbl} 1</div>
        <div className="mc-line">{brl(-capex)} + {brl(fluxos[0])} = {brl(tabela[1].cum)}</div>
        <div className="mc-note">Quando passa de negativo para positivo, marca o payback simples.</div>
      </div>
    ),
    fcdesc: (
      <div>
        <div className="mc-line">{periodoLbl} 1 = FC₁ ÷ (1 + taxa do período)¹</div>
        <div className="mc-line">{brl(fluxos[0])} ÷ (1 + {ratePerPct}) = {brl(tabela[1].fcd)}</div>
        <div className="mc-note">{unidade === "meses" ? `A taxa mensal (${ratePerPct}) vem da TMA anual de ${pct(tma)}.` : "Quanto mais distante o período, menor o valor de hoje."}</div>
      </div>
    ),
    fcdescacum: (
      <div>
        <div className="mc-line">{periodoLbl} 1 = {periodoLbl} 0 + Descontado do {periodoLbl} 1</div>
        <div className="mc-line">{brl(-capex)} + {brl(tabela[1].fcd)} = {brl(tabela[1].cumD)}</div>
        <div className="mc-note">O valor do último período é o próprio VPL.</div>
      </div>
    ),
  };

  const reset = () => { if (confirm("Limpar todos os campos e voltar aos valores padrão?")) setV({ ...VIAB_DEFAULTS }); };

  // Modo Assistido — seleção de nível de risco e liquidez
  const pickRisco = (lvl) => set({ riscoNivel: lvl.id, risco: lvl.mid });
  const pickLiq = (lvl) => set({ liqNivel: lvl.id, liquidez: lvl.val });
  const riscoLvl = RISK_BY_ID[v.riscoNivel] || RISK_LEVELS[1];
  const liqLvl = LIQ_BY_ID[v.liqNivel] || LIQ_LEVELS[1];
  const refLabel = v.refBase === "Outro" ? (v.refOutro || "referência personalizada") : v.refBase;

  return (
    <div className="tma-page wide">
      {/* Conceito + alternância de modo */}
      <div className="tma-concept">
        <div className="tma-concept-top">
          <div className="tma-concept-h"><I.calc size={16} /> Calculadora de Viabilidade de Projetos</div>
          <div className="tma-modeseg">
            <button className={v.modo === "assistido" ? "on" : ""} onClick={() => set({ modo: "assistido" })}>🧭 Modo Assistido</button>
            <button className={v.modo === "avancado" ? "on" : ""} onClick={() => set({ modo: "avancado" })}>⚙️ Modo Avançado</button>
          </div>
        </div>
        <p>
          {v.modo === "assistido"
            ? "Não sabe nada de financeiro? Sem problema. Responda às perguntas abaixo em linguagem simples e a calculadora monta a TMA para você, mostrando cada passo da conta."
            : "Preencha os percentuais diretamente. A página calcula TMA, VPL, TIR, IL e payback em tempo real e indica se o investimento é vantajoso."}
        </p>
        <div className="tma-method">
          <span>Método de cálculo da TMA:</span>
          <div className="tma-seg">
            <button className={v.metodo === "composto" ? "on" : ""} onClick={() => set({ metodo: "composto" })}>Composto</button>
            <button className={v.metodo === "simples" ? "on" : ""} onClick={() => set({ metodo: "simples" })}>Simples (soma)</button>
          </div>
          <button className="tma-reset" onClick={reset}><I.trash size={13} /> Limpar / Resetar</button>
        </div>
      </div>

      {/* ---- Modo Assistido: wizard ---- */}
      {v.modo === "assistido" && (
        <div className="wiz">
          {/* Pergunta 1 */}
          <div className="wiz-step">
            <div className="wiz-q"><span className="wiz-n">1</span> Qual referência de aplicação segura você quer usar como base?</div>
            <p className="wiz-explain">É o quanto seu dinheiro renderia <strong>sem risco</strong>. Use isso como ponto de partida — se você investisse esse capital numa aplicação segura em vez do projeto, ganharia essa taxa.</p>
            <div className="wiz-opts">
              {["Selic", "CDI", "Tesouro Selic", "Outro"].map(r => (
                <button key={r} className={"wiz-chip" + (v.refBase === r ? " on" : "")} onClick={() => set({ refBase: r })}>{r}</button>
              ))}
            </div>
            {v.refBase === "Outro" && (
              <input className="wiz-text" type="text" placeholder="Nome da referência (ex.: Fundo DI)"
                     value={v.refOutro} onChange={(e) => set({ refOutro: e.target.value })} />
            )}
            <div className="wiz-rate">
              <label>Valor atual da taxa {refLabel ? `(${refLabel})` : ""}:</label>
              <div className="tma-input-wrap">
                <input className="tma-input" type="number" step="0.1" inputMode="decimal"
                       value={v.oportunidade} onChange={(e) => set({ oportunidade: e.target.value === "" ? "" : Number(e.target.value) })} />
                <span className="tma-suffix">% a.a.</span>
              </div>
            </div>
            <p className="wiz-note">Consulte a taxa vigente; ela muda ao longo do tempo.</p>
          </div>

          {/* Pergunta 2 */}
          <div className="wiz-step">
            <div className="wiz-q"><span className="wiz-n">2</span> Qual o nível de risco do seu projeto?</div>
            <p className="wiz-explain">Quanto maior o risco do projeto, maior o retorno que você deve exigir para compensá-lo.</p>
            <div className="wiz-cards">
              {RISK_LEVELS.map(lvl => (
                <button key={lvl.id} className={"wiz-card" + (v.riscoNivel === lvl.id ? " on" : "")} onClick={() => pickRisco(lvl)}>
                  <span className="wiz-card-top">
                    <span className="wiz-card-lbl">{lvl.label}</span>
                    <span className="wiz-card-range">{lvl.range[0]}–{lvl.range[1]}%</span>
                  </span>
                  <span className="wiz-card-desc">{lvl.desc}</span>
                </button>
              ))}
            </div>
            <div className="wiz-slider">
              <span>Ajuste fino dentro da faixa <strong>{riscoLvl.label}</strong>:</span>
              <div className="wiz-slider-ctrl">
                <input type="range" className="okr-kr-range" min={riscoLvl.range[0]} max={riscoLvl.range[1]} step="0.5"
                       value={Math.min(riscoLvl.range[1], Math.max(riscoLvl.range[0], ri))}
                       style={{ "--p": `${((Math.min(riscoLvl.range[1], Math.max(riscoLvl.range[0], ri)) - riscoLvl.range[0]) / (riscoLvl.range[1] - riscoLvl.range[0])) * 100}%`, "--c": "#005EB8" }}
                       onChange={(e) => set({ risco: Number(e.target.value) })} />
                <strong className="wiz-slider-val">{pct(ri)}</strong>
              </div>
            </div>
          </div>

          {/* Pergunta 3 */}
          <div className="wiz-step">
            <div className="wiz-q"><span className="wiz-n">3</span> O capital vai ficar "preso" por muito tempo até dar retorno?</div>
            <p className="wiz-explain">Se o dinheiro fica imobilizado e você não consegue resgatá-lo rápido, é justo exigir um adicional por isso.</p>
            <div className="wiz-cards liq">
              {LIQ_LEVELS.map(lvl => (
                <button key={lvl.id} className={"wiz-card" + (v.liqNivel === lvl.id ? " on" : "")} onClick={() => pickLiq(lvl)}>
                  <span className="wiz-card-top">
                    <span className="wiz-card-lbl">{lvl.label}</span>
                    <span className="wiz-card-range">{lvl.hint}</span>
                  </span>
                  <span className="wiz-card-desc">{lvl.sub}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Memória de cálculo */}
          <div className="wiz-memo">
            <div className="wiz-memo-h">📝 Memória de cálculo</div>
            <p>Com base no que você respondeu:</p>
            <ul>
              <li>Custo de oportunidade <span className="wiz-memo-tag">{refLabel}</span>: <strong>{pct(op)}</strong></li>
              <li>Prêmio de risco <span className="wiz-memo-tag">projeto de risco {riscoLvl.label.toLowerCase()}</span>: <strong>{pct(ri)}</strong></li>
              <li>Prêmio de liquidez <span className="wiz-memo-tag">{liqLvl.label.toLowerCase()}</span>: <strong>{pct(li)}</strong></li>
            </ul>
            <div className="wiz-memo-eq">
              <span className="wiz-arrow">➡️</span> TMA = {memFormula} = <strong>{pct(tma)} ao ano</strong>
            </div>
            <p className="wiz-memo-concl">
              Ou seja: seu projeto só vale a pena se render <strong>mais que {pct(tma)} ao ano</strong>.
              Essa é a régua de decisão — compare com a TIR do projeto: se a TIR for maior que a TMA, o projeto compensa o risco.
            </p>
          </div>
        </div>
      )}

      <div className="tma-cols">
        {/* ---- Entradas ---- */}
        <div className="tma-inputs panel">
          <div className="panel-header"><div className="panel-title">Preencha os parâmetros</div></div>
          <div className="tma-inputs-body">
            {v.modo === "avancado" ? (
              <>
                <div className="tma-group-title">Composição da TMA</div>
                <NumField label="Custo de oportunidade" hint="Quanto renderia numa aplicação segura (ex.: Selic, CDI)"
                          value={v.oportunidade} onChange={(n) => set({ oportunidade: n })} suffix="% a.a." concept="custoop" />
                <NumField label="Prêmio de risco" hint="Adicional exigido pelo risco do negócio"
                          value={v.risco} onChange={(n) => set({ risco: n })} suffix="% a.a." />
                <NumField label="Prêmio de liquidez" hint="Adicional por imobilizar o capital"
                          value={v.liquidez} onChange={(n) => set({ liquidez: n })} suffix="% a.a." />
              </>
            ) : (
              <div className="tma-fromwiz">
                <div className="tma-group-title" style={{ margin: 0 }}>Composição da TMA</div>
                <p className="tma-fromwiz-note">Definida pelo Modo Assistido acima — alterne para o Modo Avançado para editar diretamente.</p>
                <div className="tma-fromwiz-row"><span>Custo de oportunidade ({refLabel}) <InfoPop k="custoop" /></span><strong>{pct(op)}</strong></div>
                <div className="tma-fromwiz-row"><span>Prêmio de risco ({riscoLvl.label.toLowerCase()})</span><strong>{pct(ri)}</strong></div>
                <div className="tma-fromwiz-row"><span>Prêmio de liquidez ({liqLvl.label.toLowerCase()})</span><strong>{pct(li)}</strong></div>
              </div>
            )}

            <div className="tma-group-title" style={{ marginTop: 16 }}>Projeto</div>
            <NumField label="Investimento inicial / CAPEX" hint="Desembolso de implantação (período 0)"
                      value={v.capex} onChange={(n) => set({ capex: n })} money concept="capex" />
            <NumField label={`Fluxo de caixa por ${unidade === "meses" ? "mês" : "ano"} / economia gerada`} hint={`Entrada líquida por ${unidade === "meses" ? "mês" : "ano"} (usado quando o fluxo é constante)`}
                      value={v.fluxoAnual} onChange={(n) => set({ fluxoAnual: n })} money />
            <div className="tma-field">
              <label className="tma-field-lbl">Horizonte do projeto</label>
              <span className="tma-field-hint">Duração da análise (1 a {maxPer} {periodoLblPl})</span>
              <div className="tma-horizonte">
                <div className="tma-input-wrap">
                  <input className="tma-input" type="number" min="1" max={maxPer} step="1"
                         value={v.horizonte}
                         onChange={(e) => set({ horizonte: Math.max(1, Math.min(maxPer, Number(e.target.value) || 1)) })} />
                  <span className="tma-suffix">{periodoLblPl}</span>
                </div>
                <div className="tma-seg tma-unit-seg">
                  <button className={unidade === "anos" ? "on" : ""} onClick={() => set({ unidade: "anos", horizonte: Math.min(10, Number(v.horizonte) || 1) })}>Anos</button>
                  <button className={unidade === "meses" ? "on" : ""} onClick={() => set({ unidade: "meses" })}>Meses</button>
                </div>
              </div>
              {unidade === "meses" && <span className="tma-field-hint" style={{ marginTop: 6 }}>A TMA anual ({pct(tma)}) é convertida para a taxa mensal equivalente ({ratePerPct}) no desconto.</span>}
            </div>

            <label className="tma-toggle">
              <input type="checkbox" checked={!!v.custom} onChange={(e) => set({ custom: e.target.checked })} />
              <span>Fluxo de caixa diferente por {unidade === "meses" ? "mês" : "ano"}</span>
            </label>

            {v.custom && (
              <div className="tma-custom">
                {Array.from({ length: horizonte }).map((_, i) => (
                  <div key={i} className="tma-custom-row">
                    <span className="tma-custom-yr">{periodoLbl} {i + 1}</span>
                    <div className="tma-input-wrap">
                      <span className="tma-prefix">R$</span>
                      <input className="tma-input wide" type="number" step="1000" inputMode="decimal"
                             value={v.fluxos && v.fluxos[i] != null ? v.fluxos[i] : fluxoAnual}
                             onChange={(e) => {
                               const arr = (v.fluxos || []).slice();
                               while (arr.length < horizonte) arr.push(fluxoAnual);
                               arr[i] = e.target.value === "" ? "" : Number(e.target.value);
                               set({ fluxos: arr });
                             }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ---- Resultado ---- */}
        <div className="tma-result panel">
          <div className="panel-header"><div className="panel-title">Resultado</div></div>
          <div className="tma-result-body">
            {erro && <div className="tma-alert">{erro}</div>}

            <div className="tma-bigstat">
              <span className="tma-bigstat-lbl">Taxa Mínima de Atratividade <InfoPop k="tma" memo={memos.tma} /></span>
              <span className="tma-bigstat-val">{pct(tma).replace("%", "")}<small>% a.a.</small></span>
              <code className="tma-bigstat-formula">
                {v.metodo === "composto"
                  ? "TMA = [(1+Op)·(1+Risco)·(1+Liq)] − 1"
                  : "TMA = Op + Risco + Liquidez"}
              </code>
            </div>

            <div className="tma-metrics">
              <div className={"tma-metric " + (vpl >= 0 ? "pos" : "neg")}>
                <span className="tma-metric-lbl">VPL <InfoPop k="vpl" memo={memos.vpl} /></span>
                <span className="tma-metric-val">{brl(vpl)}</span>
                <span className="tma-metric-sub">VP {brl(vp)} − CAPEX</span>
              </div>
              <div className={"tma-metric " + (tirPct == null ? "warn" : tirPct >= tma ? "pos" : "neg")}>
                <span className="tma-metric-lbl">TIR <InfoPop k="tir" align="right" memo={memos.tir} /></span>
                <span className="tma-metric-val">{tirPct == null ? "n/d" : pct(tirPct)}</span>
                <span className="tma-metric-sub">{tirPct == null ? "não convergiu" : `vs TMA ${pct(tma)}`}</span>
              </div>
              <div className={"tma-metric " + (il >= 1 ? "pos" : "neg")}>
                <span className="tma-metric-lbl">IL <InfoPop k="il" memo={memos.il} /></span>
                <span className="tma-metric-val">{il.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span className="tma-metric-sub">{il >= 1 ? "viável (> 1)" : "abaixo de 1"}</span>
              </div>
              <div className={"tma-metric " + (roi >= 0 ? "pos" : "neg")}>
                <span className="tma-metric-lbl">ROI <InfoPop k="roi" align="right" memo={memos.roi} /></span>
                <span className="tma-metric-val">{pct(roiPct)}</span>
                <span className="tma-metric-sub">{roi >= 0 ? "retorno total positivo" : "retorno total negativo"}</span>
              </div>
              <div className="tma-metric neutral">
                <span className="tma-metric-lbl">Valuation <InfoPop k="valuation" memo={memos.valuation} /></span>
                <span className="tma-metric-val">{brl(valuation)}</span>
                <span className="tma-metric-sub">valor por perpetuidade</span>
              </div>
              <div className="tma-metric neutral">
                <span className="tma-metric-lbl">VP dos fluxos <InfoPop k="vp" align="right" memo={memos.vp} /></span>
                <span className="tma-metric-val">{brl(vp)}</span>
                <span className="tma-metric-sub">sem o investimento</span>
              </div>
              <div className="tma-metric neutral">
                <span className="tma-metric-lbl">Payback simples <InfoPop k="pbs" memo={memos.pbs} /></span>
                <span className="tma-metric-val sm">{fmtDur(pbSimples)}</span>
              </div>
              <div className="tma-metric neutral">
                <span className="tma-metric-lbl">Payback descontado <InfoPop k="pbd" align="right" memo={memos.pbd} /></span>
                <span className="tma-metric-val sm">{fmtDur(pbDesc)}</span>
              </div>
            </div>

            <div className={"tma-verdict " + (vantajoso ? "ok" : "no")}>
              <div className="tma-verdict-icon">{vantajoso ? "✅" : "⛔"}</div>
              <div className="tma-verdict-text">
                <div className="tma-verdict-title">{vantajoso ? "Projeto VANTAJOSO" : "Projeto NÃO atrativo"}</div>
                <div className="tma-verdict-sub">
                  {erro ? "Ajuste os parâmetros para avaliar."
                    : vantajoso
                      ? `TIR (${pct(tirPct)}) ≥ TMA (${pct(tma)}) e VPL positivo (${brl(vpl)}). Margem de ${pct(margem)} acima da TMA — o projeto cria valor.`
                      : tirPct == null
                        ? "Não foi possível calcular a TIR (o fluxo não troca de sinal). Revise os valores."
                        : `TIR (${pct(tirPct)}) ${margem >= 0 ? "supera" : "fica abaixo d"}a TMA (${pct(tma)})${vpl <= 0 ? " e o VPL não é positivo" : ""}. Não atende aos critérios de atratividade.`}
                </div>
              </div>
            </div>

            <p className="tma-note">Os valores ficam salvos automaticamente neste navegador.</p>
          </div>
        </div>
      </div>

      {/* ---- Tabela de fluxos ---- */}
      <div className="panel">
        <div className="panel-header"><div className="panel-title">Fluxo de caixa {unidade === "meses" ? "mês a mês" : "ano a ano"}</div>
          <span className="count">· TMA {pct(tma)} · {horizonte} {periodoLblPl}</span></div>
        <div style={{ padding: "0 20px 18px", overflowX: "auto" }}>
          <table className="act-tbl flux-tbl">
            <thead>
              <tr>
                <th>{periodoLbl}</th>
                <th className="num">Fluxo de Caixa <InfoPop k="fc" align="right" memo={memos.fc} /></th>
                <th className="num">Fluxo Acumulado <InfoPop k="fcacum" align="right" memo={memos.fcacum} /></th>
                <th className="num">Fluxo Descontado <InfoPop k="fcdesc" align="right" memo={memos.fcdesc} /></th>
                <th className="num">Descontado Acumulado <InfoPop k="fcdescacum" align="right" memo={memos.fcdescacum} /></th>
              </tr>
            </thead>
            <tbody>
              {tabela.map((r, i) => (
                <tr key={r.ano} className={i === pbRowIdx ? "flux-payback" : ""}>
                  <td>{r.ano === 0 ? "0 (hoje)" : `${periodoLbl} ${r.ano}`}</td>
                  <td className={"num " + (r.fc < 0 ? "neg" : "")}>{brl(r.fc)}</td>
                  <td className={"num " + (r.cum < 0 ? "neg" : "pos")}>{brl(r.cum)}</td>
                  <td className={"num " + (r.fcd < 0 ? "neg" : "")}>{brl(r.fcd)}</td>
                  <td className={"num " + (r.cumD < 0 ? "neg" : "pos")}>{brl(r.cumD)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {pbRowIdx > 0 && <div className="flux-legend"><span className="flux-dot" /> Linha destacada: {unidade === "meses" ? "mês" : "ano"} em que o investimento é recuperado (payback simples).</div>}
        </div>
      </div>

      {/* ---- Glossário removido: conceitos agora estão embutidos em cada número (clique no ⓘ) ---- */}
    </div>
  );
}

window.CalculadoraPage = CalculadoraPage;
