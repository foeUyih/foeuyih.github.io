/**
 * ============================================================================
 * MODUL: js/reports/serverpuls-trends.js
 * ANSVAR: Enhetlig "Min stad"-instrumentpanel (#analysKpiRad) för samtliga 5
 *         analysflikar, 14-dagars ISF-cykeltrend, nya spelare ur `import_logg`
 *         samt Slagfältsomgångs- och Månadsöversikt som egen vy i Serverpuls.
 * BEROENDEN: api.js (supabaseGet), chart-engine.js (ritaSvgDiagram), db.
 * ============================================================================
 */

let importLoggCache = null;

async function hamtaImportLoggHistorik() {
  if (Array.isArray(importLoggCache)) return importLoggCache;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/import_logg?typ=eq.strider&select=varld_id,strids_datum,antal_rader,nya_spelare&order=strids_datum.asc`, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } }); const rader = res.ok ? await res.json() : [];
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
  return `<span style="color:${farg};font-weight:600;">${pil} ${tecken}${diffPct.toFixed(1).replace(".", ",")}% vs föreg. 14 dgr</span>`;
}
function hamtaEllerSkapaAnalysKpiRad() {
  let rad = document.getElementById("analysKpiRad");
  if (!rad) {
    rad = document.createElement("div");
    rad.id = "analysKpiRad";
    rad.className = "stad-kort-grid";
    rad.style.cssText = "padding:10px 14px;background:#131c31;border-left:1px solid rgba(51,65,85,0.72);border-right:1px solid rgba(51,65,85,0.72);border-bottom:1px solid rgba(56,189,248,0.22);margin:0;";
    const utskriftEl = document.getElementById("utskriftPanel");
    if (utskriftEl && utskriftEl.parentNode) {
      utskriftEl.parentNode.insertBefore(rad, utskriftEl);
    }
  }
  return rad;
}

function beraknaFlikNyckeltal() {
  const sasong = document.getElementById("sasongVal")?.value || "ALLA";
  const fran = document.getElementById("franDatum")?.value || "";
  const till = document.getElementById("tillDatum")?.value || "";
  const minD = fran <= till ? fran : till;
  const maxD = fran <= till ? till : fran;
  const egetLagSok = (document.getElementById("stjarnLag")?.value || "").trim().toLowerCase();

  const periodData = (Array.isArray(db?.logg) ? db.logg : []).filter(r =>
    (sasong === "ALLA" || r.sasongId === sasong) &&
    (!minD || r.datum >= minD) &&
    (!maxD || r.datum <= maxD) &&
    (Number(r.strider) || 0) > 0
  );

  const impMap = new Map();
  let totStrider = 0;
  let bastaDag = { namn: "–", strider: 0 };

  for (const r of periodData) {
    const s = Number(r.strider) || 0;
    totStrider += s;
    const impObj = db?.imperier?.[r.impId];
    const impNamn = typeof impObj === "object" && impObj !== null ? (impObj.namn || r.impId) : String(impObj || r.impId || "Okänt");
    if (r.impId && impNamn !== "Okänt") {
      impMap.set(impNamn, (impMap.get(impNamn) || 0) + s);
    }
    const spObj = db?.spelare?.[r.spelareId];
    const spNamn = typeof spObj === "object" && spObj !== null ? (spObj.namn || r.spelareId) : String(spObj || r.spelareId || "Okänd");
    if (s > bastaDag.strider) bastaDag = { namn: spNamn, strider: s };
  }

  const impSorterad = [...impMap.entries()].sort((a, b) => b[1] - a[1]);
  const spLista = typeof aggregeraSpelare === "function"
    ? aggregeraSpelare(periodData, maxD || till)
    : [];

  let egetLagInfo = { plats: null, namn: "", strider: 0 };
  if (egetLagSok) {
    const idx = impSorterad.findIndex(([n]) => n.toLowerCase().includes(egetLagSok));
    if (idx >= 0) {
      egetLagInfo = { plats: idx + 1, namn: impSorterad[idx][0], strider: impSorterad[idx][1] };
    }
  }

  return { totStrider, impSorterad, spLista, bastaDag, egetLagInfo };
}

function beraknaKvantumNyckeltal() {
  const fran = document.getElementById("franDatum")?.value || "";
  const till = document.getElementById("tillDatum")?.value || "";
  const minD = fran <= till ? fran : till;
  const maxD = fran <= till ? till : fran;
  const egetLagSok = (document.getElementById("stjarnLag")?.value || "").trim().toLowerCase();

  const kvLista = (Array.isArray(db?.kvantum) ? db.kvantum : []).filter(k =>
    k.datum && (!minD || k.datum >= minD) && (!maxD || k.datum <= maxD)
  );

  const impMap = new Map();
  let totQiStrider = 0;
  for (const k of kvLista) {
    const d = Math.max(0, Number(k.deltaStrider) || 0);
    totQiStrider += d;
    const namn = k.impNamn || db?.imperier?.[k.impId]?.namn || k.impId || "Okänt";
    impMap.set(namn, (impMap.get(namn) || 0) + d);
  }
  const impSorterad = [...impMap.entries()].sort((a, b) => b[1] - a[1]);
  let egetLagInfo = { plats: null, namn: "", strider: 0 };
  if (egetLagSok) {
    const idx = impSorterad.findIndex(([n]) => n.toLowerCase().includes(egetLagSok));
    if (idx >= 0) {
      egetLagInfo = { plats: idx + 1, namn: impSorterad[idx][0], strider: impSorterad[idx][1] };
    }
  }
  return { totQiStrider, impSorterad, egetLagInfo };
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
  const serverEtikett = varld === "kamp" ? "Hela Sverige" : varld.toUpperCase();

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
    const perKrigare = kTrend.nuSnitt > 0 ? Math.round(sTrend.nuSnitt / kTrend.nuSnitt) : 0;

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

    let detaljHtml = `Totalt ${totNya.toLocaleString("sv-SE")} nya reg.`;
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
        <div style="color:#94a3b8;font-size:0.74rem;">⚔️ Stridstrend – ${serverEtikett} (14 dgr)</div>
        <div><b>${sTrend.nuSnitt.toLocaleString("sv-SE")}</b> strider/dag</div>
        <div style="font-size:0.74rem;">${formateraTrendBadge(sTrend.diffPct)}</div>
      </div>
      <div class="stad-kort">
        <div style="color:#94a3b8;font-size:0.74rem;">👥 Krigartrend – ${serverEtikett} (14 dgr)</div>
        <div><b>${kTrend.nuSnitt.toLocaleString("sv-SE")}</b> krigare/dag</div>
        <div style="font-size:0.74rem;">${formateraTrendBadge(kTrend.diffPct)}</div>
      </div>
      <div class="stad-kort">
        <div style="color:#94a3b8;font-size:0.74rem;">⚡ Intensitet (14 dgr)</div>
        <div><b style="color:#fbbf24;">${perKrigare.toLocaleString("sv-SE")}</b> strider / krigare &amp; dag</div>
      </div>
      <div class="stad-kort">
        <div style="color:#94a3b8;font-size:0.74rem;">🌱 Nya krigare (${senasteImpDatum || "import"})</div>
        <div><b style="color:#34d399;">+${senasteNya.toLocaleString("sv-SE")} nya</b> <span style="font-size:0.74rem;color:#cbd5e1;">(${detaljHtml})</span></div>
      </div>`;
    return;
  }

  if (flik === "kvantum_topp" || flik === "kvantum_snitt" || flik === "grp_kvantum" || flik === "kvantum" || flik === "kurvor_qi") {
    const kv = beraknaKvantumNyckeltal();
    const ettaKv = kv.impSorterad[0] || ["–", 0];
    const snittKv = kv.impSorterad.length > 0 ? Math.round(kv.totQiStrider / kv.impSorterad.length) : 0;
    const lagKvText = kv.egetLagInfo.plats
      ? `#${kv.egetLagInfo.plats} ${escapeHtml(kv.egetLagInfo.namn)} (${kv.egetLagInfo.strider.toLocaleString("sv-SE")})`
      : "Ange Eget lag (⭐) i filtret";

    rad.innerHTML = `
      <div class="stad-kort">
        <div style="color:#94a3b8;font-size:0.74rem;">🌀 Ledande Kvantum-lag (${serverEtikett})</div>
        <div><b style="color:#c084fc;">${escapeHtml(ettaKv[0])}</b> (${ettaKv[1].toLocaleString("sv-SE")} strider)</div>
      </div>
      <div class="stad-kort">
        <div style="color:#94a3b8;font-size:0.74rem;">⭐ Ditt lags Kvantum-insats</div>
        <div><b style="color:#fde68a;">${lagKvText}</b></div>
      </div>
      <div class="stad-kort">
        <div style="color:#94a3b8;font-size:0.74rem;">⚡ Total Kvantum-volym</div>
        <div><b style="color:#a855f7;">${kv.totQiStrider.toLocaleString("sv-SE")}</b> QI-strider (${kv.impSorterad.length} lag)</div>
      </div>
      <div class="stad-kort">
        <div style="color:#94a3b8;font-size:0.74rem;">⚖️ Snitt per Kvantum-lag</div>
        <div><b style="color:#2dd4bf;">${snittKv.toLocaleString("sv-SE")}</b> QI-strider/lag</div>
      </div>`;
    return;
  }
  const nyckel = beraknaFlikNyckeltal();
  const ettaImp = nyckel.impSorterad[0] || ["–", 0];
  const ettaSp = nyckel.spLista[0] || { namn: "–", totStrider: 0 };
  const snittLag = nyckel.impSorterad.length > 0 ? Math.round(nyckel.totStrider / nyckel.impSorterad.length) : 0;
  const snittSp = nyckel.spLista.length > 0 ? Math.round(nyckel.totStrider / nyckel.spLista.length) : 0;

  if (flik === "spelare" || flik === "medlemmar" || flik === "effektivitet" || flik === "hojdpunkter" || flik === "duell" || flik === "form" || flik === "kurvor_sp") {
    rad.innerHTML = `
      <div class="stad-kort">
        <div style="color:#94a3b8;font-size:0.74rem;">👑 Periodens #1 (${serverEtikett})</div>
        <div><b style="color:#fbbf24;">${escapeHtml(ettaSp.namn)}</b> (${(Number(ettaSp.totStrider) || 0).toLocaleString("sv-SE")})</div>
      </div>
      <div class="stad-kort">
        <div style="color:#94a3b8;font-size:0.74rem;">🔥 Högsta enskilda dag</div>
        <div><b style="color:#f87171;">${escapeHtml(nyckel.bastaDag.namn)}</b> (${nyckel.bastaDag.strider.toLocaleString("sv-SE")})</div>
      </div>
      <div class="stad-kort">
        <div style="color:#94a3b8;font-size:0.74rem;">👥 Aktiva krigare &amp; Snitt</div>
        <div><b style="color:#2dd4bf;">${nyckel.spLista.length.toLocaleString("sv-SE")} st</b> • <b>${snittSp.toLocaleString("sv-SE")}/sp</b></div>
      </div>
      <div class="stad-kort">
        <div style="color:#94a3b8;font-size:0.74rem;">⚔️ Total stridsvolym</div>
        <div><b style="color:#38bdf8;">${nyckel.totStrider.toLocaleString("sv-SE")}</b> strider</div>
      </div>`;
    return;
  }

  const lagText = nyckel.egetLagInfo.plats
    ? `#${nyckel.egetLagInfo.plats} ${escapeHtml(nyckel.egetLagInfo.namn)} (${nyckel.egetLagInfo.strider.toLocaleString("sv-SE")})`
    : "Ange Eget lag (⭐) i filtret";

  rad.innerHTML = `
    <div class="stad-kort">
      <div style="color:#94a3b8;font-size:0.74rem;">🏆 Ledande imperium (${serverEtikett})</div>
      <div><b style="color:#fbbf24;">${escapeHtml(ettaImp[0])}</b> (${ettaImp[1].toLocaleString("sv-SE")})</div>
    </div>
    <div class="stad-kort">
      <div style="color:#94a3b8;font-size:0.74rem;">⭐ Ditt bevakade lag</div>
      <div><b style="color:#fde68a;">${lagText}</b></div>
    </div>
    <div class="stad-kort">
      <div style="color:#94a3b8;font-size:0.74rem;">⚔️ Total volym i perioden</div>
      <div><b style="color:#38bdf8;">${nyckel.totStrider.toLocaleString("sv-SE")}</b> strider (${nyckel.impSorterad.length} lag)</div>
    </div>
    <div class="stad-kort">
      <div style="color:#94a3b8;font-size:0.74rem;">⚖️ Snitt per imperium</div>
      <div><b style="color:#2dd4bf;">${snittLag.toLocaleString("sv-SE")}</b> strider/lag</div>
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




