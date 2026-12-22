// =============================================================
//  Conexão com o banco — escolhe entre Supabase e Oracle.
//  O Oracle é alcançado por uma camada REST (ORDS ou API
//  própria), porque o navegador não fala o protocolo nativo
//  do banco. O contrato dessa camada está documentado na tela.
// =============================================================

const { useState: useStateCX, useEffect: useEffectCX } = React;

const CX_SQL_SUPABASE = `-- 1) Projetos (cada linha = 1 projeto)
create table if not exists public.board_projects (
  id          text primary key,
  data        jsonb not null,
  sort        int,
  updated_at  timestamptz default now()
);
alter publication supabase_realtime add table public.board_projects;
alter table public.board_projects enable row level security;
create policy "board_acesso_total" on public.board_projects
  for all to anon, authenticated using (true) with check (true);

-- 2) Blocos compartilhados (duplas, chamados, documentos…)
create table if not exists public.board_shared (
  key         text primary key,
  data        jsonb not null,
  updated_at  timestamptz default now()
);
alter publication supabase_realtime add table public.board_shared;
alter table public.board_shared enable row level security;
create policy "board_shared_acesso_total" on public.board_shared
  for all to anon, authenticated using (true) with check (true);`;

const CX_SQL_ORACLE = `-- Projetos
CREATE TABLE board_projects (
  id          VARCHAR2(64)   PRIMARY KEY,
  data        CLOB           NOT NULL
              CONSTRAINT board_projects_json CHECK (data IS JSON),
  sort        NUMBER,
  updated_at  TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP
);

-- Blocos compartilhados (duplas, chamados, documentos…)
CREATE TABLE board_shared (
  id          VARCHAR2(128)  PRIMARY KEY,
  data        CLOB           NOT NULL
              CONSTRAINT board_shared_json CHECK (data IS JSON),
  updated_at  TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP
);

CREATE INDEX board_projects_sort_ix ON board_projects (sort);`;

const CX_CONTRATO = `GET    {base}/projects            → lista todos os projetos
PUT    {base}/projects/{id}       → grava ou atualiza um projeto
DELETE {base}/projects/{id}       → remove um projeto
POST   {base}/projects/bulk       → grava uma lista de projetos
GET    {base}/shared/{chave}      → lê um bloco compartilhado
PUT    {base}/shared/{chave}      → grava um bloco compartilhado

Corpo de projeto (PUT e POST):
  { "id": "p-001", "data": { …o projeto… }, "sort": 0,
    "updated_at": "2026-12-21T23:00:00.000Z" }

Resposta de lista: [ {id, data, sort, updated_at}, … ]
  ou, no padrão do ORDS, { "items": [ … ] }
  O campo data aceita objeto JSON ou texto JSON.`;

function CxBlocoCopiavel({ titulo, texto }) {
  const [copiado, setCopiado] = useStateCX(false);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); setCopiado(true); setTimeout(() => setCopiado(false), 1800); }
    catch (e) {}
  };
  return (
    <div className="cx-bloco">
      <div className="cx-bloco-head">
        <span>{titulo}</span>
        <button type="button" className="btn" onClick={copiar}>
          <I.copy size={13} /> {copiado ? "Copiado" : "Copiar"}
        </button>
      </div>
      <pre>{texto}</pre>
    </div>
  );
}

