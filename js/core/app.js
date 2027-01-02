/**
 * ============================================================================
 * FIL: js/core/app.js
 * ANSVAR: Huvudmotor för portalen – fliknavigering, säsongs- & datumfilter,
 *         imperiefiltrering, rapportrendering och kakfri besöksräknare.
 * SUPABASE / DATA: Skriver till `besoks_logg` (1 rad/besökare/dag); läser från `db`.
 * BEROENDEN: config.js, data.js, formatters.js, ui-help.js samt js/reports/*.js.
 * ANVÄNDS AV: index.html (flikknappar, datumväljare, kopieringsknappar).
 * VIKTIGA REGLER: Bevara 28-teckens rivalavskiljare för delkopiering.
 * ============================================================================
 */
let aktivFlik = "imperier";
let rapportSortLage = "primar";

function bytRapportSort(lage, btn) {
  rapportSortLage = lage;
  document.querySelectorAll(".rep-sort-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  uppdateraRapport();
}

function startaApp() {
    const sasongEl = document.getElementById("sasongVal");
  const idagStr = new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD
  const unikaSasonger = db.sasonger.length > 0
    ? db.sasonger
    : [...new Set(db.logg.map(l => l.sasongId))].map(id => ({ id, namn: id }));

  const aktivaSasonger = unikaSasonger.filter(s => {
    const start = s.startDatum || s.start_datum || "";
    return !start || start <= idagStr;
  });

  const sorteradeSasonger = [...(aktivaSasonger.length > 0 ? aktivaSasonger : unikaSasonger)].sort((a, b) => {
    const da = String(a.startDatum || a.start_datum || "");
    const dbStr = String(b.startDatum || b.start_datum || "");
    if (dbStr !== da) return dbStr.localeCompare(da);
    return String(b.id || "").localeCompare(String(a.id || ""), "sv", { numeric: true });
  });
  const aktivaSasongIds = new Set(db.logg.map(l => String(l.sasongId || "")).filter(Boolean)); const _gammalSet = new Set([
    ...(typeof allaPoster !== "undefined" ? allaPoster : []).map(p => String(p.sasong_id ?? p.sasong ?? "")),
    // Kvantum saknar egen sasong_id; styr synliga sasonger enbart via faktiska rader i db.logg
  ].filter(Boolean));

  const arMellanSasong = s => /^m/i.test(String(s.id || "")) || /mellan/i.test(String(s.namn || ""));
  const skarpaSasonger = sorteradeSasonger.filter(s => !arMellanSasong(s));
  const synligaSasonger = aktivaSasongIds.size > 0
    ? skarpaSasonger.filter(s => aktivaSasongIds.has(String(s.id)))
    : skarpaSasonger;

  // Gruppera rundor per Mästerskap utifrån huvudnumret i namnet (t.ex. "Säsong 2-1" -> "2", "Säsong 1 (6)" -> "1")
  const formateraSasongNamn = s => {
    const raw = String(s?.namn || s?.id || "").trim();
    return raw.replace(/^s[äa]song\s*(\d+)\s*(?:\((\d+)\)|-\s*(\d+))$/i, (_, m, r1, r2) => `Säsong ${m} - ${r1 || r2}`);
  };
  const hamtaMasterNyckel = s => {
    const m = String(s.namn || s.id || "").match(/s[äa]song\s*(\d+)/i);
    return m ? m[1] : String(s.id || "");
  };
  window._masterskapGrupper = {};
  const masterOrdning = [];
  synligaSasonger.forEach(s => {
    const mk = hamtaMasterNyckel(s);
    if (!window._masterskapGrupper[mk]) {
      window._masterskapGrupper[mk] = [];
      masterOrdning.push(mk);
    }
    window._masterskapGrupper[mk].push(String(s.id));
  });

  const masterOptions = masterOrdning
    .filter(mk => window._masterskapGrupper[mk].length >= 1)
    .map((mk, idx) => {
      const ant = window._masterskapGrupper[mk].length;
      const ikon = idx === 0 ? "🏆" : "🏅";
      return `<option value="MASTER_${mk}">${ikon} Mästerskap ${mk} (${ant} rundor)</option>`;
    });

  sasongEl.innerHTML = [
    ...synligaSasonger.map(s => `<option value="${s.id}">${formateraSasongNamn(s)}</option>`),
    ...masterOptions,
    `<option value="ALLA">🌐 Alla säsonger (Totalhistorik)</option>`
  ].join("");
  sasongEl.value = synligaSasonger[0]?.id || "ALLA";

  // Påminnelse om att lägga in nya säsonger när sista inlagda säsong närmar sig slut
  const sistaSasong = [...unikaSasonger].sort((a, b) =>
    String(a.startDatum || a.start_datum || "").localeCompare(String(b.startDatum || b.start_datum || ""))
  ).at(-1);

  const sistaStart = sistaSasong?.startDatum || sistaSasong?.start_datum;
  if (sistaStart) {
    const startMs = new Date(`${sistaStart}T00:00:00Z`).getTime();
    const arMellan = String(sistaSasong.id || "").startsWith("M");
    const slutMs = startMs + (arMellan ? 3 : 11) * 86400000;
    const dagarKvar = Math.ceil((slutMs - Date.now()) / 86400000);

    if (dagarKvar <= 3) {
      const varningId = "sasongPaminnelse";
      let box = document.getElementById(varningId);
      if (!box) {
        box = document.createElement("div");
        box.id = varningId;
        box.style.cssText = "background:rgba(245,158,11,0.14);border:1px solid #f59e0b;color:#fde68a;padding:8px 12px;border-radius:8px;margin-bottom:10px;font-size:0.83rem;";
        sasongEl.closest(".panel, .controls, div")?.parentElement?.insertBefore(box, sasongEl.closest(".panel, .controls, div"));
      }
      box.innerHTML = `⏰ <b>Admin-påminnelse:</b> Sista inlagda säsong (<b>${sistaSasong.namn || sistaSasong.id}</b>) tar slut om <b>${Math.max(0, dagarKvar)} dagar</b>. Dags att fylla på med nya säsonger!`;
    }
  }

  sasongEl.onchange = async () => { if (sasongEl.value === "ALLA" && typeof laddaFullHistorikForVarld === "function") await laddaFullHistorikForVarld();
    uppdateraDatumMenyer();
    byggImperieLista();
    uppdateraRapport();
  };

  document.getElementById("franDatum").onchange = uppdateraRapport;
  document.getElementById("tillDatum").onchange = uppdateraRapport;
  document.getElementById("antalTopp").oninput = uppdateraRapport;
  document.getElementById("stjarnLag").oninput = () => {
    byggImperieLista();
    uppdateraRapport();
  };

  uppdateraDatumMenyer();
  byggImperieLista();
  uppdateraRapport();
}

function hamtaSasongLogg(valdSasong) {
  if (valdSasong === "ALLA") return db.logg;
  if (String(valdSasong).startsWith("MASTER_")) {
    const mk = String(valdSasong).replace("MASTER_", "");
    const ids = new Set(window._masterskapGrupper?.[mk] || []);
    return db.logg.filter(l => ids.has(String(l.sasongId)));
  }
  return db.logg.filter(l => l.sasongId === valdSasong);
}

function byggKvantumRundor() {
  const basQi = (typeof _qiAllaCache !== "undefined" && Array.isArray(_qiAllaCache) && _qiAllaCache.length > 0) ? _qiAllaCache : (db.kvantum || []);
  const allaDagar = [...new Set(basQi.map(k => k.datum))].filter(Boolean).sort();
  const rundor = [];
  let akt = [];
  for (let i = 0; i < allaDagar.length; i++) {
    const d = allaDagar[i];
    if (akt.length > 0) {
      const diffDagar = (new Date(`${d}T00:00:00Z`) - new Date(`${akt.at(-1)}T00:00:00Z`)) / 86400000;
      if (diffDagar >= 3) {
        rundor.push(akt);
        akt = [];
      }
    }
    akt.push(d);
  }
  if (akt.length > 0) rundor.push(akt);
  return rundor.reverse();
}

function uppdateraDatumMenyer() {
  const sasongEl = document.getElementById("sasongVal");
  const valdSasong = sasongEl.value;
  const arQiFlik = typeof aktivFlik === "string" && (aktivFlik.startsWith("kvantum") || aktivFlik === "kurvor_qi");
  window._senastQiDatumLage = arQiFlik;
  const franEl = document.getElementById("franDatum");
  const tillEl = document.getElementById("tillDatum");

  if (arQiFlik) {
    const qiRundor = byggKvantumRundor();
    const allaQiDagar = [...new Set(qiRundor.flat())].sort();
    franEl.innerHTML = allaQiDagar.map(d => `<option value="${d}">${d}</option>`).join("");
    tillEl.innerHTML = allaQiDagar.map(d => `<option value="${d}">${d}</option>`).join("");
    if (allaQiDagar.length === 0) { window._aktivQiPeriodText = ""; return; }
    const totR = qiRundor.length;
    const setQiInfo = (etikett, fD, tD) => { window._aktivQiPeriodText = `🌀 ${etikett} (${fD} – ${tD})`; };

    if (valdSasong === "ALLA") {
      franEl.value = allaQiDagar.at(0);
      tillEl.value = allaQiDagar.at(-1);
      setQiInfo("Kvantum • Totalhistorik", franEl.value, tillEl.value);
    } else if (String(valdSasong).startsWith("MASTER_")) {
      const mIdx = Math.max(0, sasongEl.selectedIndex - [...sasongEl.options].findIndex(o => o.value.startsWith("MASTER_")));
      const sliceRundor = qiRundor.slice(mIdx * 6, (mIdx + 1) * 6);
      const mDagar = [...new Set(sliceRundor.flat())].sort();
      franEl.value = mDagar.at(0) || allaQiDagar.at(0);
      tillEl.value = mDagar.at(-1) || allaQiDagar.at(-1);
      setQiInfo(`Kvantum • Mästerskap (${sliceRundor.length} rundor)`, franEl.value, tillEl.value);
    } else {
      const rIdx = Math.max(0, sasongEl.selectedIndex);
      const rDagar = qiRundor[rIdx] || qiRundor[0] || allaQiDagar;
      franEl.value = rDagar.at(0);
      tillEl.value = rDagar.at(-1);
      const rNr = Math.max(1, totR - rIdx);
      setQiInfo(`Kvantum • Runda ${rNr} av ${totR}`, franEl.value, tillEl.value);
    }
    return;
  }

  const dagar = [...new Set(hamtaSasongLogg(valdSasong).map(l => l.datum))].sort();
  franEl.innerHTML = dagar.map(d => `<option value="${d}">${d}</option>`).join("");
  tillEl.innerHTML = dagar.map(d => `<option value="${d}">${d}</option>`).join("");

  if (dagar.length > 0) {
    const arKamp = typeof hamtaValdVarld === "function" && hamtaValdVarld() === "kamp";
    franEl.value = (arKamp && dagar.includes("2026-12-03")) ? "2026-12-03" : dagar.at(0);
    tillEl.value = dagar.at(-1);
  }
}

function byggImperieLista() {
  const valdSasong = document.getElementById("sasongVal").value;
  const egetLag = (document.getElementById("stjarnLag")?.value || "").trim().toLowerCase();
  const impSum = {};

  hamtaSasongLogg(valdSasong).forEach(l => {
    if (l.impId) impSum[l.impId] = (impSum[l.impId] || 0) + l.strider;
  });

  const unikaPerNamn = new Map();
  Object.keys(impSum).forEach(id => {
    const namn = db.imperier[id]?.namn || id;
    const nyckel = namn.toLowerCase();
    const befId = unikaPerNamn.get(nyckel);
    if (!befId || impSum[id] > impSum[befId]) {
      unikaPerNamn.set(nyckel, id);
    }
  });

  const sorterade = [...unikaPerNamn.values()].sort((a, b) => {
    const namnA = db.imperier[a]?.namn || a;
    const namnB = db.imperier[b]?.namn || b;
    const arEgetA = egetLag && namnA.toLowerCase().includes(egetLag);
    const arEgetB = egetLag && namnB.toLowerCase().includes(egetLag);

    if (arEgetA !== arEgetB) return arEgetA ? -1 : 1;
    if (impSum[b] !== impSum[a]) return impSum[b] - impSum[a];
    return namnA.localeCompare(namnB, "sv", { sensitivity: "base" });
  });

  const container = document.getElementById("imperieLista");
  container.innerHTML = sorterade.map(id => {
    const namn = db.imperier[id]?.namn || id;
    return `
      <div class="imp-rad" data-namn="${namn.toLowerCase()}">
        <label><input type="checkbox" class="imp-filter" value="${id}" onchange="uppdateraRapport()"> ${namn}</label>
        <label title="Sätt ( ) runt namnet vid kopiering"><input type="checkbox" class="imp-paren" value="${id}" onchange="uppdateraRapport()"> ( )</label>
      </div>`;
  }).join("");

  filtreraImperieLista();
}

function filtreraImperieLista() {
  const sok = (document.getElementById("impSokInput")?.value || "").trim().toLowerCase();
  document.querySelectorAll("#imperieLista .imp-rad").forEach(rad => {
    const namn = rad.getAttribute("data-namn") || "";
    rad.style.display = (!sok || namn.includes(sok)) ? "flex" : "none";
  });
}

function rensaVal() {
  document.querySelectorAll(".imp-filter, .imp-paren").forEach(cb => cb.checked = false);
  uppdateraRapport();
}

function kopieraText(del = "alla", btnEl = null) {
  const cloneEl = document.getElementById("utskrift").cloneNode(true); cloneEl.querySelectorAll("button").forEach(b => b.remove()); const fullText = cloneEl.innerText.replace(/ +$/gm, "");
  let text = fullText;
  const rivalIdx = fullText.indexOf("\n════════════════════════════");
  const fotnotIdx = fullText.indexOf("\n\n────────────────────");
  const fotnot = fotnotIdx !== -1 ? fullText.slice(fotnotIdx) : "";

  if (rivalIdx !== -1 && del === "topp") {
    text = fullText.slice(0, rivalIdx) + fotnot;
  } else if (rivalIdx !== -1 && del === "rivaler") {
    const rivalDel = fotnotIdx !== -1 ? fullText.slice(rivalIdx + 30, fotnotIdx) : fullText.slice(rivalIdx + 30);
    text = rivalDel + fotnot;
  }

  navigator.clipboard.writeText(text).then(() => {
    const btn = btnEl || document.getElementById("kopieraBtn");
    if (!btn) return;
    const orig = btn.innerText;
    btn.innerText = "✅ Kopierat!";
    setTimeout(() => btn.innerText = orig, 1800);
  });
}

// Samlar ihop aktiva filter och anropar rätt rapport- eller kurvgenerator
function uppdateraRapport() { if (typeof uppdateraAnalysKpiRad === "function" && typeof aktivFlik === "string") uppdateraAnalysKpiRad(aktivFlik);
  if (aktivFlik === "regler" || aktivFlik === "byggnader") return;

  if (!db.logg || db.logg.length === 0) {
    document.getElementById("utskrift").innerText = `Ingen stridsstatistik inlagd för ${hamtaValdVarld().toUpperCase()} ännu.`;
    return;
  }

  if (aktivFlik.startsWith("kurvor")) {
    if (typeof ritaKurvor === "function") ritaKurvor();
    return;
  }
  if (aktivFlik === "serverpuls") {
    if (typeof ritaServerpuls === "function") ritaServerpuls();
    return;
  }

  const sasong = document.getElementById("sasongVal").value;
  const fran = document.getElementById("franDatum").value;
  const till = document.getElementById("tillDatum").value;
  const franDatum = fran <= till ? fran : till;
  const tillDatum = fran <= till ? till : fran;

  const sasongObj = db.sasonger.find(s => s.id === sasong);
  const rubrikPeriod = sasong === "ALLA" ? "Alla säsonger" : (String(sasong).startsWith("MASTER_") ? `Mästerskap ${sasong.replace("MASTER_", "")} (${window._masterskapGrupper?.[sasong.replace("MASTER_", "")]?.length || 0} rundor)` : (sasongObj ? String(sasongObj.namn || sasongObj.id).replace(/^s[äa]song\s*(\d+)\s*(?:\((\d+)\)|-\s*(\d+))$/i, (_, m, r1, r2) => `Säsong ${m} - ${r1 || r2}`) : sasong));
  const sasongLogg = hamtaSasongLogg(sasong);
  const periodData = sasongLogg.filter(l => l.datum >= franDatum && l.datum <= tillDatum);
  const dagData = sasongLogg.filter(l => l.datum === tillDatum);
  const periodDagar = Math.max(1, new Set(periodData.map(l => l.datum)).size);
  const arEnskild = franDatum === tillDatum;

  const valdaImpIds = [...document.querySelectorAll(".imp-filter:checked")].map(cb => cb.value);
  const parentesImpIds = [...document.querySelectorAll(".imp-paren:checked")].map(cb => cb.value);
  const stjarnLag = document.getElementById("stjarnLag").value.trim().toLowerCase(); const stjarnSpelare = (document.getElementById("stjarnSpelare")?.value || document.getElementById("profilNamnInput")?.value || "").trim().toLowerCase();
  const antalTopp = parseInt(document.getElementById("antalTopp").value, 10) || 10;

  const info = {
    sasongLogg, periodData, dagData, franDatum, tillDatum,
    periodDagar, arEnskild, rubrikPeriod, valdaImpIds,
    parentesImpIds, antalTopp, stjarnLag, stjarnSpelare, sortLage: rapportSortLage
  };

  let resultat = "";
  if ((aktivFlik === "kvantum_topp" || aktivFlik === "kvantum_snitt" || aktivFlik === "grp_kvantum") && typeof skapaKvantumRapport === "function") {
    resultat = skapaKvantumRapport({ ...info, qiAllaServrar: (typeof hamtaValdVarld === "function" && hamtaValdVarld() === "kamp"), qiSnittLage: (aktivFlik === "kvantum_snitt") });
  } else if (aktivFlik === "imperier" && typeof skapaImperieRapport === "function") resultat = skapaImperieRapport(info);
  else if (aktivFlik === "lageff" && typeof skapaLagEffektivitetRapport === "function") resultat = skapaLagEffektivitetRapport(info);
  else if (aktivFlik === "spelare" && typeof skapaSpelarRapport === "function") resultat = skapaSpelarRapport(info);
  else if (aktivFlik === "effektivitet" && typeof skapaEffektivitetsRapport === "function") resultat = skapaEffektivitetsRapport(info);
  else if (aktivFlik === "hojdpunkter" && typeof skapaHojdpunkterRapport === "function") resultat = skapaHojdpunkterRapport(info);
  else if (aktivFlik === "medlemmar" && typeof skapaMedlemsRapport === "function") resultat = skapaMedlemsRapport(info);
  else if (aktivFlik === "duell" && typeof skapaDuellRapport === "function") resultat = skapaDuellRapport(info);
  else if (aktivFlik === "form" && typeof skapaFormRapport === "function") resultat = skapaFormRapport(info);
    const utEl = document.getElementById("utskrift");
  const radTxt = resultat || "Välj alternativ i menyn ovan.";
  if (radTxt.includes("[[VK:")) {
    utEl.style.whiteSpace = "pre-wrap";
    utEl.innerHTML = escapeHtml(radTxt).replace(
      /\[\[VK:([a-f0-9-]+)(?::([^\]]+))?\]\]/gi,
      function(_, uid, ik) {
        return `<button type="button" onclick="oppnaVisitkort('${uid}')" title="Öppna Visitkort &amp; Pokalskåp" style="background:none;border:none;padding:0 2px;font-size:0.95em;cursor:pointer;vertical-align:baseline;">${ik || "🪪"}</button>`;
      }
    );
  } else {
    utEl.innerText = radTxt;
  }

  let supLegend = document.getElementById("utskriftSupLegend");
  if (!supLegend) {
    supLegend = document.createElement("div");
    supLegend.id = "utskriftSupLegend";
    supLegend.style.cssText = "font-size:0.76rem;color:#94a3b8;margin-top:6px;";
    document.getElementById("utskrift")?.after(supLegend);
  }
  supLegend.innerHTML = (resultat || "").includes("☕")
    ? "☕ <i>Supporter som bjudit portalen på kaffe via Ko-fi (Brons / Silver / Guld).</i>"
    : "";

  const toppCopyBtn = document.querySelector("#kopieraDelGrupp button");
  if (toppCopyBtn) {
    const copyEtiketter = {
      lageff: "📋 Lag-snitt",
      medlemmar: "📋 Laguppställning",
      effektivitet: "📋 Stridsindex",
      kvantum_topp: "📋 QI Topplista",
      kvantum_snitt: "📋 QI per spelare",
      form: "📋 Formkurva"
    };
    toppCopyBtn.textContent = copyEtiketter[aktivFlik] || "📋 Topplista";
  }

  if (utEl) {
    utEl.style.lineHeight = (aktivFlik === "medlemmar") ? "1.6" : "";
  }

  const harRivaler = (resultat || "").includes("════════════════════════════\n\n══ 🎯");
  const rk = document.getElementById("kopieraDelGrupp");
  if (rk) rk.style.display = harRivaler ? "inline-flex" : "none";

  if (typeof uppdateraGlobalTicker === "function") uppdateraGlobalTicker();
}
window.addEventListener("DOMContentLoaded", () => {
  const varldEl = document.getElementById("varldVal");
  const sparad = localStorage.getItem("foe_vald_varld");
  if (varldEl && sparad && [...varldEl.options].some(o => o.value === sparad)) {
    varldEl.value = sparad;
  }
  bytHuvudFlik("grp_imperier", document.querySelector(".tab-btn")); laddaData();
});

// SLUT PÅ APP.JS

// --- KAKFRI BESÖKSRÄKNARE (1 LOGGNING PER KALENDERDAG) ---
async function loggaAnonymsBesok() {
  try {
    const idag = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem("foe_besok_dag") === idag) return;
    localStorage.setItem("foe_besok_dag", idag);
    await fetch(`${SUPABASE_URL}/rest/v1/besoks_logg`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ datum: idag, varld_id: typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5" })
    });
  } catch { /* Tyst fallback */ }
}





































