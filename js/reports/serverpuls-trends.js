/**
 * ============================================================================
 * MODUL: js/reports/serverpuls-trends.js
 * ANSVAR: Enhetlig 3-vånings KPI-rad (#analysKpiRad) för samtliga 5 analysflikar,
 *         14-dagars ISF-cykeltrend, nya spelare ur `import_logg` samt
 *         Slagfältsomgångs- och Månadsöversikt.
 * BEROENDEN: api.js (supabaseGet), chart-engine.js (ritaSvgDiagram), db.
 * ============================================================================
 */

let importLoggCache = null;

async function hamtaImportLoggHistorik() {
  if (Array.isArray(importLoggCache)) return importLoggCache;
  try {
    const rader = await supabaseGet("import_logg?typ=eq.strider&select=varld_id,strids_datum,antal_rader,nya_spelare&order=strids_datum.asc").catch(() => []);
    importLoggCache = Array.isArray(rader) ? rader : [];
  } catch {
    importLoggCache = [];
  }
  return importLoggCache;
}

function beraknaGlidande14DagarsSnitt(varden) {
  return varden.map((_, idx) => {
    const start = Math.max(0, idx - 13);
    const del = varden.slice(start, idx + 1);
    const summa = del.reduce((a, b) => a + b, 0);
    return Math.round(summa / del.length);
  });
}

function berakna14DagarsTrend(varden) {
  if (!Array.isArray(varden) || varden.length === 0) return { nuSnitt: 0, foreSnitt: null, diffPct: null };
  const n = varden.length;
  const senaste = varden.slice(Math.max(0, n - 14));
  const nuSnitt = Math.round(senaste.reduce((a, b) => a + b, 0) / senaste.length);
  if (n < 15) return { nuSnitt, foreSnitt: null, diffPct: null };
  const foregaende = varden.slice(Math.max(0, n - 28), n - 14);
  const foreSnitt = Math.round(foregaende.reduce((a, b) => a + b, 0) / foregaende.length);
  const diffPct = foreSnitt > 0 ? Math.round(((nuSnitt - foreSnitt) / foreSnitt) * 1000) / 10 : null;
  return { nuSnitt, foreSnitt, diffPct };
}

function formateraTrendBadge(diffPct) {
  if (diffPct === null || Number.isNaN(diffPct)) return '<span style="color:#94a3b8;">Första 14-dagars ISF-cykeln</span>';
  const pil = diffPct > 2 ? "↗️" : diffPct < -2 ? "↘️" : "➡️";
  const farg = diffPct > 2 ? "#34d399" : diffPct < -2 ? "#f87171" : "#cbd5e1";
  const tecken = diffPct > 0 ? "+" : "";
  return `<span style="color:${farg};font-weight:600;">${pil} ${tecken}${diffPct.toFixed(1).replace(".", ",")}% vs föreg. ISF-cykel (14 dgr)</span>`;
}
function hamtaEllerSkapaAnalysKpiRad() {
  let rad = document.getElementById("analysKpiRad");
  if (!rad) {
    rad = document.createElement("div");
    rad.id = "analysKpiRad";
    rad.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;padding:10px 14px;background:#11192e;border-left:1px solid rgba(51,65,85,0.72);border-right:1px solid rgba(51,65,85,0.72);border-bottom:1px solid rgba(56,189,248,0.2);";
    const utskriftEl = document.getElementById("utskriftPanel");
    if (utskriftEl && utskriftEl.parentNode) {
      utskriftEl.parentNode.insertBefore(rad, utskriftEl);
    }
  }
  return rad;
}

