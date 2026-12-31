/**
 * MODUL: js/core/highlights-ticker.js
 * ANSVAR: Ritar Global SE-ticker (serverpuls, dagens stridsmaskin, Kvantumtopp & nya visitkort)
 *         samt beräknar automatiska prestations-badges ur db.logg & db.kvantum för Visitkortet.
 * SUPABASE / DATA: Läser db.logg, db.kvantum, db.spelare, db.imperier och publikaProfilerLista.
 * BEROENDEN: data.js, formatters.js, profile-card.js.
 * PUBLIKA FUNKTIONER: uppdateraGlobalTicker(), beraknaSpelarBadges()
 * ANVÄNDS AV: index.html, data.js, profile-card.js.
 */

let importNyaSpelareKarta = {};

async function laddaImportNyaSpelare() {
  try {
    const rader = await supabaseGet("import_logg?typ=eq.strider&select=varld_id,strids_datum,nya_spelare&order=strids_datum.desc&limit=100");
    const karta = {};
    (rader || []).forEach(r => {
      const d = r.strids_datum;
      const v = (r.varld_id || "").toLowerCase();
      const n = Number(r.nya_spelare) || 0;
      if (!d || n <= 0) return;
      if (!karta[d]) karta[d] = { tot: 0 };
      karta[d][v] = (karta[d][v] || 0) + n;
      karta[d].tot += n;
    });
    importNyaSpelareKarta = karta;
    if (typeof uppdateraGlobalTicker === "function") uppdateraGlobalTicker();
  } catch {}
}
let tickerPoster = [];
let tickerIndex = 0;
let tickerTimer = null;

// --- Del B: Automatiska Prestations-badges för en spelare ---
function beraknaSpelarBadges(spelareNamn, impId = null) {
  const badges = [];
  if (!spelareNamn || typeof db === "undefined" || !db.spelare || !Array.isArray(db.logg)) return badges;

  const sok = String(spelareNamn).trim().toLowerCase();
  const spEntry = Object.entries(db.spelare).find(([, val]) => {
    const n = typeof val === "object" && val !== null ? (val.namn || "") : String(val || "");
    return n.trim().toLowerCase() === sok;
  });

  if (spEntry) {
    const spId = spEntry[0];
    const rader = db.logg.filter(r => String(r.spelareId ?? r.spelare_id) === String(spId));
    const totStrider = rader.reduce((s, r) => s + (Number(r.strider) || 0), 0);
    const aktivaDagar = new Set(rader.filter(r => (Number(r.strider) || 0) > 0).map(r => r.datum)).size;

    // 1. Tungviktare: 10 000+ strider under perioden
    if (totStrider >= 10000) {
      badges.push({ ikon: "👑", namn: "Tungviktare", desc: `${formateraTal(totStrider)} strider under laddad period` });
    }

    // 2. Eldsjäl: Aktiv minst 7 dagar i laddad period
    if (aktivaDagar >= 7) {
      badges.push({ ikon: "🔥", namn: "Eldsjäl", desc: `Aktiv i strid ${aktivaDagar} dagar` });
    }

    // 3. Säsongsraket: Jämför senaste säsongens dagssnitt mot föregående säsong (+30 %)
    if (Array.isArray(db.sasonger) && db.sasonger.length >= 2) {
      const s2 = db.sasonger[db.sasonger.length - 1];
      const s1 = db.sasonger[db.sasonger.length - 2];
      const r2 = rader.filter(r => String(r.sasongId) === String(s2.id));
      const r1 = rader.filter(r => String(r.sasongId) === String(s1.id));
      if (r2.length >= 3 && r1.length >= 3) {
        const snitt2 = r2.reduce((s, r) => s + r.strider, 0) / r2.length;
        const snitt1 = r1.reduce((s, r) => s + r.strider, 0) / r1.length;
        if (snitt1 > 0 && snitt2 >= snitt1 * 1.3) {
          const okning = Math.round(((snitt2 / snitt1) - 1) * 100);
          badges.push({ ikon: "🚀", namn: "Säsongsraket", desc: `+${okning}% högre dagssnitt än förra säsongen` });
        }
      }
    }

    // 4. Kvantum-motor: Tillhör ett lag i Topp 5 Kvantum senaste datumet
    const spImp = impId || (typeof spEntry[1] === "object" ? spEntry[1]?.impId : null);
    if (spImp && Array.isArray(db.kvantum) && db.kvantum.length > 0) {
      const maxKvDatum = db.kvantum.reduce((m, k) => (k.datum > m ? k.datum : m), "");
      const topp5 = db.kvantum
        .filter(k => k.datum === maxKvDatum && k.ranking > 0 && k.ranking <= 5)
        .some(k => String(k.impId) === String(spImp));
      if (topp5) {
        badges.push({ ikon: "⚡", namn: "Kvantum-motor", desc: "Topp 5 i Kvantum senaste omgången" });
      }
    }
  }

  return badges;
}

