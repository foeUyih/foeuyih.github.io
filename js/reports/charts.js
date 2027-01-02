/**
 * ============================================================================
 * MODUL: js/reports/charts.js
 * ANSVAR: Dataloggik för Stridskurvor (Imperier, Kvantum, Spelare) & Serverpuls.
 * BEROENDEN: chart-engine.js, db, hamtaSasongLogg(), arStjarnLag()
 * PUBLIKA FUNKTIONER: bytKurvUrval(), bytKurvSkala(), bytPulsKurva(),
 *                     ritaKurvor(), ritaServerpuls(), vaxlaSerie(), vaxlaPulsSerie()
 * ============================================================================
 */
let aktivKurvUrval = "topp";
let aktivKurvSkala = "dag";
let aktivPulsKurva = "serverTotal";
let senastKurvNyckel = "";
const doldSerie = new Set();
const doldPulsSerie = new Set();

function bytKurvUrval(urval, btn) {
  aktivKurvUrval = urval;
  doldSerie.clear();
  document.querySelectorAll(".chart-urval").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  ritaKurvor();
}

function bytKurvSkala(skala, btn) {
  aktivKurvSkala = skala;
  doldSerie.clear();
  document.querySelectorAll(".chart-skala").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  ritaKurvor();
}

function bytPulsKurva(lage, btn) {
  document.querySelectorAll(".puls-mode").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  if (lage === "varldskamp" && typeof ritaVarldskampPuls === "function") {
    const fran = document.getElementById("franDatum").value;
    const till = document.getElementById("tillDatum").value;
    ritaVarldskampPuls(fran <= till ? fran : till, fran <= till ? till : fran);
    return;
  }
  aktivPulsKurva = lage;
  doldPulsSerie.clear();
  ritaServerpuls();
}

function vaxlaSerie(id) {
  if (doldSerie.has(id)) doldSerie.delete(id);
  else doldSerie.add(id);
  ritaKurvor();
}

function vaxlaPulsSerie(id) {
  if (doldPulsSerie.has(id)) doldPulsSerie.delete(id);
  else doldPulsSerie.add(id);
  ritaServerpuls();
}

