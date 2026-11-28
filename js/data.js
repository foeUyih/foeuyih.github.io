// Global databasstruktur i minnet (normaliserad)
let db = {
  imperier: {},   // imp_id -> { id, namn, aktiv }
  spelare: {},    // spelare_id -> { id, namn, impId, tidsalder, ark, status, poang }
  sasonger: [],   // [{ id, namn, start, liga }]
  logg: []        // [{ loggId, sasongId, datum, spelareId, impId, points, strider }]
};

async function laddaData() {
  const statusEl = document.getElementById("status");
  statusEl.style.color = "#f59e0b";
  statusEl.textContent = "⏳ Hämtar databas från Google Kalkylark...";

  try {
    if (typeof CHAT_API_URL === "undefined" || CHAT_API_URL.includes("KLISTRA_IN")) {
      throw new Error("Saknar Apps Script-URL i chat.js");
    }

    const svar = await fetch(`${CHAT_API_URL}?typ=databas&v=${Date.now()}`);
    if (!svar.ok) throw new Error("Kunde inte nå databasen");

    const raw = await svar.json();

    // 1. Bygg uppslagstabell för Imperium (imp_id -> objekt)
    db.imperier = {};
    (raw.imperier || []).slice(1).forEach(r => {
      const id = String(r.at(0)).trim();
      if (id) {
        db.imperier[id] = { id, namn: String(r.at(1)).trim(), aktiv: r.at(2) };
      }
    });

    // 2. Bygg uppslagstabell för Spelarnamn (spelare_id -> objekt)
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

    // 3. Läs in Säsonger
    db.sasonger = (raw.sasonger || []).slice(1).map(r => ({
      id: String(r.at(0)).trim(),
      namn: String(r.at(1)).trim(),
      start: String(r.at(2)).trim(),
      liga: String(r.at(3) || "").trim()
    })).filter(s => s.id);

    // 4. Läs in Stridslogg (normaliserad med främmande nycklar)
    db.logg = (raw.logg || []).slice(1).map(r => {
      // Hantera om Google Sheets skickar datum som ISO-sträng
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

    statusEl.style.color = "#10b981";
    statusEl.textContent = `✅ Ansluten till databasen • ${db.logg.length} loggrader (${Object.keys(db.spelare).length} spelare, ${Object.keys(db.imperier).length} imperier)`;

    if (typeof startaApp === "function") {
      startaApp();
    }

  } catch (fel) {
    statusEl.style.color = "#ef4444";
    statusEl.textContent = `❌ Fel: ${fel.message}`;
  }
}
