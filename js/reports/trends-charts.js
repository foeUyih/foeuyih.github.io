/**
 * ============================================================================
 * MODUL: js/reports/trends-charts.js
 * ANSVAR: Renderar trendkurvor för nya aktiva spelare (import_logg) samt
 *         månadsöversikt och serverpulsdiagram under fliken Serverpuls.
 * BEROENDEN: utils.js, formatters.js, serverpuls-trends.js, chart-engine.js.
 * PUBLIKA FUNKTIONER: ritaNyaSpelarePulsKurva(), ritaServerpulsManadsOversikt()
 * ANVÄNDS AV: serverpuls-trends.js, charts.js, varldskamp.js.
 * ============================================================================
 */

async function ritaNyaSpelarePulsKurva() {
  const container = document.getElementById("pulsContainer");
  const legendEl = document.getElementById("pulsLegend");
  if (!container) return;

  const varld = document.getElementById("varldVal")?.value || "se5";
  const franDatum = document.getElementById("franDatum")?.value || "";
  const tillDatum = document.getElementById("tillDatum")?.value || "";
  const rader = await hamtaImportLoggHistorik();

  const filtrerade = rader.filter(r =>
    (varld === "kamp" || String(r.varld_id || "").toLowerCase() === varld.toLowerCase()) &&
    (!franDatum || r.strids_datum >= franDatum) &&
    (!tillDatum || r.strids_datum <= tillDatum)
  );

  const perDag = new Map();
  for (const r of filtrerade) {
    if (!r.strids_datum) continue;
    perDag.set(r.strids_datum, (perDag.get(r.strids_datum) || 0) + (Number(r.nya_spelare) || 0));
  }
  const datumLista = [...perDag.keys()].sort();
  if (datumLista.length === 0) {
    if (legendEl) legendEl.innerHTML = "";
    container.innerHTML = "<p style='color:#94a3b8;'>Ingen historik för nya spelare i valt intervall ännu.</p>";
    return;
  }

  const varden = datumLista.map(d => perDag.get(d));
  const trend14 = beraknaGlidande14DagarsSnitt(varden);
  const snitt = Math.round(varden.reduce((a, b) => a + b, 0) / varden.length);
  if (legendEl) {
    legendEl.innerHTML = `Dagssnitt: <b>${snitt.toLocaleString("sv-SE")}</b> nya krigare/dag • Totalt i perioden: <b>${varden.reduce((a, b) => a + b, 0).toLocaleString("sv-SE")}</b>`;
  }

  const serier = [
    { id: "nyaSpelareDag", namn: "🌱 Nya aktiva krigare / dag", farg: "#10b981", varden },
    { id: "nyaSpelareTrend14", namn: "📈 14-dagars ISF-snitt (trend)", farg: "#fbbf24", varden: trend14, tjock: true }
  ];

  if (typeof ritaSvgDiagram === "function") {
    ritaSvgDiagram(container, datumLista, serier, doldPulsSerie, "vaxlaPulsSerie", true);
  }
}