function ritaKurvor() {
  const container = document.querySelector("#kurvorVy .chart-container");
  const infoEl = document.getElementById("chartInfoBar");
  const rubrikEl = document.getElementById("kurvRubrik");
  if (!container) return;

  const sub = typeof aktivFlik === "string" ? aktivFlik : "kurvor_imp";
  const sasong = document.getElementById("sasongVal")?.value || "ALLA";
  const fran = document.getElementById("franDatum")?.value || "";
  const till = document.getElementById("tillDatum")?.value || "";
  const minD = fran <= till ? fran : till;
  const maxD = fran <= till ? till : fran;
  const valdaImp = [...document.querySelectorAll(".imp-filter:checked")].map(cb => cb.value);
  const antal = parseInt(document.getElementById("antalTopp")?.value, 10) || 10;
  const stjarnLag = (document.getElementById("stjarnLag")?.value || "").trim().toLowerCase();
  const stjarnSpelare = (document.getElementById("stjarnSpelare")?.value || document.getElementById("profilNamnInput")?.value || "").trim().toLowerCase();

  const nyckel = `${sub}_${sasong}_${aktivKurvUrval}_${aktivKurvSkala}`;
  if (nyckel !== senastKurvNyckel) {
    doldSerie.clear();
    senastKurvNyckel = nyckel;
  }

  const rubriker = {
    kurvor_imp: "📈 Stridskurvor – Imperier (ISF)",
    kurvor_qi: "🌀 Kvantumkurvor – Imperier (QI)",
    kurvor_sp: "⚔️ Stridskurvor – Spelare"
  };
  if (rubrikEl) rubrikEl.textContent = rubriker[sub] || "📈 Stridskurvor";

  const arSasongTrend = aktivKurvSkala === "sasong";
  const arAck = aktivKurvSkala === "ack";
  let xEtiketter = [];
  let serier = [];
  let infoText = "";

  if (sub === "kurvor_qi") {
    const basQi = (typeof _qiAllaCache !== "undefined" && Array.isArray(_qiAllaCache) && _qiAllaCache.length > 0) ? _qiAllaCache : (db.kvantum || []);
    if (basQi.length === 0) {
      if (infoEl) infoEl.innerHTML = "";
      container.innerHTML = "<p style='color:#94a3b8;'>Ingen Kvantumdata (QI) inlagd ännu.</p>";
      return;
    }
    const datumLista = [...new Set(basQi.map(k => k.datum))].filter(d => d && (!minD || d >= minD) && (!maxD || d <= maxD)).sort();
    xEtiketter = datumLista;
    const senasteD = datumLista.at(-1);
    const namnAv = r => {
      const b = db.imperier[r.impId]?.namn || r.impNamn || String(r.impId);
      const v = r.varldId ? ` [${String(r.varldId).toUpperCase()}]` : "";
      return b.includes("[SE") ? b : `${b}${v}`;
    };
    const rankLista = basQi.filter(k => k.datum === senasteD)
      .sort((a, b) => (Number(b.qiPoints) || 0) - (Number(a.qiPoints) || 0))
      .map(r => ({ id: String(r.impId), namn: namnAv(r), raw: db.imperier[r.impId]?.namn || r.impNamn || "" }));

    let malLista = rankLista.slice(0, antal);
    if (aktivKurvUrval === "rivaler") {
      const idx = rankLista.findIndex(x => arStjarnLag(x.raw, stjarnLag));
      if (idx === -1) {
        container.innerHTML = "<p style='color:#f59e0b;'>🎯 Skriv in ditt imperium i <b>Eget lag (⭐)</b> ovan för att se dina QI-rivaler (±3).</p>";
        return;
      }
      malLista = rankLista.slice(Math.max(0, idx - 3), Math.min(rankLista.length, idx + 4));
    }

    serier = malLista.map((m, idx) => {
      const arEget = arStjarnLag(m.raw, stjarnLag);
      const varden = datumLista.map(d => {
        const hit = basQi.find(k => String(k.impId) === m.id && k.datum === d);
        return hit ? (Number(hit.qiPoints) || 0) : 0;
      });
      return { id: m.id, namn: arEget ? `⭐ ${m.namn}` : m.namn, farg: arEget ? "#fde047" : GRAF_FARGER[idx % GRAF_FARGER.length], tjock: arEget, varden };
    });
    const qiPer = window._aktivQiPeriodText ? ` • <b>${window._aktivQiPeriodText}</b>` : ""; infoText = `Visar <b>${serier.length}</b> imperier${qiPer}`;
  } else {
    const basLogg = arSasongTrend ? (db.logg || []) : hamtaSasongLogg(sasong);
    const periodData = arSasongTrend ? basLogg : basLogg.filter(l => (!minD || l.datum >= minD) && (!maxD || l.datum <= maxD));
    if (periodData.length === 0) {
      if (infoEl) infoEl.innerHTML = "";
      container.innerHTML = "<p style='color:#94a3b8;'>Ingen stridsdata för vald period.</p>";
      return;
    }
    const sasongOrder = (db.sasonger || []).map(s => s.id);
    const unikaSasonger = [...new Set(periodData.map(l => l.sasongId))].sort((a, b) => (sasongOrder.indexOf(a) - sasongOrder.indexOf(b)) || String(a).localeCompare(String(b)));
    const datumLista = [...new Set(periodData.map(l => l.datum))].sort();
    xEtiketter = arSasongTrend ? unikaSasonger.map(sid => db.sasonger.find(s => s.id === sid)?.namn || sid) : datumLista;
    const xNycklar = arSasongTrend ? unikaSasonger : datumLista;

    if (sub === "kurvor_imp") {
      const impTot = {};
      periodData.forEach(r => { impTot[r.impId] = (impTot[r.impId] || 0) + r.strider; });
      const rankImp = Object.keys(impTot).sort((a, b) => impTot[b] - impTot[a]);
      let malImp = valdaImp.length > 0 ? valdaImp : rankImp.slice(0, antal);
      if (aktivKurvUrval === "rivaler") {
        const idx = rankImp.findIndex(id => arStjarnLag(db.imperier[id]?.namn || id, stjarnLag));
        if (idx === -1) { container.innerHTML = "<p style='color:#f59e0b;'>🎯 Skriv in ditt imperium i <b>Eget lag (⭐)</b> ovan för att se dina rivaler (±3).</p>"; return; }
        malImp = rankImp.slice(Math.max(0, idx - 3), Math.min(rankImp.length, idx + 4));
      }
      serier = malImp.map((impId, idx) => {
        const basNamn = db.imperier[impId]?.namn || impId;
        const arEget = arStjarnLag(basNamn, stjarnLag);
        let ack = 0;
        const varden = xNycklar.map(k => {
          const sum = periodData.filter(r => r.impId === impId && (arSasongTrend ? r.sasongId === k : r.datum === k)).reduce((s, r) => s + r.strider, 0);
          ack += sum;
          return arAck ? ack : sum;
        });
        return { id: impId, namn: arEget ? `⭐ ${basNamn}` : basNamn, farg: arEget ? "#fde047" : GRAF_FARGER[idx % GRAF_FARGER.length], tjock: arEget, varden };
      });
      infoText = arSasongTrend ? `Långtidstrend över <b>${xNycklar.length}</b> säsonger • Totalstrider per säsong` : `Visar <b>${serier.length}</b> imperier • ${arAck ? "Ackumulerade strider" : "Strider per dag"}`;
    } else {
      const spTot = {};
      periodData.forEach(r => { if (valdaImp.length === 0 || valdaImp.includes(r.impId) || aktivKurvUrval === "rivaler") spTot[r.spelareId] = (spTot[r.spelareId] || 0) + r.strider; });
      const rankSp = Object.keys(spTot).sort((a, b) => spTot[b] - spTot[a]);
      let malSp = rankSp.slice(0, antal);
      if (aktivKurvUrval === "rivaler") {
        const idx = rankSp.findIndex(id => stjarnSpelare && (db.spelare[id]?.namn || id).toLowerCase().includes(stjarnSpelare));
        if (idx === -1) { container.innerHTML = "<p style='color:#f59e0b;'>🎯 Skriv in ditt namn i <b>Mitt spelarnamn (🎯)</b> ovan för att se dina spelarrivaler (±3).</p>"; return; }
        malSp = rankSp.slice(Math.max(0, idx - 3), Math.min(rankSp.length, idx + 4));
      }
      serier = malSp.map((spId, idx) => {
        const spNamn = db.spelare[spId]?.namn || spId;
        const arJag = Boolean(stjarnSpelare && spNamn.toLowerCase().includes(stjarnSpelare));
        let ack = 0;
        const varden = xNycklar.map(k => {
          const sum = periodData.filter(r => r.spelareId === spId && (arSasongTrend ? r.sasongId === k : r.datum === k)).reduce((s, r) => s + r.strider, 0);
          ack += sum;
          return arAck ? ack : sum;
        });
        return { id: spId, namn: arJag ? `🎯 ${spNamn}` : spNamn, farg: arJag ? "#fde047" : GRAF_FARGER[idx % GRAF_FARGER.length], tjock: arJag, varden };
      });
      infoText = arSasongTrend ? `Spelarutveckling över <b>${xNycklar.length}</b> säsonger • Totalstrider per säsong` : `Visar <b>${serier.length}</b> spelare • ${arAck ? "Ackumulerade strider" : "Strider per dag"}`;
    }
  }

  if (infoEl) infoEl.innerHTML = `<div style="font-size:0.81rem; color:#94a3b8; background:rgba(15,23,42,0.55); padding:5px 10px; border-radius:6px; border:1px solid #1e293b; display:inline-block;">${infoText} • <i>Klicka på ett namn för att tända/släcka linjen • För muspekaren (eller tryck) på en punkt för exakta siffror</i></div>`;
  ritaSvgDiagram(container, xEtiketter, serier, doldSerie, "vaxlaSerie", !arSasongTrend);
}

