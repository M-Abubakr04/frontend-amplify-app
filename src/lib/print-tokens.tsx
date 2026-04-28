// ── Shared print design tokens ────────────────────────────────────────────────
// Import T and/or PRINT_STYLES wherever you need consistent print styling.

export const T = {
  fontFamily: 'Georgia, "Times New Roman", serif',
  color: {
    dark: "#0f172a",
    mid: "#475569",
    muted: "#64748b",
    faint: "#94a3b8",
    blue: "#2563eb",
    border: "#e2e8f0",
    light: "#f1f5f9",
  },
  size: {
    title: "22pt",
    h3: "11pt",
    body: "10pt",
    label: "8pt",
    th: "7.5pt",
    footer: "8pt",
  },
} as const;

// ── Print stylesheet (no Tailwind — pure pt units) ────────────────────────────
// Pass directly to useReactToPrint's pageStyle prop.
// Do NOT wrap in @media print — react-to-print's iframe is already print-only.
export const PRINT_STYLES = `
    @page { margin: 0.75in; size: A4; }
  
    body {
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      margin: 0; padding: 0;
      background: white;
      color: ${T.color.dark};
      font-family: ${T.fontFamily};
      font-size: ${T.size.body};
      line-height: 1.5;
    }
  
    /* Header */
    .print-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      border-bottom: 1.5pt solid ${T.color.dark};
      padding-bottom: 10pt;
      margin-bottom: 0;
    }
  
    .print-logo {
      height: 24pt;
      width: auto;
      object-fit: contain;
    }
  
    /* Title */
    .print-title {
      font-size: ${T.size.title};
      font-weight: 700;
      line-height: 1.2;
      margin: 0 0 3pt;
      color: ${T.color.dark};
    }
  
    .print-duration {
      font-size: ${T.size.body};
      color: ${T.color.muted};
      margin: 0;
    }
  
    /* Section labels */
    .print-label {
      font-size: ${T.size.label};
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: ${T.color.blue};
      margin: 0 0 6pt;
    }
  
    /* Description */
    .print-section { margin-top: 14pt; }
    .print-description {
      font-size: ${T.size.body};
      color: ${T.color.mid};
      line-height: 1.5;
      margin: 4pt 0 0;
    }
  
    /* Exercise groups */
    .print-exercises  { margin-top: 18pt; }
    .print-sections   { margin-top: 18pt; }
    .print-section-group { margin-bottom: 14pt; break-inside: avoid; page-break-inside: avoid; }
    .print-section-label {
      font-size: ${T.size.label};
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: ${T.color.blue};
      border-bottom: 0.5pt solid ${T.color.border};
      padding-bottom: 3pt;
      margin-bottom: 8pt;
    }
  
    /* Exercise block */
    .print-exercise {
      border: 0.75pt solid ${T.color.border};
      padding: 8pt 10pt;
      margin-bottom: 6pt;
      break-inside: avoid;
      page-break-inside: avoid;
    }
  
    .print-exercise-header {
      display: flex;
      align-items: center;
      gap: 8pt;
      margin-bottom: 6pt;
    }
  
    .print-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 14pt;
      height: 14pt;
      border-radius: 50%;
      background: ${T.color.light};
      color: ${T.color.mid};
      font-size: 7pt;
      font-weight: 700;
      flex-shrink: 0;
    }
  
    .print-exercise-title {
      font-size: ${T.size.h3};
      font-weight: 600;
      color: ${T.color.dark};
      margin: 0;
    }
  
    /* Table */
    .print-table-wrap { padding-left: 22pt; }
  
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: ${T.size.body};
      margin-top: 4pt;
    }
  
    thead tr { border-bottom: 1pt solid ${T.color.border}; }
  
    th {
      font-size: ${T.size.th};
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: ${T.color.faint};
      padding: 0 0 4pt;
      text-align: left;
    }
  
    td {
      padding: 4pt 0;
      color: ${T.color.mid};
      border-bottom: 0.5pt solid #f8fafc;
    }
  
    td:first-child { font-weight: 600; color: #1e293b; }
  
    /* Footer */
    .print-footer {
      margin-top: 32pt;
      border-top: 0.5pt solid ${T.color.border};
      padding-top: 8pt;
      display: flex;
      justify-content: space-between;
      font-size: ${T.size.footer};
      color: ${T.color.faint};
    }
  `;
