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

// --- Del A: Global SE-ticker med Admin-konfigurerbar 14+ nyhetspool & FoE-dagsblandning ---
const TICKER_STANDARD_MALLAR = [
  { id: "serverpuls", etikett: "🌱 Serverpuls", aktiv: true, mall: "🌱 <b>Serverpuls ({{vald_varld}} • {{datum}}):</b> {{server_strider}} strider av {{aktiva_krigare}} aktiva krigare!" },
  { id: "nya_krigare", etikett: "🆕 Nya krigare", aktiv: true, mall: "🆕 <b>Nya krigare ({{datum}}):</b> +{{nya_krigare}} nya aktiva spelare på {{vald_varld}}{{nya_krigare_se}}!" },
  { id: "stridsmaskin", etikett: "🔥 Dagens Stridsmaskin", aktiv: true, mall: "🔥 <b>Dagens Stridsmaskin ({{datum}}):</b> {{dagens_krigare}}{{dagens_krigare_lag}} med <b>{{dagens_krigare_strider}}</b> strider!" },
  { id: "isf_etta", etikett: "🏆 Dagens ISF-etta", aktiv: true, mall: "🏆 <b>Dagens ISF-etta ({{datum}}):</b> {{isf_etta}} drog in <b>{{isf_etta_strider}}</b> strider!" },
  { id: "toppstrid", etikett: "🥈 Toppstriden (1 vs 2)", aktiv: true, mall: "🥈 <b>Toppstriden ({{datum}}):</b> {{isf_tvaa}} jagar {{isf_etta}} – bara <b>{{isf_topp_diff}}</b> strider bakom!" },
  { id: "hetaste_duell", etikett: "⚔️ Hetaste duellen (Topp 10)", aktiv: true, mall: "⚔️ <b>Hetaste duellen ({{datum}}):</b> {{duell_lag_a}} vs {{duell_lag_b}} – skiljer endast <b>{{duell_diff}}</b> strider!" },
  { id: "lag_snitt", etikett: "⚖️ Skarpaste lag-snittet", aktiv: true, mall: "⚖️ <b>Skarpaste lag-snittet ({{datum}}):</b> {{basta_snitt_lag}} snittade <b>{{basta_snitt_varde}}</b> strider/krigare ({{basta_snitt_antal}} st)!" },
  { id: "dagens_raket", etikett: "🚀 Dagens raket (Spelare)", aktiv: true, mall: "🚀 <b>Dagens raket ({{datum}}):</b> {{raket_spelare}} ökade med <b>+{{raket_okning}}</b> strider mot föregående dag!" },
  { id: "maratonkung", etikett: "👑 Maratonkung (Perioden)", aktiv: true, mall: "👑 <b>Maratonkung ({{vald_varld}}):</b> {{maraton_spelare}} leder totalen med <b>{{maraton_strider}}</b> strider!" },
  { id: "intensitet", etikett: "🎯 Serverintensitet", aktiv: true, mall: "🎯 <b>Serverintensitet ({{vald_varld}}):</b> I snitt <b>{{server_snitt_per_sp}}</b> strider per aktiv krigare under {{datum}}." },
  { id: "qi_ledare", etikett: "🌀 Kvantum-ledare (QI)", aktiv: true, mall: "🌀 <b>Kvantum-ledare ({{qi_datum}}):</b> {{qi_etta}} toppar med <b>{{qi_etta_poang}}</b> QI-poäng!" },
  { id: "qi_raket", etikett: "⚡ Kvantum-raket", aktiv: true, mall: "⚡ <b>Kvantum-raket ({{qi_datum}}):</b> {{qi_raket_lag}} klättrade <b>▲{{qi_raket_steg}} placeringar</b> till #{{qi_raket_nu}}!" },
  { id: "visitkort", etikett: "🪪 Spelarprofil (Visitkort)", aktiv: true, mall: "{{visitkort_html}}" },
  { id: "tips", etikett: "💎 Visitkort-tips", aktiv: true, mall: "💎 <b>Skyltfönster &amp; Visitkort:</b> Skapa ett gratis konto under <i>Konto</i> för att visa upp din Kronjuvel, dina badges och din stad!" }
];

