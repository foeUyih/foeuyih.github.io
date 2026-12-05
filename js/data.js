let db = {
  imperier: {},
  spelare: {},
  sasonger: [],
  logg: []
};

const CACHE_TTL_MS = 2 * 60 * 60 * 1000;

function hamtaValdVarld() {
  return document.getElementById("varldVal")?.value || localStorage.getItem("foe_vald_varld") || "se5";
}

function bytVarld() {
  const varld = hamtaValdVarld();
  localStorage.setItem("foe_vald_varld", varld);
  const arKamp = varld === "kamp";

  document.querySelectorAll(".tab-btn").forEach(btn => {
    const arAllman = btn.id === "tabReglerBtn" || btn.id === "tabByggnaderBtn";
    const arForsta = btn.getAttribute("onclick")?.includes("'imperier'");
    if (arKamp) {
      btn.style.display = (arAllman || arForsta) ? "inline-block" : "none";
      if (arForsta) btn.textContent = "🌍 Världskampen";
    } else {
      btn.style.display = "inline-block";
      if (arForsta) btn.textContent = "Imperier";
    }
  });

  if (arKamp) {
    if (typeof bytFlik === "function") bytFlik("imperier", document.querySelector(".tab-btn"));
    return;
  }
  laddaData(false);
  if (typeof laddaMeddelanden === "function") laddaMeddelanden();
}

  laddaData(false);
  if (typeof laddaMeddelanden === "function") laddaMeddelanden();
}


async function hamtaAllaRaderSupabase(tabell, varldId, ordning = "") {
  let alla = [];
  let start = 0;
  const steg = 1000;

  while (true) {
    const orderParam = ordning ? `&order=${ordning}` : "";
    const url = `${SUPABASE_URL}/rest/v1/${tabell}?varld_id=eq.${varldId}&select=*${orderParam}`;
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

function appliceraSupabaseData(raw) {
  db.imperier = {};
  (raw.imperier || []).forEach(r => {
    db.imperier[r.id] = { id: r.id, namn: r.namn, aktiv: true };
  });

  db.spelare = {};
  (raw.spelare || []).forEach(r => {
    db.spelare[r.id] = {
      id: r.id,
      namn: r.namn,
      impId: r.imp_id || "",
      tidsalder: r.tidsalder || "-",
      poang: Number(r.poang) || 0,
      status: r.status || "Aktiv"
    };
  });

  db.sasonger = (raw.sasonger || []).map(r => ({
    id: r.id,
    namn: r.namn,
    start: r.start_datum
  }));

  db.logg = (raw.logg || []).map(r => ({
    sasongId: r.sasong_id,
    datum: r.datum,
    spelareId: r.spelare_id,
    impId: r.imp_id,
    points: Number(r.points) || 0,
    strider: Number(r.strider) || 0
  }));
}

async function laddaData(tvingaUppdatering = false) {
  const statusEl = document.getElementById("status");
  const varldId = hamtaValdVarld();
  const cacheKey = `foe_sb_cache_${varldId}`;
  const timeKey = `foe_sb_time_${varldId}`;

  const sparadCache = localStorage.getItem(cacheKey);
  const sparadTid = Number(localStorage.getItem(timeKey) || 0);
  const arFarskCache = sparadCache && (Date.now() - sparadTid < CACHE_TTL_MS);

  if (sparadCache) {
    try {
      appliceraSupabaseData(JSON.parse(sparadCache));
      if (typeof startaApp === "function") startaApp();

      if (arFarskCache && !tvingaUppdatering) {
        const klockslag = new Date(sparadTid).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });
        statusEl.style.color = "#10b981";
        statusEl.textContent = `✅ [${varldId.toUpperCase()}] Redo • ${db.logg.length} loggrader (synkad ${klockslag})`;
        return;
      }
      statusEl.style.color = "#2dd4bf";
      statusEl.textContent = `⚡ [${varldId.toUpperCase()}] Visar sparad data (${db.logg.length} rader) • Hämtar färskt...`;
    } catch {
      localStorage.removeItem(cacheKey);
      localStorage.removeItem(timeKey);
    }
  } else {
    statusEl.style.color = "#f59e0b";
    statusEl.textContent = `⏳ [${varldId.toUpperCase()}] Laddar stridsstatistik från Supabase...`;
  }

  try {
    const [imperier, spelare, sasonger, logg] = await Promise.all([
      hamtaAllaRaderSupabase("imperier", varldId),
      hamtaAllaRaderSupabase("spelare", varldId),
      hamtaAllaRaderSupabase("sasonger", varldId, "start_datum.asc"),
      hamtaAllaRaderSupabase("stridslogg", varldId, "datum.asc")
    ]);

    const raw = { imperier, spelare, sasonger, logg };
    localStorage.setItem(cacheKey, JSON.stringify(raw));
    localStorage.setItem(timeKey, String(Date.now()));
    appliceraSupabaseData(raw);

    const nuTid = new Date().toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });
    statusEl.style.color = "#10b981";
    statusEl.textContent = `✅ [${varldId.toUpperCase()}] Redo • ${db.logg.length} loggrader (${Object.keys(db.spelare).length} spelare, ${Object.keys(db.imperier).length} imperier • ${nuTid})`;

    if (typeof startaApp === "function") startaApp();
  } catch (fel) {
    if (db.logg.length > 0) {
      statusEl.style.color = "#f59e0b";
      statusEl.textContent = `⚠️ [${varldId.toUpperCase()}] Offline-läge (sparad data: ${db.logg.length} rader)`;
    } else {
      statusEl.style.color = "#ef4444";
      statusEl.textContent = `❌ Fel [${varldId.toUpperCase()}]: ${fel.message}`;
    }
  }
}
