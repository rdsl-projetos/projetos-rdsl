// =============================================================
//  Camada de dados (Store) — Board de Projetos
//  -------------------------------------------------------------
//  Abstrai ONDE os dados ficam guardados, atrás de uma API única.
//
//   • Modo "local"     → localStorage do navegador (cada um vê o seu).
//   • Modo "supabase"  → Postgres na nuvem, compartilhado pela equipe,
//                        com sincronização em tempo real.
//
//  O app não sabe (nem precisa saber) qual modo está ativo: ele só
//  chama BoardStore.loadAll(), upsertProject(), deleteProject(), etc.
//  Trocar de banco é trocar este arquivo — nada mais.
// =============================================================

const BoardStore = (() => {
  const LS_PROJECTS = "board-de-projetos:v4";          // dados em modo local
  const LS_CONFIG   = "board-de-projetos:db-config";   // url + chave do Supabase
  const LS_IDENTITY = "board-de-projetos:identity";    // nome de quem está usando
  const TABLE       = "board_projects";                // tabela no Supabase

  let mode      = "local";   // "local" | "supabase"
  let client    = null;      // instância do supabase-js
  let cache     = [];        // espelho em memória da lista de projetos
  let channel   = null;      // canal de realtime
  const listeners = new Set();

  // Janela de "silêncio" após uma gravação nossa. O Supabase reenvia via
  // realtime um eco das nossas próprias alterações; se deixarmos esse eco
  // disparar um refresh(), a lista é recarregada do banco e sobrescreve o
  // que o usuário está digitando AGORA (a versão recém-lida pode estar
  // atrasada em relação às últimas teclas). Enquanto estivermos dentro da
  // janela, ignoramos os eventos de realtime — já temos o dado localmente.
  let suppressUntil = 0;
  function markLocalWrite() { suppressUntil = Date.now() + 2500; }

  // ---------- Config (URL + chave do Supabase) ----------
  function getConfig() {
    try {
      const raw = localStorage.getItem(LS_CONFIG);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return null;
  }
  function setConfig(cfg) {
    localStorage.setItem(LS_CONFIG, JSON.stringify(cfg));
  }
  function clearConfig() {
    localStorage.removeItem(LS_CONFIG);
  }

  // ---------- Identidade (quem está editando) ----------
  function getIdentity() {
    try { return localStorage.getItem(LS_IDENTITY) || ""; } catch (e) { return ""; }
  }
  function setIdentity(name) {
    if (name) localStorage.setItem(LS_IDENTITY, name);
    else localStorage.removeItem(LS_IDENTITY);
  }

  // ---------- Inicialização ----------
  // Conecta ao Supabase se houver config válida; senão fica em modo local.
  async function init() {
    const cfg = getConfig();
    if (cfg && cfg.url && cfg.anonKey && window.supabase) {
      try {
        client = window.supabase.createClient(cfg.url, cfg.anonKey, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
        });
        // Sanity-check: tenta um SELECT leve. Se a tabela não existir, cai pro erro.
        const { error } = await client.from(TABLE).select("id").limit(1);
        if (error) throw error;
        mode = "supabase";
        return { mode, ok: true };
      } catch (err) {
        mode = "local";
        client = null;
        return { mode, ok: false, error: humanizeError(err) };
      }
    }
    mode = "local";
    return { mode, ok: true };
  }

  // ---------- Leitura de todos os projetos ----------
  async function loadAll() {
    if (mode === "supabase" && client) {
      const { data, error } = await client
        .from(TABLE)
        .select("id, data, sort, updated_at")
        .order("sort", { ascending: true, nullsFirst: false })
        .order("updated_at", { ascending: false });
      if (error) throw error;
      cache = (data || []).map(row => ({ ...row.data, id: row.id }));
      return cache;
    }
    // modo local
    try {
      const raw = localStorage.getItem(LS_PROJECTS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) { cache = parsed; return cache; }
      }
    } catch (e) { console.warn("Falha ao ler localStorage", e); }
    cache = (window.SAMPLE_PROJECTS || []).slice();
    return cache;
  }

  // ---------- Persistência em modo local ----------
  function persistLocal() {
    try { localStorage.setItem(LS_PROJECTS, JSON.stringify(cache)); }
    catch (e) { console.warn("Falha ao salvar localStorage", e); }
  }

  function rowFor(project, index) {
    return {
      id: project.id,
      data: project,
      sort: index,
      updated_at: new Date().toISOString(),
    };
  }

  // ---------- Gravar/atualizar um projeto ----------
  async function upsertProject(project) {
    markLocalWrite();
    const idx = cache.findIndex(p => p.id === project.id);
    if (idx >= 0) cache[idx] = project;
    else cache = [project, ...cache];

    if (mode === "supabase" && client) {
      const index = cache.findIndex(p => p.id === project.id);
      const { error } = await client.from(TABLE).upsert(rowFor(project, index));
      if (error) throw error;
    } else {
      persistLocal();
    }
    return project;
  }

  // ---------- Apagar um projeto ----------
  async function deleteProject(id) {
    markLocalWrite();
    cache = cache.filter(p => p.id !== id);
    if (mode === "supabase" && client) {
      const { error } = await client.from(TABLE).delete().eq("id", id);
      if (error) throw error;
    } else {
      persistLocal();
    }
  }

  // ---------- Gravar vários de uma vez (importação) ----------
  async function bulkUpsert(projects) {
    markLocalWrite();
    // novos vão para o topo, preservando a ordem recebida
    const incomingIds = new Set(projects.map(p => p.id));
    cache = [...projects, ...cache.filter(p => !incomingIds.has(p.id))];
    if (mode === "supabase" && client) {
      const rows = cache.map((p, i) => rowFor(p, i));
      const { error } = await client.from(TABLE).upsert(rows);
      if (error) throw error;
    } else {
      persistLocal();
    }
    return cache.slice();
  }

  // ---------- Substituir tudo (usado ao migrar local → nuvem) ----------
  async function replaceAll(projects) {
    markLocalWrite();
    cache = projects.slice();
    if (mode === "supabase" && client) {
      const rows = cache.map((p, i) => rowFor(p, i));
      const { error } = await client.from(TABLE).upsert(rows);
      if (error) throw error;
    } else {
      persistLocal();
    }
    return cache.slice();
  }

  function getLocalProjects() {
    try {
      const raw = localStorage.getItem(LS_PROJECTS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  }

  // Remove qualquer cópia local de projetos do navegador (modo 100% online).
  function clearLocalProjects() {
    try { localStorage.removeItem(LS_PROJECTS); } catch (e) {}
  }

  // ---------- Sincronização em tempo real ----------
  // cb() é chamado quando OUTRA pessoa altera algo. O app então re-busca tudo.
  function subscribe(cb) {
    listeners.add(cb);
    if (mode === "supabase" && client && !channel) {
      channel = client
        .channel("board-projects-changes")
        .on("postgres_changes", { event: "*", schema: "public", table: TABLE }, () => {
          if (Date.now() < suppressUntil) return;   // ignora o eco das próprias gravações
          listeners.forEach(fn => fn());
        })
        .subscribe();
    } else if (mode === "local") {
      // Sincroniza entre abas do mesmo navegador
      window.addEventListener("storage", onStorage);
    }
    return () => {
      listeners.delete(cb);
      if (mode === "local") window.removeEventListener("storage", onStorage);
    };
  }
  function onStorage(e) {
    if (e.key === LS_PROJECTS) listeners.forEach(fn => fn());
  }

  // =============================================================
  //  Documentos compartilhados (Metas/OKRs, Lembretes…)
  //  -------------------------------------------------------------
  //  Nem tudo é "projeto". Coisas como as Metas do time ou a lista de
  //  Lembretes são blocos de dados soltos. Em vez de uma tabela por
  //  funcionalidade, guardamos todos numa única tabela key/value
  //  (board_shared): cada bloco é UMA linha, identificada por uma chave.
  //  Nada disso fica associado a um projeto.
  // =============================================================
  const SHARED_TABLE = "board_shared";
  let sharedChannel = null;
  const sharedListeners = new Map();   // key -> Set(cb)
  let sharedSuppressUntil = 0;
  function markSharedWrite() { sharedSuppressUntil = Date.now() + 2500; }

  // Lê um bloco pela chave. Se não existir (ou a tabela ainda não foi
  // criada), cai no localStorage e por fim no fallback informado.
  async function loadDoc(key, fallback) {
    if (mode === "supabase" && client) {
      try {
        const { data, error } = await client
          .from(SHARED_TABLE).select("data").eq("key", key).maybeSingle();
        if (error) throw error;
        if (data && data.data !== undefined && data.data !== null) return data.data;
        return fallback === undefined ? null : fallback;
      } catch (err) {
        console.warn("loadDoc: usando cópia local (" + key + ")", err.message || err);
        // continua para a leitura local abaixo
      }
    }
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return fallback === undefined ? null : fallback;
  }

  // Grava um bloco pela chave. No modo nuvem, faz upsert em board_shared;
  // sempre mantém também uma cópia local como cache/backup offline.
  async function saveDoc(key, value) {
    markSharedWrite();
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
    if (mode === "supabase" && client) {
      const { error } = await client.from(SHARED_TABLE).upsert({
        key, data: value, updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    }
    return value;
  }

  // Avisa quando OUTRA pessoa altera o mesmo bloco. Ignora o eco das
  // próprias gravações (mesma lógica dos projetos) para não apagar o que
  // se está digitando agora.
  function subscribeDoc(key, cb) {
    if (!sharedListeners.has(key)) sharedListeners.set(key, new Set());
    sharedListeners.get(key).add(cb);

    if (mode === "supabase" && client && !sharedChannel) {
      sharedChannel = client
        .channel("board-shared-changes")
        .on("postgres_changes", { event: "*", schema: "public", table: SHARED_TABLE }, (payload) => {
          if (Date.now() < sharedSuppressUntil) return;   // ignora eco próprio
          const k = (payload.new && payload.new.key) || (payload.old && payload.old.key);
          const set = k && sharedListeners.get(k);
          if (set) set.forEach(fn => fn());
        })
        .subscribe();
    } else if (mode === "local") {
      window.addEventListener("storage", onSharedStorage);
    }
    return () => {
      const set = sharedListeners.get(key);
      if (set) set.delete(cb);
      if (mode === "local") window.removeEventListener("storage", onSharedStorage);
    };
  }
  function onSharedStorage(e) {
    if (e.key && sharedListeners.has(e.key)) sharedListeners.get(e.key).forEach(fn => fn());
  }

  // ---------- Testar credenciais sem ativar ----------
  async function testConnection(url, anonKey) {
    if (!window.supabase) return { ok: false, error: "SDK do Supabase não carregou. Verifique sua conexão." };
    try {
      const c = window.supabase.createClient(url, anonKey, { auth: { persistSession: false } });
      const { error } = await c.from(TABLE).select("id").limit(1);
      if (error) throw error;
      return { ok: true };
    } catch (err) {
      return { ok: false, error: humanizeError(err) };
    }
  }

  function humanizeError(err) {
    const msg = (err && (err.message || err.error_description || err.hint)) || String(err);
    if (/relation .* does not exist|could not find the table|schema cache/i.test(msg))
      return `A tabela "${TABLE}" ainda não existe. Rode o SQL de configuração no Supabase.`;
    if (/Invalid API key|JWT|apikey/i.test(msg))
      return "Chave (anon key) inválida. Confira em Project Settings → API.";
    if (/Failed to fetch|NetworkError|fetch/i.test(msg))
      return "Não foi possível alcançar a URL. Confira o endereço do projeto Supabase.";
    return msg;
  }

  return {
    get mode() { return mode; },
    get isConnected() { return mode === "supabase"; },
    TABLE,
    init, loadAll,
    upsertProject, deleteProject, bulkUpsert, replaceAll,
    loadDoc, saveDoc, subscribeDoc,
    getConfig, setConfig, clearConfig,
    getIdentity, setIdentity,
    getLocalProjects, clearLocalProjects,
    subscribe, testConnection,
  };
})();

window.BoardStore = BoardStore;
