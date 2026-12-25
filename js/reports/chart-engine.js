/**
 * ============================================================================
 * MODUL: js/reports/chart-engine.js
 * ANSVAR: Gemensam interaktiv SVG-diagramritare, legender och hovringsrutor.
 * BEROENDEN: Inga
 * PUBLIKA FUNKTIONER: GRAF_FARGER, beraknaMedianTal(), visaGrafTooltip(),
 *                     doljGrafTooltip(), ritaSvgDiagram()
 * ============================================================================
 */
const GRAF_FARGER = [
  "#38bdf8", "#f59e0b", "#10b981", "#ef4444", "#a855f7",
  "#ec4899", "#14b8a6", "#f97316", "#6366f1", "#84cc16"
];

function beraknaMedianTal(lista) {
  if (!lista || lista.length === 0) return 0;
  const s = [...lista].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 !== 0 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

function visaGrafTooltip(evt, namn, etikett, varde) {
  let tip = document.getElementById("foeGrafTooltip");
  if (!tip) {
    tip = document.createElement("div");
    tip.id = "foeGrafTooltip";
    tip.style.cssText = "position:fixed;z-index:9999;pointer-events:none;background:#0f172a;border:1px solid #38bdf8;color:#f8fafc;padding:6px 10px;border-radius:7px;font-size:0.8rem;box-shadow:0 8px 20px rgba(0,0,0,0.6);white-space:nowrap;";
    document.body.appendChild(tip);
  }
  tip.innerHTML = `<div style="font-weight:700;color:#38bdf8;">${namn}</div><div style="color:#cbd5e1;">${etikett}: <b>${Number(varde).toLocaleString("sv-SE")}</b></div>`;
  tip.style.display = "block";
  tip.style.left = `${Math.min(window.innerWidth - tip.offsetWidth - 12, evt.clientX + 12)}px`;
  tip.style.top = `${Math.max(12, evt.clientY - 38)}px`;
}

function doljGrafTooltip() {
  const tip = document.getElementById("foeGrafTooltip");
  if (tip) tip.style.display = "none";
}

function ritaSvgDiagram(container, xLista, serier, doldSet, toggleFnNamn, kortaDatum = true) {
  let html = `<div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;">`;
  serier.forEach(s => {
    const arDold = doldSet.has(s.id);
    html += `<button type="button" onclick="${toggleFnNamn}('${s.id.replace(/'/g, "\\'")}')" style="display:inline-flex; align-items:center; gap:6px; padding:4px 10px; border-radius:999px; cursor:pointer; font-size:0.8rem; border:1px solid ${arDold ? "#334155" : s.farg}; background:${arDold ? "transparent" : "rgba(255,255,255,0.06)"}; color:${arDold ? "#64748b" : "#f8fafc"}; font-weight:${s.tjock ? "700" : "400"};"><span style="width:9px; height:9px; border-radius:50%; background:${arDold ? "#475569" : s.farg};"></span>${s.namn}</button>`;
  });
  html += `</div>`;

  const synligaSerier = serier.filter(s => !doldSet.has(s.id));
  const allaVarden = synligaSerier.flatMap(s => s.varden);
  const maxVal = Math.max(10, ...allaVarden);

  const W = 860, H = 330;
  const padL = 68, padR = 26, padT = 22, padB = 44;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const getX = i => xLista.length <= 1 ? padL + plotW / 2 : padL + (i / (xLista.length - 1)) * plotW;
  const getY = v => padT + plotH - (v / maxVal) * plotH;

  let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; max-height:370px; overflow:visible;">`;

  for (let i = 0; i <= 4; i++) {
    const v = Math.round((maxVal / 4) * i);
    const y = getY(v);
    svg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#1e293b" stroke-width="1"/>`;
    svg += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#64748b" font-size="11">${v.toLocaleString("sv-SE")}</text>`;
  }

  const steg = xLista.length > 10 ? Math.ceil(xLista.length / 10) : 1;
  xLista.forEach((d, i) => {
    if (i % steg === 0 || i === xLista.length - 1) {
      const x = getX(i);
      const etikett = (kortaDatum && /^\d{4}-\d{2}-\d{2}$/.test(d)) ? d.slice(5) : String(d).slice(0, 14);
      svg += `<text x="${x}" y="${H - 12}" text-anchor="middle" fill="#94a3b8" font-size="11">${etikett}</text>`;
    }
  });

  synligaSerier.forEach(s => {
    const punkter = s.varden.map((v, i) => `${getX(i)},${getY(v)}`).join(" ");
    const sw = s.tjock ? "3.6" : "2.3";
    if (s.varden.length > 1) {
      svg += `<polyline fill="none" stroke="${s.farg}" stroke-width="${sw}" stroke-linejoin="round" points="${punkter}"/>`;
    }
    const safeNamn = s.namn.replace(/'/g, "\\'").replace(/"/g, "&quot;");
    s.varden.forEach((v, i) => {
      const cx = getX(i);
      const cy = getY(v);
      const r = s.tjock ? "5.5" : "4.2";
      const safeEtikett = String(xLista[i]).replace(/'/g, "\\'").replace(/"/g, "&quot;");
      svg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${s.farg}" stroke="#0f172a" stroke-width="1.5" style="cursor:pointer;" onmousemove="visaGrafTooltip(evt,'${safeNamn}','${safeEtikett}',${v})" onmouseleave="doljGrafTooltip()"></circle>`;
    });
  });

  svg += `</svg>`;
  container.innerHTML = html + `<div style="overflow-x:auto;">${svg}</div>`;
}
