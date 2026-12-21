// =============================================================
//  Conexão com banco de dados — badge de status + modal
// =============================================================

const { useState: useStateDB, useEffect: useEffectDB, useRef: useRefDB } = React;

// SQL pronto para colar no editor SQL do Supabase
const SETUP_SQL = `-- 1) Tabela que guarda os projetos (cada linha = 1 projeto)
create table if not exists public.board_projects (
  id          text primary key,
  data        jsonb not null,
  sort        int,
  updated_at  timestamptz default now()
);

-- 2) Liga a sincronização em tempo real
alter publication supabase_realtime add table public.board_projects;

-- 3) Permissões: board interno, acesso de leitura/escrita pela chave anon
alter table public.board_projects enable row level security;
create policy "board_acesso_total"
  on public.board_projects
  for all
  to anon, authenticated
  using (true) with check (true);

-- 4) Tabela de dados compartilhados que NÃO são projetos
--    (Metas/OKRs, Lembretes…). Cada bloco = 1 linha, sem vínculo com projeto.
create table if not exists public.board_shared (
  key         text primary key,
  data        jsonb not null,
  updated_at  timestamptz default now()
);
alter publication supabase_realtime add table public.board_shared;
alter table public.board_shared enable row level security;
create policy "board_shared_acesso_total"
  on public.board_shared
  for all
  to anon, authenticated
  using (true) with check (true);`;

// ---------- Badge de status no topbar ----------
function ConnBadge({ connected, onClick }) {
  return (
    <button className={"conn-badge" + (connected ? " on" : "")} onClick={onClick}
            title={connected ? "Conectado ao banco compartilhado — clique para gerenciar" : "Modo local (só você vê) — clique para conectar a equipe"}>
      <span className="conn-dot" />
      {connected ? "Banco conectado" : "Modo local"}
    </button>
  );
}