function ConexaoPage({ noGate }) {
  const cfgAtual = BoardStore.getConfig();
  const conectado = BoardStore.isConnected;

  const [tipo, setTipo]   = useStateCX(cfgAtual?.tipo || "supabase");
  const [nome, setNome]   = useStateCX(BoardStore.getIdentity());
  // Supabase
  const [url, setUrl]     = useStateCX(cfgAtual?.url || "");
  const [chave, setChave] = useStateCX(cfgAtual?.anonKey || "");
  // Oracle
  const [baseUrl, setBaseUrl]   = useStateCX(cfgAtual?.baseUrl || "");
  const [authTipo, setAuthTipo] = useStateCX(cfgAtual?.authTipo || "nenhuma");
  const [authValor, setAuthValor] = useStateCX(cfgAtual?.authValor || "");
  const [poll, setPoll]   = useStateCX(cfgAtual?.pollSegundos || 60);

  const [testando, setTestando] = useStateCX(false);
  const [resultado, setResultado] = useStateCX(null);
  const [verSetup, setVerSetup] = useStateCX(false);
  const [ocupado, setOcupado] = useStateCX(false);

  useEffectCX(() => { setResultado(null); }, [tipo, url, chave, baseUrl, authTipo, authValor]);

  const montarCfg = () => tipo === "oracle"
    ? { tipo: "oracle", baseUrl: baseUrl.trim(), authTipo,
        authValor: authValor.trim(), pollSegundos: Number(poll) || 60 }
    : { tipo: "supabase", url: url.trim(), anonKey: chave.trim() };

  const completo = tipo === "oracle" ? !!baseUrl.trim() : !!(url.trim() && chave.trim());

  const salvarNome = (v) => { setNome(v); BoardStore.setIdentity(v.trim()); };

  const testar = async () => {
    setTestando(true); setResultado(null);
    const r = await BoardStore.testarConexao(montarCfg());
    setResultado(r); setTestando(false);
    return r;
  };

  const conectar = async () => {
    setOcupado(true);
    let r = resultado;
    if (!r || !r.ok) r = await testar();
    if (!r.ok) { setOcupado(false); return; }
    BoardStore.setConfig(montarCfg());
    BoardStore.clearLocalProjects();
    location.reload();
  };

  const desconectar = () => {
    BoardStore.clearConfig();
    location.reload();
  };

  const rotuloBanco = { supabase: "Supabase", oracle: "Oracle", local: "Modo local" };

  return (
    <>
      {/* Situação atual */}
      <section className="erp-panel">
        <div className="erp-panel-body">
          <div className={"db-status " + (conectado ? "on" : "off")}>
            <span className="conn-dot" />
            <div>
              <strong>
                {conectado
                  ? `Conectado — ${rotuloBanco[BoardStore.mode] || BoardStore.mode}`
                  : "Modo local"}
              </strong>
              <div className="db-status-sub">
                {conectado
                  ? (BoardStore.mode === "supabase"
                      ? "As alterações são salvas na nuvem e chegam à equipe em tempo real."
                      : `As alterações vão para o Oracle pela API. A tela confere novidades a cada ${cfgAtual?.pollSegundos || 60} segundos.`)
                  : "Os dados ficam só neste navegador. Conecte um banco para compartilhar com a equipe."}
              </div>
            </div>
            {conectado && (
              <BotaoSegurar className="btn danger" onConfirm={desconectar}
                            title="Segure para desconectar. A página volta ao modo local."
                            >
                <I.close size={13} /> Segure para desconectar
              </BotaoSegurar>
            )}
          </div>

          <div className="erp-form-row" style={{marginTop:18, maxWidth:420}}>
            <label className="lbl" htmlFor="cx-nome">
              Seu nome — aparece como autor em comentários e histórico
            </label>
            <input id="cx-nome" type="text" value={nome} onChange={(e) => salvarNome(e.target.value)}
                   placeholder="Ex.: Thiago Navarro" />
          </div>
        </div>
      </section>

      {!conectado && (
        <section className="erp-panel">
          <div className="erp-panel-head">
            <h2>Escolha o banco</h2>
          </div>

          <div className="erp-panel-body" style={{display:"flex", flexDirection:"column", gap:18}}>
            <div className="cx-opcoes">
              {[
                { id: "supabase", titulo: "Supabase", sub: "Postgres na nuvem, com sincronização em tempo real. Pronto para usar." },
                { id: "oracle",   titulo: "Oracle",   sub: "Banco da companhia, alcançado por uma camada REST. Depende da TI." },
              ].map(o => (
                <button key={o.id} type="button"
                        className={"cx-opcao" + (tipo === o.id ? " on" : "")}
                        aria-pressed={tipo === o.id}
                        onClick={() => setTipo(o.id)}>
                  <span className="cx-opcao-titulo">
                    <I.database size={15} aria-hidden="true" /> {o.titulo}
                  </span>
                  <span className="cx-opcao-sub">{o.sub}</span>
                </button>
              ))}
            </div>

            {/* ---------- Supabase ---------- */}
            {tipo === "supabase" && (
              <div className="erp-form-grid">
                <div className="erp-form-row">
                  <label className="lbl" htmlFor="cx-url">Project URL</label>
                  <input id="cx-url" type="text" value={url} onChange={(e) => setUrl(e.target.value)}
                         placeholder="https://xxxxxxxx.supabase.co" />
                </div>
                <div className="erp-form-row">
                  <label className="lbl" htmlFor="cx-key">Chave anon / publishable</label>
                  <input id="cx-key" type="password" value={chave} onChange={(e) => setChave(e.target.value)}
                         placeholder="eyJhbGciOiJ… ou sb_publishable_…" />
                </div>
              </div>
            )}

            {/* ---------- Oracle ---------- */}
            {tipo === "oracle" && (
              <>
                <div className="erp-note warn">
                  <I.alert size={16} />
                  <div>
                    <strong>O navegador não conversa direto com o Oracle.</strong> Não existe
                    driver de Oracle que rode numa página web — o protocolo do banco é de rede,
                    não de HTTP. Então o sistema fala com uma <strong>camada REST</strong> na
                    frente do banco: o ORDS (Oracle REST Data Services), que já vem com o
                    Autonomous Database, ou uma API própria da TI. É o endereço dessa camada
                    que vai no campo abaixo.
                  </div>
                </div>

                <div className="erp-form-grid">
                  <div className="erp-form-row full">
                    <label className="lbl" htmlFor="cx-base">Endereço base da API</label>
                    <input id="cx-base" type="text" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)}
                           placeholder="https://ords.rededor.com.br/gpn/board" />
                  </div>
                  <div className="erp-form-row">
                    <label className="lbl" htmlFor="cx-auth">Autenticação</label>
                    <select id="cx-auth" value={authTipo} onChange={(e) => setAuthTipo(e.target.value)}>
                      <option value="nenhuma">Nenhuma (rede interna)</option>
                      <option value="basic">Basic — usuário:senha em base64</option>
                      <option value="bearer">Bearer — token OAuth</option>
                      <option value="header">Chave em cabeçalho (x-api-key)</option>
                    </select>
                  </div>
                  <div className="erp-form-row">
                    <label className="lbl" htmlFor="cx-authv">Credencial</label>
                    <input id="cx-authv" type="password" value={authValor}
                           disabled={authTipo === "nenhuma"}
                           onChange={(e) => setAuthValor(e.target.value)}
                           placeholder={authTipo === "nenhuma" ? "não se aplica" : "cole aqui"} />
                  </div>
                  <div className="erp-form-row">
                    <label className="lbl" htmlFor="cx-poll">Conferir novidades a cada (segundos)</label>
                    <input id="cx-poll" type="number" min="15" max="600" value={poll}
                           onChange={(e) => setPoll(e.target.value)} />
                  </div>
                </div>

                <div className="erp-note">
                  <I.alert size={16} />
                  <div>
                    Duas coisas que a TI precisa liberar: a API tem que responder em
                    <strong> HTTPS</strong>, e o <strong>CORS</strong> precisa aceitar a origem
                    desta página. Sem isso o navegador bloqueia a chamada antes de ela sair.
                    Se a API só existir dentro da rede da Rede D'Or, a página só funcionará
                    de dentro dela.
                  </div>
                </div>
              </>
            )}

            {/* ---------- Teste e conexão ---------- */}
            <div style={{display:"flex", alignItems:"center", gap:12, flexWrap:"wrap"}}>
              <button className="btn" disabled={!completo || testando} onClick={testar}>
                {testando ? "Testando…" : "Testar conexão"}
              </button>
              <button className="btn primary" disabled={!completo || ocupado} onClick={conectar}>
                <I.check size={13} /> {ocupado ? "Conectando…" : "Conectar"}
              </button>
              {resultado && (
                <span className={"db-test " + (resultado.ok ? "ok" : "err")}>
                  {resultado.ok
                    ? <><I.check size={14} /> Conexão OK{resultado.detalhe ? " — " + resultado.detalhe : ""}</>
                    : <><I.alert size={14} /> {resultado.error}</>}
                </span>
              )}
            </div>

            <div>
              <button type="button" className="setup-toggle" onClick={() => setVerSetup(s => !s)}>
                <I.chevR size={13} className={"setup-caret" + (verSetup ? " open" : "")} />
                {verSetup ? "Ocultar o que o banco precisa ter" : "Ver o que o banco precisa ter"}
              </button>

              {verSetup && (
                <div style={{marginTop:14, display:"flex", flexDirection:"column", gap:16}}>
                  {tipo === "supabase" ? (
                    <>
                      <p className="cx-passo">
                        Crie um projeto em <a href="https://supabase.com" target="_blank" rel="noopener">supabase.com</a>,
                        abra o <strong>SQL Editor</strong>, cole o script e clique em Run. Depois pegue a
                        Project URL e a chave em <strong>Project Settings → API</strong>.
                      </p>
                      <CxBlocoCopiavel titulo="Script para o Supabase" texto={CX_SQL_SUPABASE} />
                    </>
                  ) : (
                    <>
                      <p className="cx-passo">
                        Duas entregas para a TI: criar as tabelas no schema do Oracle e publicar
                        a camada REST com os seis endereços abaixo. O sistema guarda cada projeto
                        como um documento JSON, então não é preciso uma coluna por campo.
                      </p>
                      <CxBlocoCopiavel titulo="Tabelas no Oracle" texto={CX_SQL_ORACLE} />
                      <CxBlocoCopiavel titulo="Contrato que a API precisa cumprir" texto={CX_CONTRATO} />
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {!noGate && (
        <div className="erp-note" style={{marginTop:4}}>
          <I.shield size={16} />
          <div>
            Enquanto o login por usuário não existir, é esta tela que protege os dados:
            quem não tem o endereço e a credencial não vê o sistema.
          </div>
        </div>
      )}
    </>
  );
}

window.ConexaoPage = ConexaoPage;
