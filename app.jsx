// =============================================================
//  App principal — ERP do GPN
//  Shell com sidebar de módulos + roteamento por hash.
// =============================================================

const { useState: useStateA, useEffect: useEffectA, useMemo: useMemoA, useCallback: useCallbackA } = React;

// Trava de acesso: por padrão o sistema só aparece para quem tem a URL e
// a anon key do banco da equipe. Enquanto o login por usuário não existir,
// é esta tela que protege os dados.
// O arquivo dev-local.js, que existe só no ambiente de prototipagem e não
// vai para o GitHub, desliga a trava definindo window.DEV_SEM_TRAVA.
const GATE_BANCO = !window.DEV_SEM_TRAVA;

// -------------------------------------------------------------
//  Módulos do sistema — a ordem aqui é a ordem da sidebar.
//  "grupo" só serve para separar visualmente no menu.
// -------------------------------------------------------------
const MODULOS = [
  { id: "dashboard",   grupo: "Dashboard",     label: "Visão geral",           icon: "target",
    titulo: "Visão geral",
    sub: "O que o portfólio está dizendo: situação, avanço, prazos e carga.",
    ajuda: {
      oque: "Leitura do board inteiro em uma tela: quantos projetos estão em curso, como estão distribuídos por situação, quanto cada área avançou, o que vence em cada trimestre e quanto do mês cada pessoa já tem comprometido.",
      serve: "Começar a semana sabendo onde olhar, e levar para a reunião um retrato que não depende de ninguém montar planilha antes.",
      dica: "O quadro \"Onde olhar primeiro\" cruza avanço baixo com prazo curto. É a lista que costuma virar a pauta.",
    } },
  { id: "portfolio",   grupo: "Gestão",        label: "Portfólio de projetos", icon: "table",
    titulo: "Portfólio de projetos",
    sub: "Todos os projetos da área, com responsáveis, avanço e situação geral." },
  { id: "alocacao",    grupo: "Gestão",        label: "Alocação de pessoal",   icon: "users",
    titulo: "Alocação de pessoal",
    sub: "O que cada pessoa está tocando no dia, por time, e o cronograma de atividades dos projetos." },
  { id: "gut",         grupo: "Ferramentas de Gestão", label: "Matriz GUT",      icon: "target",
    titulo: "Matriz GUT",
    sub: "Priorização por Gravidade, Urgência e Tendência, com ranking consolidado do portfólio.",
    ajuda: {
      oque: "Método de priorização que dá nota de 1 a 5 para três perguntas sobre cada demanda: o quanto dói hoje (Gravidade), o quanto corre (Urgência) e o quanto piora se ficar parada (Tendência). A nota final é o produto das três, de 1 a 125.",
      serve: "Comparar pedidos que chegam de áreas diferentes sem decidir por quem reclamou mais alto. A fila passa a ter um critério que dá para mostrar numa reunião.",
      dica: "Pontue junto com quem pediu. A discussão sobre a nota costuma render mais que a nota em si.",
    } },
  { id: "viabilidade", grupo: "Ferramentas de Gestão", label: "Calculadora de projetos", icon: "calc",
    titulo: "Calculadora de projetos",
    sub: "Calculadora de retorno: ganho estimado, custo da iniciativa e tempo de retorno.",
    ajuda: {
      oque: "Coloca lado a lado o ganho que a iniciativa promete e o custo de executá-la, e mostra em quanto tempo ela se paga.",
      serve: "Sustentar a fila de projetos com número em vez de impressão, e descartar cedo a iniciativa que custa mais do que resolve.",
      dica: "Ganho também é hora de trabalho devolvida, multa evitada ou retrabalho que deixa de existir — desde que você consiga explicar a conta de onde saiu.",
    } },
  { id: "chamados",    grupo: "Operação",      label: "Chamados",              icon: "ticket",
    titulo: "Chamados com a TI",
    sub: "Solicitações abertas junto à TI da Rede D'Or — Protheus e HIS — a partir dos projetos." },
  { id: "documentos",  grupo: "Operação",      label: "Documentos",            icon: "folder",
    titulo: "Documentos",
    sub: "Repositório geral: documentos da área e os vinculados a cada projeto." },
  { id: "banco",       grupo: "Administração", label: "Banco de dados",       icon: "database",
    titulo: "Banco de dados",
    sub: "Onde os dados ficam guardados: Supabase ou Oracle." },
  { id: "admin",       grupo: "Administração", label: "Usuários e acessos",    icon: "shield",
    titulo: "Usuários e acessos",
    sub: "Cadastro de pessoas que usam o sistema, perfis e permissão por módulo." },
];
const MODULO_BY_ID = Object.fromEntries(MODULOS.map(m => [m.id, m]));
const MODULO_PADRAO = "portfolio";

