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
  ["sasonger", "byggnader", "chatt", "import"].forEach(id => {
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
    laddaImportLogg();
  } catch (err) {
    statusEl.textContent = `❌ Fel: ${err.message}`;
  }
}

window.addEventListener("DOMContentLoaded", kontrolleraAdminSession);

async function laddaAdminSupporters() {
  const box = document.getElementById("supporterListaAdmin");
  if (!box) return;
  const session = hamtaSparadSession();
  try {
    const rader = await supabaseFetch("/rest/v1/user_profiler?select=user_id,visningsnamn,vald_varld,supporter_niva,supporter_till&order=supporter_niva.desc,visningsnamn.asc", {}, session?.access_token);
    box.innerHTML = (rader || []).map(p => {
      const niva = Number(p.supporter_niva) || 0;
      let tillTxt = "";
      if (niva > 0 && p.supporter_till) {
        const kvar = Math.ceil((new Date(p.supporter_till + "T23:59:59") - new Date()) / 86400000);
        tillTxt = kvar > 0 ? ` • ${kvar} dgr kvar (${p.supporter_till})` : ` • <span style="color:#ef4444;">Utgången (${p.supporter_till})</span>`;
      }
      const badge = niva >= 5 ? "☕ Guld" : niva >= 3 ? "☕ Silver" : niva >= 1 ? "☕ Brons" : "Ingen";
      return `
      <div class="imp-rad" style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:4px 0;">
        <span><b>${p.visningsnamn || "Anonym"}</b> (${(p.vald_varld || "se5").toUpperCase()}) <span style="font-size:0.76rem;color:#94a3b8;">[${badge}: ${niva} st${tillTxt}]</span></span>
        <div style="display:flex; gap:4px;">
          <button type="button" class="btn-mini" style="width:auto;" onclick="andraAdminSupporter('${p.user_id}', ${niva + 1})">➕ +1 ☕</button>
          ${niva > 0 ? `<button type="button" class="btn-mini" style="width:auto;border-color:#ef4444;color:#fca5a5;" onclick="andraAdminSupporter('${p.user_id}', 0)">✖</button>` : ""}
        </div>
      </div>`;
    }).join("") || "Inga användarprofiler ännu.";
  } catch (err) {
    box.textContent = "Fel: " + err.message;
  }
}

async function andraAdminSupporter(userId, nyNiva) {
  const session = hamtaSparadSession();
  const n = Math.max(0, Number(nyNiva) || 0);
  const om90Dgr = n > 0 ? new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10) : null;
  try {
    await supabaseFetch(`/rest/v1/user_profiler?user_id=eq.${userId}`, {
      method: "PATCH",
      body: JSON.stringify({ supporter_niva: n, supporter_till: om90Dgr })
    }, session?.access_token);
    await laddaAdminSupporters();
  } catch (err) {
    alert("Kunde inte uppdatera supporternivå: " + err.message);
  }
}

