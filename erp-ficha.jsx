// =============================================================
//  Ficha do projeto — mostra, dentro do projeto, tudo que foi
//  preenchido no cadastro e que não cabe no cabeçalho.
// =============================================================

const FI_PRIORIDADE_TOM = {
  "Crítica": "danger",
  "Alta":    "warn",
  "Média":   "accent",
  "Baixa":   "neutral",
};

function FiCampo({ rotulo, valor, chip }) {
  const vazio = valor === undefined || valor === null || String(valor).trim() === "";
  return (
    <div className="fi-campo">
      <span className="fi-lbl">{rotulo}</span>
      {vazio
        ? <span className="fi-vazio">não informado</span>
        : chip
          ? <span><span className={"erp-chip " + chip}>{valor}</span></span>
          : <span className="fi-val">{valor}</span>}
    </div>
  );
}

function FiTexto({ rotulo, valor }) {
  const vazio = !valor || !String(valor).trim();
  return (
    <div className="fi-bloco">
      <div className="fi-lbl">{rotulo}</div>
      {vazio
        ? <p className="fi-vazio">não informado</p>
        : <p className="fi-texto">{valor}</p>}
    </div>
  );
}

function FichaProjeto({ project, onEdit }) {
  const prio = project.priority || "";
  return (
    <section className="erp-panel">
      <div className="erp-panel-head">
        <h2>Ficha do projeto</h2>
        <div className="erp-panel-head-actions">
          <button className="btn" onClick={onEdit}>
            <I.edit size={13} /> Editar campos
          </button>
        </div>
      </div>

      <div className="erp-panel-body" style={{display:"flex", flexDirection:"column", gap:18}}>
        <div className="fi-grade">
          <FiCampo rotulo="Prioridade" valor={prio} chip={FI_PRIORIDADE_TOM[prio] || "neutral"} />
          <FiCampo rotulo="Trimestre de entrega" valor={project.deliveryQuarter} />
          <FiCampo rotulo="Complexidade" valor={project.complexity} />
          <FiCampo rotulo="Tipo de solução" valor={project.solutionType} />
          <FiCampo rotulo="Ferramenta" valor={project.tool} />
          <FiCampo rotulo="Dependência de TI" valor={project.itDependency} />
          <FiCampo rotulo="HCs envolvidos no processo" valor={project.headcount} />
          <FiCampo rotulo="Tempo mensal despendido" valor={project.monthlyTime} />
        </div>

        <div className="fi-blocos">
          <FiTexto rotulo="Resultado esperado" valor={project.expectedResult} />
          <FiTexto rotulo="O que fazer" valor={project.whatToDo} />
          <FiTexto rotulo="Como fazer (descritivo técnico)" valor={project.howToDo} />
        </div>
      </div>
    </section>
  );
}

window.FichaProjeto = FichaProjeto;
