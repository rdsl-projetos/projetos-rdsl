// =============================================================
//  Administração — cadastro de usuários, perfis e permissão de
//  acesso por módulo (bloco "board-usuarios").
//
//  IMPORTANTE: esta tela administra QUEM pode acessar o quê.
//  A verificação de senha ainda não acontece aqui — ela depende
//  de um serviço de autenticação (ver aviso na própria tela).
//  Por isso nenhuma senha é gravada: a senha provisória é
//  gerada, exibida uma única vez e descartada.
// =============================================================

const { useState: useStateAD, useEffect: useEffectAD, useMemo: useMemoAD } = React;

const AD_DOC_KEY = "board-usuarios";

const AD_MODULOS = [
  { id: "portfolio",   label: "Portfólio de projetos" },
  { id: "alocacao",    label: "Alocação de pessoal" },
  { id: "viabilidade", label: "Viabilidade econômica" },
  { id: "chamados",    label: "Chamados" },
  { id: "documentos",  label: "Documentos" },
  { id: "admin",       label: "Administração" },
];

const AD_PERFIS = {
  admin:        { label: "Administrador", modulos: AD_MODULOS.map(m => m.id), tone: "danger" },
  gestor:       { label: "Gestor",        modulos: ["portfolio", "alocacao", "viabilidade", "chamados", "documentos"], tone: "accent" },
  colaborador:  { label: "Colaborador",   modulos: ["portfolio", "chamados", "documentos"], tone: "ok" },
  leitor:       { label: "Leitor",        modulos: ["portfolio", "documentos"], tone: "neutral" },
};

function adEmptyDoc() { return { usuarios: [] }; }

// Senha provisória legível, só para a primeira entrega ao usuário.
function adGerarSenha() {
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const minus  = "abcdefghijkmnopqrstuvwxyz";
  const nums   = "23456789";
  const pick = (s, n) => Array.from({ length: n }, () => s[Math.floor(Math.random() * s.length)]).join("");
  return pick(letras, 2) + pick(minus, 4) + "-" + pick(nums, 4);
}