async function uppdateraAnalysKpiRad(flik) {
  const rad = hamtaEllerSkapaAnalysKpiRad();
  if (!rad) return;

  if (flik === "byggnader" || flik === "minstad" || flik === "regler") {
    rad.style.display = "none";
    return;
  }
  rad.style.display = "grid";

  const varldEl = document.getElementById("varldVal");
  const varld = varldEl ? varldEl.value : "se5";
  const varldNamn = varldEl ? (varldEl.options[varldEl.selectedIndex]?.text || varld.toUpperCase()) : varld.toUpperCase();
  const fran = document.getElementById("franDatum")?.value || "";
  const till = document.getElementById("tillDatum")?.value || "";
  const egetLag = (document.getElementById("stjarnLag")?.value || "").trim();

  if (flik === "serverpuls") {
    const logg = Array.isArray(db?.logg) ? db.logg : [];
    const perDag = new Map();
    for (const r of logg) {
      if (!r.datum || (Number(r.strider) || 0) <= 0) continue;
      if (!perDag.has(r.datum)) perDag.set(r.datum, { strider: 0, spelare: new Set() });
      const d = perDag.get(r.datum);
      d.strider += Number(r.strider) || 0;
      d.spelare.add(r.spelareId);
    }
    const datumLista = [...perDag.keys()].sort();
    const stridArr = datumLista.map(d => perDag.get(d).strider);
    const spArr = datumLista.map(d => perDag.get(d).spelare.size);

    const sTrend = berakna14DagarsTrend(stridArr);
    const kTrend = berakna14DagarsTrend(spArr);

    const impRader = await hamtaImportLoggHistorik();
    const filtreradeImp = impRader.filter(r => varld === "kamp" || String(r.varld_id || "").toLowerCase() === varld.toLowerCase());
    const perImpDag = new Map();
    for (const r of filtreradeImp) {
      const d = r.strids_datum;
      if (!d) continue;
      perImpDag.set(d, (perImpDag.get(d) || 0) + (Number(r.nya_spelare) || 0));
    }
    const impDatum = [...perImpDag.keys()].sort();
    const senasteImpDatum = impDatum[impDatum.length - 1] || "";
    const senasteNya = senasteImpDatum ? perImpDag.get(senasteImpDatum) : 0;
    const totNya = [...perImpDag.values()].reduce((a, b) => a + b, 0);

    let detaljHtml = `Totalt ${totNya.toLocaleString("sv-SE")} nya reg. sedan start`;
    if (varld === "kamp" && senasteImpDatum) {
      const perServer = filtreradeImp
        .filter(r => r.strids_datum === senasteImpDatum)
        .sort((a, b) => String(a.varld_id).localeCompare(String(b.varld_id)))
        .map(r => `${String(r.varld_id).toUpperCase()}: ${Number(r.nya_spelare) || 0}`)
        .join(" • ");
      if (perServer) detaljHtml = perServer;
    }

    rad.innerHTML = `
      <div class="stad-kort">
        <div style="color:#94a3b8;font-size:0.74rem;">⚔️ Stridstrend (14-dagars ISF-cykel)</div>
        <div style="font-size:0.95rem;"><b>${sTrend.nuSnitt.toLocaleString("sv-SE")}</b> <span style="font-size:0.78rem;color:#cbd5e1;">strider/dag</span></div>
        <div style="font-size:0.75rem;margin-top:2px;">${formateraTrendBadge(sTrend.diffPct)}</div>
      </div>
      <div class="stad-kort">
        <div style="color:#94a3b8;font-size:0.74rem;">👥 Aktiva krigare (14-dagars ISF-cykel)</div>
        <div style="font-size:0.95rem;"><b>${kTrend.nuSnitt.toLocaleString("sv-SE")}</b> <span style="font-size:0.78rem;color:#cbd5e1;">krigare/dag</span></div>
        <div style="font-size:0.75rem;margin-top:2px;">${formateraTrendBadge(kTrend.diffPct)}</div>
      </div>
      <div class="stad-kort">
        <div style="color:#94a3b8;font-size:0.74rem;">🌱 Nya krigare (${senasteImpDatum || "senaste import"})</div>
        <div style="font-size:0.95rem;"><b style="color:#34d399;">+${senasteNya.toLocaleString("sv-SE")} nya</b> <span style="font-size:0.78rem;color:#cbd5e1;">senaste dygnet</span></div>
        <div style="font-size:0.74rem;color:#cbd5e1;margin-top:2px;">${detaljHtml}</div>
      </div>`;
    return;
  }

  const aktivTabText = document.querySelector(".tab-btn.active")?.textContent?.trim() || "Analys";
  const underTabText = document.querySelector(".under-tab-btn.active")?.textContent?.trim() || "";
  const vyRubrik = underTabText ? `${aktivTabText} • ${underTabText}` : aktivTabText;

  rad.innerHTML = `
    <div class="stad-kort">
      <div style="color:#94a3b8;font-size:0.74rem;">🧭 Aktiv vy</div>
      <div style="font-size:0.9rem;font-weight:700;color:#f8fafc;">${vyRubrik}</div>
    </div>
    <div class="stad-kort">
      <div style="color:#94a3b8;font-size:0.74rem;">🌍 Värld &amp; Period</div>
      <div style="font-size:0.86rem;color:#e2e8f0;"><b>${varldNamn}</b> • ${fran || "–"} → ${till || "–"}</div>
    </div>
    <div class="stad-kort">
      <div style="color:#94a3b8;font-size:0.74rem;">⭐ Bevakat lag</div>
      <div style="font-size:0.86rem;color:#fde68a;"><b>${egetLag || "Inget lag valt (ange ovan)"}</b></div>
    </div>`;
}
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

async function ritaServerpulsManadsOversikt() {
  const vy = document.getElementById("serverpulsVy");
  if (!vy) return;
  let box = document.getElementById("serverpulsManadBox");
  if (!box) {
    box = document.createElement("div");
    box.id = "serverpulsManadBox";
    box.style.cssText = "margin-top:14px;padding-top:12px;border-top:1px solid rgba(51,65,85,0.65);";
    vy.appendChild(box);
  }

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
    return `<tr>
      <td style="padding:6px 8px;font-weight:700;color:#f8fafc;">${etikett}</td>
      <td style="padding:6px 8px;text-align:right;color:#94a3b8;">${m.dgr} dgr</td>
      <td style="padding:6px 8px;text-align:right;color:#38bdf8;font-weight:600;">${snittStr.toLocaleString("sv-SE")}</td>
      <td style="padding:6px 8px;text-align:right;color:#e2e8f0;">${snittSp.toLocaleString("sv-SE")}</td>
      <td style="padding:6px 8px;text-align:right;color:#cbd5e1;">${perKrigare.toLocaleString("sv-SE")}</td>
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

  box.innerHTML = `
    ${sasongLista.length > 0 ? `<h3 style="margin:0 0 8px 0;font-size:0.92rem;color:#38bdf8;">🏆 Slagfältsomgångar (ISF-cykler)</h3><div style="overflow-x:auto;margin-bottom:14px;"><table style="width:100%;border-collapse:collapse;font-size:0.82rem;">${tabellHuvud}<tbody>${byggRader(sasongLista, true)}</tbody></table></div>` : ""}
    ${manadLista.length > 0 ? `<h3 style="margin:0 0 8px 0;font-size:0.92rem;color:#38bdf8;">📅 Månadsöversikt &amp; Långtidstrend</h3><div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:0.82rem;">${tabellHuvud}<tbody>${byggRader(manadLista, false)}</tbody></table></div>` : ""}`;
}