function ritaServerpuls() { if (typeof uppdateraAnalysKpiRad === "function" && aktivFlik === "serverpuls") uppdateraAnalysKpiRad("serverpuls");
  const container = document.getElementById("pulsContainer");
  const legendEl = document.getElementById("pulsLegend");
  if (!container) return;
  const valdSasong = document.getElementById("sasongVal")?.value || "ALLA";
  const franDatum = document.getElementById("franDatum")?.value || "";
  const tillDatum = document.getElementById("tillDatum")?.value || "";
  let datumLista = [], serier = [], sammanfattning = "";

  if (aktivPulsKurva === "period_tabeller") { if (typeof ritaServerpulsManadsOversikt === "function") ritaServerpulsManadsOversikt(true); return; } if (typeof ritaServerpulsManadsOversikt === "function") ritaServerpulsManadsOversikt(false); if (aktivPulsKurva === "nya_spelare") { if (typeof ritaNyaSpelarePulsKurva === "function") ritaNyaSpelarePulsKurva(); return; }
    if (aktivPulsKurva === "kvantum_dag") {
    const kvLista = (db.kvantum || []).filter(k => k.datum && (!franDatum || k.datum >= franDatum) && (!tillDatum || k.datum <= tillDatum));
    datumLista = [...new Set(kvLista.map(k => k.datum))].sort();
    if (datumLista.length === 0) { if (legendEl) legendEl.innerHTML = ""; container.innerHTML = "<p style='color:#94a3b8;'>Ingen Kvantumdata i valt datumintervall.</p>"; return; }
    const perDag = {}; datumLista.forEach(d => { perDag[d] = 0; });
    kvLista.forEach(k => { perDag[k.datum] += Math.max(0, Number(k.deltaStrider) || 0); });
    const varden = datumLista.map(d => perDag[d]);
    serier = [{ id: "kvantumDag", namn: "🌀 Kvantum-strider / dag (Δ QI / 10)", farg: "#a855f7", varden }];
    sammanfattning = `Dagssnitt: <b>${Math.round(varden.reduce((a, b) => a + b, 0) / varden.length).toLocaleString("sv-SE")}</b> • Median: <b>${beraknaMedianTal(varden).toLocaleString("sv-SE")}</b> Kvantum-strider/dag`;
  } else {
    if (!db.logg || db.logg.length === 0) return;
    const basPulsLogg = typeof hamtaSasongLogg === "function" ? hamtaSasongLogg(valdSasong) : db.logg; const filtreradLogg = basPulsLogg.filter(r => (!franDatum || r.datum >= franDatum) && (!tillDatum || r.datum <= tillDatum));
    datumLista = [...new Set(filtreradLogg.map(l => l.datum))].sort();
    if (datumLista.length === 0) { if (legendEl) legendEl.innerHTML = ""; container.innerHTML = "<p style='color:#94a3b8;'>Ingen stridsdata i valt intervall.</p>"; return; }
    const dagStat = {}; datumLista.forEach(d => { dagStat[d] = { strider: 0, spelare: new Set(), lista: [] }; });
    filtreradLogg.forEach(r => { if (dagStat[r.datum] && r.strider > 0) { dagStat[r.datum].strider += r.strider; dagStat[r.datum].spelare.add(r.spelareId); dagStat[r.datum].lista.push(r.strider); } });

    if (aktivPulsKurva === "serverTotal" || aktivPulsKurva === "total_strider") {
      const varden = datumLista.map(d => dagStat[d].strider);
      serier = [{ id: "serverTotal", namn: "⚔️ Totalstrider / dag", farg: "#ef4444", varden }];
      sammanfattning = `Dagssnitt: <b>${Math.round(varden.reduce((a, b) => a + b, 0) / varden.length).toLocaleString("sv-SE")}</b> • Median: <b>${beraknaMedianTal(varden).toLocaleString("sv-SE")}</b> strider/dag`;
    } else if (aktivPulsKurva === "serverSpelare" || aktivPulsKurva === "aktiva_spelare") {
      const varden = datumLista.map(d => dagStat[d].spelare.size);
      serier = [{ id: "serverSpelare", namn: "👥 Aktiva krigare / dag", farg: "#38bdf8", varden }];
      sammanfattning = `Dagssnitt: <b>${Math.round(varden.reduce((a, b) => a + b, 0) / varden.length).toLocaleString("sv-SE")}</b> • Median: <b>${beraknaMedianTal(varden).toLocaleString("sv-SE")}</b> krigare/dag`;
    } else if (aktivPulsKurva === "serverSnitt" || aktivPulsKurva === "snitt_krigare") {
      const snittVarden = datumLista.map(d => dagStat[d].spelare.size > 0 ? Math.round(dagStat[d].strider / dagStat[d].spelare.size) : 0);
      const medianVarden = datumLista.map(d => beraknaMedianTal(dagStat[d].lista));
      serier = [{ id: "pulsSnitt", namn: "📊 Medelvärde (Snitt / krigare)", farg: "#f59e0b", varden: snittVarden }, { id: "pulsMedian", namn: "🎯 Median (Typisk krigare)", farg: "#10b981", varden: medianVarden }];
      sammanfattning = `Typiskt dagssnitt: <b>${beraknaMedianTal(snittVarden)}</b> strider • Typisk median: <b>${beraknaMedianTal(medianVarden)}</b> strider`;
    }
  }
  if (legendEl) legendEl.innerHTML = `<div style="font-size:0.82rem; color:#cbd5e1; background:rgba(15,23,42,0.6); padding:6px 10px; border-radius:6px; border:1px solid #1e293b; margin-bottom:10px; display:inline-block;">${sammanfattning}</div>`;
  ritaSvgDiagram(container, datumLista, serier, doldPulsSerie, "vaxlaPulsSerie", true);
}



