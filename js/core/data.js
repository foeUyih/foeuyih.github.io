/**
 * MODUL: js/core/data.js
 * ANSVAR: Hämtar, slår ihop och cachar strids- och Kvantumdata (2h localStorage-cache).
 * SUPABASE / DATA: Läser vy_spelare_sasong, kvantum_logg, sasonger och varldar.
 * BEROENDEN: config.js, api.js, app.js.
 * ANVÄNDS AV: startaApp() i app.js, profile-card.js, charts.js och samtliga rapportmoduler.
 */

const CACHE_TTL_MS = 2 * 60 * 60 * 1000;
// --- Snabb IndexedDB-cache (rymmer 50+ MB utan localStorage 5 MB-tak) ---
function oppnaCacheDb() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error("No IDB"));
    const req = indexedDB.open("foe_portal_cache_v1", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idbGet(key) {
  try {
    const db = await oppnaCacheDb();
    return await new Promise((res, rej) => {
      const tx = db.transaction("kv", "readonly");
      const r = tx.objectStore("kv").get(key);
      r.onsuccess = () => res(r.result || null);
      r.onerror = () => rej(r.error);
    });
  } catch { return null; }
}
async function idbSet(key, val) {
  try {
    const db = await oppnaCacheDb();
    await new Promise((res, rej) => {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").put(val, key);
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  } catch {}
}
async function idbClearAll() {
  try {
    const db = await oppnaCacheDb();
    await new Promise(res => {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").clear();
      tx.oncomplete = () => res();
    });
  } catch {}
}

let db = { imperier: {}, spelare: {}, sasonger: [], logg: [], kvantum: [], supporters: {}, profiler: {}, senasteImport: null };

function hamtaValdVarld() {
  return document.getElementById("varldVal")?.value || localStorage.getItem("foe_vald_varld") || "se5";
}

function bytVarld() {
  const varldId = hamtaValdVarld();
  localStorage.setItem("foe_vald_varld", varldId);
  if (typeof laddaMeddelanden === "function") laddaMeddelanden();
  laddaData(false); if (typeof ritaPublikaSpelarBrickor === "function") ritaPublikaSpelarBrickor(); if (typeof uppdateraGlobalTicker === "function") setTimeout(uppdateraGlobalTicker, 500);
}

function formateraAdminImportTid(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "";

  const nu = new Date();
  const idagStr = nu.toLocaleDateString("sv-SE");
  const igarStr = new Date(nu.getTime() - 86400000).toLocaleDateString("sv-SE");
  const datumStr = d.toLocaleDateString("sv-SE");
  const tidStr = d.toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });

  if (datumStr === idagStr) return `i dag ${tidStr}`;
  if (datumStr === igarStr) return `i går ${tidStr}`;
  return `${datumStr} ${tidStr}`;
}

async function hamtaSenasteImport(varldId) {
  const filter = varldId === "kamp" ? "id=in.(se1,se2,se3,se4,se5)" : `id=eq.${varldId}`;
  const url = `${SUPABASE_URL}/rest/v1/varldar?${filter}&select=id,senaste_import`;
  const res = await fetch(url, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
  });
  if (!res.ok) return null;
  const rader = await res.json();
  const tider = (rader || []).map(r => r.senaste_import).filter(Boolean).sort();
  return tider.at(-1) || null;
}

const RULLANDE_DAGAR_SERVER = 262; // Pågående + 2 hela mästerskap (3 säsonger) för enskild server
const RULLANDE_DAGAR_KAMP = 175;   // Pågående + senaste mästerskapet (2 säsonger) för Världskampen
const MAX_TOTALHISTORIK_DAGAR = 350; // Exakt 4 hela ISF/QI-säsonger (24 rundor × 14d + 14d glidning)
window._fullHistorikLaddadFor = window._fullHistorikLaddadFor || {};

function hamtaRullandeStartDatum(varldId, arTotal = false) {
  const dagar = arTotal ? MAX_TOTALHISTORIK_DAGAR : (varldId === "kamp" ? RULLANDE_DAGAR_KAMP : RULLANDE_DAGAR_SERVER);
  const d = new Date(Date.now() - dagar * 86400000);
  return d.toISOString().slice(0, 10);
}

