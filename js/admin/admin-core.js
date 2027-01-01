/**
 * ============================================================================
 * MODUL: js/admin/admin-core.js
 * ANSVAR: Admin-session, inloggning, flikstyrning, säsonger (inkl. auto-skapande
 *         vid import), chattmoderering, importhistorik (import_logg) samt
 *         besöksstatistik (besoks_logg).
 * BEROENDEN: SUPABASE_URL, SUPABASE_ANON_KEY (js/core/config.js)
 * PUBLIKA FUNKTIONER: kontrolleraAdminSession(), loggaInAdmin(), loggaUtAdmin(),
 *                     bytAdminFlik(), laddaAdminSasonger(), sparaSasong(),
 *                     laddaAdminChatt(), raderaChattRad(), importeraCsvData(),
 *                     laddaImportLogg(), laddaBesoksStatistik()
 * ============================================================================
 */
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
    statusEl.textContent = "⚠️ Fyll i SUPABASE_URL och SUPABASE_ANON_KEY i js/core/config.js.";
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
  kollaAdminBevakning();
  laddaAdminByggnader();
  laddaAdminChatt();
  laddaImportLogg();
  laddaBesoksStatistik();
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
  ["sasonger", "byggnader", "chatt", "import", "ticker"].forEach(id => {
    const el = document.getElementById("adm-" + id);
    if (el) el.style.display = (id === flik) ? "block" : "none";
  });
  if (flik === "byggnader") laddaAdminByggnader();
  if (flik === "import") { laddaImportLogg(); laddaBesoksStatistik(); }
}
// --- SÄSONGER (INKL. AUTO-SKAPANDE VID IMPORT) ---
async function laddaAdminSasonger() {
  const box = document.getElementById("sasongListaAdmin");
  if (!box) return;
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
  kollaAdminBevakning();
  } catch (err) {
    alert("Kunde inte spara: " + err.message);
  }
}

async function sakerstallSasongerFinns(objektLista, token) {
  const unika = new Map();
  objektLista.forEach(r => {
    if (!r.varld_id || !r.sasong_id) return;
    const nyckel = `${r.varld_id}_${r.sasong_id}`;
    const bef = unika.get(nyckel);
    if (!bef || r.datum < bef.start_datum) {
      const arMellan = String(r.sasong_id).startsWith("M");
      unika.set(nyckel, {
        varld_id: r.varld_id,
        id: r.sasong_id,
        namn: arMellan ? `Mellansäsong ${r.sasong_id}` : `Säsong ${r.sasong_id}`,
        start_datum: r.datum
      });
    }
  });
  if (unika.size === 0) return;
  try {
    await supabaseFetch("/rest/v1/sasonger?on_conflict=varld_id,id", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates" },
      body: JSON.stringify([...unika.values()])
    }, token);
  } catch { /* Ignorera om sasonger redan finns */ }
}

// --- CHATTMODERERING ---
async function laddaAdminChatt() {
  const box = document.getElementById("chattListaAdmin");
  if (!box) return;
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

// --- IMPORT, IMPORT_LOGG & BESÖKSSTATISTIK ---
async function loggaImportHistorik(varldId, typ, antalRader, token) {
  try {
    await supabaseFetch("/rest/v1/import_logg", {
      method: "POST",
      body: JSON.stringify({ varld_id: varldId, typ, antal_rader: antalRader })
    }, token);
  } catch { /* Tyst fallback om tabellen inte skapats ännu */ }
}

async function laddaImportLogg() {
  const box = document.getElementById("importLoggAdmin");
  if (!box) return;
  const session = hamtaSparadSession();
  try {
    const data = await supabaseFetch("/rest/v1/import_logg?select=*&order=id.desc&limit=15", {}, session?.access_token);
    box.innerHTML = (data || []).map(r => {
      const rawTid = r.skapad_tid || r.created_at || r.tidpunkt || "";
      const tid = String(rawTid).replace("T", " ").slice(0, 16);
      const filInfo = r.filnamn ? ` • ${r.filnamn}` : "";
      return `<div class="imp-rad"><span><b>[${(r.varld_id || "-").toUpperCase()}]</b> ${r.typ || "ISF"}${filInfo} (${r.antal_rader || 0} rader)</span><span style="color:#94a3b8;">${tid}</span></div>`;
    }).join("") || "Ingen importhistorik ännu.";
  } catch (err) {
    box.innerHTML = `<span style='color:#94a3b8;'>Ingen importhistorik tillgänglig (${err.message}).</span>`;
  }
}

async function laddaBesoksStatistik() {
  const box = document.getElementById("besoksStatAdmin");
  if (!box) return;
  const session = hamtaSparadSession();
  try {
    const idag = new Date().toISOString().slice(0, 10);
    const data = await supabaseFetch("/rest/v1/besoks_logg?select=datum&order=datum.desc&limit=5000", {}, session?.access_token);
    const rader = Array.isArray(data) ? data : [];
    const antalIdag = rader.filter(r => r.datum === idag).length;
    box.innerHTML = `<span>👁️ Besök idag: <b>${antalIdag}</b></span> &nbsp;|&nbsp; <span>Totalt loggade besök: <b>${rader.length}</b></span>`;
  } catch (err) {
    box.innerHTML = `<span style='color:#94a3b8;'>Besöksstatistik ej tillgänglig (${err.message}).</span>`;
  }
}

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
    await sakerstallSasongerFinns(objektLista, session?.access_token);
    await supabaseFetch("/rest/v1/stridslogg?on_conflict=varld_id,datum,spelare_id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(objektLista)
    }, session?.access_token);
    await loggaImportHistorik(objektLista[0]?.varld_id || "se5", "ISF-import", objektLista.length, session?.access_token);
    statusEl.textContent = `✅ Klart! ${objektLista.length} rader importerade (säsong & historik uppdaterad).`;
    laddaAdminSasonger();
  kollaAdminBevakning();
    laddaImportLogg();
  } catch (err) {
    statusEl.textContent = `❌ Fel: ${err.message}`;
  }
}

window.addEventListener("DOMContentLoaded", kontrolleraAdminSession);



async function kollaAdminBevakning() {
  try {
    const ogodkanda = await supabaseFetch("/rest/v1/byggnader?verifierad=eq.false&select=id,namn");
    const antal = Array.isArray(ogodkanda) ? ogodkanda.length : 0;
    const bygBtn = document.querySelector(".tab-btn[onclick*=\"'byggnader'\"]");
    if (bygBtn) {
      bygBtn.innerHTML = antal > 0
        ? `🏰 Byggnader <span style="background:#f59e0b;color:#0f172a;padding:1px 6px;border-radius:999px;font-size:0.74rem;font-weight:800;margin-left:4px;">${antal} nya</span>`
        : "🏰 Byggnader";
    }
    const statusEl = document.getElementById("adminStatus");
    if (statusEl && antal > 0 && !statusEl.textContent.includes("byggnadsönskemål")) {
      statusEl.innerHTML += ` &nbsp;•&nbsp; <span style="color:#fbbf24;font-weight:700;">🔔 ${antal} byggnadsönskemål väntar på granskning</span>`;
    }
  } catch {}
}
