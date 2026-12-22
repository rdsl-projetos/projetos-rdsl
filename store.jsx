// =============================================================
//  Camada de dados (Store) — Board de Projetos
//  -------------------------------------------------------------
//  Abstrai ONDE os dados ficam guardados, atrás de uma API única.
//  O app chama BoardStore.loadAll(), upsertProject()… e não sabe
//  qual banco está atrás.
//
//   • "local"     → localStorage do navegador (cada um vê o seu).
//   • "supabase"  → Postgres na nuvem, com sincronização em tempo
//                   real por websocket.
//   • "oracle"    → banco Oracle da companhia, alcançado por uma
//                   camada REST (ORDS ou API própria). O navegador
//                   NÃO fala o protocolo nativo do Oracle, então
//                   essa camada é obrigatória. Sem websocket:
//                   a atualização é por consulta periódica.
//
//  Trocar de banco é trocar o adaptador — o resto do app não muda.
// =============================================================

const BoardStore = (() => {
  const LS_PROJECTS = "board-de-projetos:v4";          // dados em modo local
  const LS_CONFIG   = "board-de-projetos:db-config";   // configuração da conexão
  const LS_IDENTITY = "board-de-projetos:identity";    // nome de quem está usando
  const TABLE       = "board_projects";                // tabela de projetos
  const SHARED_TABLE = "board_shared";                 // blocos compartilhados

  let mode      = "local";   // "local" | "supabase" | "oracle"
  let client    = null;      // instância do supabase-js
  let cache     = [];        // espelho em memória da lista de projetos
  let channel   = null;      // canal de realtime (Supabase)
  let enquete   = null;      // timer de consulta periódica (Oracle)
  const listeners = new Set();

  // Janela de "silêncio" após uma gravação nossa, para o eco do
  // realtime não sobrescrever o que está sendo digitado agora.
  let suppressUntil = 0;
  function markLocalWrite() { suppressUntil = Date.now() + 2500; }

  // ---------- Config ----------
  // Formato: { tipo, url, anonKey, baseUrl, authTipo, authValor, pollSegundos }
  // Configurações antigas (só url + anonKey) são lidas como Supabase.
  function getConfig() {
    try {
      const raw = localStorage.getItem(LS_CONFIG);
      if (!raw) return null;
      const cfg = JSON.parse(raw);
      if (!cfg) return null;
      if (!cfg.tipo) cfg.tipo = "supabase";
      return cfg;
    } catch (e) {}
    return null;
  }
  function setConfig(cfg) { localStorage.setItem(LS_CONFIG, JSON.stringify(cfg)); }
  function clearConfig()  { localStorage.removeItem(LS_CONFIG); }

  // ---------- Identidade ----------
  function getIdentity() {
    try { return localStorage.getItem(LS_IDENTITY) || ""; } catch (e) { return ""; }
  }
  function setIdentity(name) {
    if (name) localStorage.setItem(LS_IDENTITY, name);
    else localStorage.removeItem(LS_IDENTITY);
  }

  // =============================================================
  //  Adaptador Oracle — conversa com a camada REST
  // =============================================================
  function oracleBase(cfg) {
    return String(cfg.baseUrl || "").replace(/\/+$/, "");
  }
  function oracleHeaders(cfg) {
    const h = { "Content-Type": "application/json", "Accept": "application/json" };
    const valor = (cfg.authValor || "").trim();
    if (!valor) return h;
    if (cfg.authTipo === "basic")  h["Authorization"] = "Basic " + valor;
    if (cfg.authTipo === "bearer") h["Authorization"] = "Bearer " + valor;
    if (cfg.authTipo === "header") h["x-api-key"] = valor;
    return h;
  }
  async function oracleFetch(cfg, caminho, opcoes) {
    const resp = await fetch(oracleBase(cfg) + caminho, {
      ...opcoes,
      headers: oracleHeaders(cfg),
    });
    if (!resp.ok) {
      let detalhe = "";
      try { detalhe = (await resp.text()).slice(0, 200); } catch (e) {}
      throw new Error(`HTTP ${resp.status} em ${caminho}${detalhe ? " — " + detalhe : ""}`);
    }
    if (resp.status === 204) return null;
    const texto = await resp.text();
    if (!texto) return null;
    return JSON.parse(texto);
  }
  // A camada REST pode devolver a lista crua ou embrulhada em {items:[…]},
  // que é o formato padrão do Oracle REST Data Services.
  function oracleLista(resposta) {
    if (Array.isArray(resposta)) return resposta;
    if (resposta && Array.isArray(resposta.items)) return resposta.items;
    return [];
  }
  // Cada linha pode vir como {id, data} ou com o projeto direto.
  function oracleLinha(linha) {
    if (!linha) return null;
    if (linha.data && typeof linha.data === "object") return { ...linha.data, id: linha.id || linha.data.id };
    if (typeof linha.data === "string") {
      try { const d = JSON.parse(linha.data); return { ...d, id: linha.id || d.id }; } catch (e) { return null; }
    }
    return linha.id ? linha : null;
  }

  // ---------- Inicialização ----------
  async function init() {
    const cfg = getConfig();
    if (!cfg) { mode = "local"; return { mode, ok: true }; }

    if (cfg.tipo === "oracle") {
      if (!cfg.baseUrl) { mode = "local"; return { mode, ok: false, error: "Endereço da API Oracle não informado." }; }
      try {
        await oracleFetch(cfg, "/projects?limit=1", { method: "GET" });
        mode = "oracle";
        return { mode, ok: true };
      } catch (err) {
        mode = "local";
        return { mode, ok: false, error: humanizeError(err) };
      }
    }

    if (cfg.url && cfg.anonKey && window.supabase) {
      try {
        client = window.supabase.createClient(cfg.url, cfg.anonKey, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
        });
        const { error } = await client.from(TABLE).select("id").limit(1);
        if (error) throw error;
        mode = "supabase";
        return { mode, ok: true };
      } catch (err) {
        mode = "local"; client = null;
        return { mode, ok: false, error: humanizeError(err) };
      }
    }

    mode = "local";
    return { mode, ok: true };
  }

  // ---------- Leitura ----------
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
    if (mode === "oracle") {
      const cfg = getConfig();
      const bruto = await oracleFetch(cfg, "/projects", { method: "GET" });
      cache = oracleLista(bruto).map(oracleLinha).filter(Boolean);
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

  function persistLocal() {
    try { localStorage.setItem(LS_PROJECTS, JSON.stringify(cache)); }
    catch (e) { console.warn("Falha ao salvar localStorage", e); }
  }

  function rowFor(project, index) {
    return { id: project.id, data: project, sort: index, updated_at: new Date().toISOString() };
  }

  // ---------- Gravar/atualizar ----------
  async function upsertProject(project) {
    markLocalWrite();
    const idx = cache.findIndex(p => p.id === project.id);
    if (idx >= 0) cache[idx] = project;
    else cache = [project, ...cache];
    const index = cache.findIndex(p => p.id === project.id);

    if (mode === "supabase" && client) {
      const { error } = await client.from(TABLE).upsert(rowFor(project, index));
      if (error) throw error;
    } else if (mode === "oracle") {
      await oracleFetch(getConfig(), "/projects/" + encodeURIComponent(project.id), {
        method: "PUT", body: JSON.stringify(rowFor(project, index)),
      });
    } else {
      persistLocal();
    }
    return project;
  }

  // ---------- Apagar ----------
  async function deleteProject(id) {
    markLocalWrite();
    cache = cache.filter(p => p.id !== id);
    if (mode === "supabase" && client) {
      const { error } = await client.from(TABLE).delete().eq("id", id);
      if (error) throw error;
    } else if (mode === "oracle") {
      await oracleFetch(getConfig(), "/projects/" + encodeURIComponent(id), { method: "DELETE" });
    } else {
      persistLocal();
    }
  }

  // ---------- Gravar vários ----------
  async function bulkUpsert(projects) {
    markLocalWrite();
    const incomingIds = new Set(projects.map(p => p.id));
    cache = [...projects, ...cache.filter(p => !incomingIds.has(p.id))];
    const rows = cache.map((p, i) => rowFor(p, i));
    if (mode === "supabase" && client) {
      const { error } = await client.from(TABLE).upsert(rows);
      if (error) throw error;
    } else if (mode === "oracle") {
      await oracleFetch(getConfig(), "/projects/bulk", { method: "POST", body: JSON.stringify(rows) });
    } else {
      persistLocal();
    }
    return cache.slice();
  }

  async function replaceAll(projects) {
    markLocalWrite();
    cache = projects.slice();
    const rows = cache.map((p, i) => rowFor(p, i));
    if (mode === "supabase" && client) {
      const { error } = await client.from(TABLE).upsert(rows);
      if (error) throw error;
    } else if (mode === "oracle") {
      await oracleFetch(getConfig(), "/projects/bulk", { method: "POST", body: JSON.stringify(rows) });
    } else {
      persistLocal();
    }
    return cache.slice();
  }

  function getLocalProjects() {
    try {
      const raw = localStorage.getItem(LS_PROJECTS);
      if (raw) { const p = JSON.parse(raw); if (Array.isArray(p)) return p; }
    } catch (e) {}
    return [];
  }
  function clearLocalProjects() {
    try { localStorage.removeItem(LS_PROJECTS); } catch (e) {}
  }

  // ---------- Sincronização ----------
  // Supabase avisa por websocket. Oracle não tem esse canal pela
  // camada REST, então consultamos de tempos em tempos.
  function subscribe(cb) {
    listeners.add(cb);
    if (mode === "supabase" && client && !channel) {
      channel = client
        .channel("board-projects-changes")
        .on("postgres_changes", { event: "*", schema: "public", table: TABLE }, () => {
          if (Date.now() < suppressUntil) return;
          listeners.forEach(fn => fn());
        })
        .subscribe();
    } else if (mode === "oracle" && !enquete) {
      const cfg = getConfig();
      const seg = Math.max(15, Number(cfg?.pollSegundos) || 60);
      enquete = setInterval(() => {
        if (Date.now() < suppressUntil) return;
        listeners.forEach(fn => fn());
      }, seg * 1000);
    } else if (mode === "local") {
      window.addEventListener("storage", onStorage);
    }
    return () => {
      listeners.delete(cb);
      if (mode === "local") window.removeEventListener("storage", onStorage);
      if (mode === "oracle" && enquete && !listeners.size) { clearInterval(enquete); enquete = null; }
    };
  }
  function onStorage(e) {
    if (e.key === LS_PROJECTS) listeners.forEach(fn => fn());
  }

  // =============================================================
  //  Blocos compartilhados (duplas, chamados, documentos…)
  // =============================================================
  let sharedChannel = null;
  const sharedListeners = new Map();
  let sharedSuppressUntil = 0;
  function markSharedWrite() { sharedSuppressUntil = Date.now() + 2500; }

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
      }
    } else if (mode === "oracle") {
      try {
        const bruto = await oracleFetch(getConfig(), "/shared/" + encodeURIComponent(key), { method: "GET" });
        const linha = Array.isArray(bruto) ? bruto[0] : (bruto && bruto.items ? bruto.items[0] : bruto);
        if (linha && linha.data !== undefined && linha.data !== null) {
          return typeof linha.data === "string" ? JSON.parse(linha.data) : linha.data;
        }
        return fallback === undefined ? null : fallback;
      } catch (err) {
        console.warn("loadDoc: usando cópia local (" + key + ")", err.message || err);
      }
    }
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return fallback === undefined ? null : fallback;
  }

  async function saveDoc(key, value) {
    markSharedWrite();
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
    if (mode === "supabase" && client) {
      const { error } = await client.from(SHARED_TABLE).upsert({
        key, data: value, updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    } else if (mode === "oracle") {
      await oracleFetch(getConfig(), "/shared/" + encodeURIComponent(key), {
        method: "PUT",
        body: JSON.stringify({ key, data: value, updated_at: new Date().toISOString() }),
      });
    }
    return value;
  }

  function subscribeDoc(key, cb) {
    if (!sharedListeners.has(key)) sharedListeners.set(key, new Set());
    sharedListeners.get(key).add(cb);

    if (mode === "supabase" && client && !sharedChannel) {
      sharedChannel = client
        .channel("board-shared-changes")
        .on("postgres_changes", { event: "*", schema: "public", table: SHARED_TABLE }, (payload) => {
          if (Date.now() < sharedSuppressUntil) return;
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

  // ---------- Testar sem ativar ----------
  async function testarConexao(cfg) {
    if (!cfg) return { ok: false, error: "Configuração vazia." };

    if (cfg.tipo === "oracle") {
      if (!cfg.baseUrl) return { ok: false, error: "Informe o endereço da API." };
      try {
        const bruto = await oracleFetch(cfg, "/projects?limit=1", { method: "GET" });
        const linhas = oracleLista(bruto);
        return { ok: true, detalhe: `Respondeu com ${linhas.length} registro(s) na amostra.` };
      } catch (err) {
        return { ok: false, error: humanizeError(err) };
      }
    }

    if (!window.supabase) return { ok: false, error: "SDK do Supabase não carregou. Verifique sua conexão." };
    try {
      const c = window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: false } });
      const { error } = await c.from(TABLE).select("id").limit(1);
      if (error) throw error;
      return { ok: true };
    } catch (err) {
      return { ok: false, error: humanizeError(err) };
    }
  }

  // Compatibilidade com a chamada antiga testConnection(url, anonKey)
  async function testConnection(url, anonKey) {
    return testarConexao({ tipo: "supabase", url, anonKey });
  }

  function humanizeError(err) {
    const msg = (err && (err.message || err.error_description || err.hint)) || String(err);
    if (/relation .* does not exist|could not find the table|schema cache/i.test(msg))
      return `A tabela "${TABLE}" ainda não existe. Rode o SQL de configuração no banco.`;
    if (/HTTP 401|HTTP 403/i.test(msg))
      return "A API recusou a credencial (401/403). Confira o usuário, a senha ou a chave.";
    if (/HTTP 404/i.test(msg))
      return "O endereço respondeu 404. Confira o caminho base da API.";
    if (/HTTP 5\d\d/i.test(msg))
      return "A API respondeu com erro interno. " + msg;
    if (/Invalid API key|JWT|apikey/i.test(msg))
      return "Chave inválida. Confira em Project Settings → API.";
    if (/Failed to fetch|NetworkError|fetch/i.test(msg))
      return "Não foi possível alcançar o endereço. Pode ser o endereço errado, a rede da empresa bloqueando, ou CORS não liberado para este site.";
    return msg;
  }

  return {
    get mode() { return mode; },
    get isConnected() { return mode === "supabase" || mode === "oracle"; },
    TABLE, SHARED_TABLE,
    init, loadAll,
    upsertProject, deleteProject, bulkUpsert, replaceAll,
    loadDoc, saveDoc, subscribeDoc,
    getConfig, setConfig, clearConfig,
    getIdentity, setIdentity,
    getLocalProjects, clearLocalProjects,
    subscribe, testConnection, testarConexao,
  };
})();

window.BoardStore = BoardStore;