async function hamtaAllaRaderSupabase(tabell, varldId, ordning = "", fullHistorik = false) {
  const selectMap = {
    stridslogg: "varld_id,sasong_id,datum,spelare_id,imp_id,points,strider",
    kvantum_logg: "varld_id,datum,imp_id,imp_namn,ranking,qi_points,points_change,championships,reward_tier",
    spelar_varldar: "spelare_id,varld_id,imp_id,tidsalder,poang,status",
    spelare: "id,varld_id,namn,imp_id,tidsalder,poang,status",
    imperier: "id,varld_id,namn",
    sasonger: "id,namn,start_datum"
  };
  const cols = selectMap[tabell] || "*";
  const standardOrdning = tabell === "stridslogg"
    ? "datum.asc,varld_id.asc,spelare_id.asc"
    : (ordning || "varld_id.asc,id.asc");
  const varldFilter = varldId === "kamp" ? "" : `varld_id=eq.${varldId}&`;
  const arLoggTabell = tabell === "stridslogg" || tabell === "kvantum_logg";
  const datumFilter = arLoggTabell ? `datum=gte.${hamtaRullandeStartDatum(varldId, fullHistorik)}&` : "";
  const basUrl = `${SUPABASE_URL}/rest/v1/${tabell}?${varldFilter}${datumFilter}select=${cols}`;

  // 1. Hämta första sidan + totalantal rader (Content-Range) i ett enda anrop
  const forstaRes = await fetch(basUrl, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      Prefer: "count=exact",
      Range: "0-4999"
    }
  });
  if (!forstaRes.ok) throw new Error(`Kunde inte hämta ${tabell} (HTTP ${forstaRes.status})`);
  const forstaDel = await forstaRes.json();
  const steg = forstaDel.length;
  if (steg === 0) return [];

  const rangeHeader = forstaRes.headers.get("Content-Range") || "";
  const totalMatch = rangeHeader.match(/\/(\d+)$/);
  const totalRader = totalMatch ? Number(totalMatch[1]) : steg;
  if (steg >= totalRader) return forstaDel;

  // 2. Hämta alla återstående sidor PARALLELLT i batcher om 6 samtidiga anrop
  const intervall = [];
  for (let s = steg; s < totalRader; s += steg) {
    intervall.push([s, Math.min(s + steg - 1, totalRader - 1)]);
  }

  const alla = [...forstaDel];
  for (let i = 0; i < intervall.length; i += 16) {
    const batch = intervall.slice(i, i + 16);
    const delar = await Promise.all(
      batch.map(async ([fran, till]) => {
        const res = await fetch(basUrl, {
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            Range: `${fran}-${till}`
          }
        });
        if (!res.ok) throw new Error(`Kunde inte hämta ${tabell} (${fran}-${till})`);
        return res.json();
      })
    );
    delar.forEach(d => alla.push(...d));
  }
  return alla;
}
async function laddaData(tvingaUppdatering = false) {
  if (tvingaUppdatering) { await idbClearAll();
    ["se1", "se2", "se3", "se4", "se5", "kamp"].forEach(v => {
      localStorage.removeItem(`foe_sb_cache_${v}`);
      localStorage.removeItem(`foe_sb_time_${v}`);
    });
  }

  const statusEl = document.getElementById("status");
  const varldId = hamtaValdVarld();
  const arKamp = varldId === "kamp";
  const etikett = arKamp ? "SE1–SE5" : varldId.toUpperCase();
  const cacheKey = `foe_sb_cache_${varldId}`;
  const timeKey = `foe_sb_time_${varldId}`;

  const idbPost = await idbGet(cacheKey);
  const sparadTid = idbPost ? Number(idbPost.tid || 0) : Number(localStorage.getItem(timeKey) || 0);
  const sparadDataObj = idbPost ? idbPost.raw : (localStorage.getItem(cacheKey) ? JSON.parse(localStorage.getItem(cacheKey)) : null);
  const arFarskCache = sparadDataObj && (Date.now() - sparadTid < CACHE_TTL_MS);

  if (sparadDataObj) {

    try {
      appliceraSupabaseData(sparadDataObj, arKamp);
      if (typeof startaApp === "function") startaApp();

      if (arFarskCache && !tvingaUppdatering) {
        const importTid = formateraAdminImportTid(db.senasteImport);
        const tidText = importTid
          ? `Uppdaterad ${importTid}`
          : `Hämtad ${new Date(sparadTid).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" })}`;
        const antSp = Object.keys(db.spelare).length.toLocaleString("sv-SE");
        const antImp = Object.keys(db.imperier).length.toLocaleString("sv-SE");
        statusEl.style.color = "#10b981";
        statusEl.textContent = `✅ [${etikett}] ${tidText} • ${antSp} spelare, ${antImp} lag`;
        return;
      }
      statusEl.style.color = "#2dd4bf";
      statusEl.textContent = `⚡ [${etikett}] Visar sparad data • Hämtar färskt...`;
    } catch {
      localStorage.removeItem(cacheKey);
      localStorage.removeItem(timeKey);
    }
  } else {
    statusEl.style.color = "#f59e0b";
    statusEl.textContent = `⏳ [${etikett}] Laddar stridsstatistik från Supabase...`;
  }

  try {
    const [imperier, spelare, spelarVarldar, sasonger, logg, kvantum, senasteImport, supporters] = await Promise.all([
      hamtaAllaRaderSupabase("imperier", varldId),
      hamtaAllaRaderSupabase("spelare", varldId),
      hamtaAllaRaderSupabase("spelar_varldar", varldId, "varld_id.asc,spelare_id.asc"),
      hamtaAllaRaderSupabase("sasonger", varldId, "start_datum.asc"),
      hamtaAllaRaderSupabase("stridslogg", varldId, "datum.asc"),
      hamtaAllaRaderSupabase("kvantum_logg", varldId, "datum.asc,varld_id.asc,imp_id.asc"),
      hamtaSenasteImport(varldId), fetch(`${SUPABASE_URL}/rest/v1/vy_supporters?select=visningsnamn,supporter_niva,supporter_till`, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } }).then(r => r.ok ? r.json() : []).catch(() => [])
    ]);

    const raw = { imperier, spelare, spelarVarldar, sasonger, logg, kvantum, senasteImport, supporters };
    try {
      await idbSet(cacheKey, { tid: Date.now(), raw });
    } catch {
      Object.keys(localStorage)
        .filter(k => k.startsWith("foe_sb_cache_") || k.startsWith("foe_sb_time_"))
        .forEach(k => localStorage.removeItem(k));
    }
    appliceraSupabaseData(raw, arKamp);

    const importTid = formateraAdminImportTid(db.senasteImport);
    const tidText = importTid
      ? `Uppdaterad ${importTid}`
      : `Hämtad ${new Date().toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" })}`;
    const antSp = Object.keys(db.spelare).length.toLocaleString("sv-SE");
    const antImp = Object.keys(db.imperier).length.toLocaleString("sv-SE");
    statusEl.style.color = "#10b981";
    statusEl.textContent = `✅ [${etikett}] ${tidText} • ${antSp} spelare, ${antImp} lag`;

    if (typeof startaApp === "function") startaApp();
  } catch (fel) {
    if (db.logg.length > 0) {
      statusEl.style.color = "#f59e0b";
      statusEl.textContent = `⚠️ [${etikett}] Offline-läge (sparad data: ${db.logg.length} rader)`;
    } else {
      statusEl.style.color = "#ef4444";
      statusEl.textContent = `❌ Fel [${etikett}]: ${fel.message}`;
    }
  }
}