async function ritaServerpulsManadsOversikt(iContainer = false) {
  const container = document.getElementById("pulsContainer");
  const legendEl = document.getElementById("pulsLegend");
  const gammalBox = document.getElementById("serverpulsManadBox");
  if (gammalBox) gammalBox.remove();
  if (!iContainer || !container) return;

  const varld = document.getElementById("varldVal")?.value || "se5";
  const logg = Array.isArray(db?.logg) ? db.logg : [];
  const perDag = new Map();
  const perSasong = new Map();

  for (const r of logg) {
    if (!r.datum || (Number(r.strider) || 0) <= 0) continue;
    if (!perDag.has(r.datum)) perDag.set(r.datum, { strider: 0, spelare: new Set(), sasongId: r.sasongId || "" });
    const d = perDag.get(r.datum);
    d.strider += Number(r.strider) || 0;
    d.spelare.add(r.spelareId);
  }

  const impRader = await hamtaImportLoggHistorik();
  const nyaPerDag = new Map();
  for (const r of impRader) {
    if (varld !== "kamp" && String(r.varld_id || "").toLowerCase() !== varld.toLowerCase()) continue;
    if (!r.strids_datum) continue;
    nyaPerDag.set(r.strids_datum, (nyaPerDag.get(r.strids_datum) || 0) + (Number(r.nya_spelare) || 0));
  }

  const manader = new Map();
  for (const [datum, info] of perDag.entries()) {
    const nya = nyaPerDag.get(datum) || 0;
    const ym = datum.slice(0, 7);
    if (!manader.has(ym)) manader.set(ym, { dgr: 0, strider: 0, spelareSum: 0, nya: 0 });
    const m = manader.get(ym);
    m.dgr += 1;
    m.strider += info.strider;
    m.spelareSum += info.spelare.size;
    m.nya += nya;

    const sid = info.sasongId || "Okänd";
    if (!perSasong.has(sid)) perSasong.set(sid, { dgr: 0, strider: 0, spelareSum: 0, nya: 0, minD: datum, maxD: datum });
    const s = perSasong.get(sid);
    s.dgr += 1;
    s.strider += info.strider;
    s.spelareSum += info.spelare.size;
    s.nya += nya;
    if (datum < s.minD) s.minD = datum;
    if (datum > s.maxD) s.maxD = datum;
  }

  const byggRader = (lista, arSasong) => lista.map(([nyckel, m]) => {
    const snittStr = Math.round(m.strider / m.dgr);
    const snittSp = Math.round(m.spelareSum / m.dgr);
    const perKrigare = snittSp > 0 ? Math.round(snittStr / snittSp) : 0;
    const etikett = arSasong ? `${nyckel} <span style="color:#94a3b8;font-size:0.74rem;">(${m.minD} → ${m.maxD})</span>` : nyckel;
    return `<tr style="border-bottom:1px solid rgba(51,65,85,0.45);">
      <td style="padding:6px 8px;font-weight:700;color:#f8fafc;">${etikett}</td>
      <td style="padding:6px 8px;text-align:right;color:#94a3b8;">${m.dgr} dgr</td>
      <td style="padding:6px 8px;text-align:right;color:#38bdf8;font-weight:600;">${snittStr.toLocaleString("sv-SE")}</td>
      <td style="padding:6px 8px;text-align:right;color:#e2e8f0;">${snittSp.toLocaleString("sv-SE")}</td>
      <td style="padding:6px 8px;text-align:right;color:#fbbf24;">${perKrigare.toLocaleString("sv-SE")}</td>
      <td style="padding:6px 8px;text-align:right;color:#34d399;font-weight:600;">+${m.nya.toLocaleString("sv-SE")}</td>
    </tr>`;
  }).join("");

  const sasongLista = [...perSasong.entries()].filter(([k]) => k && k !== "Okänd").sort((a, b) => b[1].maxD.localeCompare(a[1].maxD));
  const manadLista = [...manader.entries()].sort((a, b) => b[0].localeCompare(a[0]));

  const tabellHuvud = `<thead><tr style="border-bottom:1px solid #334155;color:#94a3b8;">
    <th style="padding:6px 8px;text-align:left;">Period</th>
    <th style="padding:6px 8px;text-align:right;">Mätdagar</th>
    <th style="padding:6px 8px;text-align:right;">Snitt strider/dag</th>
    <th style="padding:6px 8px;text-align:right;">Snitt krigare/dag</th>
    <th style="padding:6px 8px;text-align:right;">Strider / krigare</th>
    <th style="padding:6px 8px;text-align:right;">Nya krigare</th>
  </tr></thead>`;

  if (legendEl) legendEl.innerHTML = "Jämförelse av hela 14-dagars slagfältsomgångar och kalendermånader";
  container.innerHTML = `
    ${sasongLista.length > 0 ? `<h3 style="margin:0 0 8px 0;font-size:0.92rem;color:#38bdf8;">🏆 Slagfältsomgångar (ISF-cykler)</h3><div style="overflow-x:auto;margin-bottom:14px;"><table style="width:100%;border-collapse:collapse;font-size:0.82rem;">${tabellHuvud}<tbody>${byggRader(sasongLista, true)}</tbody></table></div>` : ""}
    ${manadLista.length > 0 ? `<h3 style="margin:0 0 8px 0;font-size:0.92rem;color:#2dd4bf;">📅 Månadsöversikt &amp; Långtidstrend</h3><div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:0.82rem;">${tabellHuvud}<tbody>${byggRader(manadLista, false)}</tbody></table></div>` : ""}`;
}

// --- Håll KPI-raden 100 % synkad vid varje ändring av filter, värld, säsong, datum eller flik ---
window.addEventListener("DOMContentLoaded", () => {
  const triggerSync = () => {
    setTimeout(() => {
      if (typeof uppdateraAnalysKpiRad === "function" && typeof aktivFlik === "string") {
        uppdateraAnalysKpiRad(aktivFlik);
      }
    }, 120);
  };

  ["varldVal", "sasongVal", "franDatum", "tillDatum"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", triggerSync);
  });

  const lagEl = document.getElementById("stjarnLag");
  if (lagEl) {
    lagEl.addEventListener("input", triggerSync);
    lagEl.addEventListener("change", triggerSync);
  }

  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", triggerSync);
  });
});