// Compatibilidade com os links antigos (#calculadora) e normalização do hash.
function hashParaModulo(h) {
  const limpo = (h || "").replace("#", "").trim();
  if (!limpo) return MODULO_PADRAO;
  if (limpo === "calculadora" || limpo === "calc") return "viabilidade";
  return MODULO_BY_ID[limpo] ? limpo : MODULO_PADRAO;
}

// Áreas antigas que mudaram apenas de nome. O que não estiver aqui e
// não for área oficial é esvaziado, para reclassificação manual.
const AREA_RENOMEADA = {
  "Fiscal":     "Fiscal e Tributário",
  "GPN":        "Gestão de Processos de Negócio",
  "Oncologia":  "Contabilidade Oncologia",
  "Financeiro": "Financeiro e Tesouraria",
};
const AREAS_OFICIAIS = new Set(window.AREAS || []);

// Helper para registrar histórico — autor vem da identidade configurada
function withHistory(project, entry) {
  const h = project.history || [];
  const author = (window.BoardStore && BoardStore.getIdentity()) || "Você";
  return {
    ...project,
    history: [
      { id: newId(), at: new Date().toISOString(), author, ...entry },
      ...h,
    ].slice(0, 200),
  };
}

function TopbarBrand() {
  const logo = (window.__resources && window.__resources.rededorLogoBranco) || "assets/rede-dor-logo-branco.png";
  return (
    <div className="topbar-brand">
      <img className="brand-logo" src={logo} alt="Rede D'Or São Luiz" />
      <span className="brand-title">Gestão de Processos de Negócio</span>
    </div>
  );
}

// -------------------------------------------------------------
//  Sidebar
// -------------------------------------------------------------
function ErpSidebar({ atual, onNavigate }) {
  let grupoAnterior = null;
  return (
    <nav className="erp-side" aria-label="Módulos do sistema">
      <div className="erp-side-inner">
      {MODULOS.map(m => {
        const Ico = I[m.icon] || I.table;
        const cabecalho = m.grupo !== grupoAnterior ? m.grupo : null;
        grupoAnterior = m.grupo;
        const ativo = atual === m.id;
        return (
          <React.Fragment key={m.id}>
            {cabecalho && <div className="erp-side-label">{cabecalho}</div>}
            <button type="button"
                    className={"erp-nav-item" + (ativo ? " active" : "")}
                    aria-current={ativo ? "page" : undefined}
                    onClick={() => onNavigate(m.id)}>
              <Ico size={16} className="erp-nav-ico" aria-hidden="true" />
              {m.label}
            </button>
          </React.Fragment>
        );
      })}
      </div>
    </nav>
  );
}

