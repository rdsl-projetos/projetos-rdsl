// =============================================================
//  Ícones extras usados pelo shell ERP
//  Carregado depois de icons.jsx — apenas acrescenta ao objeto I.
// =============================================================

const ErpIcon = ({ d, size = 14, stroke = 1.7, ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
       stroke="currentColor" strokeWidth={stroke}
       strokeLinecap="round" strokeLinejoin="round" {...rest}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

Object.assign(window.I, {
  users:    (p) => <ErpIcon d={["M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", "M23 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"]} {...p} />,
  ticket:   (p) => <ErpIcon d={["M3 9V7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2a2 2 0 0 0 0 4v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2a2 2 0 0 0 0-4Z", "M13 6v2", "M13 11v2", "M13 16v2"]} {...p} />,
  shield:   (p) => <ErpIcon d={["M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z", "M9 12l2 2 4-4"]} {...p} />,
  folder:   (p) => <ErpIcon d={["M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"]} {...p} />,
  logout:   (p) => <ErpIcon d={["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "M16 17l5-5-5-5", "M21 12H9"]} {...p} />,
  key:      (p) => <ErpIcon d={["M15 2a7 7 0 0 0-6.75 8.84L2 17.09V22h4.91l6.25-6.25A7 7 0 1 0 15 2Z", "M16.5 7.5h.01"]} {...p} />,
  refresh:  (p) => <ErpIcon d={["M3 12a9 9 0 0 1 15.3-6.4L21 8", "M21 3v5h-5", "M21 12a9 9 0 0 1-15.3 6.4L3 16", "M3 21v-5h5"]} {...p} />,
  copy:     (p) => <ErpIcon d={["M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1Z", "M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"]} {...p} />,
  clock:    (p) => <ErpIcon d={["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 7v5l3 2"]} {...p} />,
});
