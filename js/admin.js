const ADMIN_SESSION_KEY = "foe_supabase_admin_session";

function hamtaSparadSession() {
  try {
    return JSON.parse(localStorage.getItem(ADMIN_SESSION_KEY) || "null");
  } catch {
    return null;
  }
}

async function supabaseFetch(path, options = {}, token = null) {
  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token || SUPABASE_ANON_KEY}`,
    "Content-Type": "application/json",
    ...(options.headers || {})
  };
  const res = await fetch(`${SUPABASE_URL}${path}`, { ...options, headers });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.msg || data?.message || data?.error_description || `HTTP ${res.status}`);
  return data;
}

function kontrolleraAdminSession() {
  const statusEl = document.getElementById("adminStatus");
  if (typeof SUPABASE_URL === "undefined" || !SUPABASE_URL.startsWith("https://")) {
    statusEl.style.color = "#f59e0b";
    statusEl.textContent = "⚠️ Fyll i SUPABASE_URL och SUPABASE_ANON_KEY i js/config.js.";
    return;
  }

  const session = hamtaSparadSession();
  if (session && session.access_token && session.user) {
    visaInloggatLage(session);
  } else {
    statusEl.textContent = "Utloggad • Kräver adminbehörighet";
    document.getElementById("loginPanel").style.display = "block";
    document.getElementById("adminContent").style.display = "none";
    document.getElementById("logoutBtn").style.display = "none";
  }
}

function visaInloggatLage(session) {
  const statusEl = document.getElementById("adminStatus");
  statusEl.style.color = "#10b981";
  statusEl.textContent = `✅ Inloggad som ${session.user.email}`;
  document.getElementById("loginPanel").style.display = "none";
  document.getElementById("adminContent").style.display = "block";
  document.getElementById("logoutBtn").style.display = "inline-block";

  laddaAdminSasonger();
  laddaAdminByggnader();
  laddaAdminChatt();
}

async function loggaInAdmin(e) {
  e.preventDefault();
  const felEl = document.getElementById("loginFel");
  felEl.style.display = "none";

  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPass").value;

  try {
    const data = await supabaseFetch("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(data));
    visaInloggatLage(data);
  } catch (err) {
    felEl.textContent = `❌ Inloggning misslyckades: ${err.message}`;
    felEl.style.display = "block";
  }
}

function loggaUtAdmin() {
  localStorage.removeItem(ADMIN_SESSION_KEY);
  location.reload();
}

function bytAdminFlik(flik, btn) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  ["sasonger", "byggnader", "chatt", "import"].forEach(id => {
    document.getElementById("adm-" + id).style.display = (id === flik) ? "block" : "none";
  });
}

// --- SÄSONGER ---
async function laddaAdminSasonger() {
  const box = document.getElementById("sasongListaAdmin");
  try {
    const data = await supabaseFetch("/rest/v1/sasonger?select=*&order=start_datum.desc");
    box.innerHTML = data.map(s => `<div class="imp-rad"><span><b>[${s.varld_id.toUpperCase()}]</b> ${s.id} – ${s.namn}</span><span>Start: ${s.start_datum}</span></div>`).join("") || "Inga säsonger ännu.";
  } catch (err) {
    box.textContent = `Fel: ${err.message}`;
  }
}

async function sparaSasong(e) {
  e.preventDefault();
  const session = hamtaSparadSession();
  const rad = {
    varld_id: document.getElementById("nySasongVarld").value,
    id: document.getElementById("nySasongId").value.trim(),
    namn: document.getElementById("nySasongNamn").value.trim(),
    start_datum: document.getElementById("nySasongStart").value
  };
  try {
    await supabaseFetch("/rest/v1/sasonger", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(rad)
    }, session?.access_token);
    e.target.reset();
    laddaAdminSasonger();
  } catch (err) {
    alert("Kunde inte spara: " + err.message);
  }
}

// --- BYGGNADER ---
function raknaByggnadPreview() {
  const n = id => Number(document.getElementById(id).value) || 0;
  const yta = n("bygStorlek") + n("bygVag");
  if (yta <= 0) return;

  const totAlla =
    n("rAttStad") + (n("rAttStad") + n("rAttIsf")) + (n("rAttStad") + n("rAttIe")) +
    n("rForStad") + (n("rForStad") + n("rForIsf")) + (n("rForStad") + n("rForIe")) +
    n("bAttStad") + (n("bAttStad") + n("bAttIsf")) + (n("bAttStad") + n("bAttIe")) +
    n("bForStad") + (n("bForStad") + n("bForIsf")) + (n("bForStad") + n("bForIe"));

  const totIsf =
    (n("rAttStad") + n("rAttIsf")) + (n("rForStad") + n("rForIsf")) +
    (n("bAttStad") + n("bAttIsf")) + (n("bForStad") + n("bForIsf"));

  document.getElementById("bygPreview").textContent =
    `Eff/ruta: ${(totAlla / yta).toFixed(1).replace(".", ",")} • Ren ISF E/R: ${(totIsf / yta).toFixed(1).replace(".", ",")}`;
}

async function laddaAdminByggnader() {
  const box = document.getElementById("byggnadListaAdmin");
  try {
    const data = await supabaseFetch("/rest/v1/vy_byggnader?select=*&order=eff_per_ruta.desc&limit=20");
    box.innerHTML = data.map(b => `<div class="imp-rad"><span><b>${b.namn}</b> (${b.era || "-"})</span><span>Eff/ruta: <b>${b.eff_per_ruta}</b> • ISF E/R: ${b.er_isf_tot}</span></div>`).join("") || "Inga byggnader ännu.";
  } catch (err) {
    box.textContent = `Fel: ${err.message}`;
  }
}

async function sparaByggnad(e) {
  e.preventDefault();
  const session = hamtaSparadSession();
  const n = id => Number(document.getElementById(id).value) || 0;
  const rad = {
    namn: document.getElementById("bygNamn").value.trim(),
    era: document.getElementById("bygEra").value.trim(),
    storlek: n("bygStorlek"),
    vag: n("bygVag"),
    fp: n("bygFp"),
    rod_att_stad: n("rAttStad"), rod_att_isf: n("rAttIsf"), rod_att_ie: n("rAttIe"),
    rod_forsv_stad: n("rForStad"), rod_forsv_isf: n("rForIsf"), rod_forsv_ie: n("rForIe"),
    bla_att_stad: n("bAttStad"), bla_att_isf: n("bAttIsf"), bla_att_ie: n("bAttIe"),
    bla_forsv_stad: n("bForStad"), bla_forsv_isf: n("bForIsf"), bla_forsv_ie: n("bForIe")
  };
  try {
    await supabaseFetch("/rest/v1/byggnader", {
      method: "POST",
      body: JSON.stringify(rad)
    }, session?.access_token);
    e.target.reset();
    raknaByggnadPreview();
    laddaAdminByggnader();
  } catch (err) {
    alert("Fel vid sparande: " + err.message);
  }
}

// --- CHATTMODERERING ---
async function laddaAdminChatt() {
  const box = document.getElementById("chattListaAdmin");
  try {
    const data = await supabaseFetch("/rest/v1/chatt?select=*&order=skapad_tid.desc&limit=30");
    box.innerHTML = data.map(m => `
      <div class="imp-rad">
        <span><b>${m.namn}:</b> ${m.meddelande}</span>
        <button type="button" class="btn-mini" style="border-color:#ef4444; color:#fca5a5;" onclick="raderaChattRad(${m.id})">🗑️ Radera</button>
      </div>`).join("") || "Inga chattmeddelanden.";
  } catch (err) {
    box.textContent = `Fel: ${err.message}`;
  }
}

async function raderaChattRad(id) {
  const session = hamtaSparadSession();
  try {
    await supabaseFetch(`/rest/v1/chatt?id=eq.${id}`, { method: "DELETE" }, session?.access_token);
    laddaAdminChatt();
  } catch (err) {
    alert("Kunde inte radera: " + err.message);
  }
}

// --- CSV-IMPORT ---
async function importeraCsvData() {
  const session = hamtaSparadSession();
  const statusEl = document.getElementById("importStatus");
  const rader = document.getElementById("csvInput").value.trim().split("\n").filter(Boolean);
  if (!rader.length) return;

  const objektLista = rader.map(rad => {
    const delar = rad.includes(";") ? rad.split(";") : rad.split(",");
    return {
      varld_id: delar[0]?.trim(),
      sasong_id: delar[1]?.trim(),
      datum: delar[2]?.trim(),
      spelare_id: delar[3]?.trim(),
      imp_id: delar[4]?.trim(),
      points: Number(delar[5]) || 0,
      strider: Number(delar[6]) || 0
    };
  }).filter(x => x.varld_id && x.datum && x.spelare_id);

  statusEl.textContent = `⏳ Importerar ${objektLista.length} rader...`;
  try {
    await supabaseFetch("/rest/v1/stridslogg?on_conflict=varld_id,datum,spelare_id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(objektLista)
    }, session?.access_token);
    statusEl.textContent = `✅ Klart! ${objektLista.length} rader importerade.`;
  } catch (err) {
    statusEl.textContent = `❌ Fel: ${err.message}`;
  }
}
// --- 1-KLICKS MIGRERING FRÅN GOOGLE SHEETS ---
async function migreraFranGoogleSheets() {
  const session = hamtaSparadSession();
  const btn = document.getElementById("migreraSheetsBtn");
  const statusEl = document.getElementById("migreraStatus");

  const APPS_SCRIPT_URL = CHAT_API_URL;


  btn.disabled = true;
  statusEl.style.color = "#cbd5e1";
  try {
    statusEl.textContent = "⏳ Hämtar hela databasen från Google Sheets...";
    const res = await fetch(`${APPS_SCRIPT_URL}?typ=databas&v=${Date.now()}`);
    if (!res.ok) throw new Error("Kunde inte nå Google Apps Script");
    const raw = await res.json();

    // 1. Imperier (Hoppar över rubrikraden .slice(1))
    const impRader = (raw.imperier || []).slice(1).map(r => ({
      varld_id: "se5",
      id: String(r.at(0) || "").trim(),
      namn: String(r.at(1) || "").trim()
    })).filter(x => x.id);

    if (impRader.length > 0) {
      statusEl.textContent = `⏳ Sparar ${impRader.length} imperier...`;
      await supabaseFetch("/rest/v1/imperier?on_conflict=varld_id,id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(impRader)
      }, session?.access_token);
    }

    // 2. Säsonger
    const sasRader = (raw.sasonger || []).slice(1).map(r => {
      let startStr = String(r.at(2) || "2026-11-01").trim();
      if (startStr.includes("T")) startStr = startStr.split("T").at(0);
      return {
        varld_id: "se5",
        id: String(r.at(0) || "").trim(),
        namn: String(r.at(1) || r.at(0) || "").trim(),
        start_datum: startStr.slice(0, 10)
      };
    }).filter(x => x.id);

    if (sasRader.length > 0) {
      statusEl.textContent = `⏳ Sparar ${sasRader.length} säsonger...`;
      await supabaseFetch("/rest/v1/sasonger?on_conflict=varld_id,id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(sasRader)
      }, session?.access_token);
    }

    // 3. Spelare
    const spRader = (raw.spelare || []).slice(1).map(r => ({
      varld_id: "se5",
      id: String(r.at(0) || "").trim(),
      namn: String(r.at(1) || "").trim(),
      imp_id: String(r.at(2) || "").trim() || null,
      tidsalder: String(r.at(3) || "-").trim(),
      status: String(r.at(5) || "Aktiv").trim(),
      poang: Number(r.at(6)) || 0
    })).filter(x => x.id);

    if (spRader.length > 0) {
      statusEl.textContent = `⏳ Sparar ${spRader.length} spelare...`;
      await supabaseFetch("/rest/v1/spelare?on_conflict=varld_id,id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(spRader)
      }, session?.access_token);
    }

    // 4. Stridslogg (rensa eventuella dubbletter på samma datum+spelare & avrunda heltal)
    const unikaLoggar = new Map();
    (raw.logg || []).slice(1).forEach(r => {
      let datStr = String(r.at(2) || "").trim();
      if (datStr.includes("T")) datStr = datStr.split("T").at(0);
      const datum = datStr.slice(0, 10);
      const spelareId = String(r.at(3) || "").trim();
      if (!datum || !spelareId) return;

      const nyckel = `${datum}_${spelareId}`;
      const bef = unikaLoggar.get(nyckel);
      const nyStrider = Math.round(Number(r.at(6)) || 0);
      const nyPoints = Math.round(Number(r.at(5)) || 0);

      if (bef) {
        bef.strider += nyStrider;
        bef.points = Math.max(bef.points, nyPoints);
      } else {
        unikaLoggar.set(nyckel, {
          varld_id: "se5",
          sasong_id: String(r.at(1) || "S_01").trim(),
          datum,
          spelare_id: spelareId,
          imp_id: String(r.at(4) || "").trim(),
          points: nyPoints,
          strider: nyStrider
        });
      }
    });

    const loggRader = [...unikaLoggar.values()];
    for (let i = 0; i < loggRader.length; i += 500) {
      const batch = loggRader.slice(i, i + 500);
      statusEl.textContent = `⏳ Sparar stridslogg (${Math.min(i + 500, loggRader.length)} / ${loggRader.length})...`;
      await supabaseFetch("/rest/v1/stridslogg?on_conflict=varld_id,datum,spelare_id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(batch)
      }, session?.access_token);
    }

    // 5. Chattmeddelanden
    try {
      const chatRes = await fetch(APPS_SCRIPT_URL);
      const chatRaw = await chatRes.json();
      const chatRader = (chatRaw || []).map(c => ({
        varld_id: "se5",
        namn: String(c.namn || "Anonym").slice(0, 30),
        meddelande: String(c.text || "").slice(0, 300),
        skapad_tid: c.tid ? new Date(c.tid.replace(" ", "T") + ":00Z").toISOString() : new Date().toISOString()
      })).filter(x => x.meddelande);

      if (chatRader.length > 0) {
        await supabaseFetch("/rest/v1/chatt", {
          method: "POST",
          body: JSON.stringify(chatRader)
        }, session?.access_token);
      }
    } catch {}

    statusEl.style.color = "#10b981";
    statusEl.textContent = `✅ Migrering klar! ${impRader.length} imperier, ${sasRader.length} säsonger, ${spRader.length} spelare och ${loggRader.length} stridsrader är nu inne i Supabase!`;
    laddaAdminSasonger();
    laddaAdminChatt();
  } catch (err) {
    statusEl.style.color = "#ef4444";
    statusEl.textContent = `❌ Fel vid migrering: ${err.message}`;
  } finally {
    btn.disabled = false;
  }
}

window.addEventListener("DOMContentLoaded", kontrolleraAdminSession);