const TICKER_STAT_PALETT = [
  { tagg: "{{vald_varld}}", beskrivning: "Vald värld (t.ex. SE5)" },
  { tagg: "{{datum}}", beskrivning: "Senaste stridsdatum" },
  { tagg: "{{server_strider}}", beskrivning: "Dagens totalstrider" },
  { tagg: "{{aktiva_krigare}}", beskrivning: "Antal aktiva spelare" },
  { tagg: "{{server_snitt_per_sp}}", beskrivning: "Snittstrider/spelare" },
  { tagg: "{{dagens_krigare}}", beskrivning: "Dagens #1 spelare" },
  { tagg: "{{dagens_krigare_strider}}", beskrivning: "Dagens #1 strider" },
  { tagg: "{{isf_etta}}", beskrivning: "Dagens #1 lag" },
  { tagg: "{{isf_etta_strider}}", beskrivning: "Dagens #1 lag strider" },
  { tagg: "{{isf_tvaa}}", beskrivning: "Dagens #2 lag" },
  { tagg: "{{isf_topp_diff}}", beskrivning: "Diff mellan #1 och #2" },
  { tagg: "{{basta_snitt_lag}}", beskrivning: "Högst snitt/spelare (lag)" },
  { tagg: "{{basta_snitt_varde}}", beskrivning: "Värde för högsta lag-snitt" },
  { tagg: "{{maraton_spelare}}", beskrivning: "Periodens #1 spelare" },
  { tagg: "{{maraton_strider}}", beskrivning: "Periodens #1 strider" },
  { tagg: "{{qi_etta}}", beskrivning: "Kvantum #1 lag" },
  { tagg: "{{qi_etta_poang}}", beskrivning: "Kvantum #1 QI-poäng" }
];

function hamtaTickerConfig() {
  try {
    const sparad = JSON.parse(localStorage.getItem("foe_ticker_admin_cfg") || "null");
    if (sparad && Array.isArray(sparad.mallar)) return sparad;
  } catch {}
  return { mallar: TICKER_STANDARD_MALLAR.map(m => ({ ...m })), egna: [] };
}

function sparaTickerConfig(cfg) {
  try { localStorage.setItem("foe_ticker_admin_cfg", JSON.stringify(cfg)); } catch {}
}