function appliceraSupabaseData(raw, arKamp) {
  db = {
    imperier: {},
    spelare: {},
    sasonger: [],
    logg: [],
    kvantum: [],
    senasteImport: raw.senasteImport || null, supporters: Object.fromEntries((raw.supporters || []).filter(s => s.visningsnamn).map(s => [s.visningsnamn.trim().toLowerCase(), { niva: Number(s.supporter_niva) || 0, till: s.supporter_till || null }]))
  };

  (raw.imperier || []).forEach(i => {
    const id = arKamp ? `${i.varld_id}_${i.id}` : i.id;
    const basNamn = typeof renaNamn === "function" ? renaNamn(i.namn) : i.namn;
    const namn = arKamp ? `${basNamn} [${i.varld_id.toUpperCase()}]` : basNamn;
    db.imperier[id] = { id, varldId: i.varld_id, namn };
  });

  (raw.spelare || []).forEach(s => {
    const id = arKamp ? `${s.varld_id}_${s.id}` : s.id;
    const impId = s.imp_id ? (arKamp ? `${s.varld_id}_${s.imp_id}` : s.imp_id) : "";
    const namn = typeof renaNamn === "function" ? renaNamn(s.namn) : s.namn;
    db.spelare[id] = {
      id,
      varldId: s.varld_id,
      namn,
      impId,
      tidsalder: s.tidsalder || "-",
      poang: Number(s.poang) || 0,
      status: s.status || "Aktiv"
    };
  });

  (raw.spelarVarldar || []).forEach(sv => {
    const prefix = `${sv.varld_id}_`;
    const basId = sv.spelare_id.startsWith(prefix) ? sv.spelare_id.slice(prefix.length) : sv.spelare_id;
    const id = arKamp ? `${sv.varld_id}_${basId}` : basId;
    const impId = sv.imp_id ? (arKamp ? `${sv.varld_id}_${sv.imp_id}` : sv.imp_id) : "";
    const bef = db.spelare[id] || { id, varldId: sv.varld_id, namn: basId };
    db.spelare[id] = {
      ...bef,
      impId,
      tidsalder: sv.tidsalder || bef.tidsalder || "-",
      poang: Number(sv.poang ?? bef.poang) || 0,
      status: sv.status || bef.status || "Aktiv"
    };
  });

  const sasMap = new Map();
  (raw.sasonger || []).forEach(s => {
    const bef = sasMap.get(s.id);
    if (!bef || String(s.start_datum || "") >= String(bef.startDatum || "")) {
      sasMap.set(s.id, { id: s.id, namn: s.namn || s.id, startDatum: s.start_datum });
    }
  });
  db.sasonger = [...sasMap.values()].sort((a, b) => String(a.startDatum || "").localeCompare(String(b.startDatum || "")));

  db.logg = (raw.logg || []).map(l => ({
    varldId: l.varld_id,
    sasongId: l.sasong_id,
    datum: l.datum,
    spelareId: arKamp ? `${l.varld_id}_${l.spelare_id}` : l.spelare_id,
    impId: arKamp ? `${l.varld_id}_${l.imp_id}` : l.imp_id,
    points: Number(l.points) || 0,
    strider: Number(l.strider) || 0
  }));

  db.kvantum = (raw.kvantum || []).map(k => ({
    varldId: k.varld_id,
    datum: k.datum,
    impId: arKamp ? `${k.varld_id}_${k.imp_id}` : k.imp_id,
    impNamn: k.imp_namn,
    ranking: Number(k.ranking) || 0,
    qiPoints: Number(k.qi_points) || 0,
    pointsChange: Number(k.points_change) || 0,
    qiStrider: Math.round((Number(k.qi_points) || 0) / 10),
    deltaStrider: Math.round((Number(k.points_change) || 0) / 10),
    championships: Number(k.championships) || 0,
    rewardTier: k.reward_tier || "-"
  }));
}






