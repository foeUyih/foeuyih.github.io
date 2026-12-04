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

window.addEventListener("DOMContentLoaded", kontrolleraAdminSession);

