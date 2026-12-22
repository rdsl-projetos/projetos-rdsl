// =============================================================
//  Cadastro rápido de atividade
//  -------------------------------------------------------------
//  Atividade sempre pertence a um projeto. A área serve para
//  afunilar a lista de projetos e para sugerir quem da dupla
//  assume. Grava sozinha, igual ao cadastro de projeto: assim
//  que projeto e nome existem, a atividade nasce, e cada campo
//  que perde o foco atualiza o registro.
// =============================================================

const { useState: useStateAT, useEffect: useEffectAT, useRef: useRefAT, useMemo: useMemoAT } = React;

function AtividadeCadastro({ projects, projetoIdInicial, onSalvar, onClose }) {
  const [area, setArea] = useStateAT("");
  const [projetoId, setProjetoId] = useStateAT(projetoIdInicial || "");
  const [draft, setDraft] = useStateAT(() => ({
    id: newId(),
    name: "", owner: "",
    start: d(0), end: d(14),
    progress: 0, status: "nao-iniciado",
    type: "task", predecessors: [], comments: [], notes: "",
    inGut: false, gut: { g: 1, u: 1, t: 1 },
  }));

  const draftRef = useRefAT(draft);
  const projRef = useRefAT(projetoId);
  const salvoRef = useRefAT("");
  const [marca, setMarca] = useStateAT(null);
  const [pulso, setPulso] = useStateAT(0);

  useEffectAT(() => { draftRef.current = draft; }, [draft]);
  useEffectAT(() => { projRef.current = projetoId; }, [projetoId]);

  const projetosDaArea = useMemoAT(
    () => area ? projects.filter(p => p.area === area) : projects, [projects, area]);
  const projeto = projects.find(p => p.id === projetoId);
  const isMs = draft.type === "milestone";
  const uteis = diasUteisEntre(draft.start, isMs ? draft.start : draft.end);
  const inicioUtil = ehDiaUtil(draft.start);

  // Início e duração mandam no fim: digitar "3 dias" projeta a data
  // de término pulando fim de semana e feriado.
  const mudarInicio = (iso) => {
    const base = iso ? proximoUtil(iso) : iso;
    setDraft(prev => ({
      ...prev, start: base,
      end: prev.type === "milestone" ? base : fimEmDiasUteis(base, Math.max(1, uteis || 1)),
    }));
    setPulso(n => n + 1);
  };
  const mudarDuracao = (n) => {
    const q = Math.max(1, Math.min(400, parseInt(n, 10) || 1));
    setDraft(prev => ({ ...prev, end: fimEmDiasUteis(prev.start, q) }));
    setPulso(x => x + 1);
  };

  // Quem costuma tocar essa área, para sugerir no campo de responsável.
  const sugestoes = useMemoAT(() => {
    const dupla = (window.DUPLAS_AREA || {})[projeto?.area || area] || {};
    return [...new Set([projeto?.projectLead, projeto?.dataLead, dupla.projetos, dupla.dados]
      .map(n => String(n || "").trim()).filter(n => n && n !== "TBD"))];
  }, [projeto, area]);

  const comitar = React.useCallback(() => {
    const atual = draftRef.current;
    const pid = projRef.current;
    if (!pid || !atual.name.trim()) return;
    const saida = { ...atual };
    if (saida.type === "milestone") {
      saida.end = saida.start;
      saida.progress = saida.status === "concluido" ? 100 : 0;
    }
    const chave = pid + "|" + JSON.stringify(saida);
    if (chave === salvoRef.current) return;
    salvoRef.current = chave;
    onSalvar(pid, saida);
    setMarca(new Date());
  }, [onSalvar]);

  const comitarRef = useRefAT(comitar);
  useEffectAT(() => { comitarRef.current = comitar; });
  useEffectAT(() => () => comitarRef.current(), []);
  useEffectAT(() => { if (pulso) comitar(); }, [pulso]);

  const set = (k, v, imediato) => {
    setDraft(prev => ({ ...prev, [k]: v }));
    if (imediato) setPulso(n => n + 1);
  };

  const hora = marca && marca.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const pronto = !!projetoId && !!draft.name.trim();

  return (
    <Modal
      title="Nova atividade"
      onClose={onClose}
      footer={<>
        <span className="auto-marca" aria-live="polite">
          {hora
            ? <><I.check size={12} /> Salvo às {hora}</>
            : pronto ? "Grava ao sair do campo" : "Escolha o projeto e dê um nome"}
        </span>
        <div style={{flex:1}} />
        <button className="btn primary" onClick={onClose}>Fechar</button>
      </>}>
      <div onBlur={comitar}>

        <div className="form-grid-2">
          <div className="form-row">
            <span className="lbl">Área</span>
            <select value={area} onChange={(e) => { setArea(e.target.value); setProjetoId(""); }}>
              <option value="">Todas as áreas</option>
              {(window.AREAS || []).map(a => <option key={a}>{a}</option>)}
            </select>
          </div>
          <div className="form-row">
            <span className="lbl">Projeto</span>
            <select value={projetoId}
                    onChange={(e) => { setProjetoId(e.target.value); setPulso(n => n + 1); }}>
              <option value="">— selecione o projeto —</option>
              {projetosDaArea.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        </div>

        <div className="form-row">
          <span className="lbl">Nome da atividade</span>
          <input type="text" value={draft.name} autoFocus
                 onChange={(e) => set("name", e.target.value)}
                 placeholder="Ex.: Mapear as regras de rateio" />
        </div>

        <div className="form-row">
          <span className="lbl">Tipo</span>
          <div style={{display:"flex", gap:8}}>
            <button className={"btn " + (draft.type === "task" ? "primary" : "")}
                    onClick={() => set("type", "task", true)}>
              <I.table size={13} /> Tarefa
            </button>
            <button className={"btn " + (isMs ? "primary" : "")}
                    onClick={() => set("type", "milestone", true)}>
              ◆ Marco
            </button>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-row">
            <span className="lbl">Responsável</span>
            <input type="text" list="at-pessoas" value={draft.owner}
                   onChange={(e) => set("owner", e.target.value)}
                   placeholder={sugestoes[0] || "Quem toca a atividade"} />
            <datalist id="at-pessoas">
              {sugestoes.map(n => <option key={n} value={n} />)}
            </datalist>
          </div>
          <div className="form-row">
            <span className="lbl">Status</span>
            <select value={draft.status} onChange={(e) => set("status", e.target.value, true)}>
              {(window.ACTIVITY_STATUS || []).map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
        </div>

        <div className={isMs ? "form-grid-2" : "form-grid-3"}>
          <div className="form-row">
            <span className="lbl">{isMs ? "Data do marco" : "Começa em"}</span>
            <input type="date" value={draft.start} onChange={(e) => mudarInicio(e.target.value)} />
          </div>
          {!isMs && (
            <>
              <div className="form-row">
                <span className="lbl">Leva quantos dias úteis</span>
                <input type="number" min="1" max="400" value={uteis || 1}
                       onChange={(e) => mudarDuracao(e.target.value)} />
              </div>
              <div className="form-row">
                <span className="lbl">Termina em</span>
                <input type="date" value={draft.end} onChange={(e) => set("end", e.target.value, true)} />
              </div>
            </>
          )}
        </div>

        <p className="at-duracao">
          {isMs
            ? "Marco ocupa um dia só na agenda."
            : uteis
              ? <>Começando em <b>{fmtDate(draft.start)}</b> e levando <b>{uteis} {uteis === 1 ? "dia útil" : "dias úteis"}</b>,
                  termina em <b>{fmtDate(draft.end)}</b>. Fins de semana e feriados não entram na conta.</>
              : "A data de fim precisa ser igual ou posterior à de início."}
          {!inicioUtil && draft.start && " O início caiu em dia não útil e foi movido para o próximo dia útil."}
        </p>

        {!isMs && (
          <div className="form-row">
            <span className="lbl">Avanço — {draft.progress}%</span>
            <BarraAvanco valor={draft.progress} altura={9} rotulo="Avanço da atividade"
                         onChange={(v) => set("progress", v, true)} />
          </div>
        )}

        <div className="form-row">
          <span className="lbl">Observações</span>
          <textarea value={draft.notes} onChange={(e) => set("notes", e.target.value)}
                    placeholder="Contexto, combinados, pendências…" />
        </div>

        <div className="form-row">
          <label className="check-inline">
            <input type="checkbox" checked={!!draft.inGut}
                   onChange={(e) => set("inGut", e.target.checked, true)} />
            <span>Levar para a Matriz GUT</span>
          </label>
        </div>

        {projeto && (
          <p className="at-destino">
            Vai para <b>{projeto.name}</b> · {projeto.area || "sem área"}.
            A atividade aparece na agenda da pessoa e no cronograma do projeto.
          </p>
        )}
      </div>
    </Modal>
  );
}

window.AtividadeCadastro = AtividadeCadastro;
