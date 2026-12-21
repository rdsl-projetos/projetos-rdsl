// =============================================================
//  Drawer lateral: Comentários + Histórico (do projeto ou atividade)
// =============================================================

const { useState: useStateDr, useEffect: useEffectDr, useMemo: useMemoDr } = React;

function Drawer({ title, sub, onClose, children, footer }) {
  useEffectDr(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="drawer-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="drawer">
        <div className="drawer-header">
          <div>
            <h3>{title}</h3>
            {sub && <div className="sub">{sub}</div>}
          </div>
          <button className="close" onClick={onClose}><I.close size={16} /></button>
        </div>
        {children}
        {footer}
      </div>
    </div>
  );
}

// -------- Projeto: Comentários + Histórico --------
function ProjectDrawer({ project, initialTab = "comments", onClose, onUpdate }) {
  const [tab, setTab] = useStateDr(initialTab);
  const [text, setText] = useStateDr("");

  const comments = project.comments || [];
  const history  = project.history  || [];

  const addComment = () => {
    if (!text.trim()) return;
    const c = {
      id: newId(),
      author: (window.BoardStore && BoardStore.getIdentity()) || "Você",
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };
    onUpdate({ ...project, comments: [c, ...comments] });
    setText("");
  };

  const removeComment = (id) => {
    onUpdate({ ...project, comments: comments.filter(c => c.id !== id) });
  };

  return (
    <Drawer
      title={project.name}
      sub={`${project.area} · ${comments.length} comentário${comments.length === 1 ? "" : "s"}`}
      onClose={onClose}
      footer={tab === "comments" ? (
        <div className="drawer-footer">
          <textarea placeholder="Escreva um comentário, observação ou risco identificado…"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); addComment(); }
                    }} />
          <button className="btn primary" onClick={addComment} disabled={!text.trim()}>
            <I.check /> Postar
          </button>
        </div>
      ) : null}>
      <div className="tab-row">
        <button className={"tab " + (tab === "comments" ? "is-active" : "")} onClick={() => setTab("comments")}>
          Comentários ({comments.length})
        </button>
        <button className={"tab " + (tab === "history" ? "is-active" : "")} onClick={() => setTab("history")}>
          Histórico ({history.length})
        </button>
      </div>
      <div className="drawer-body">
        {tab === "comments" && (
          comments.length === 0 ? (
            <div className="empty-state">Ainda não há comentários neste projeto. Use o campo abaixo para começar.</div>
          ) : comments.map(c => (
            <div className="comment" key={c.id}>
              <span className="avatar">{initials(c.author)}</span>
              <div className="body">
                <div className="meta">
                  <span className="author">{c.author}</span>
                  <span>·</span>
                  <span>{fmtRelative(c.createdAt)}</span>
                </div>
                <div className="text">{c.text}</div>
              </div>
              <button className="del-btn" onClick={() => removeComment(c.id)} title="Remover">
                <I.trash size={13} />
              </button>
            </div>
          ))
        )}
        {tab === "history" && (
          history.length === 0 ? (
            <div className="empty-state">Sem alterações registradas ainda. Edições futuras aparecem aqui.</div>
          ) : history.map(h => (
            <div className="history-item" key={h.id}>
              <span className={"dot " + (h.kind || "")} />
              <div className="body">
                <div>{h.text}</div>
                <div className="when">{fmtRelative(h.at)} · {h.author || "Você"}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </Drawer>
  );
}

// -------- Atividade: Comentários --------
function ActivityCommentsDrawer({ project, activity, onClose, onUpdate }) {
  const [text, setText] = useStateDr("");
  const comments = activity.comments || [];

  const addComment = () => {
    if (!text.trim()) return;
    const c = {
      id: newId(),
      author: (window.BoardStore && BoardStore.getIdentity()) || "Você",
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };
    onUpdate({
      ...project,
      activities: project.activities.map(a =>
        a.id === activity.id ? { ...a, comments: [c, ...comments] } : a),
    });
    setText("");
  };

  const removeComment = (id) => {
    onUpdate({
      ...project,
      activities: project.activities.map(a =>
        a.id === activity.id ? { ...a, comments: comments.filter(c => c.id !== id) } : a),
    });
  };

  return (
    <Drawer
      title={activity.name}
      sub={`Atividade · ${comments.length} comentário${comments.length === 1 ? "" : "s"}`}
      onClose={onClose}
      footer={
        <div className="drawer-footer">
          <textarea placeholder="Comente esta atividade — bloqueios, decisões, contexto…"
                    value={text}
                    onChange={(e) => setText(e.target.value)} />
          <button className="btn primary" onClick={addComment} disabled={!text.trim()}>
            <I.check /> Postar
          </button>
        </div>
      }>
      <div className="drawer-body">
        {comments.length === 0 ? (
          <div className="empty-state">Sem comentários ainda nesta atividade.</div>
        ) : comments.map(c => (
          <div className="comment" key={c.id}>
            <span className="avatar">{initials(c.author)}</span>
            <div className="body">
              <div className="meta">
                <span className="author">{c.author}</span>
                <span>·</span>
                <span>{fmtRelative(c.createdAt)}</span>
              </div>
              <div className="text">{c.text}</div>
            </div>
            <button className="del-btn" onClick={() => removeComment(c.id)}>
              <I.trash size={13} />
            </button>
          </div>
        ))}
      </div>
    </Drawer>
  );
}

const fmtRelative = (iso) => {
  if (!iso) return "—";
  const dt = new Date(iso);
  const now = new Date();
  const diffMs = now - dt;
  const diffMin = Math.round(diffMs / 60000);
  if (diffMin < 1)   return "agora";
  if (diffMin < 60)  return `há ${diffMin} min`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24)    return `há ${diffH}h`;
  const diffD = Math.round(diffH / 24);
  if (diffD < 7)     return `há ${diffD}d`;
  return dt.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "2-digit" });
};

window.Drawer = Drawer;
window.ProjectDrawer = ProjectDrawer;
window.ActivityCommentsDrawer = ActivityCommentsDrawer;
window.fmtRelative = fmtRelative;
