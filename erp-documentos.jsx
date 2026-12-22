// =============================================================
//  Documentos — repositório geral. Reúne os links já vinculados
//  a cada projeto e permite guardar documentos da área que não
//  pertencem a projeto nenhum (bloco "board-documentos").
// =============================================================

const { useState: useStateDO, useEffect: useEffectDO, useMemo: useMemoDO } = React;

const DO_DOC_KEY = "board-documentos";

const DO_SOURCE_LABEL = { sharepoint: "SharePoint", drive: "Google Drive", onedrive: "OneDrive", dropbox: "Dropbox", link: "Link" };
const DO_SOURCES = ["sharepoint", "drive", "onedrive", "dropbox", "link"];
const DO_CATEGORIAS = ["Ata de reunião", "Termo de aceite", "Documentação de processo", "Planilha de controle", "Apresentação", "Contrato", "Outro"];

function doDetectSource(u) {
  const s = (u || "").toLowerCase();
  if (s.includes("drive.google") || s.includes("docs.google") || s.includes("sheets.google") || s.includes("slides.google")) return "drive";
  if (s.includes("-my.sharepoint.com") || s.includes("onedrive") || s.includes("1drv.ms")) return "onedrive";
  if (s.includes("sharepoint.com") || s.includes("office.com")) return "sharepoint";
  if (s.includes("dropbox.com")) return "dropbox";
  return "link";
}
function doNiceUrl(u) {
  try { const o = new URL(u); return o.hostname.replace(/^www\./, "") + (o.pathname !== "/" ? o.pathname : ""); }
  catch { return u; }
}