// -------------------------------------------------------------
//  App
// -------------------------------------------------------------
function App() {
  const [projects, setProjects] = useStateA([]);
  const [loading, setLoading]   = useStateA(true);
  const [selectedId, setSelectedId] = useStateA(null);
  const [novaAtividade, setNovaAtividade] = useStateA(false);
  const [filters, setFilters]   = useStateA({ q: "", classification: "", area: [], eficiencia: "", status: [] });

  // Conexão com banco
  const [connected, setConnected] = useStateA(false);
  const [banner, setBanner]       = useStateA(null);
  const [areasRev, setAreasRev]   = useStateA(0);   // muda quando as áreas são salvas


  // Modais
  const [editingProject, setEditingProject] = useStateA(null);
  const [editingActivity, setEditingActivity] = useStateA(null);   // { activity?, defaultType? }
  const [importing, setImporting] = useStateA(false);
  const [reportOpen, setReportOpen] = useStateA(false);

  // Módulo atual — sincronizado com o hash da URL (mesmo link)
  const [modulo, setModulo] = useStateA(() => hashParaModulo(location.hash));
  useEffectA(() => {
    const onHash = () => setModulo(hashParaModulo(location.hash));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const navegar = (id) => {
    location.hash = id === MODULO_PADRAO ? "" : id;
    setModulo(id);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  // Drawer
  const [drawer, setDrawer] = useStateA(null);  // { kind: "project-comments"|"project-history"|"activity-comments", activityId? }

  // -------- Carregamento + sincronização --------
  const refresh = useCallbackA(async () => {
    const data = await BoardStore.loadAll();
    // Mapa de status LEGADO de atividade → novo esquema (4 opções).
    const ACT_STATUS_MAP = {
      backlog: "nao-iniciado", mapeamento: "nao-iniciado",
      desenvolvimento: "em-andamento", qa: "em-andamento",
      homologacao: "em-homologacao", "operacao-assistida": "em-homologacao",
      concluido: "concluido",
      atrasado: "em-andamento", pausado: "em-andamento",
      despriorizado: "nao-iniciado", descontinuado: "nao-iniciado",
    };
    const NEW_ACT = new Set(["nao-iniciado", "em-andamento", "em-homologacao", "concluido"]);
    // Migração: projetos presos à extinta área "Eficiência" viram matriculados
    // no programa e ganham uma área editável (Sem área) para você reclassificar.
    // + migra o status das atividades para o novo esquema de 4 opções.
    const migrated = [];
    const norm = data.map(p => {
      let changed = false;
      let acts = p.activities || [];
      if (acts.some(a => a.type !== "milestone" && !NEW_ACT.has(a.status))) {
        acts = acts.map(a => (a.type !== "milestone" && !NEW_ACT.has(a.status))
          ? { ...a, status: ACT_STATUS_MAP[a.status] || "nao-iniciado" }
          : a);
        changed = true;
      }
      let fixed = changed ? { ...p, activities: acts } : p;
      if (fixed.area === "Eficiência") {
        fixed = { ...fixed, area: "", eficiencia: true };
        changed = true;
      }
      // Áreas antigas → lista oficial. As que mudaram só de nome são
      // convertidas direto; as que não têm equivalente único ficam em
      // branco, para serem reclassificadas à mão.
      if (fixed.area && !AREAS_OFICIAIS.has(fixed.area)) {
        fixed = { ...fixed, area: AREA_RENOMEADA[fixed.area] || "" };
        changed = true;
      }
      if (changed) migrated.push(fixed);
      return fixed;
    });
    setProjects(norm);
    setSelectedId(prev => (prev && norm.some(p => p.id === prev)) ? prev : norm[0]?.id);
    migrated.forEach(p => BoardStore.upsertProject(p).catch(err => console.error(err)));
  }, []);

  useEffectA(() => {
    let alive = true;
    (async () => {
      const res = await BoardStore.init();
      if (!alive) return;
      setConnected(BoardStore.isConnected);
      if (res && res.ok === false && res.error) {
        setBanner("Não foi possível conectar ao banco: " + res.error + " — usando modo local por enquanto.");
      }
      // Lista de áreas e duplas salva pelo usuário, se existir.
      try {
        const doc = await BoardStore.loadDoc("board-areas", null);
        if (doc && Array.isArray(doc.areas) && doc.areas.length) aplicarAreas(doc.areas);
      } catch (e) { console.warn("Áreas salvas não puderam ser lidas", e); }
      try { await refresh(); }
      catch (e) { console.error(e); setBanner("Erro ao carregar dados: " + (e.message || e)); }
      setLoading(false);
    })();
    return () => { alive = false; };
  }, []);

  // Re-busca quando outra pessoa (ou outra aba) altera algo
  useEffectA(() => {
    if (loading) return;
    const unsub = BoardStore.subscribe(() => { refresh(); });
    return unsub;
  }, [loading]);

  const selected = useMemoA(
    () => projects.find(p => p.id === selectedId) || projects[0],
    [projects, selectedId]
  );

  // -------- Persistência (passa pela camada de dados) --------
  const persistUpsert = (project) => {
    BoardStore.upsertProject(project).catch(err => {
      console.error(err);
      setBanner("Falha ao salvar no banco: " + (err.message || err));
    });
  };
  const persistDelete = (id) => {
    BoardStore.deleteProject(id).catch(err => {
      console.error(err);
      setBanner("Falha ao excluir no banco: " + (err.message || err));
    });
  };

  // -------- Project CRUD --------
  const updateProject = (next, historyEntry) => {
    const final = historyEntry ? withHistory(next, historyEntry) : next;
    setProjects(ps => ps.map(p => p.id === final.id ? final : p));
    persistUpsert(final);
  };
  const addProject = (next) => {
    const created = withHistory(next, { kind: "create", text: `Projeto "${next.name}" criado` });
    setProjects(ps => [created, ...ps]);
    setSelectedId(created.id);
    persistUpsert(created);
  };
  const deleteProject = (id) => {
    setProjects(ps => ps.filter(p => p.id !== id));
    persistDelete(id);
    setEditingProject(null);
    setTimeout(() => {
      setSelectedId(projects.find(p => p.id !== id)?.id);
    }, 0);
  };
  const handleSaveProject = (draft, opts) => {
    const existing = projects.find(p => p.id === draft.id);
    if (existing) {
      // Detecta alterações relevantes
      const changes = [];
      if (existing.name !== draft.name) changes.push(`nome alterado para "${draft.name}"`);
      if (existing.area !== draft.area) changes.push(`área alterada para "${draft.area}"`);
      if (!!existing.eficiencia !== !!draft.eficiencia) changes.push(draft.eficiencia ? "matriculado no programa Eficiência" : "removido do programa Eficiência");
      if (existing.focal !== draft.focal) changes.push(`focal alterado para "${draft.focal}"`);
      if (existing.projectLead !== draft.projectLead) changes.push(`resp. projetos: "${draft.projectLead}"`);
      if (existing.dataLead !== draft.dataLead) changes.push(`resp. dados: "${draft.dataLead}"`);
      if (existing.startDate !== draft.startDate) changes.push(`início: ${fmtDate(draft.startDate)}`);
      if (existing.endDate !== draft.endDate) changes.push(`fim: ${fmtDate(draft.endDate)}`);
      if (existing.status !== draft.status) changes.push(`status: ${STATUS_BY_ID[draft.status]?.label || draft.status}`);
      if ((existing.progress ?? 0) !== (draft.progress ?? 0)) changes.push(`avanço: ${draft.progress ?? 0}%`);
      if (existing.classification !== draft.classification) changes.push(`classificação: ${draft.classification}`);
      const entry = changes.length ? { kind: "edit", text: changes.join(" · ") } : null;
      updateProject(draft, entry);
    } else {
      addProject(draft);
    }
    if (!(opts && opts.manter)) setEditingProject(null);
  };

  // -------- Activity CRUD --------
  const handleSaveActivity = (bruta) => {
    if (!selected) return;
    const acts = selected.activities || [];
    const exists = acts.find(a => a.id === bruta.id);
    const activity = carimbarAtividade(exists, bruta);
    let updated, entry;
    if (exists) {
      updated = { ...selected, activities: acts.map(a => a.id === activity.id ? activity : a) };
      entry = { kind: "edit", text: `Atividade "${activity.name}" atualizada` };
    } else {
      updated = { ...selected, activities: [...acts, activity] };
      entry = { kind: "create", text: `${activity.type === "milestone" ? "Marco" : "Atividade"} "${activity.name}" criado` };
    }
    updateProject(updated, entry);
    setEditingActivity(null);
  };

  // Cadastro avulso: a atividade pode ir para qualquer projeto,
  // não só para o que está aberto no painel.
  const salvarAtividadeEm = (projetoId, bruta) => {
    const alvo = projects.find(p => p.id === projetoId);
    if (!alvo) return;
    const acts = alvo.activities || [];
    const anterior = acts.find(a => a.id === bruta.id);
    const existe = !!anterior;
    const activity = carimbarAtividade(anterior, bruta);
    const updated = existe
      ? { ...alvo, activities: acts.map(a => a.id === activity.id ? activity : a) }
      : { ...alvo, activities: [...acts, activity] };
    updateProject(updated, {
      kind: existe ? "edit" : "create",
      text: existe
        ? `Atividade "${activity.name}" atualizada`
        : `${activity.type === "milestone" ? "Marco" : "Atividade"} "${activity.name}" criado`,
    });
  };

  const handleDeleteActivity = (id) => {
    if (!selected) return;
    const target = (selected.activities || []).find(a => a.id === id);
    const updated = {
      ...selected,
      activities: (selected.activities || []).filter(a => a.id !== id),
    };
    updateProject(updated, target ? { kind: "delete", text: `Atividade "${target.name}" removida` } : null);
    setEditingActivity(null);
  };

  // -------- Imports / Exports --------
  const handleImport = (newProjects) => {
    if (!newProjects.length) return;
    setProjects(ps => [...newProjects, ...ps]);
    setSelectedId(newProjects[0].id);
    BoardStore.bulkUpsert(newProjects).catch(err => {
      console.error(err);
      setBanner("Falha ao salvar a importação no banco: " + (err.message || err));
    });
  };
  const handleImportActivities = (groups) => {
    if (!groups || !groups.length) return;
    const changed = [];
    const next = projects.map(p => {
      const g = groups.find(gr => gr.projectId === p.id);
      if (!g) return p;
      const merged = { ...p, activities: [...(p.activities || []), ...g.activities] };
      const withH = withHistory(merged, { kind: "create", text: `${g.activities.length} atividade(s) importada(s) via planilha` });
      changed.push(withH);
      return withH;
    });
    setProjects(next);
    changed.forEach(persistUpsert);
    const first = groups.find(g => g.projectId);
    if (first) setSelectedId(first.projectId);
  };
  const handleExportXLSX = () => exportToXLSX(projects);
  const handleExportPDF = () => exportOnePageReport(selected);
  const handleGenerateReport = () => setReportOpen(true);

  // -------- Topbar (comum a todas as telas) --------
  const identidade = (window.BoardStore && BoardStore.getIdentity()) || "";
  const iniciais = identidade ? initials(identidade) : "?";

  const topbar = (
    <header className="erp-top">
      <TopbarBrand />
      <div className="erp-top-spacer" />
      <ConnBadge connected={connected} onClick={() => navegar("banco")} />
      <button className="erp-user" onClick={() => navegar("banco")}
              title="Identificação e conexão com o banco">
        <span className="erp-user-avatar" aria-hidden="true">{iniciais}</span>
        {identidade || "Identificar-se"}
      </button>
    </header>
  );

  // -------- Render --------
  if (loading) {
    return (
      <div className="erp">
        {topbar}
        <div className="boot">
          <div className="boot-spinner" />
          <div>Carregando o sistema…</div>
        </div>
      </div>
    );
  }

  // Com GATE_BANCO ligado, o sistema fica oculto até conectar ao banco.
  if (GATE_BANCO && !connected) {
    return (
      <div className="erp">
        {topbar}
        {banner && (
          <div className="app-banner">
            <I.alert size={15} />
            <span>{banner}</span>
            <button onClick={() => setBanner(null)}><I.close size={14} /></button>
          </div>
        )}
        <div className="erp-content">
          <div className="erp-page-head">
            <div><h1>Conecte-se ao banco da equipe</h1></div>
          </div>
          <main className="workspace" style={{maxWidth:900}}>
            <ConexaoPage />
          </main>
        </div>
      </div>
    );
  }

  const mod = MODULO_BY_ID[modulo] || MODULO_BY_ID[MODULO_PADRAO];

  // Botões de ação do cabeçalho — hoje só o portfólio tem.
  const acoesDoModulo = modulo === "portfolio" ? (
    <>
      <button className="btn" onClick={handleGenerateReport} disabled={projects.length === 0}
              title="Selecionar projetos e gerar Resumo Executivo (.pptx)">
        <I.slides size={13} /> Gerar report
      </button>
      <button className="btn" onClick={handleExportXLSX}
              title="Baixar planilha com todos os projetos, atividades e documentos">
        <I.download size={13} /> Exportar planilha
      </button>
      <button className="btn" onClick={() => setImporting(true)}>
        <I.upload size={13} /> Importar planilha
      </button>
      <button className="btn primary" onClick={() => setEditingProject({})}>
        <I.plus size={13} /> Novo projeto
      </button>
    </>
  ) : modulo === "alocacao" ? (
    <button className="btn primary" onClick={() => setNovaAtividade(true)}
            disabled={!projects.length}
            title="Cadastrar uma atividade em qualquer projeto">
      <I.plus size={13} /> Nova atividade
    </button>
  ) : null;

  return (
    <div className="erp">
      {topbar}

      <div className="erp-body">
        <ErpSidebar atual={modulo} onNavigate={navegar} />

        <div className="erp-content">
          <div className="erp-page-head">
            <div className="erp-page-titulo">
              <h1>{mod.titulo}</h1>
              {mod.ajuda && <AjudaBolha titulo={mod.titulo} {...mod.ajuda} />}
            </div>
            {acoesDoModulo && <div className="erp-page-head-actions">{acoesDoModulo}</div>}
          </div>

          {banner && (
            <div className="app-banner">
              <I.alert size={15} />
              <span>{banner}</span>
              <button onClick={() => setBanner(null)}><I.close size={14} /></button>
            </div>
          )}

          <main className="workspace" key={"areas-" + areasRev}>
            {modulo === "viabilidade" && <CalculadoraPage />}

            {modulo === "alocacao" && (
              <AlocacaoPage
                key={"aloc-" + areasRev}
                projects={projects}
                onAreasChange={() => setAreasRev(r => r + 1)}
                onNovaAtividade={() => setNovaAtividade(true)}
                onEditActivity={(activity) => {
                  setSelectedId(activity.projetoId || selected?.id);
                  setEditingActivity({ activity });
                }}
              />
            )}

            {modulo === "gut" && (
              <MatrizGutPage
                projects={projects}
                selectedId={selected?.id}
                onSelect={setSelectedId}
                onUpdateProject={updateProject}
              />
            )}

            {modulo === "chamados" && (
              <ChamadosPage
                projects={projects}
                selectedId={selected?.id}
                onSelect={setSelectedId}
                onUpdateProject={updateProject}
              />
            )}

            {modulo === "documentos" && (
              <DocumentosPage
                projects={projects}
                selectedId={selected?.id}
                onSelect={setSelectedId}
                onUpdateProject={updateProject}
              />
            )}

            {modulo === "banco" && <ConexaoPage noGate />}

            {modulo === "admin" && <AdminPage />}

            {modulo === "dashboard" && (
              <DashboardPage
                projects={projects}
                onAbrirProjeto={(p) => { setSelectedId(p.id); navegar("portfolio"); }}
              />
            )}

            {modulo === "portfolio" && (
              <>
                <PortfolioGrid
                  projects={projects}
                  selectedId={selected?.id}
                  onSelect={setSelectedId}
                  onOpen={(p) => { setSelectedId(p.id); setEditingProject(p); }}
                  onProgresso={(p, v) => updateProject({ ...p, progress: v },
                    { kind: "edit", text: `avanço: ${v}%` })}
                  filters={filters}
                  setFilters={setFilters}
                />

                {selected && (
                  <div className="panel" style={{padding: 0}}>
                    <DetailHeader
                      project={selected}
                      onEdit={() => setEditingProject(selected)}
                      onUpdate={updateProject}
                      onOpenDrawer={(tab) => setDrawer({ kind: tab === "history" ? "project-history" : "project-comments" })}
                      onExportPDF={handleExportPDF}
                    />
                  </div>
                )}

                {!selected && (
                  <div className="panel" style={{padding:"40px", textAlign:"center", color:"var(--text-3)"}}>
                    Nenhum projeto ainda. Clique em <strong>Novo projeto</strong> ou <strong>Importar planilha</strong> para começar.
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* ----- Modais ----- */}
      {editingProject && (
        <ProjectEditor
          project={editingProject}
          onSave={handleSaveProject}
          onClose={() => setEditingProject(null)}
          onDelete={deleteProject}
        />
      )}

      {novaAtividade && (
        <AtividadeCadastro
          projects={projects}
          projetoIdInicial={selected?.id}
          onSalvar={salvarAtividadeEm}
          onClose={() => setNovaAtividade(false)}
        />
      )}

      {editingActivity && selected && (
        <ActivityEditor
          project={selected}
          activity={editingActivity.activity}
          onSave={handleSaveActivity}
          onClose={() => setEditingActivity(null)}
          onDelete={handleDeleteActivity}
        />
      )}

      {importing && (
        <ImportModal
          projects={projects}
          onClose={() => setImporting(false)}
          onImport={handleImport}
          onImportActivities={handleImportActivities}
        />
      )}

      {reportOpen && (
        <ReportModal
          projects={projects}
          currentId={selected?.id}
          onClose={() => setReportOpen(false)}
          onGenerate={generateProjectReport}
        />
      )}

      {/* ----- Drawer ----- */}
      {drawer && selected && (drawer.kind === "project-comments" || drawer.kind === "project-history") && (
        <ProjectDrawer
          project={selected}
          initialTab={drawer.kind === "project-history" ? "history" : "comments"}
          onClose={() => setDrawer(null)}
          onUpdate={updateProject}
        />
      )}
      {drawer && drawer.kind === "activity-comments" && selected && (() => {
        const act = (selected.activities || []).find(a => a.id === drawer.activityId);
        if (!act) return null;
        return (
          <ActivityCommentsDrawer
            project={selected}
            activity={act}
            onClose={() => setDrawer(null)}
            onUpdate={updateProject}
          />
        );
      })()}
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
