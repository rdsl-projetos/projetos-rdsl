// =============================================================
//  Ícones SVG (Lucide-style traços leves)
// =============================================================

const Icon = ({ d, size = 14, stroke = 1.7, ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
       stroke="currentColor" strokeWidth={stroke}
       strokeLinecap="round" strokeLinejoin="round" {...rest}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const I = {
  search:    (p) => <Icon size={14} d="M21 21l-4.3-4.3M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z" {...p} />,
  plus:      (p) => <Icon d="M12 5v14M5 12h14" {...p} />,
  upload:    (p) => <Icon d={["M12 3v12", "M7 8l5-5 5 5", "M5 21h14"]} {...p} />,
  download:  (p) => <Icon d={["M12 3v12", "M17 10l-5 5-5-5", "M5 21h14"]} {...p} />,
  table:     (p) => <Icon d={["M3 9h18", "M3 15h18", "M9 3v18", "M15 3v18", "M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"]} {...p} />,
  filter:    (p) => <Icon d="M3 5h18l-7 9v6l-4-2v-4L3 5Z" {...p} />,
  close:     (p) => <Icon d="M6 6l12 12M18 6L6 18" {...p} />,
  trash:     (p) => <Icon d={["M3 6h18", "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2", "M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"]} {...p} />,
  file:      (p) => <Icon d={["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6"]} {...p} />,
  calendar:  (p) => <Icon d={["M19 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Z", "M16 2v4", "M8 2v4", "M3 10h18"]} {...p} />,
  user:      (p) => <Icon d={["M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2", "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"]} {...p} />,
  chevR:     (p) => <Icon d="M9 6l6 6-6 6" {...p} />,
  chevD:     (p) => <Icon d="M6 9l6 6 6-6" {...p} />,
  alert:     (p) => <Icon d={["M12 9v4", "M12 17h.01", "M10.3 3.86 1.82 18a2 2 0 0 0 1.72 3h16.92a2 2 0 0 0 1.72-3L13.71 3.86a2 2 0 0 0-3.41 0Z"]} {...p} />,
  check:     (p) => <Icon d="M20 6L9 17l-5-5" {...p} />,
  edit:      (p) => <Icon d={["M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7", "M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z"]} {...p} />,
  external:  (p) => <Icon d={["M15 3h6v6", "M10 14L21 3", "M21 14v7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h7"]} {...p} />,
  building:  (p) => <Icon d={["M3 21h18", "M5 21V7l8-4v18", "M19 21V11l-6-4", "M9 9v.01", "M9 12v.01", "M9 15v.01", "M9 18v.01"]} {...p} />,
  checklist: (p) => <Icon d={["M9 6h11", "M9 12h11", "M9 18h11", "M4 6l1 1 2-2", "M4 12l1 1 2-2", "M4 18l1 1 2-2"]} {...p} />,
  slides:    (p) => <Icon d={["M3 4h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z", "M12 17v4", "M8 21h8"]} {...p} />,
  database:  (p) => <Icon d={["M12 8c4.42 0 8-1.34 8-3s-3.58-3-8-3-8 1.34-8 3 3.58 3 8 3Z", "M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5", "M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"]} {...p} />,
  bell:      (p) => <Icon d={["M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9", "M13.73 21a2 2 0 0 1-3.46 0"]} {...p} />,
  target:    (p) => <Icon d={["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", "M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"]} {...p} />,
  calc:      (p) => <Icon d={["M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z", "M9 7h6", "M9 11h0M12 11h0M15 11h0M9 14h0M12 14h0M15 14h0M9 17h0M12 17h0M15 17h0"]} {...p} />,
};

window.I = I;

// ------------ Colapso de painéis (esconder/mostrar conteúdo) ------------
function useCollapsible(initial = false) {
  const [collapsed, setCollapsed] = React.useState(initial);
  const toggle = React.useCallback(() => setCollapsed(c => !c), []);
  return { collapsed, toggle };
}
function CollapseToggle({ collapsed, onToggle }) {
  return (
    <button type="button" className="panel-collapse" onClick={onToggle}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Mostrar conteúdo" : "Esconder conteúdo"}
            title={collapsed ? "Mostrar conteúdo" : "Esconder conteúdo"}>
      <I.chevD size={16} className="panel-collapse-ico" />
    </button>
  );
}
Object.assign(window, { useCollapsible, CollapseToggle });