// ---------- Modal de conexão ----------
function DbModal({ onClose, onConnect, onDisconnect }) {
  const cfg = BoardStore.getConfig();
  const connected = BoardStore.isConnected;
  const [name, setName]   = useStateDB(BoardStore.getIdentity());
  const [url, setUrl]     = useStateDB(cfg?.url || "");
  const [key, setKey]     = useStateDB(cfg?.anonKey || "");
  const [testing, setTesting] = useStateDB(false);
  const [result, setResult]   = useStateDB(null);   // { ok, error }
  const [copied, setCopied]   = useStateDB(false);
  const [busy, setBusy]       = useStateDB(false);
  const [showSetup, setShowSetup] = useStateDB(false);   // instruções de configuração recolhidas

  const saveName = (v) => { setName(v); BoardStore.setIdentity(v.trim()); };

  const copySql = async () => {
    try { await navigator.clipboard.writeText(SETUP_SQL); setCopied(true); setTimeout(() => setCopied(false), 1800); }
    catch (e) { /* fallback: seleciona */ }
  };

  const runTest = async () => {
    setTesting(true); setResult(null);
    const r = await BoardStore.testConnection(url.trim(), key.trim());
    setResult(r); setTesting(false);
    return r;
  };

  const handleConnect = async () => {
    setBusy(true);
    let r = result;
    if (!r || !r.ok) r = await runTest();
    if (!r.ok) { setBusy(false); return; }

    await onConnect({ url: url.trim(), anonKey: key.trim() });
    setBusy(false);
    onClose();
  };

  const handleDisconnect = async () => {
    if (!confirm("Desconectar do banco compartilhado? A página voltará ao modo local (somente este navegador).")) return;
    setBusy(true);
    await onDisconnect();
    setBusy(false);
    onClose();
  };

  return (
    <Modal title="Banco de dados da equipe" onClose={onClose} wide
      footer={<>
        <div style={{flex:1}} />
        <button className="btn" onClick={onClose}>Fechar</button>
        {connected
          ? <button className="btn danger" disabled={busy} onClick={handleDisconnect}><I.close /> Desconectar</button>
          : <button className="btn primary" disabled={busy || !url || !key} onClick={handleConnect}>
              <I.check /> {busy ? "Conectando…" : "Conectar"}
            </button>}
      </>}>

      {/* Status atual */}
      <div className={"db-status " + (connected ? "on" : "off")}>
        <span className="conn-dot" />
        <div>
          <strong>{connected ? "Conectado ao banco compartilhado" : "Modo local"}</strong>
          <div className="db-status-sub">
            {connected
              ? "As alterações são salvas na nuvem e sincronizadas com toda a equipe em tempo real."
              : "Os dados ficam salvos só neste navegador. Conecte um banco para compartilhar com a equipe."}
          </div>
        </div>
      </div>

      {/* Identidade */}
      <div className="form-row" style={{marginTop:18}}>
        <span className="lbl">Seu nome <span style={{fontWeight:400, color:"var(--text-3)"}}>— aparece como autor em comentários e histórico</span></span>
        <input type="text" value={name} onChange={(e) => saveName(e.target.value)} placeholder="Ex.: Maria Silva" />
      </div>

      {!connected && (
        <>
          <div className="db-divider"><span>Conectar ao Supabase</span></div>

          <button type="button" className="setup-toggle" onClick={() => setShowSetup(s => !s)}>
            <I.chevR size={13} className={"setup-caret" + (showSetup ? " open" : "")} />
            {showSetup ? "Ocultar instruções de configuração" : "Ver instruções de configuração do banco"}
          </button>

          {showSetup && (
            <ol className="db-steps" style={{marginTop:14}}>
              <li>
                Crie um projeto gratuito em <a href="https://supabase.com" target="_blank" rel="noopener">supabase.com</a> (botão <em>New project</em>).
              </li>
              <li>
                No menu lateral, abra o <strong>SQL Editor</strong>, cole o script abaixo e clique em <em>Run</em>:
                <div className="sql-block">
                  <button className="sql-copy" onClick={copySql}>{copied ? "✓ Copiado" : "Copiar SQL"}</button>
                  <pre>{SETUP_SQL}</pre>
                </div>
              </li>
              <li>
                Em <strong>Project Settings → API</strong>, copie a <strong>Project URL</strong> e a chave <strong>anon public</strong> e cole abaixo.
              </li>
            </ol>
          )}

          <div className="form-grid-2">
            <div className="form-row">
              <span className="lbl">Project URL</span>
              <input type="text" value={url} onChange={(e) => { setUrl(e.target.value); setResult(null); }}
                     placeholder="https://xxxxxxxx.supabase.co" />
            </div>
            <div className="form-row">
              <span className="lbl">anon public key</span>
              <input type="password" value={key} onChange={(e) => { setKey(e.target.value); setResult(null); }}
                     placeholder="eyJhbGciOiJ…" />
            </div>
          </div>

          <div style={{display:"flex", alignItems:"center", gap:12, marginTop:4}}>
            <button className="btn" disabled={!url || !key || testing} onClick={runTest}>
              {testing ? "Testando…" : "Testar conexão"}
            </button>
            {result && (
              <span className={"db-test " + (result.ok ? "ok" : "err")}>
                {result.ok ? <><I.check size={14} /> Conexão OK — tabela encontrada</> : <><I.alert size={14} /> {result.error}</>}
              </span>
            )}
          </div>

          <div className="banner-info" style={{marginTop:16}}>
            <I.alert size={16} />
            <div>
              <strong>Sobre segurança:</strong> esta configuração libera leitura/escrita para quem tiver o endereço e a chave —
              ideal para um board interno da equipe. Para restringir por login, dá pra evoluir depois com autenticação do Supabase.
            </div>
          </div>
        </>
      )}

      {connected && (
        <div className="banner-info" style={{marginTop:18, background:"var(--ok-soft)"}}>
          <I.check size={16} />
          <div>
            Conectado em <code>{cfg?.url}</code>. Todos que abrirem esta página com a mesma configuração
            verão e editarão os mesmos dados.
          </div>
        </div>
      )}
    </Modal>
  );
}

window.ConnBadge = ConnBadge;
window.DbModal = DbModal;