// ---------- Modal ----------
function DocumentoModal({ projects, onSave, onClose }) {
  const [form, setForm] = useStateDO({
    name: "", url: "", source: "auto",
    categoria: DO_CATEGORIAS[0], projetoId: "", responsavel: "",
    addedAt: new Date().toISOString().slice(0, 10),
  });
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  const valido = /^https?:\/\/\S+/i.test(form.url.trim());

  const salvar = () => {
    const u = form.url.trim();
    let nome = form.name.trim();
    if (!nome) {
      try { const o = new URL(u); nome = decodeURIComponent(o.pathname.split("/").filter(Boolean).pop() || "") || o.hostname; }
      catch { nome = u; }
    }
    onSave({
      id: newId(), name: nome, url: u,
      source: form.source === "auto" ? doDetectSource(u) : form.source,
      categoria: form.categoria, responsavel: form.responsavel.trim(),
      addedAt: form.addedAt, projetoId: form.projetoId,
    });
  };

  return (
    <Modal title="Novo documento" onClose={onClose} wide
      footer={<>
        <div style={{flex:1}} />
        <button className="btn" onClick={onClose}>Cancelar</button>
        <button className="btn primary" disabled={!valido} onClick={salvar}><I.check /> Salvar</button>
      </>}>
      <div className="erp-form-grid">
        <div className="erp-form-row full">
          <label className="lbl" htmlFor="do-url">Link do documento</label>
          <input id="do-url" type="url" value={form.url} onChange={set("url")}
                 placeholder="https://… (SharePoint, Google Drive, OneDrive)" />
        </div>
        <div className="erp-form-row full">
          <label className="lbl" htmlFor="do-nome">Nome</label>
          <input id="do-nome" type="text" value={form.name} onChange={set("name")}
                 placeholder="Deixe em branco para usar o nome do arquivo" />
        </div>
        <div className="erp-form-row">
          <label className="lbl" htmlFor="do-cat">Categoria</label>
          <select id="do-cat" value={form.categoria} onChange={set("categoria")}>
            {DO_CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="erp-form-row">
          <label className="lbl" htmlFor="do-src">Origem</label>
          <select id="do-src" value={form.source} onChange={set("source")}>
            <option value="auto">Detectar automaticamente</option>
            {DO_SOURCES.map(s => <option key={s} value={s}>{DO_SOURCE_LABEL[s]}</option>)}
          </select>
        </div>
        <div className="erp-form-row">
          <label className="lbl" htmlFor="do-proj">Projeto</label>
          <select id="do-proj" value={form.projetoId} onChange={set("projetoId")}>
            <option value="">— documento da área, sem projeto —</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="erp-form-row">
          <label className="lbl" htmlFor="do-resp">Responsável</label>
          <input id="do-resp" type="text" value={form.responsavel} onChange={set("responsavel")} />
        </div>
      </div>
      <div className="erp-note" style={{marginTop:14}}>
        <I.alert size={16} />
        <div>
          Vinculando a um projeto, o documento passa a aparecer também dentro dele,
          no painel <strong>Documentos</strong> do portfólio.
        </div>
      </div>
    </Modal>
  );
}

// ---------- Página ----------
function DocumentosPage({ projects, selectedId, onSelect, onUpdateProject }) {
  const [doc, setDoc] = useStateDO({ documentos: [] });
  const [carregando, setCar] = useStateDO(true);
  const [novo, setNovo] = useStateDO(false);
  const [filtros, setFiltros] = useStateDO({ q: "", projetoId: "", source: "" });

  useEffectDO(() => {
    let vivo = true;
    (async () => {
      const d = await BoardStore.loadDoc(DO_DOC_KEY, { documentos: [] });
      if (!vivo) return;
      setDoc(d && d.documentos ? d : { documentos: [] });
      setCar(false);
    })();
    return () => { vivo = false; };
  }, []);

  useEffectDO(() => {
    if (carregando) return;
    return BoardStore.subscribeDoc(DO_DOC_KEY, async () => {
      const d = await BoardStore.loadDoc(DO_DOC_KEY, { documentos: [] });
      setDoc(d && d.documentos ? d : { documentos: [] });
    });
  }, [carregando]);

  const projById = useMemoDO(() => Object.fromEntries(projects.map(p => [p.id, p])), [projects]);

  // Junta os documentos que vivem dentro dos projetos com os da área.
  const todos = useMemoDO(() => {
    const dosProjetos = projects.flatMap(p =>
      (p.documents || []).map(d => ({ ...d, projetoId: p.id, origemLista: "projeto" }))
    );
    const daArea = (doc.documentos || []).map(d => ({ ...d, origemLista: "area" }));
    return [...daArea, ...dosProjetos].sort(
      (a, b) => String(b.addedAt || "").localeCompare(String(a.addedAt || ""))
    );
  }, [projects, doc]);

  const filtrados = useMemoDO(() => {
    const q = filtros.q.trim().toLowerCase();
    return todos.filter(d => {
      if (filtros.projetoId === "__area" && d.projetoId) return false;
      if (filtros.projetoId && filtros.projetoId !== "__area" && d.projetoId !== filtros.projetoId) return false;
      if (filtros.source && (d.source || "link") !== filtros.source) return false;
      if (q && !(`${d.name} ${d.url} ${d.categoria || ""} ${d.responsavel || ""}`).toLowerCase().includes(q)) return false;
      return true;
    });
  }, [todos, filtros]);

  const kpis = useMemoDO(() => ({
    total: todos.length,
    area: todos.filter(d => !d.projetoId).length,
    projetos: new Set(todos.filter(d => d.projetoId).map(d => d.projetoId)).size,
  }), [todos]);

  const salvarNovo = (d) => {
    if (d.projetoId) {
      // vai para dentro do projeto, no mesmo formato que o painel do portfólio usa
      const p = projById[d.projetoId];
      if (p) {
        const { projetoId, categoria, responsavel, ...docProjeto } = d;
        onUpdateProject({ ...p, documents: [...(p.documents || []), { ...docProjeto, categoria, responsavel }] });
      }
    } else {
      const next = { ...doc, documentos: [d, ...(doc.documentos || [])] };
      setDoc(next);
      BoardStore.saveDoc(DO_DOC_KEY, next).catch(e => console.error(e));
    }
    setNovo(false);
  };

  const removerDaArea = (id) => {
    const next = { ...doc, documentos: (doc.documentos || []).filter(d => d.id !== id) };
    setDoc(next);
    BoardStore.saveDoc(DO_DOC_KEY, next).catch(e => console.error(e));
  };

  const projetoAtual = projects.find(p => p.id === selectedId) || projects[0];

  if (carregando) return <div className="erp-empty">Carregando documentos…</div>;

  return (
    <>
      <div className="erp-kpis">
        <div className="erp-kpi">
          <div className="erp-kpi-label">Documentos</div>
          <div className="erp-kpi-value">{kpis.total}</div>
          <div className="erp-kpi-hint">links catalogados</div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">Da área</div>
          <div className="erp-kpi-value">{kpis.area}</div>
          <div className="erp-kpi-hint">sem vínculo com projeto</div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">Projetos com documento</div>
          <div className="erp-kpi-value">{kpis.projetos}</div>
          <div className="erp-kpi-hint">de {projects.length} no portfólio</div>
        </div>
      </div>

      <section className="erp-panel">
        <div className="erp-toolbar">
          <div className="erp-field">
            <I.search size={13} className="erp-field-ico" />
            <input type="text" value={filtros.q} aria-label="Buscar documento"
                   onChange={(e) => setFiltros(f => ({ ...f, q: e.target.value }))}
                   placeholder="Buscar por nome, categoria ou responsável…" />
          </div>
          <div className="erp-field">
            <select aria-label="Projeto" value={filtros.projetoId}
                    onChange={(e) => setFiltros(f => ({ ...f, projetoId: e.target.value }))}>
              <option value="">Todos os projetos</option>
              <option value="__area">Só documentos da área</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="erp-field">
            <select aria-label="Origem" value={filtros.source}
                    onChange={(e) => setFiltros(f => ({ ...f, source: e.target.value }))}>
              <option value="">Todas as origens</option>
              {DO_SOURCES.map(s => <option key={s} value={s}>{DO_SOURCE_LABEL[s]}</option>)}
            </select>
          </div>
          <div style={{flex:1}} />
          <button className="btn primary" onClick={() => setNovo(true)}>
            <I.plus size={13} /> Novo documento
          </button>
        </div>

        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Documento</th>
                <th>Categoria</th>
                <th>Projeto</th>
                <th>Origem</th>
                <th>Responsável</th>
                <th>Incluído</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtrados.map(d => (
                <tr key={d.id + (d.projetoId || "")}>
                  <td className="strong">
                    {d.url
                      ? <a href={d.url} target="_blank" rel="noopener noreferrer" title={d.url}
                           style={{color:"var(--accent)", textDecoration:"none"}}>
                          {d.name} <I.external size={11} />
                        </a>
                      : d.name}
                    <div style={{fontSize:11.5, color:"var(--text-3)", marginTop:2}}>{doNiceUrl(d.url || "")}</div>
                  </td>
                  <td>{d.categoria || "—"}</td>
                  <td>
                    {d.projetoId
                      ? (projById[d.projetoId]?.name || "—")
                      : <span className="erp-chip accent">Área</span>}
                  </td>
                  <td><span className="erp-chip neutral">{DO_SOURCE_LABEL[d.source || "link"]}</span></td>
                  <td>{d.responsavel || "—"}</td>
                  <td>{fmtDate(d.addedAt || d.uploadedAt) || "—"}</td>
                  <td style={{textAlign:"right"}}>
                    {d.origemLista === "area" && (
                      <BotaoSegurar className="btn" onConfirm={() => removerDaArea(d.id)}
                                    title="Segure para remover"
                                    ariaLabel={"Segure para remover " + d.name}>
                        <I.trash size={13} />
                      </BotaoSegurar>
                    )}
                  </td>
                </tr>
              ))}
              {!filtrados.length && (
                <tr><td colSpan={7} className="erp-empty">
                  Nenhum documento{todos.length ? " com esses filtros" : " catalogado ainda"}.
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Documentos do projeto — mesmo painel que ficava no portfólio */}
      <section className="erp-panel" style={{overflow:"visible"}}>
        <div className="erp-panel-head">
          <h2>Documentos do projeto</h2>
          <div className="erp-panel-head-actions">
            <ProjetoSeletor projects={projects} selectedId={projetoAtual?.id} onSelect={onSelect} />
          </div>
        </div>
      </section>

      {projetoAtual
        ? <Documents project={projetoAtual} onUpdate={onUpdateProject} />
        : <SemProjeto texto="Cadastre um projeto no portfólio para anexar documentos a ele." />}

      {novo && <DocumentoModal projects={projects} onSave={salvarNovo} onClose={() => setNovo(false)} />}
    </>
  );
}

window.DocumentosPage = DocumentosPage;