// ---------- Modal de usuário ----------
function UsuarioModal({ usuario, onSave, onClose, onDelete }) {
  const [form, setForm] = useStateAD({
    id: usuario?.id || newId(),
    nome: usuario?.nome || "",
    login: usuario?.login || "",
    cargo: usuario?.cargo || "",
    perfil: usuario?.perfil || "colaborador",
    modulos: usuario?.modulos || AD_PERFIS.colaborador.modulos,
    ativo: usuario?.ativo !== false,
    criadoEm: usuario?.criadoEm || new Date().toISOString().slice(0, 10),
    senhaDefinida: usuario?.senhaDefinida || false,
  });
  const novo = !usuario;
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  // Trocar de perfil repõe o conjunto padrão de módulos daquele perfil.
  const trocarPerfil = (e) => {
    const perfil = e.target.value;
    setForm(f => ({ ...f, perfil, modulos: AD_PERFIS[perfil].modulos.slice() }));
  };
  const toggleModulo = (id) => {
    setForm(f => ({
      ...f,
      modulos: f.modulos.includes(id) ? f.modulos.filter(m => m !== id) : [...f.modulos, id],
    }));
  };

  const loginValido = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.login.trim());

  return (
    <Modal title={novo ? "Novo usuário" : "Editar usuário"} onClose={onClose} wide
      footer={<>
        {!novo && <BotaoSegurar onConfirm={() => onDelete(form.id)} title="Segure para excluir o usuário"><I.trash /> Segure para excluir</BotaoSegurar>}
        <div style={{flex:1}} />
        <button className="btn" onClick={onClose}>Cancelar</button>
        <button className="btn primary" disabled={!form.nome.trim() || !loginValido}
                onClick={() => onSave(form, novo)}>
          <I.check /> {novo ? "Criar usuário" : "Salvar"}
        </button>
      </>}>
      <div className="erp-form-grid">
        <div className="erp-form-row">
          <label className="lbl" htmlFor="ad-nome">Nome completo</label>
          <input id="ad-nome" type="text" value={form.nome} onChange={set("nome")} placeholder="Ex.: Raissa Lima" />
        </div>
        <div className="erp-form-row">
          <label className="lbl" htmlFor="ad-login">Login (e-mail corporativo)</label>
          <input id="ad-login" type="email" value={form.login} onChange={set("login")}
                 placeholder="nome.sobrenome@rededor.com.br"
                 aria-describedby="ad-login-hint" />
          {form.login && !loginValido && (
            <span id="ad-login-hint" style={{fontSize:11.5, color:"var(--danger)"}}>
              Informe um e-mail válido — é ele que servirá de login.
            </span>
          )}
        </div>
        <div className="erp-form-row">
          <label className="lbl" htmlFor="ad-cargo">Cargo / área</label>
          <input id="ad-cargo" type="text" value={form.cargo} onChange={set("cargo")} placeholder="Ex.: Analista — GPN" />
        </div>
        <div className="erp-form-row">
          <label className="lbl" htmlFor="ad-perfil">Perfil</label>
          <select id="ad-perfil" value={form.perfil} onChange={trocarPerfil}>
            {Object.entries(AD_PERFIS).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}
          </select>
        </div>
        <div className="erp-form-row">
          <label className="lbl" htmlFor="ad-ativo">Situação</label>
          <select id="ad-ativo" value={form.ativo ? "1" : "0"}
                  onChange={(e) => setForm(f => ({ ...f, ativo: e.target.value === "1" }))}>
            <option value="1">Ativo</option>
            <option value="0">Inativo — acesso bloqueado</option>
          </select>
        </div>
      </div>

      <div style={{marginTop:18}}>
        <span className="lbl" style={{fontSize:11.5, fontWeight:650, letterSpacing:"0.03em",
                                      textTransform:"uppercase", color:"var(--text-3)"}}>
          Módulos liberados
        </span>
        <div className="erp-perms" style={{marginTop:8}}>
          {AD_MODULOS.map(m => {
            const on = form.modulos.includes(m.id);
            return (
              <label key={m.id} className={"erp-perm" + (on ? " on" : "")}>
                <input type="checkbox" checked={on} onChange={() => toggleModulo(m.id)} />
                {m.label}
              </label>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}

// ---------- Modal de senha provisória ----------
function SenhaModal({ usuario, senha, onClose }) {
  const [copiado, setCopiado] = useStateAD(false);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(senha); setCopiado(true); setTimeout(() => setCopiado(false), 1800); }
    catch (e) { /* sem clipboard: o usuário copia manualmente */ }
  };
  return (
    <Modal title="Senha provisória gerada" onClose={onClose}
      footer={<><div style={{flex:1}} /><button className="btn primary" onClick={onClose}><I.check /> Entendi</button></>}>
      <p style={{marginTop:0, color:"var(--text-2)"}}>
        Entregue estes dados para <strong>{usuario.nome}</strong>. Esta senha aparece
        uma única vez e não fica guardada em lugar nenhum.
      </p>
      <div className="erp-form-row" style={{marginBottom:12}}>
        <span className="lbl">Login</span>
        <div className="erp-credential">{usuario.login}</div>
      </div>
      <div className="erp-form-row">
        <span className="lbl">Senha provisória</span>
        <div className="erp-credential">{senha}</div>
      </div>
      <button className="btn" style={{marginTop:12}} onClick={copiar}>
        <I.copy size={13} /> {copiado ? "Copiado" : "Copiar senha"}
      </button>
      <div className="erp-note warn" style={{marginTop:16}}>
        <I.alert size={16} />
        <div>
          A senha só passa a valer quando o serviço de autenticação estiver ligado.
          Por enquanto ela serve para você organizar a entrega dos acessos.
        </div>
      </div>
    </Modal>
  );
}

// ---------- Página ----------
function AdminPage() {
  const [doc, setDoc] = useStateAD(adEmptyDoc());
  const [carregando, setCar] = useStateAD(true);
  const [edit, setEdit] = useStateAD(null);
  const [senhaInfo, setSenhaInfo] = useStateAD(null);
  const [busca, setBusca] = useStateAD("");

  useEffectAD(() => {
    let vivo = true;
    (async () => {
      const d = await BoardStore.loadDoc(AD_DOC_KEY, adEmptyDoc());
      if (!vivo) return;
      setDoc(d && d.usuarios ? d : adEmptyDoc());
      setCar(false);
    })();
    return () => { vivo = false; };
  }, []);

  useEffectAD(() => {
    if (carregando) return;
    return BoardStore.subscribeDoc(AD_DOC_KEY, async () => {
      const d = await BoardStore.loadDoc(AD_DOC_KEY, adEmptyDoc());
      setDoc(d && d.usuarios ? d : adEmptyDoc());
    });
  }, [carregando]);

  const salvar = (next) => { setDoc(next); BoardStore.saveDoc(AD_DOC_KEY, next).catch(e => console.error(e)); };
  const usuarios = doc.usuarios || [];

  const filtrados = useMemoAD(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return usuarios;
    return usuarios.filter(u => (`${u.nome} ${u.login} ${u.cargo || ""}`).toLowerCase().includes(q));
  }, [usuarios, busca]);

  const kpis = useMemoAD(() => ({
    total: usuarios.length,
    ativos: usuarios.filter(u => u.ativo !== false).length,
    admins: usuarios.filter(u => u.perfil === "admin").length,
    semSenha: usuarios.filter(u => !u.senhaDefinida).length,
  }), [usuarios]);

  const salvarUsuario = (u, novo) => {
    const existe = usuarios.some(x => x.id === u.id);
    const final = { ...u, senhaDefinida: novo ? true : u.senhaDefinida };
    salvar({ ...doc, usuarios: existe ? usuarios.map(x => x.id === u.id ? final : x) : [...usuarios, final] });
    setEdit(null);
    if (novo) setSenhaInfo({ usuario: final, senha: adGerarSenha() });
  };
  const excluirUsuario = (id) => {
    salvar({ ...doc, usuarios: usuarios.filter(u => u.id !== id) });
    setEdit(null);
  };
  const redefinirSenha = (u) => setSenhaInfo({ usuario: u, senha: adGerarSenha() });

  if (carregando) return <div className="erp-empty">Carregando usuários…</div>;

  return (
    <>
      <div className="erp-note warn">
        <I.shield size={16} />
        <div>
          <strong>Controle de acesso ainda não está ativo.</strong> Esta tela já organiza
          usuários, perfis e permissões, mas a conferência de login e senha precisa de um
          serviço de autenticação por trás — hoje qualquer pessoa com o link abre o sistema.
          Quando esse serviço entrar, os cadastros feitos aqui viram as contas de verdade.
        </div>
      </div>

      <div className="erp-kpis">
        <div className="erp-kpi">
          <div className="erp-kpi-label">Usuários</div>
          <div className="erp-kpi-value">{kpis.total}</div>
          <div className="erp-kpi-hint">{kpis.ativos} ativo(s)</div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">Administradores</div>
          <div className="erp-kpi-value">{kpis.admins}</div>
          <div className="erp-kpi-hint">acesso a todos os módulos</div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">Sem credencial entregue</div>
          <div className="erp-kpi-value">{kpis.semSenha}</div>
          <div className="erp-kpi-hint">aguardando primeira senha</div>
        </div>
      </div>

      <section className="erp-panel">
        <div className="erp-toolbar">
          <div className="erp-field">
            <I.search size={13} className="erp-field-ico" />
            <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)}
                   aria-label="Buscar usuário" placeholder="Buscar por nome, login ou cargo…" />
          </div>
          <div style={{flex:1}} />
          <button className="btn primary" onClick={() => setEdit({})}>
            <I.plus size={13} /> Novo usuário
          </button>
        </div>

        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Login</th>
                <th>Cargo / área</th>
                <th>Perfil</th>
                <th>Módulos</th>
                <th>Situação</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtrados.map(u => {
                const perfil = AD_PERFIS[u.perfil] || AD_PERFIS.leitor;
                return (
                  <tr key={u.id}>
                    <td className="strong">{u.nome}</td>
                    <td style={{fontFamily:"var(--font-mono)", fontSize:12}}>{u.login}</td>
                    <td>{u.cargo || "—"}</td>
                    <td><span className={"erp-chip " + perfil.tone}>{perfil.label}</span></td>
                    <td>{(u.modulos || []).length} de {AD_MODULOS.length}</td>
                    <td>
                      {u.ativo !== false
                        ? <span className="erp-chip ok">Ativo</span>
                        : <span className="erp-chip neutral">Inativo</span>}
                    </td>
                    <td style={{textAlign:"right", whiteSpace:"nowrap"}}>
                      <button className="btn" onClick={() => redefinirSenha(u)}
                              title="Gerar nova senha provisória" aria-label={"Gerar senha para " + u.nome}>
                        <I.key size={13} />
                      </button>{" "}
                      <button className="btn" onClick={() => setEdit({ usuario: u })} aria-label={"Editar " + u.nome}>
                        <I.edit size={13} /> Editar
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!filtrados.length && (
                <tr><td colSpan={7} className="erp-empty">
                  {usuarios.length ? "Nenhum usuário encontrado." : "Nenhum usuário cadastrado. Comece criando o seu."}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="erp-panel">
        <div className="erp-panel-head">
          <h2>O que cada perfil enxerga</h2>
          <span className="erp-panel-sub">padrão aplicado ao escolher o perfil; dá para ajustar usuário a usuário</span>
        </div>
        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Perfil</th>
                {AD_MODULOS.map(m => <th key={m.id}>{m.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {Object.entries(AD_PERFIS).map(([id, p]) => (
                <tr key={id}>
                  <td className="strong">{p.label}</td>
                  {AD_MODULOS.map(m => (
                    <td key={m.id}>
                      {p.modulos.includes(m.id)
                        ? <I.check size={15} aria-label="Liberado" role="img" style={{color:"var(--ok)"}} />
                        : <span aria-label="Bloqueado" role="img" style={{color:"var(--text-3)"}}>—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {edit && (
        <UsuarioModal usuario={edit.usuario} onSave={salvarUsuario}
                      onDelete={excluirUsuario} onClose={() => setEdit(null)} />
      )}
      {senhaInfo && (
        <SenhaModal usuario={senhaInfo.usuario} senha={senhaInfo.senha} onClose={() => setSenhaInfo(null)} />
      )}
    </>
  );
}

window.AdminPage = AdminPage;
window.AD_MODULOS = AD_MODULOS;
