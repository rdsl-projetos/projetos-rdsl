// =============================================================
//  Modais: editar projeto, nova atividade, importar planilha
// =============================================================

const { useState: useStateM, useEffect: useEffectM, useRef: useRefM, useMemo: useMemoM } = React;

function Modal({ title, onClose, children, footer, wide }) {
  useEffectM(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" style={wide ? { maxWidth: 880 } : null}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="close" onClick={onClose}><I.close size={16} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

// ---------------- Editar projeto ----------------
function ProjectEditor({ project, onSave, onClose, onDelete }) {
  const isNew = !project.id;
  const [draft, setDraft] = useStateM(() => ({
    ...project,
    id: project.id || newId(),
    name: project.name || "",
    description: project.description || "",
    area: project.area === undefined ? AREAS[0] : project.area,
    eficiencia: project.eficiencia || false,
    focal: project.focal || "",
    dataLead: project.dataLead || "",
    projectLead: project.projectLead || "",
    startDate: project.startDate || (isNew ? d(0) : ""),
    endDate: project.endDate || (isNew ? d(60) : ""),
    classification: project.classification || "Projeto",
    involvedAreas: project.involvedAreas || "",
    status: project.status || "backlog",
    progress: project.progress ?? 0,
    // Caracterização da demanda
    priority:        project.priority || "Média",
    deliveryQuarter: project.deliveryQuarter || "",
    expectedResult:  project.expectedResult || "",
    whatToDo:        project.whatToDo || "",
    howToDo:         project.howToDo || "",
    headcount:       project.headcount || "",
    monthlyTime:     project.monthlyTime || "",
    complexity:      project.complexity || "",
    solutionType:    project.solutionType || "",
    tool:            project.tool || "",
    itDependency:    project.itDependency || "",
    activities: project.activities || [],
    documents: project.documents || [],
  }));

  // ---------------------------------------------------------
  //  Autosave: projeto que já existe grava sozinho. Campo de
  //  texto grava ao perder o foco; lista e caixa de marcar
  //  gravam na hora; sair do modal grava o que faltou. Projeto
  //  novo continua exigindo "Salvar" — não dá para criar um
  //  registro pela metade só porque o cursor passou por ali.
  // ---------------------------------------------------------
  const draftRef = useRefM(draft);
  const salvoRef = useRefM(null);
  const encerrado = useRefM(false);
  const [marca, setMarca] = useStateM(null);
  const [pulso, setPulso] = useStateM(0);

  useEffectM(() => { draftRef.current = draft; }, [draft]);
  useEffectM(() => { salvoRef.current = JSON.stringify(draftRef.current); }, []);

  const comitar = React.useCallback(() => {
    if (isNew || encerrado.current) return;
    const agora = JSON.stringify(draftRef.current);
    if (salvoRef.current === null || agora === salvoRef.current) return;
    salvoRef.current = agora;
    onSave(draftRef.current, { manter: true });
    setMarca(new Date());
  }, [isNew, onSave]);

  const comitarRef = useRefM(comitar);
  useEffectM(() => { comitarRef.current = comitar; });
  useEffectM(() => () => comitarRef.current(), []);
  useEffectM(() => { if (pulso) comitar(); }, [pulso]);

  const set = (k, v, imediato) => {
    setDraft(prev => ({ ...prev, [k]: v }));
    if (imediato) setPulso(n => n + 1);
  };

  const hora = marca && marca.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  return (
    <Modal
      title={isNew ? "Novo projeto" : "Editar projeto"}
      onClose={onClose}
      footer={
        <>
          {!isNew && (
            <BotaoSegurar onConfirm={() => { encerrado.current = true; onDelete?.(draft.id); }}
                          title="Segure para excluir o projeto. Não dá para desfazer.">
              <I.trash /> Segure para excluir
            </BotaoSegurar>
          )}
          <div style={{flex:1}} />
          {isNew ? (
            <>
              <button className="btn" onClick={onClose}>Cancelar</button>
              <button className="btn primary" onClick={() => onSave(draft)}><I.check /> Salvar</button>
            </>
          ) : (
            <>
              <span className="auto-marca" aria-live="polite">
                {hora ? <><I.check size={12} /> Salvo às {hora}</> : "Grava sozinho"}
              </span>
              <button className="btn primary" onClick={onClose}>Fechar</button>
            </>
          )}
        </>
      }>
      <div onBlur={comitar}>
      <div className="form-row">
        <span className="lbl">Nome do projeto</span>
        <input type="text" value={draft.name} onChange={(e) => set("name", e.target.value)} placeholder="Ex.: Implantação do novo painel de…" />
      </div>
      <div className="form-row">
        <span className="lbl">Descrição</span>
        <textarea value={draft.description} onChange={(e) => set("description", e.target.value)} placeholder="Objetivo, escopo, contexto…" />
      </div>
      <div className="form-grid-2">
        <div className="form-row">
          <span className="lbl">Área demandante</span>
          <select value={draft.area} onChange={(e) => set("area", e.target.value, true)}>
            <option value="">— selecione a área —</option>
            {!AREAS.includes(draft.area) && draft.area ? <option value={draft.area}>{draft.area}</option> : null}
            {AREAS.map(a => <option key={a}>{a}</option>)}
          </select>
        </div>
        <div className="form-row">
          <span className="lbl">Focal da área</span>
          <input type="text" value={draft.focal} onChange={(e) => set("focal", e.target.value)} />
        </div>
        <div className="form-row">
          <span className="lbl">Responsável de Projetos (GPN)</span>
          <input type="text" value={draft.projectLead} onChange={(e) => set("projectLead", e.target.value)} />
        </div>
        <div className="form-row">
          <span className="lbl">Responsável de Dados (GPN)</span>
          <input type="text" value={draft.dataLead} onChange={(e) => set("dataLead", e.target.value)} />
        </div>
        <div className="form-row">
          <span className="lbl">Status</span>
          <select value={draft.status} onChange={(e) => set("status", e.target.value, true)}>
            {STATUS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
        <div className="form-row">
          <span className="lbl">Classificação</span>
          <select value={draft.classification} onChange={(e) => set("classification", e.target.value, true)}>
            <option value="Projeto">Projeto</option>
            <option value="Painel">Painel</option>
          </select>
        </div>
        <div className="form-row">
          <span className="lbl">Data de Início</span>
          <input type="date" value={draft.startDate} onChange={(e) => set("startDate", e.target.value)} />
        </div>
        <div className="form-row">
          <span className="lbl">Data de Fim</span>
          <input type="date" value={draft.endDate} onChange={(e) => set("endDate", e.target.value)} />
        </div>
      </div>
      <div className="form-row">
        <span className="lbl">Áreas envolvidas</span>
        <input type="text" value={draft.involvedAreas} onChange={(e) => set("involvedAreas", e.target.value)} placeholder="Ex.: Contabilidade / Fiscal / Planejamento" />
      </div>

      <div className="form-grid-2">
        <div className="form-row">
          <span className="lbl">Prioridade</span>
          <select value={draft.priority} onChange={(e) => set("priority", e.target.value, true)}>
            {["Crítica", "Alta", "Média", "Baixa"].map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="form-row">
          <span className="lbl">Trimestre de entrega</span>
          <input type="text" value={draft.deliveryQuarter} onChange={(e) => set("deliveryQuarter", e.target.value)} placeholder="Ex.: 3TRI26" />
        </div>
      </div>

      <div className="form-row">
        <span className="lbl">Resultado esperado</span>
        <textarea value={draft.expectedResult} onChange={(e) => set("expectedResult", e.target.value)}
                  placeholder="O ganho concreto que a entrega deve produzir." />
      </div>
      <div className="form-row">
        <span className="lbl">O que fazer</span>
        <textarea value={draft.whatToDo} onChange={(e) => set("whatToDo", e.target.value)}
                  placeholder="O escopo em linguagem de negócio." />
      </div>
      <div className="form-row">
        <span className="lbl">Como fazer (descritivo técnico)</span>
        <textarea value={draft.howToDo} onChange={(e) => set("howToDo", e.target.value)}
                  placeholder="Caminho técnico: sistemas, tabelas, integrações, regras." />
      </div>

      <div className="form-grid-2">
        <div className="form-row">
          <span className="lbl">HCs envolvidos no processo</span>
          <input type="text" value={draft.headcount} onChange={(e) => set("headcount", e.target.value)}
                 placeholder="Ex.: 4" />
        </div>
        <div className="form-row">
          <span className="lbl">Tempo mensal despendido</span>
          <input type="text" value={draft.monthlyTime} onChange={(e) => set("monthlyTime", e.target.value)}
                 placeholder="Ex.: 40h/mês" />
        </div>
        <div className="form-row">
          <span className="lbl">Complexidade</span>
          <select value={draft.complexity} onChange={(e) => set("complexity", e.target.value, true)}>
            <option value="">— selecione —</option>
            {["Baixa", "Média", "Alta"].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-row">
          <span className="lbl">Tipo de solução</span>
          <input type="text" value={draft.solutionType} onChange={(e) => set("solutionType", e.target.value)}
                 placeholder="Ex.: Automação, Painel, Melhoria de processo" />
        </div>
        <div className="form-row">
          <span className="lbl">Ferramenta</span>
          <input type="text" value={draft.tool} onChange={(e) => set("tool", e.target.value)}
                 placeholder="Ex.: Protheus, Power BI, SQL" />
        </div>
        <div className="form-row">
          <span className="lbl">Dependência de TI</span>
          <input type="text" value={draft.itDependency} onChange={(e) => set("itDependency", e.target.value)}
                 placeholder="Ex.: Sim — time Protheus" />
        </div>
      </div>

      <div className="form-row">
        <label className="check-inline">
          <input type="checkbox" checked={!!draft.eficiencia} onChange={(e) => set("eficiencia", e.target.checked, true)} />
          <span>Matriculado no programa Eficiência</span>
        </label>
      </div>
      <div className="form-row">
        <span className="lbl">Avanço do projeto — {draft.progress}%</span>
        <input type="range" min="0" max="100" step="5" value={draft.progress}
               onChange={(e) => set("progress", parseInt(e.target.value, 10))}
               style={{width:"100%"}} />
      </div>
      </div>
    </Modal>
  );
}

// ---------------- Editor de atividade (criar/editar) ----------------
function ActivityEditor({ project, activity, onSave, onClose, onDelete }) {
  const isNew = !activity || !activity.id;
  const [draft, setDraft] = useStateM(() => ({
    id:       activity?.id || newId(),
    name:     activity?.name || "",
    owner:    activity?.owner || project.projectLead || "",
    start:    activity?.start || project.startDate || d(0),
    end:      activity?.end   || d(14),
    progress: activity?.progress ?? 0,
    status:   activity?.status || "nao-iniciado",
    type:     activity?.type || "task",       // "task" | "milestone"
    predecessors: activity?.predecessors || [],
    comments: activity?.comments || [],
    notes:    activity?.notes || "",
    inGut:    activity?.inGut || false,
    gut:      activity?.gut || { g: 1, u: 1, t: 1 },
  }));

  const set = (k, v) => setDraft(prev => ({ ...prev, [k]: v }));

  // Para milestones, força duração 0: end = start, progress 0 ou 100
  const isMs = draft.type === "milestone";

  return (
    <Modal
      title={isNew ? "Nova atividade" : `Editar: ${draft.name || "atividade"}`}
      onClose={onClose}
      footer={<>
        {!isNew && onDelete && (
          <BotaoSegurar onConfirm={() => onDelete(draft.id)}
                        title="Segure para excluir a atividade">
            <I.trash /> Segure para excluir
          </BotaoSegurar>
        )}
        <div style={{flex:1}} />
        <button className="btn" onClick={onClose}>Cancelar</button>
        <button className="btn primary" onClick={() => {
          const out = { ...draft };
          if (isMs) {
            out.end = out.start;
            out.progress = out.status === "concluido" ? 100 : 0;
          }
          onSave(out);
        }}><I.check /> Salvar</button>
      </>}>

      <div className="form-row">
        <span className="lbl">Tipo</span>
        <div style={{display:"flex", gap:8}}>
          <button className={"btn " + (draft.type === "task" ? "primary" : "")}
                  onClick={() => set("type", "task")}>
            <I.table size={13} /> Tarefa
          </button>
          <button className={"btn " + (draft.type === "milestone" ? "primary" : "")}
                  onClick={() => set("type", "milestone")}>
            ◆ Marco
          </button>
        </div>
        <div className="help">Marcos são pontos no tempo (entregas, gates, aprovações) e aparecem como losangos no Gantt.</div>
      </div>

      <div className="form-row">
        <span className="lbl">{isMs ? "Nome do marco" : "Nome da atividade"}</span>
        <input type="text" value={draft.name} onChange={(e) => set("name", e.target.value)}
               placeholder={isMs ? "Ex.: Aprovação do diretório" : "Ex.: Levantamento de requisitos"} />
      </div>

      <div className="form-row">
        <label className="gut-check">
          <input type="checkbox" checked={draft.inGut} onChange={(e) => set("inGut", e.target.checked)} />
          <span>Acrescentar à matriz de priorização GUT</span>
        </label>
        <div className="help">Quando marcado, este item aparece na Matriz GUT para ser pontuado (Gravidade × Urgência × Tendência).</div>
      </div>

      <div className="form-grid-2">
        <div className="form-row">
          <span className="lbl">Responsável</span>
          <input type="text" value={draft.owner} onChange={(e) => set("owner", e.target.value)} />
        </div>
        {!isMs && (
          <div className="form-row">
            <span className="lbl">Status</span>
            <select value={draft.status} onChange={(e) => set("status", e.target.value)}>
              {ACTIVITY_STATUS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
        )}
        <div className="form-row">
          <span className="lbl">{isMs ? "Data" : "Data de Início"}</span>
          <input type="date" value={draft.start} onChange={(e) => set("start", e.target.value)} />
        </div>
        {!isMs && (
          <div className="form-row">
            <span className="lbl">Data de Fim</span>
            <input type="date" value={draft.end} onChange={(e) => set("end", e.target.value)} />
          </div>
        )}
        {!isMs && (
          <div className="form-row" style={{gridColumn:"1 / -1"}}>
            <span className="lbl">% de Avanço — {draft.progress}%</span>
            <input type="range" min="0" max="100" step="5"
                   value={draft.progress}
                   onChange={(e) => set("progress", parseInt(e.target.value, 10))}
                   style={{width:"100%"}} />
          </div>
        )}
      </div>

      <div className="form-row">
        <span className="lbl">Predecessoras</span>
        {(() => {
          const others = (project.activities || [])
            .map((a, i) => ({ id: a.id, name: a.name, type: a.type, num: i + 1 }))
            .filter(a => a.id !== draft.id);
          if (others.length === 0) {
            return <div className="help">Nenhuma outra atividade neste projeto para vincular como predecessora.</div>;
          }
          return (
            <div className="pred-picker">
              {others.map(o => {
                const checked = draft.predecessors.includes(o.id);
                return (
                  <label key={o.id} className={"pred-opt" + (checked ? " on" : "")}>
                    <input type="checkbox" checked={checked}
                           onChange={(e) => set("predecessors",
                             e.target.checked
                               ? [...draft.predecessors, o.id]
                               : draft.predecessors.filter(id => id !== o.id))} />
                    <span className="pred-num">{o.num}</span>
                    <span className="pred-nm">{o.type === "milestone" ? "◆ " : ""}{o.name || "(sem nome)"}</span>
                  </label>
                );
              })}
            </div>
          );
        })()}
        <div className="help">Atividades que precisam terminar antes desta começar (relação Término → Início, como no MS Project). Aparecem como setas no Gantt.</div>
      </div>

      <div className="form-row">
        <span className="lbl">Notas / observações</span>
        <textarea value={draft.notes} onChange={(e) => set("notes", e.target.value)}
                  placeholder="Contexto, dependências, premissas…" />
      </div>
    </Modal>
  );
}

// ---------------- Importar planilha ----------------

// Detecta nome de coluna baseado em palavras-chave
const COLUMN_HINTS = {
  name:        ["projeto", "nome", "titulo", "título", "iniciativa"],
  description: ["descrição", "descricao", "objetivo", "escopo"],
  area:        ["área", "area", "departamento", "depto", "origem", "cliente"],
  focal:       ["focal", "ponto focal", "sponsor", "interlocutor"],
  dataLead:    ["dados", "resp. dados", "responsável dados", "responsavel dados", "analista"],
  projectLead: ["projetos", "resp. projetos", "responsável projetos", "responsavel projetos", "gerente", "líder", "lider", "pm"],
  startDate:   ["início", "inicio", "data início", "data inicio", "começo", "comeco", "start"],
  endDate:     ["fim", "término", "termino", "data fim", "encerramento", "end", "previsão", "previsao"],
  progress:    ["avanço", "avanco", "% avanço", "% avanco", "progresso", "% progresso", "%", "andamento"],
  status:      ["status", "situação", "situacao", "estado"],
};

const FIELD_LABELS = {
  name:        "Projeto",
  description: "Descrição",
  area:        "Área",
  focal:       "Focal",
  dataLead:    "Resp. Dados",
  projectLead: "Resp. Projetos",
  startDate:   "Data de Início",
  endDate:     "Data de Fim",
  progress:    "% de Avanço",
  status:      "Status",
};

// Importação de ATIVIDADES (cada linha = 1 atividade vinculada a um projeto)
const ACTIVITY_HINTS = {
  project:   ["projeto", "iniciativa", "nome do projeto", "epm"],
  name:      ["atividade", "tarefa", "etapa", "entrega", "marco", "task", "nome da atividade", "descrição", "descricao"],
  owner:     ["responsável", "responsavel", "owner", "dono", "executor", "resp"],
  startDate: ["início", "inicio", "data início", "data inicio", "start", "começo", "comeco"],
  endDate:   ["fim", "término", "termino", "data fim", "end", "previsão", "previsao", "entrega"],
  progress:  ["avanço", "avanco", "% avanço", "progresso", "% progresso", "%", "andamento"],
  status:    ["status", "situação", "situacao", "estado"],
};

const ACTIVITY_FIELD_LABELS = {
  project:   "Projeto (vincular a)",
  name:      "Atividade / Tarefa",
  owner:     "Responsável",
  startDate: "Data de Início",
  endDate:   "Data de Fim",
  progress:  "% de Avanço",
  status:    "Status",
};

const normalize = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const guessColumn = (headers, hints) => {
  const norm = headers.map(h => normalize(h));
  for (const hint of hints) {
    const n = normalize(hint);
    const idx = norm.findIndex(h => h.includes(n));
    if (idx >= 0) return headers[idx];
  }
  return "";
};

const parseExcelDate = (v) => {
  if (v == null || v === "") return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "number") {
    // Excel serial date
    const epoch = new Date(Date.UTC(1899, 11, 30));
    const dt = new Date(epoch.getTime() + v * 86400000);
    return dt.toISOString().slice(0, 10);
  }
  const s = String(v).trim();
  // dd/mm/yyyy or dd-mm-yyyy
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (m) {
    let [_, dd, mm, yy] = m;
    if (yy.length === 2) yy = "20" + yy;
    return `${yy}-${mm.padStart(2,"0")}-${dd.padStart(2,"0")}`;
  }
  // ISO
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dt = new Date(s);
  return Number.isNaN(dt.getTime()) ? "" : dt.toISOString().slice(0, 10);
};

const parseProgress = (v) => {
  if (v == null || v === "") return 0;
  if (typeof v === "number") return v <= 1 ? Math.round(v * 100) : Math.round(v);
  const s = String(v).replace("%", "").replace(",", ".").trim();
  const n = parseFloat(s);
  if (Number.isNaN(n)) return 0;
  return n <= 1 ? Math.round(n * 100) : Math.round(n);
};

const parseStatus = (v) => {
  const n = normalize(v);
  if (!n) return "backlog";
  if (n.includes("conclu") || n.includes("finaliz") || n.includes("entregu") || n.includes("done")) return "concluido";
  if (n.includes("descontinu") || n.includes("cancel") || n.includes("encerr") || n.includes("discontinu")) return "descontinuado";
  if (n.includes("desprioriz") || n.includes("deprioriz")) return "despriorizado";
  if (n.includes("pausa") || n.includes("parado") || n.includes("hold")) return "pausado";
  if (n.includes("atras") || n.includes("late")) return "atrasado";
  if (n.includes("assist") || n.includes("hypercare") || n.includes("sustenta") || n.includes("opera")) return "operacao-assistida";
  if (n.includes("homolog") || n.includes("hml") || n.includes("uat")) return "homologacao";
  if (n.includes("qa") || n.includes("quality") || n.includes("qualidade") || n.includes("teste")) return "qa";
  if (n.includes("desenvolv") || n.includes("dev") || n.includes("andam") || n.includes("execu") || n.includes("progress")) return "desenvolvimento";
  if (n.includes("mapea") || n.includes("discovery") || n.includes("levant") || n.includes("analis")) return "mapeamento";
  if (n.includes("backlog") || n.includes("nao") || n.includes("não") || n.includes("todo")) return "backlog";
  return "backlog";
};

const matchArea = (v) => {
  const n = normalize(v);
  if (!n) return AREAS[0];
  for (const a of AREAS) if (normalize(a).includes(n) || n.includes(normalize(a))) return a;
  // aceitos como aliases
  if (n.includes("sula") || n.includes("sul america")) return "SulAmérica";
  if (n.includes("oncolog")) return "Oncologia";
  if (n.includes("ghm") || n.includes("honor")) return "GHM";
  return v || AREAS[0];
};

function ImportModal({ projects = [], onClose, onImport, onImportActivities }) {
  const [step, setStep] = useStateM(1);
  const [mode, setMode] = useStateM("projetos");   // "projetos" | "atividades"
  const [rows, setRows] = useStateM([]);    // raw parsed rows (array of objects)
  const [headers, setHeaders] = useStateM([]);
  const [mapping, setMapping] = useStateM({});
  const [over, setOver] = useStateM(false);
  const [fileName, setFileName] = useStateM("");
  const inputRef = useRefM(null);

  const handleFile = async (file) => {
    setFileName(file.name);
    const ext = file.name.split(".").pop().toLowerCase();
    if (ext === "csv") {
      const text = await file.text();
      parseCSV(text);
    } else {
      const buf = await file.arrayBuffer();
      const wb = window.XLSX.read(buf, { type: "array", cellDates: true });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const json = window.XLSX.utils.sheet_to_json(ws, { defval: "", raw: true });
      ingest(json);
    }
  };

  const parseCSV = (text) => {
    // CSV simples — separa por vírgula OU ponto-e-vírgula
    const lines = text.split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 2) return;
    const delim = (lines[0].match(/;/g)?.length || 0) > (lines[0].match(/,/g)?.length || 0) ? ";" : ",";
    const split = (line) => {
      const out = []; let cur = ""; let q = false;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"') { q = !q; continue; }
        if (c === delim && !q) { out.push(cur); cur = ""; continue; }
        cur += c;
      }
      out.push(cur);
      return out.map(s => s.trim());
    };
    const hdr = split(lines[0]);
    const data = lines.slice(1).map(l => {
      const cells = split(l);
      const o = {};
      hdr.forEach((h, i) => o[h] = cells[i] ?? "");
      return o;
    });
    ingest(data);
  };

  const ingest = (data) => {
    if (!data.length) return;
    const hdr = Object.keys(data[0]);
    setRows(data);
    setHeaders(hdr);
    // Auto-mapping conforme o modo
    const hints = mode === "atividades" ? ACTIVITY_HINTS : COLUMN_HINTS;
    const map = {};
    for (const field of Object.keys(hints)) {
      map[field] = guessColumn(hdr, hints[field]);
    }
    setMapping(map);
    setStep(2);
  };

  const buildProjects = () => {
    return rows.map(r => {
      const get = (f) => mapping[f] ? r[mapping[f]] : "";
      const project = {
        id: newId(),
        name:         String(get("name") || "Projeto sem nome").trim(),
        description:  String(get("description") || "").trim(),
        area:         matchArea(get("area")),
        focal:        String(get("focal") || "").trim(),
        dataLead:     String(get("dataLead") || "").trim(),
        projectLead:  String(get("projectLead") || "").trim(),
        startDate:    parseExcelDate(get("startDate")) || d(0),
        endDate:      parseExcelDate(get("endDate"))   || d(60),
        activities:   [],
        documents:    [],
      };
      // Cria uma "atividade-base" para o projeto a partir de progresso/status, garantindo Gantt visível
      project.activities.push({
        id: newId(),
        name: "Execução geral",
        owner: project.projectLead || project.focal,
        start: project.startDate,
        end: project.endDate,
        progress: parseProgress(get("progress")),
        status: parseStatus(get("status")),
      });
      return project;
    }).filter(p => p.name && p.name !== "Projeto sem nome");
  };

  const preview = useMemoM(() => rows.slice(0, 5), [rows]);

  // Agrupa atividades por projeto correspondente (casamento por nome)
  const buildActivityGroups = () => {
    const get = (r, f) => mapping[f] ? r[mapping[f]] : "";
    const byKey = {};
    for (const r of rows) {
      const pname = String(get(r, "project") || "").trim();
      const aname = String(get(r, "name") || "").trim();
      if (!pname || !aname) continue;
      const np = normalize(pname);
      const proj = projects.find(p => normalize(p.name) === np)
                || projects.find(p => { const n = normalize(p.name); return n.includes(np) || np.includes(n); });
      const key = proj ? proj.id : "u:" + np;
      if (!byKey[key]) byKey[key] = { projectId: proj?.id || null, projectName: proj?.name || pname, activities: [] };
      let start = parseExcelDate(get(r, "startDate")) || d(0);
      let end   = parseExcelDate(get(r, "endDate"))   || d(14);
      if (end < start) end = start;
      byKey[key].activities.push({
        id: newId(),
        name: aname,
        owner: String(get(r, "owner") || "").trim(),
        start, end,
        progress: parseProgress(get(r, "progress")),
        status: parseStatus(get(r, "status")),
        type: "task",
      });
    }
    return Object.values(byKey);
  };

  const activityGroups = useMemoM(
    () => (mode === "atividades" && step === 2) ? buildActivityGroups() : [],
    [rows, mapping, mode, step]
  );
  const matchedGroups = activityGroups.filter(g => g.projectId);
  const unmatchedGroups = activityGroups.filter(g => !g.projectId);
  const matchedActsCount = matchedGroups.reduce((s, g) => s + g.activities.length, 0);

  return (
    <Modal
      title={mode === "atividades" ? "Importar atividades" : "Importar planilha de projetos"}
      onClose={onClose} wide
      footer={
        step === 1 ? (
          <>
            <div style={{flex:1}} />
            <button className="btn" onClick={onClose}>Cancelar</button>
          </>
        ) : (
          <>
            <button className="btn ghost" onClick={() => { setStep(1); setRows([]); setHeaders([]); setMapping({}); setFileName(""); }}>← Voltar</button>
            <div style={{flex:1}} />
            <button className="btn" onClick={onClose}>Cancelar</button>
            {mode === "atividades" ? (
              <button className="btn primary" disabled={matchedActsCount === 0}
                      onClick={() => { onImportActivities(matchedGroups); onClose(); }}>
                <I.check /> Importar {matchedActsCount} atividades em {matchedGroups.length} projetos
              </button>
            ) : (
              <button className="btn primary" onClick={() => { onImport(buildProjects()); onClose(); }}>
                <I.check /> Importar {rows.length} projetos
              </button>
            )}
          </>
        )
      }>
      {step === 1 && (
        <div className="import-step">
          <div className="form-row">
            <span className="lbl">O que deseja importar?</span>
            <div style={{display:"flex", gap:8}}>
              <button className={"btn " + (mode === "projetos" ? "primary" : "")}
                      onClick={() => setMode("projetos")}>Projetos</button>
              <button className={"btn " + (mode === "atividades" ? "primary" : "")}
                      onClick={() => setMode("atividades")}>Atividades</button>
            </div>
          </div>
          <div className="banner-info">
            <I.alert size={16} />
            {mode === "atividades" ? (
              <div>
                <strong>Cada linha = uma atividade.</strong> A planilha precisa de uma coluna com o
                <strong> nome do projeto</strong> (para vincular) e uma com o <strong>nome da atividade</strong>.
                Colunas de responsável, datas, % e status são opcionais. As atividades serão
                anexadas aos projetos existentes que casarem pelo nome.
              </div>
            ) : (
              <div>
                <strong>Cada linha = um projeto.</strong> Vamos detectar as colunas automaticamente
                (Projeto, Área, Focal, Datas, % Avanço, Status…) e você confirma o mapeamento antes de importar.
                Formatos aceitos: <code>.xlsx</code>, <code>.xls</code>, <code>.csv</code>.
              </div>
            )}
          </div>
          <div className={"import-drop " + (over ? "is-over" : "")}
               onClick={() => inputRef.current?.click()}
               onDragOver={(e) => { e.preventDefault(); setOver(true); }}
               onDragLeave={() => setOver(false)}
               onDrop={(e) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]); }}>
            <I.upload size={28} stroke={1.5} />
            <div style={{fontWeight:600, marginTop:8, fontSize:14}}>Arraste sua planilha aqui</div>
            <div style={{color:"var(--text-3)", fontSize:12.5, marginTop:4}}>ou <u>clique para selecionar</u></div>
          </div>
          <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" style={{display:"none"}}
                 onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }} />
          <div className="help">
            Dica: a primeira linha deve conter os títulos das colunas. Datas podem estar em formato brasileiro (dd/mm/aaaa)
            ou serial Excel. % de avanço aceita formato 0–100 ou 0–1.
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="import-step">
          <div className="banner-info">
            <I.check size={16} />
            <div>
              Detectamos <strong>{rows.length} linhas</strong> em <code>{fileName}</code>.
              Confira o mapeamento de colunas abaixo e ajuste se necessário.
            </div>
          </div>

          <div>
            <div style={{fontWeight:600, fontSize:13, marginBottom:10}}>Mapeamento de colunas</div>
            <div className="mapping-grid">
              {Object.keys(mode === "atividades" ? ACTIVITY_FIELD_LABELS : FIELD_LABELS).map(field => {
                const labels = mode === "atividades" ? ACTIVITY_FIELD_LABELS : FIELD_LABELS;
                return (
                  <React.Fragment key={field}>
                    <span className="lbl">{labels[field]}</span>
                    <select value={mapping[field] || ""}
                            onChange={(e) => setMapping({ ...mapping, [field]: e.target.value })}>
                      <option value="">— ignorar —</option>
                      {headers.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {mode === "atividades" && (
            <div className="banner-info" style={{background: unmatchedGroups.length ? "var(--warn-soft)" : "var(--ok-soft)"}}>
              <I.alert size={16} />
              <div>
                <strong>{matchedActsCount} atividades</strong> serão vinculadas a <strong>{matchedGroups.length} projeto(s)</strong>.
                {unmatchedGroups.length > 0 && (
                  <> Não encontramos {unmatchedGroups.length} projeto(s) e essas linhas serão ignoradas:{" "}
                  <em>{unmatchedGroups.slice(0,5).map(g => g.projectName).join(", ")}{unmatchedGroups.length > 5 ? "…" : ""}</em>.
                  Verifique se a coluna “Projeto” está mapeada e se os nomes batem com os do board.</>
                )}
              </div>
            </div>
          )}

          <div>
            <div style={{fontWeight:600, fontSize:13, marginBottom:10, marginTop:6}}>Pré-visualização (5 primeiras linhas)</div>
            <div className="import-preview">
              <table>
                <thead>
                  <tr>{headers.map(h => <th key={h}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {preview.map((r, i) => (
                    <tr key={i}>{headers.map(h => <td key={h}>{String(r[h] ?? "")}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

window.Modal = Modal;
window.ProjectEditor = ProjectEditor;
window.ActivityEditor = ActivityEditor;
window.ImportModal = ImportModal;

// ---------------- Selecionar projetos para o report ----------------
function ReportModal({ projects, currentId, onClose, onGenerate }) {
  // Áreas presentes (ordenadas), considerando projetos sem área
  const areaList = useMemoM(() => {
    const set = new Set();
    projects.forEach(p => set.add(p.area || "Sem área"));
    return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [projects]);

  const [areaFilter, setAreaFilter] = useStateM("");   // "" = todas as áreas
  const [nameQuery, setNameQuery] = useStateM("");     // busca por nome do projeto
  // começa sem nenhum projeto selecionado — o usuário faz a seleção
  const [selected, setSelected] = useStateM(() => new Set());
  const [busy, setBusy] = useStateM(false);

  const visible = useMemoM(() => {
    const q = nameQuery.trim().toLowerCase();
    const out = projects.filter(p =>
      (!areaFilter || (p.area || "Sem área") === areaFilter) &&
      (!q || (p.name || "").toLowerCase().includes(q)));
    return out.sort((a, b) =>
      (a.area || "Sem área").localeCompare(b.area || "Sem área", "pt-BR") ||
      (a.name || "").localeCompare(b.name || "", "pt-BR"));
  }, [projects, areaFilter, nameQuery]);

  // Agrupa os visíveis por área para exibir cabeçalhos + "selecionar área"
  const groups = useMemoM(() => {
    const map = new Map();
    visible.forEach(p => {
      const k = p.area || "Sem área";
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(p);
    });
    return [...map.entries()];
  }, [visible]);

  const toggle = (id) => setSelected(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });
  const setMany = (ids, on) => setSelected(prev => {
    const next = new Set(prev);
    ids.forEach(id => on ? next.add(id) : next.delete(id));
    return next;
  });

  const allVisibleIds = visible.map(p => p.id);
  const allOn = allVisibleIds.length > 0 && allVisibleIds.every(id => selected.has(id));
  const count = selected.size;

  const run = async () => {
    const list = projects.filter(p => selected.has(p.id));
    if (!list.length) return;
    setBusy(true);
    try {
      await onGenerate(list);
      onClose();
    } catch (err) {
      console.error(err);
      alert("Não foi possível gerar o report: " + (err?.message || err));
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Gerar report — selecionar projetos"
      onClose={onClose}
      footer={
        <div className="report-foot">
          <span className="report-count">
            {count === 0 ? "Nenhum projeto selecionado"
              : `${count} projeto${count > 1 ? "s" : ""} · ${count} slide${count > 1 ? "s" : ""}`}
          </span>
          <div className="report-foot-actions">
            <button className="btn" onClick={onClose}>Cancelar</button>
            <button className="btn primary" disabled={count === 0 || busy} onClick={run}>
              <I.slides size={14} /> {busy ? "Gerando…" : "Baixar report (.pptx)"}
            </button>
          </div>
        </div>
      }
    >
      <div className="report-toolbar">
        <div className="report-field">
          <span className="lbl">Área</span>
          <select className="chip-select" value={areaFilter} onChange={(e) => setAreaFilter(e.target.value)}>
            <option value="">Todas as áreas</option>
            {areaList.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div className="report-field report-search-field">
          <span className="lbl">Buscar projeto</span>
          <div className="search report-search">
            <I.search />
            <input placeholder="Buscar pelo nome do projeto…"
                   value={nameQuery}
                   onChange={(e) => setNameQuery(e.target.value)} />
            {nameQuery && (
              <button type="button" className="report-search-clear" title="Limpar busca"
                      onClick={() => setNameQuery("")}>×</button>
            )}
          </div>
        </div>
        <label className="report-allcheck">
          <input type="checkbox" checked={allOn}
                 onChange={(e) => setMany(allVisibleIds, e.target.checked)} />
          <span>Selecionar todos os visíveis ({allVisibleIds.length})</span>
        </label>
      </div>

      <div className="report-help">
        Cada projeto selecionado vira um slide no arquivo. Escolha uma área inteira,
        ou marque projetos específicos — pode misturar áreas diferentes.
      </div>

      <div className="report-list">
        {groups.map(([area, items]) => {
          const ids = items.map(p => p.id);
          const groupOn = ids.every(id => selected.has(id));
          const groupSome = !groupOn && ids.some(id => selected.has(id));
          return (
            <div className="report-group" key={area}>
              <label className="report-group-head">
                <input type="checkbox" checked={groupOn}
                       ref={el => { if (el) el.indeterminate = groupSome; }}
                       onChange={(e) => setMany(ids, e.target.checked)} />
                <span className="report-group-name">{area}</span>
                <span className="report-group-count">{items.length}</span>
              </label>
              {items.map(p => {
                const on = selected.has(p.id);
                const prog = computeOverallProgress(p);
                return (
                  <label key={p.id} className={"report-opt" + (on ? " on" : "")}>
                    <input type="checkbox" checked={on} onChange={() => toggle(p.id)} />
                    <span className="report-opt-name">{p.name || "(sem nome)"}</span>
                    <span className="report-opt-prog">{prog}%</span>
                  </label>
                );
              })}
            </div>
          );
        })}
        {visible.length === 0 && (
          <div className="empty-state">
            {nameQuery.trim() ? `Nenhum projeto encontrado para “${nameQuery.trim()}”.` : "Nenhum projeto nesta área."}
          </div>
        )}
      </div>
    </Modal>
  );
}

window.ReportModal = ReportModal;