function foeDagsSlump(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i !== seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function() {
    h += 0x6D2B79F5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hamtaSpelarNamn(spId) {
  const spObj = db.spelare?.[spId];
  return typeof spObj === "object" ? (spObj?.namn || spId) : (spObj || spId);
}

function hamtaImpNamn(impId) {
  const impObj = db.imperier?.[impId];
  return typeof impObj === "object" ? (impObj?.namn || impId) : (impObj || impId);
}
function beraknaTickerVariabler() {
  const v = {};
  if (typeof db === "undefined" || !Array.isArray(db.logg) || db.logg.length === 0) return v;

  const valdV = (typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5").toUpperCase();
  v.vald_varld = valdV === "KAMP" ? "Sverige (SE1–SE5)" : valdV;
  const valtTill = document.getElementById("tillDatum")?.value || "";
  const maxDatum = valtTill || db.logg.reduce((m, r) => (r.datum > m ? r.datum : m), "");
  v.datum = maxDatum;
  const allaDatum = [...new Set(db.logg.map(r => r.datum).filter(Boolean))].sort();
  const prevDatum = allaDatum.filter(d => d < maxDatum).at(-1) || null;

  if (maxDatum) {
    const dagRader = db.logg.filter(r => r.datum === maxDatum && (Number(r.strider) || 0) > 0);
    const dagTotStrider = dagRader.reduce((s, r) => s + (Number(r.strider) || 0), 0);
    const aktivaSp = new Set(dagRader.map(r => r.spelareId)).size;
    v.server_strider = formateraTal(dagTotStrider);
    v.aktiva_krigare = formateraTal(aktivaSp);
    if (aktivaSp > 0) v.server_snitt_per_sp = formateraTal(Math.round(dagTotStrider / aktivaSp));

    const nyInfo = importNyaSpelareKarta[maxDatum];
    if (nyInfo && nyInfo.tot > 0) {
      const vNy = valdV !== "KAMP" ? (nyInfo[valdV.toLowerCase()] || 0) : nyInfo.tot;
      if (vNy > 0) {
        v.nya_krigare = formateraTal(vNy);
        v.nya_krigare_se = (valdV !== "KAMP" && nyInfo.tot > vNy) ? ` (+${formateraTal(nyInfo.tot)} i hela Sverige)` : "";
      }
    }

    const bastaSpRad = [...dagRader].sort((a, b) => b.strider - a.strider)[0];
    if (bastaSpRad) {
      v.dagens_krigare = escapeHtml(hamtaSpelarNamn(bastaSpRad.spelareId));
      const impN = bastaSpRad.impId ? hamtaImpNamn(bastaSpRad.impId) : "";
      v.dagens_krigare_lag = impN ? ` [${escapeHtml(impN)}]` : "";
      v.dagens_krigare_strider = formateraTal(bastaSpRad.strider);
    }

    const impMap = {};
    dagRader.forEach(r => {
      if (!r.impId) return;
      if (!impMap[r.impId]) impMap[r.impId] = { id: r.impId, strider: 0, sp: new Set() };
      impMap[r.impId].strider += Number(r.strider) || 0;
      impMap[r.impId].sp.add(r.spelareId);
    });
    const impLista = Object.values(impMap).sort((a, b) => b.strider - a.strider);

    if (impLista[0]) {
      v.isf_etta = escapeHtml(hamtaImpNamn(impLista[0].id));
      v.isf_etta_strider = formateraTal(impLista[0].strider);
    }
    if (impLista[1]) {
      v.isf_tvaa = escapeHtml(hamtaImpNamn(impLista[1].id));
      v.isf_topp_diff = formateraTal(impLista[0].strider - impLista[1].strider);
    }

    const topp10 = impLista.slice(0, 10);
    if (topp10.length >= 2) {
      let minDiff = Infinity, parA = null, parB = null;
      for (let i = 0; i !== topp10.length - 1; i++) {
        const d = topp10[i].strider - topp10[i + 1].strider;
        if (d < minDiff) { minDiff = d; parA = topp10[i]; parB = topp10[i + 1]; }
      }
      if (parA && parB) {
        v.duell_lag_a = escapeHtml(hamtaImpNamn(parA.id));
        v.duell_lag_b = escapeHtml(hamtaImpNamn(parB.id));
        v.duell_diff = formateraTal(minDiff);
      }
    }

    const snittLag = impLista.filter(x => x.sp.size >= 3)
      .map(x => ({ id: x.id, snitt: Math.round(x.strider / x.sp.size), ant: x.sp.size }))
      .sort((a, b) => b.snitt - a.snitt)[0];
    if (snittLag) {
      v.basta_snitt_lag = escapeHtml(hamtaImpNamn(snittLag.id));
      v.basta_snitt_varde = formateraTal(snittLag.snitt);
      v.basta_snitt_antal = String(snittLag.ant);
    }

    if (prevDatum) {
      const prevMap = {};
      db.logg.filter(r => r.datum === prevDatum).forEach(r => { prevMap[r.spelareId] = (prevMap[r.spelareId] || 0) + (Number(r.strider) || 0); });
      let bastaLyft = { id: null, okning: 0 };
      dagRader.forEach(r => {
        const gammal = prevMap[r.spelareId] || 0;
        const okning = (Number(r.strider) || 0) - gammal;
        if (gammal > 0 && okning > bastaLyft.okning) bastaLyft = { id: r.spelareId, okning };
      });
      if (bastaLyft.id && bastaLyft.okning > 0) {
        v.raket_spelare = escapeHtml(hamtaSpelarNamn(bastaLyft.id));
        v.raket_okning = formateraTal(bastaLyft.okning);
      }
    }

    const totSpMap = {};
    db.logg.forEach(r => { if ((Number(r.strider) || 0) > 0) totSpMap[r.spelareId] = (totSpMap[r.spelareId] || 0) + Number(r.strider); });
    const maraton = Object.entries(totSpMap).sort((a, b) => b[1] - a[1])[0];
    if (maraton) {
      v.maraton_spelare = escapeHtml(hamtaSpelarNamn(maraton[0]));
      v.maraton_strider = formateraTal(maraton[1]);
    }
  }
  if (Array.isArray(db.kvantum) && db.kvantum.length > 0) {
    const maxKv = db.kvantum.reduce((m, k) => (k.datum > m ? k.datum : m), "");
    v.qi_datum = maxKv;
    const kvEtta = db.kvantum.find(k => k.datum === maxKv && k.ranking === 1);
    if (kvEtta && kvEtta.impNamn) {
      v.qi_etta = escapeHtml(kvEtta.impNamn);
      v.qi_etta_poang = formateraTal(kvEtta.qiPoints);
    }
    const prevKv = [...new Set(db.kvantum.filter(k => k.datum < maxKv).map(k => k.datum))].sort().at(-1);
    if (prevKv) {
      const prevRank = {};
      db.kvantum.filter(k => k.datum === prevKv).forEach(k => { prevRank[k.impId] = k.ranking; });
      let bastaKlattrare = null;
      db.kvantum.filter(k => k.datum === maxKv && k.ranking > 0).forEach(k => {
        const g = prevRank[k.impId];
        if (g && (g - k.ranking) > (bastaKlattrare?.steg || 0)) bastaKlattrare = { namn: k.impNamn, steg: g - k.ranking, nu: k.ranking };
      });
      if (bastaKlattrare) {
        v.qi_raket_lag = escapeHtml(bastaKlattrare.namn);
        v.qi_raket_steg = String(bastaKlattrare.steg);
        v.qi_raket_nu = String(bastaKlattrare.nu);
      }
    }
  }

  if (typeof publikaProfilerLista !== "undefined" && publikaProfilerLista.length > 0) {
    const slump = publikaProfilerLista[Math.floor(Math.random() * publikaProfilerLista.length)];
    v.visitkort_html = `🪪 <b>Spelarprofil:</b> Kika in på <button type="button" onclick="oppnaVisitkort('${escapeHtml(slump.user_id)}')" style="background:none;border:none;color:#38bdf8;font-weight:700;cursor:pointer;padding:0;text-decoration:underline;">${escapeHtml(slump.visningsnamn)}</button>${slump.kronjuvel ? ` • 💎 ${escapeHtml(slump.kronjuvel)}` : ""}`;
  }

  return v;
}

function renderaTickerMall(mall, vars) {
  let saknarStat = false;
  const out = String(mall || "").replace(/\{\{([a-z0-9_]+)\}\}/gi, (_, nyckel) => {
    const val = vars[nyckel];
    if (val === undefined || val === null || val === "") {
      saknarStat = true;
      return "";
    }
    return String(val);
  });
  return saknarStat ? null : out;
}

function byggAlla14TickerPoster() {
  const vars = beraknaTickerVariabler();
  const cfg = hamtaTickerConfig();
  const pool = [];

  (cfg.mallar || []).forEach(m => {
    if (!m.aktiv) return;
    const fardig = renderaTickerMall(m.mall, vars);
    if (fardig) pool.push(fardig);
  });

  (cfg.egna || []).forEach(e => {
    if (e.aktiv === false || !e.mall) return;
    const fardig = renderaTickerMall(e.mall, vars);
    if (fardig) pool.push(fardig);
  });

  return pool;
}

function byggTickerPoster() {
  const alla = byggAlla14TickerPoster();
  if (alla.length === 0) return [];

  const nu = new Date();
  const dagNyckel = nu.toLocaleDateString("sv-SE");
  const timme = nu.getHours();

  const rng = foeDagsSlump(dagNyckel);
  const blandade = [...alla];
  for (let i = blandade.length - 1; i !== 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [blandade[i], blandade[j]] = [blandade[j], blandade[i]];
  }

  if (timme >= 23 || timme < 7) return blandade;

  const passIdx = timme < 10 ? 0 : timme < 13 ? 1 : timme < 16 ? 2 : timme < 19 ? 3 : 4;
  const antalPass = 5;
  const start = Math.floor((passIdx * blandade.length) / antalPass);
  const slut = Math.floor(((passIdx + 1) * blandade.length) / antalPass);
  const passUrval = blandade.slice(start, Math.max(start + 1, slut));
  return passUrval.length > 0 ? passUrval : blandade;
}

function vaxlaTickerAdminPanel() {
  let panel = document.getElementById("tickerAdminPanel");
  if (panel) {
    panel.style.display = panel.style.display === "none" ? "block" : "none";
    return;
  }
  const bar = document.getElementById("globalTickerBar");
  if (!bar) return;
  panel = document.createElement("div");
  panel.id = "tickerAdminPanel";
  panel.style.cssText = "margin-bottom:12px;padding:12px;background:#0f172a;border:1px solid #38bdf8;border-radius:8px;font-size:0.8rem;color:#e2e8f0;";
  bar.after(panel);
  ritaTickerAdminPanel();
}

function ritaTickerAdminPanel() {
  const panel = document.getElementById("tickerAdminPanel");
  if (!panel) return;
  const cfg = hamtaTickerConfig();

  const stdRader = cfg.mallar.map((m, idx) => `
    <div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;">
      <input type="checkbox" ${m.aktiv ? "checked" : ""} onchange="uppdateraTickerStdAktiv(${idx}, this.checked)">
      <span style="min-width:165px;color:#94a3b8;font-size:0.76rem;">${escapeHtml(m.etikett)}</span>
      <input type="text" value="${escapeHtml(m.mall)}" onchange="uppdateraTickerStdMall(${idx}, this.value)" style="flex:1;padding:3px 7px;font-size:0.76rem;background:#1e293b;color:#f8fafc;border:1px solid #334155;border-radius:4px;">
    </div>`).join("");

  const egnaRader = (cfg.egna || []).map((e, idx) => `
    <div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;">
      <input type="checkbox" ${e.aktiv !== false ? "checked" : ""} onchange="uppdateraTickerEgenAktiv(${idx}, this.checked)">
      <input type="text" value="${escapeHtml(e.mall)}" onchange="uppdateraTickerEgenMall(${idx}, this.value)" style="flex:1;padding:3px 7px;font-size:0.76rem;background:#1e293b;color:#fde68a;border:1px solid #475569;border-radius:4px;">
      <button type="button" class="btn-mini" style="padding:2px 6px;color:#f87171;" onclick="taBortTickerEgen(${idx})">🗑️</button>
    </div>`).join("");

  const palettKnappar = TICKER_STAT_PALETT.map(s =>
    `<button type="button" class="btn-mini" style="padding:2px 6px;font-size:0.72rem;" title="${escapeHtml(s.beskrivning)}" onclick="infogaTickerStatTagg('${s.tagg}')">${s.tagg}</button>`
  ).join("");

  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;border-bottom:1px solid #1e293b;padding-bottom:6px;">
      <b style="color:#38bdf8;">⚙️ Admin: Anpassa LIVE PULS &amp; Frågepool</b>
      <div style="display:flex;gap:6px;">
        <button type="button" class="btn-mini" onclick="aterstallTickerStandard()" title="Återställ originalfrågor">↺ Återställ</button>
        <button type="button" class="btn-mini" onclick="document.getElementById('tickerAdminPanel').style.display='none'">✖ Stäng</button>
      </div>
    </div>
    <div style="max-height:220px;overflow-y:auto;padding-right:4px;margin-bottom:10px;">${stdRader}</div>
    <div style="border-top:1px solid #1e293b;padding-top:8px;">
      <div style="font-weight:700;color:#fbbf24;margin-bottom:6px;">➕ Egna nyheter &amp; Statistik-palett (klicka på en stat för att infoga i rutan):</div>
      ${egnaRader}
      <div style="display:flex;gap:6px;margin:6px 0;">
        <input type="text" id="nyTickerEgenInput" placeholder="Skriv egen nyhet, t.ex. 🔥 {{dagens_krigare}} leder på {{vald_varld}}!" style="flex:1;padding:4px 8px;font-size:0.78rem;background:#1e293b;color:#f8fafc;border:1px solid #38bdf8;border-radius:5px;">
        <button type="button" class="btn-mini" style="background:rgba(56,189,248,0.2);border-color:#38bdf8;color:#f8fafc;font-weight:700;" onclick="laggTillTickerEgen()">➕ Lägg till</button>
      </div>
      <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px;">${palettKnappar}</div>
    </div>`;
}

function infogaTickerStatTagg(tagg) {
  const inp = document.getElementById("nyTickerEgenInput");
  if (!inp) return;
  const pos = inp.selectionStart ?? inp.value.length;
  inp.value = inp.value.slice(0, pos) + tagg + inp.value.slice(pos);
  inp.focus();
}

function uppdateraTickerStdAktiv(idx, aktiv) { const c = hamtaTickerConfig(); if (c.mallar[idx]) { c.mallar[idx].aktiv = aktiv; sparaTickerConfig(c); uppdateraGlobalTicker(); } }
function uppdateraTickerStdMall(idx, val) { const c = hamtaTickerConfig(); if (c.mallar[idx] && val.trim()) { c.mallar[idx].mall = val.trim(); sparaTickerConfig(c); uppdateraGlobalTicker(); } }
function uppdateraTickerEgenAktiv(idx, aktiv) { const c = hamtaTickerConfig(); if (c.egna[idx]) { c.egna[idx].aktiv = aktiv; sparaTickerConfig(c); uppdateraGlobalTicker(); } }
function uppdateraTickerEgenMall(idx, val) { const c = hamtaTickerConfig(); if (c.egna[idx] && val.trim()) { c.egna[idx].mall = val.trim(); sparaTickerConfig(c); uppdateraGlobalTicker(); } }
function taBortTickerEgen(idx) { const c = hamtaTickerConfig(); c.egna.splice(idx, 1); sparaTickerConfig(c); ritaTickerAdminPanel(); uppdateraGlobalTicker(); }
function laggTillTickerEgen() {
  const inp = document.getElementById("nyTickerEgenInput");
  if (!inp || !inp.value.trim()) return;
  const c = hamtaTickerConfig();
  c.egna = c.egna || [];
  c.egna.push({ aktiv: true, mall: inp.value.trim() });
  sparaTickerConfig(c);
  inp.value = "";
  ritaTickerAdminPanel();
  uppdateraGlobalTicker();
}
function aterstallTickerStandard() {
  localStorage.removeItem("foe_ticker_admin_cfg");
  ritaTickerAdminPanel();
  uppdateraGlobalTicker();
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
      <button type="button" class="btn-mini" style="padding:1px 6px;font-size:0.72rem;" onclick="stegaGlobalTicker(1)" title="Nästa nyhet">▶</button>${(typeof aktivProfil !== "undefined" && aktivProfil?.roll === "admin") ? '<button type="button" class="btn-mini" style="padding:1px 6px;font-size:0.72rem;border-color:#38bdf8;" onclick="vaxlaTickerAdminPanel()" title="Admin: Anpassa LIVE PULS">⚙️</button>' : ''}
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





