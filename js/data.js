let db = {
  imperier: {},
  spelare: {},
  sasonger: [],
  logg: [], 
  kvantum: []
};

const CACHE_TTL_MS = 2 * 60 * 60 * 1000;

function hamtaValdVarld() {
  return document.getElementById("varldVal")?.value || localStorage.getItem("foe_vald_varld") || "se5";
}

function bytVarld() {
  const varld = hamtaValdVarld();
  localStorage.setItem("foe_vald_varld", varld);
  laddaData(false);
  if (typeof laddaMeddelanden === "function") laddaMeddelanden();
}

async function hamtaAllaRaderSupabase(tabell, varldId, ordning = "") {
  let alla = [];
  let start = 0;
  const steg = 1000;
  const standardOrdning = tabell === "stridslogg"
    ? "datum.asc,varld_id.asc,spelare_id.asc"
    : (ordning || "varld_id.asc,id.asc");

  while (true) {
    const varldFilter = varldId === "kamp" ? "" : `varld_id=eq.${varldId}&`;
    const url = `${SUPABASE_URL}/rest/v1/${tabell}?${varldFilter}select=*&order=${standardOrdning}`;
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Range: `${start}-${start + steg - 1}`
      }
    });
    if (!res.ok) throw new Error(`Kunde inte hämta ${tabell} (HTTP ${res.status})`);
    const del = await res.json();
    alla = alla.concat(del);
    if (del.length < steg) break;
    start += steg;
  }
  return alla;
}


function appliceraSupabaseData(raw, arKamp = false) {
  db.imperier = {};
  (raw.imperier || []).forEach(r => {
    const id = arKamp ? `${r.varld_id}_${r.id}` : r.id;
    const rent = typeof renaNamn === "function" ? renaNamn(r.namn) : r.namn;
    const namn = arKamp ? `${rent} [${r.varld_id.toUpperCase()}]` : rent;
    db.imperier[id] = { id, namn, varldId: r.varld_id, aktiv: true };
  });

  db.spelare = {};
  (raw.spelare || []).forEach(r => {
    const id = arKamp ? `${r.varld_id}_${r.id}` : r.id;
    const impId = r.imp_id ? (arKamp ? `${r.varld_id}_${r.imp_id}` : r.imp_id) : "";
    const rent = typeof renaNamn === "function" ? renaNamn(r.namn) : r.namn;
    const namn = arKamp ? `${rent} [${r.varld_id.toUpperCase()}]` : rent;
    db.spelare[id] = {
      id,
      namn,
      impId,
      varldId: r.varld_id,
      tidsalder: r.tidsalder || "-",
      poang: Number(r.poang) || 0,
      status: r.status || "Aktiv"
    };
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
  const unikaSasonger = new Map();
  (raw.sasonger || []).forEach(r => {
    if (!unikaSasonger.has(r.id)) {
      unikaSasonger.set(r.id, { id: r.id, namn: r.namn, start: r.start_datum });
    }
  });
  db.sasonger = [...unikaSasonger.values()];

  db.logg = (raw.logg || []).map(r => ({
    varldId: r.varld_id,
    sasongId: r.sasong_id,
    datum: r.datum,
    spelareId: arKamp ? `${r.varld_id}_${r.spelare_id}` : r.spelare_id,
    impId: arKamp ? `${r.varld_id}_${r.imp_id}` : r.imp_id,
    points: Number(r.points) || 0,
    strider: Number(r.strider) || 0
  }));
}

async function laddaData(tvingaUppdatering = false) {
  if (tvingaUppdatering) {
    ["se1", "se2", "se3", "se4", "se5", "kamp"].forEach(v => {
      localStorage.removeItem(`foe_sb_cache_${v}`);
      localStorage.removeItem(`foe_sb_time_${v}`);
    }));
  }

  const statusEl = document.getElementById("status");
  const varldId = hamtaValdVarld();
  const arKamp = varldId === "kamp";
  const etikett = arKamp ? "SE1–SE5" : varldId.toUpperCase();
  const cacheKey = `foe_sb_cache_${varldId}`;
  const timeKey = `foe_sb_time_${varldId}`;

  const sparadCache = localStorage.getItem(cacheKey);
  const sparadTid = Number(localStorage.getItem(timeKey) || 0);
  const arFarskCache = sparadCache && (Date.now() - sparadTid < CACHE_TTL_MS);

  if (sparadCache) {
    try {
      appliceraSupabaseData(JSON.parse(sparadCache), arKamp);
      if (typeof startaApp === "function") startaApp();

      if (arFarskCache && !tvingaUppdatering) {
        const klockslag = new Date(sparadTid).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });
        statusEl.style.color = "#10b981";
        statusEl.textContent = `✅ [${etikett}] Redo • ${db.logg.length} loggrader (synkad ${klockslag})`;
        return;
      }
      statusEl.style.color = "#2dd4bf";
      statusEl.textContent = `⚡ [${etikett}] Visar sparad data (${db.logg.length} rader) • Hämtar färskt...`;
    } catch {
      localStorage.removeItem(cacheKey);
      localStorage.removeItem(timeKey);
    }
  } else {
    statusEl.style.color = "#f59e0b";
    statusEl.textContent = `⏳ [${etikett}] Laddar stridsstatistik från Supabase...`;
  }

  try {
    const [imperier, spelare, sasonger, logg, kvantum] = await Promise.all([
      hamtaAllaRaderSupabase("imperier", varldId),
      hamtaAllaRaderSupabase("spelare", varldId),
      hamtaAllaRaderSupabase("sasonger", varldId, "start_datum.asc"),
      hamtaAllaRaderSupabase("stridslogg", varldId, "datum.asc"),
      hamtaAllaRaderSupabase("kvantum_logg", varldId, "datum.asc,varld_id.asc,imp_id.asc")
    ]);

    const raw = { imperier, spelare, sasonger, logg, kvantum };
    localStorage.setItem(cacheKey, JSON.stringify(raw));
    localStorage.setItem(timeKey, String(Date.now()));
    appliceraSupabaseData(raw, arKamp);

    const nuTid = new Date().toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });
    statusEl.style.color = "#10b981";
    statusEl.textContent = `✅ [${etikett}] Redo • ${db.logg.length} loggrader (${Object.keys(db.spelare).length} spelare, ${Object.keys(db.imperier).length} imperier • ${nuTid})`;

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
// SLUT PÅ DATA.JS