async function uppdateraSupportersLive() {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/vy_supporters?select=visningsnamn,supporter_niva,supporter_till`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
    });
    if (res.ok) {
      const lista = await res.json();
      db.supporters = Object.fromEntries(
        (lista || []).filter(s => s.visningsnamn).map(s => [
          s.visningsnamn.trim().toLowerCase(),
          { niva: Number(s.supporter_niva) || 0, till: s.supporter_till || null }
        ])
      );
      if (typeof uppdateraRapport === "function") uppdateraRapport(); if (typeof uppdateraGlobalTicker === "function") uppdateraGlobalTicker();
    }
  } catch {}
}









async function laddaFullHistorikForVarld() {
  const varldId = hamtaValdVarld();
  if (window._fullHistorikLaddadFor[varldId]) return;
  if (varldId === "kamp" && !window._bekraftatKampTotal) {
    const statusEl = document.getElementById("status");
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:#fbbf24;">🌍 Världskampen (4 säsonger / 350 d) innehåller mycket data: </span><button type="button" class="btn-mini" style="background:#f59e0b;color:#0f172a;font-weight:700;margin-left:6px;" onclick="window._bekraftatKampTotal=true;laddaFullHistorikForVarld().then(()=>{if(typeof uppdateraDatumMenyer==='function')uppdateraDatumMenyer();if(typeof byggImperieLista==='function')byggImperieLista();if(typeof uppdateraRapport==='function')uppdateraRapport();})">✅ Hämta nu</button>`;
    }
    return;
  }
  const arKamp = varldId === "kamp";
  const statusEl = document.getElementById("status");
  if (statusEl) {
    statusEl.style.color = "#f59e0b";
    statusEl.textContent = "🕰️ Hämtar de senaste 4 säsongernas historik (350 d)...";
  }
  try {
    const [logg, kvantum] = await Promise.all([
      hamtaAllaRaderSupabase("stridslogg", varldId, "datum.asc", true),
      hamtaAllaRaderSupabase("kvantum_logg", varldId, "datum.asc,varld_id.asc,imp_id.asc", true)
    ]);
    const cacheKey = `foe_sb_cache_${varldId}`;
    const sparat = await idbGet(cacheKey);
    const raw = {
      ...(sparat?.raw || {}),
      logg,
      kvantum
    };
    if (sparat?.raw) {
      await idbSet(cacheKey, { tid: Date.now(), raw });
      appliceraSupabaseData(raw, arKamp);
    } else {
      db.logg = (logg || []).map(l => ({
        varldId: l.varld_id,
        sasongId: l.sasong_id,
        datum: l.datum,
        spelareId: arKamp ? `${l.varld_id}_${l.spelare_id}` : l.spelare_id,
        impId: arKamp ? `${l.varld_id}_${l.imp_id}` : l.imp_id,
        points: Number(l.points) || 0,
        strider: Number(l.strider) || 0
      }));
    }
    window._fullHistorikLaddadFor[varldId] = true;
    if (statusEl) {
      statusEl.style.color = "#10b981";
      statusEl.textContent = `✅ Totalhistorik laddad (${db.logg.length.toLocaleString("sv-SE")} stridsrader)`;
    }
  } catch (e) {
    console.warn("Kunde inte hämta full historik:", e);
  }
}