// --- Del A: Global SE-ticker & Serverpuls-notiser ---
function byggTickerPoster() {
  const poster = [];
  if (typeof db === "undefined" || !Array.isArray(db.logg) || db.logg.length === 0) return poster;

  const valdV = (typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5").toUpperCase();
  const varldEtikett = valdV === "KAMP" ? "Sverige (SE1–SE5)" : valdV;
  const valtTill = document.getElementById("tillDatum")?.value || ""; const maxDatum = valtTill || db.logg.reduce((m, r) => (r.datum > m ? r.datum : m), "");

  if (maxDatum) {
    const dagRader = db.logg.filter(r => r.datum === maxDatum);
    const dagTotStrider = dagRader.reduce((s, r) => s + (Number(r.strider) || 0), 0);
    const aktivaSp = new Set(dagRader.filter(r => r.strider > 0).map(r => r.spelareId)).size;

    // 1. Serverpuls-notis
    poster.push(`🌱 <b>Serverpuls (${varldEtikett} • ${maxDatum}):</b> ${formateraTal(dagTotStrider)} strider av ${formateraTal(aktivaSp)} aktiva krigare!`);

        // 1b. Nya aktiva spelare från import_logg (Global SE + vald värld)
    const nyInfo = importNyaSpelareKarta[maxDatum];
    if (nyInfo && nyInfo.tot > 0) {
      const vNy = valdV !== "KAMP" ? (nyInfo[valdV.toLowerCase()] || 0) : nyInfo.tot;
      const extraSe = (valdV !== "KAMP" && nyInfo.tot > vNy) ? ` (+${formateraTal(nyInfo.tot)} i hela Sverige)` : "";
      if (vNy > 0) {
        poster.push(`🌱 <b>Nya krigare (${maxDatum}):</b> +${formateraTal(vNy)} nya aktiva spelare på ${varldEtikett}${extraSe}!`);
      }
    }
    // 2. Dagens Stridsmaskin
    const bastaSpRad = [...dagRader].sort((a, b) => b.strider - a.strider)[0];
    if (bastaSpRad && bastaSpRad.strider > 0) {
      const spObj = db.spelare?.[bastaSpRad.spelareId];
      const spNamn = typeof spObj === "object" ? (spObj?.namn || bastaSpRad.spelareId) : (spObj || bastaSpRad.spelareId);
      const impObj = db.imperier?.[bastaSpRad.impId];
      const impNamn = typeof impObj === "object" ? (impObj?.namn || "") : (impObj || "");
      poster.push(`🔥 <b>Dagens Stridsmaskin (${maxDatum}):</b> ${escapeHtml(spNamn)}${impNamn ? ` [${escapeHtml(impNamn)}]` : ""} med <b>${formateraTal(bastaSpRad.strider)}</b> strider!`);
    }

    // 3. Dagens Imperietopp (ISF)
    const impSum = {};
    dagRader.forEach(r => { impSum[r.impId] = (impSum[r.impId] || 0) + (Number(r.strider) || 0); });
    const toppImp = Object.entries(impSum).sort((a, b) => b[1] - a[1])[0];
    if (toppImp && toppImp[1] > 0) {
      const impObj = db.imperier?.[toppImp[0]];
      const impNamn = typeof impObj === "object" ? (impObj?.namn || toppImp[0]) : (impObj || toppImp[0]);
      poster.push(`🏆 <b>Dagens ISF-etta (${maxDatum}):</b> ${escapeHtml(impNamn)} drog in <b>${formateraTal(toppImp[1])}</b> strider!`);
    }
  }

  // 4. Kvantum-topp senaste datumet
  if (Array.isArray(db.kvantum) && db.kvantum.length > 0) {
    const maxKv = db.kvantum.reduce((m, k) => (k.datum > m ? k.datum : m), "");
    const kvEtta = db.kvantum.find(k => k.datum === maxKv && k.ranking === 1);
    if (kvEtta && kvEtta.impNamn) {
      poster.push(`⚡ <b>Kvantum-ledare (${maxKv}):</b> ${escapeHtml(kvEtta.impNamn)} toppar med <b>${formateraTal(kvEtta.qiPoints)}</b> QI-poäng!`);
    }
  }

  // 5. Publika Visitkort
  if (typeof publikaProfilerLista !== "undefined" && publikaProfilerLista.length > 0) {
    const slump = publikaProfilerLista[Math.floor(Math.random() * publikaProfilerLista.length)];
    poster.push(`🪪 <b>Spelarprofil:</b> Kika in på <button type="button" onclick="oppnaVisitkort('${escapeHtml(slump.user_id)}')" style="background:none;border:none;color:#38bdf8;font-weight:700;cursor:pointer;padding:0;text-decoration:underline;">${escapeHtml(slump.visningsnamn)}</button>${slump.kronjuvel ? ` • 💎 ${escapeHtml(slump.kronjuvel)}` : ""}`);
  }

  return poster;
}

function ritaGlobalTicker() {
  let bar = document.getElementById("globalTickerBar");
  if (!bar) {
    const tabsEl = document.querySelector(".tabs.sektion-avstand"); const varldSel = document.getElementById("varldVal"); const ankare = tabsEl || (varldSel ? varldSel.closest(".panel") : null);
    if (!ankare) return;
    bar = document.createElement("div");
    bar.id = "globalTickerBar";
    bar.style.cssText = "margin-bottom:10px;padding:7px 12px;background:linear-gradient(90deg,rgba(15,23,42,0.92),rgba(30,41,59,0.85));border:1px solid rgba(56,189,248,0.35);border-radius:8px;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:0.82rem;color:#e2e8f0;";
    ankare.parentNode.insertBefore(bar, ankare);
  }

  if (!tickerPoster.length) {
    bar.style.display = "none";
    return;
  }
  bar.style.display = "flex";
  if (tickerIndex >= tickerPoster.length) tickerIndex = 0;

  bar.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;overflow:hidden;flex:1;">
      <span style="padding:1px 6px;border-radius:4px;background:rgba(56,189,248,0.18);color:#38bdf8;font-weight:700;font-size:0.72rem;white-space:nowrap;">LIVE PULS</span>
      <span id="globalTickerText" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${tickerPoster[tickerIndex]}</span>
    </div>
    <div style="display:flex;gap:4px;flex-shrink:0;">
      <button type="button" class="btn-mini" style="padding:1px 6px;font-size:0.72rem;" onclick="stegaGlobalTicker(-1)" title="Föregående nyhet">◀</button>
      <button type="button" class="btn-mini" style="padding:1px 6px;font-size:0.72rem;" onclick="stegaGlobalTicker(1)" title="Nästa nyhet">▶</button>
    </div>
  `;
}

function stegaGlobalTicker(delta = 1) {
  if (!tickerPoster.length) return;
  tickerIndex = (tickerIndex + delta + tickerPoster.length) % tickerPoster.length;
  const txt = document.getElementById("globalTickerText");
  if (txt) txt.innerHTML = tickerPoster[tickerIndex];
}

function uppdateraGlobalTicker() {
  tickerPoster = byggTickerPoster();
  tickerIndex = 0;
  ritaGlobalTicker();
  if (tickerTimer) clearInterval(tickerTimer);
  if (tickerPoster.length > 1) {
    tickerTimer = setInterval(() => stegaGlobalTicker(1), 6500);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => { laddaImportNyaSpelare(); uppdateraGlobalTicker(); }, 900);
});