// 1-klicks snabbfrågor i 📈 Kurvor för nybörjarvänlig analys
function snabbKurvFraga(typ) {
  const underBtns = [...document.querySelectorAll(".under-tab-btn")];
  const urvalBtns = [...document.querySelectorAll(".chart-urval")];
  const skalaBtns = [...document.querySelectorAll(".chart-skala")];

  if (typ === "rivaler") {
    const eget = (document.getElementById("stjarnLag")?.value || "").trim();
    if (!eget) {
      alert("Fyll i ditt imperiums namn i rutan Eget lag (⭐) högst upp först så isolerar vi era ±3 närmaste rivaler!");
      document.getElementById("stjarnLag")?.focus();
      return;
    }
    if (underBtns[0]) bytUnderFlik("kurvor_imp", underBtns[0]);
    if (urvalBtns[1]) bytKurvUrval("rivaler", urvalBtns[1]);
    if (skalaBtns[1]) bytKurvSkala("ack", skalaBtns[1]);
  } else if (typ === "sasonger") {
    const sasEl = document.getElementById("sasongVal");
    if (sasEl && sasEl.value !== "ALLA") {
      sasEl.value = "ALLA";
      if (typeof uppdateraDatumMenyer === "function") uppdateraDatumMenyer();
      if (typeof byggImperieLista === "function") byggImperieLista();
    }
    if (underBtns[0]) bytUnderFlik("kurvor_imp", underBtns[0]);
    if (urvalBtns[0]) bytKurvUrval("topp", urvalBtns[0]);
    if (skalaBtns[2]) bytKurvSkala("sasong", skalaBtns[2]);
  } else if (typ === "serverpuls") {
    if (underBtns[3]) bytUnderFlik("serverpuls", underBtns[3]);
    const pulsBtns = [...document.querySelectorAll(".puls-mode")];
    if (pulsBtns[2] && typeof bytPulsKurva === "function") bytPulsKurva("snitt_krigare", pulsBtns[2]);
  }
}





