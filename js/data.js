// Global databasstruktur i minnet (normaliserad)
let db = {
  imperier: {},
  spelare: {},
  sasonger: [],
  logg: []
};

const CACHE_TTL_MS = 2 * 60 * 60 * 1000; // 2 timmar

function tolkaDatabasJson(raw) {
  db.imperier = {};
  (raw.imperier || []).slice(1).forEach(r => {
    const id = String(r.at(0)).trim();
    if (id) {
      db.imperier[id] = { id, namn: String(r.at(1)).trim(), aktiv: r.at(2) };
    }
  });

  db.spelare = {};
  (raw.spelare || []).slice(1).forEach(r => {
    const id = String(r.at(0)).trim();
    if (id) {
      db.spelare[id] = {
        id,
        namn: String(r.at(1)).trim(),
        impId: String(r.at(2)).trim(),
        tidsalder: String(r.at(3) || "").trim(),
        ark: Number(r.at(4)) || 0,
        status: String(r.at(5) || "Aktiv").trim(),
        poang: Number(r.at(6)) || 0
      };
    }
  });

  db.sasonger = (raw.sasonger || []).slice(1).map(r => ({
    id: String(r.at(0)).trim(),
    namn: String(r.at(1)).trim(),
    start: String(r.at(2)).trim(),
    liga: String(r.at(3) || "").trim()
  })).filter(s => s.id);

  db.logg = (raw.logg || []).slice(1).map(r => {
    let datStr = String(r.at(2)).trim();
    if (datStr.includes("T")) datStr = datStr.split("T").at(0);
    return {
      loggId: Number(r.at(0)),
      sasongId: String(r.at(1)).trim(),
      datum: datStr,
      spelareId: String(r.at(3)).trim(),
      impId: String(r.at(4)).trim(),
      points: Number(r.at(5)) || 0,
      strider: Number(r.at(6)) || 0
    };
  }).filter(l => l.datum && l.spelareId);
}

async function laddaData(tvingaUppdatering = false) {
  const statusEl = document.getElementById("status");
  const sparadCache = localStorage.getItem("foe_db_cache");
  const sparadTid = Number(localStorage.getItem("foe_db_cache_time") || 0);
  const arFarskCache = sparadCache && (Date.now() - sparadTid < CACHE_TTL_MS);

  if (sparadCache) {
    try {
      tolkaDatabasJson(JSON.parse(sparadCache));
      if (typeof startaApp === "function") startaApp();

      // Om cachen är yngre än 2 timmar och användaren inte klickat på "Synka" -> stanna här (0,05 sek)!
      if (arFarskCache && !tvingaUppdatering) {
        const klockslag = new Date(sparadTid).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });
        statusEl.style.color = "#10b981";
        statusEl.textContent = `✅ Redo • ${db.logg.length} loggrader (synkad ${klockslag})`;
        return;
      }

      statusEl.style.color = "#2dd4bf";
      statusEl.textContent = `⚡ Visar sparad data (${db.logg.length} rader) • Hämtar färskt...`;
    } catch (e) {
      localStorage.removeItem("foe_db_cache");
      localStorage.removeItem("foe_db_cache_time");
    }
  } else {
    statusEl.style.color = "#f59e0b";
    statusEl.textContent = "⏳ Laddar stridsstatistik...";
  }

  try {
    if (typeof CHAT_API_URL === "undefined" || CHAT_API_URL.includes("KLISTRA_IN")) {
      throw new Error("Saknar Apps Script-URL i chat.js");
    }

    const svar = await fetch(`${CHAT_API_URL}?typ=databas&v=${Date.now()}`);
    if (!svar.ok) throw new Error("Kunde inte nå databasen");

    const raw = await svar.json();
    localStorage.setItem("foe_db_cache", JSON.stringify(raw));
    localStorage.setItem("foe_db_cache_time", String(Date.now()));
    tolkaDatabasJson(raw);

    const nuTid = new Date().toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });
    statusEl.style.color = "#10b981";
    statusEl.textContent = `✅ Redo • ${db.logg.length} loggrader (${Object.keys(db.spelare).length} spelare, ${Object.keys(db.imperier).length} imperier • ${nuTid})`;

    if (typeof startaApp === "function") {
      startaApp();
    }
  } catch (fel) {
    if (db.logg.length > 0) {
      statusEl.style.color = "#f59e0b";
      statusEl.textContent = `⚠️ Offline-läge (visar sparad data: ${db.logg.length} loggrader)`;
    } else {
      statusEl.style.color = "#ef4444";
      statusEl.textContent = `❌ Fel: ${fel.message}`;
    }
  }
}
