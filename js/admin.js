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
  if (flik === "byggnader") laddaAdminByggnader();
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

  const totKv = n("kvRodAtt") + n("kvRodFor") + n("kvBlaAtt") + n("kvBlaFor");

  document.getElementById("bygPreview").textContent =
    `Eff/ruta: ${(totAlla / yta).toFixed(1).replace(".", ",")} • ISF E/R: ${(totIsf / yta).toFixed(1).replace(".", ",")} • Kvantum E/R: ${(totKv / yta).toFixed(1).replace(".", ",")}`;
}
let adminByggnader = [];
let redigerarByggnadId = null;

async function laddaAdminByggnader() {
  const box = document.getElementById("byggnadListaAdmin");
  const dl = document.getElementById("bygNamnLista");
  try {
    const data = await supabaseFetch("/rest/v1/byggnader?select=*&order=verifierad.asc,namn.asc");
    adminByggnader = Array.isArray(data) ? data : [];

    if (dl) {
      const unikaNamn = [...new Set(adminByggnader.map(b => b.namn))];
      dl.innerHTML = unikaNamn.map(n => `<option value="${n.replace(/"/g, "&quot;")}"></option>`).join("");
    }

    box.innerHTML = adminByggnader.map(b => {
      const varning = b.verifierad === false ? "⚠️ " : "";
      const godkannBtn = b.verifierad === false
        ? `<button type="button" class="btn-mini" style="width:auto; border-color:#10b981; color:#6ee7b7;" onclick="godkannAdminByggnad(${b.id})">✅ Godkänn</button>`
        : "";
      return `
        <div class="imp-rad" style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:4px 0;">
          <span style="flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${varning}<b>${b.namn}</b> (${b.era})</span>
          <div style="display:flex; gap:6px; flex-shrink:0;">
            ${godkannBtn}
            <button type="button" class="btn-mini" style="width:auto;" onclick="redigeraAdminByggnad(${b.id})">✏️ Redigera</button>
            <button type="button" class="btn-mini" style="width:auto; border-color:#ef4444; color:#fca5a5;" onclick="taBortAdminByggnad(${b.id})">🗑️</button>
          </div>
        </div>`;
    }).join("") || "Inga byggnader ännu.";
  } catch (err) {
    box.textContent = `Fel: ${err.message}`;
  }
}

async function godkannAdminByggnad(id) {
  const session = hamtaSparadSession();
  try {
    await supabaseFetch(`/rest/v1/byggnader?id=eq.${id}`, {
      method: "PATCH",
      body: JSON.stringify({ verifierad: true })
    }, session?.access_token);
    await laddaAdminByggnader();
  } catch (err) {
    alert("Kunde inte godkänna: " + err.message);
  }
}

function redigeraAdminByggnad(id) {
  const b = adminByggnader.find(x => x.id === id);
  if (!b) return;
  redigerarByggnadId = id;
  const set = (elId, val) => {
    const el = document.getElementById(elId);
    if (el) el.value = val ?? 0;
  };

  set("bygNamn", b.namn || "");
  set("bygEra", b.era || "Rymdhubben");
  set("bygStorlek", b.storlek);
  set("bygVag", b.vag);
  set("bygFp", b.fp);
  set("bygSkattis", b.skattis);
  set("rAttStad", b.rod_att_stad);   set("rAttIsf", b.rod_att_isf);   set("rAttIe", b.rod_att_ie);
  set("rForStad", b.rod_forsv_stad); set("rForIsf", b.rod_forsv_isf); set("rForIe", b.rod_forsv_ie);
  set("bAttStad", b.bla_att_stad);   set("bAttIsf", b.bla_att_isf);   set("bAttIe", b.bla_att_ie);
  set("bForStad", b.bla_forsv_stad); set("bForIsf", b.bla_forsv_isf); set("bForIe", b.bla_forsv_ie);
  set("kvRodAtt", b.kvantum_rod_att); set("kvRodFor", b.kvantum_rod_forsv);
  set("kvBlaAtt", b.kvantum_bla_att); set("kvBlaFor", b.kvantum_bla_forsv);

  raknaByggnadPreview();
  document.getElementById("bygNamn")?.focus();
}

async function taBortAdminByggnad(id) {
  const b = adminByggnader.find(x => x.id === id);
  if (!b || !confirm(`Ta bort "${b.namn}" (${b.era}) permanent?`)) return;
  const session = hamtaSparadSession();
  try {
    await supabaseFetch(`/rest/v1/byggnader?id=eq.${id}`, { method: "DELETE" }, session?.access_token);
    if (redigerarByggnadId === id) redigerarByggnadId = null;
    await laddaAdminByggnader();
  } catch (err) {
    alert("Kunde inte ta bort: " + err.message);
  }
}

async function sparaByggnad(e) {
  e.preventDefault();
  const session = hamtaSparadSession();
  const n = id => Number(document.getElementById(id).value) || 0;
  const rad = {
    namn: document.getElementById("bygNamn").value.trim(),
    era: document.getElementById("bygEra").value,
    storlek: n("bygStorlek"),
    vag: n("bygVag"),
    fp: n("bygFp"),
    skattis: n("bygSkattis"),
    rod_att_stad: n("rAttStad"), rod_att_isf: n("rAttIsf"), rod_att_ie: n("rAttIe"),
    rod_forsv_stad: n("rForStad"), rod_forsv_isf: n("rForIsf"), rod_forsv_ie: n("rForIe"),
    bla_att_stad: n("bAttStad"), bla_att_isf: n("bAttIsf"), bla_att_ie: n("bAttIe"),
    bla_forsv_stad: n("bForStad"), bla_forsv_isf: n("bForIsf"), bla_forsv_ie: n("bForIe"),
    kvantum_rod_att: n("kvRodAtt"), kvantum_rod_forsv: n("kvRodFor"),
    kvantum_bla_att: n("kvBlaAtt"), kvantum_bla_forsv: n("kvBlaFor")
  };
  try {
    if (redigerarByggnadId) {
      await supabaseFetch(`/rest/v1/byggnader?id=eq.${redigerarByggnadId}`, {
        method: "PATCH",
        body: JSON.stringify(rad)
      }, session?.access_token);
    } else {
      await supabaseFetch("/rest/v1/byggnader?on_conflict=namn,era", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(rad)
      }, session?.access_token);
    }
    redigerarByggnadId = null;
    e.target.reset();
    raknaByggnadPreview();
    await laddaAdminByggnader();
  } catch (err) {
    alert("Fel vid sparande: " + err.message);
  }
}


async function importeraByggnaderBulk() {
  const session = hamtaSparadSession();
  const statusEl = document.getElementById("bygImportStatus");
  const rawText = document.getElementById("bygCsvInput").value.trim();
  if (!rawText) return;

  // Tolka tabb-separerad text inkl. radbrytningar inne i citattecken "..."
  const rader = [];
  let rad = [], cell = "", iCitat = false;
  for (let i = 0; i < rawText.length; i++) {
    const ch = rawText[i];
    if (ch === '"') {
      iCitat = !iCitat;
    } else if (ch === "\t" && !iCitat) {
      rad.push(cell.trim());
      cell = "";
    } else if ((ch === "\n" || ch === "\r") && !iCitat) {
      if (ch === "\r" && rawText[i + 1] === "\n") i++;
      rad.push(cell.trim());
      if (rad.some(x => x !== "")) rader.push(rad);
      rad = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell !== "" || rad.length > 0) {
    rad.push(cell.trim());
    if (rad.some(x => x !== "")) rader.push(rad);
  }

  const tal = v => Number(String(v || "0").replace("%", "").replace(/\s/g, "").replace(",", ".").trim()) || 0;
  const unika = new Map();

  rader.forEach(c => {
    const namn = String(c[0] || "").trim();
    if (!namn || namn.toLowerCase().startsWith("namn")) return;
    const era = String(c[2] || "Rymdhubben").trim() || "Rymdhubben";

    unika.set(`${namn.toLowerCase()}_${era.toLowerCase()}`, {
      namn,
      era,
      storlek: tal(c[3]) || 1,
      vag: c[4] !== undefined && String(c[4]).trim() !== "" ? (tal(c[4]) > 0 ? 1 : 0) : 1,
      allierad: String(c[5] || "").trim() || null,
      rod_att_stad: tal(c[7]), rod_att_isf: tal(c[8]), rod_att_ie: tal(c[10]),
      rod_forsv_stad: tal(c[12]), rod_forsv_isf: tal(c[13]), rod_forsv_ie: tal(c[15]),
      bla_att_stad: tal(c[17]), bla_att_isf: tal(c[18]), bla_att_ie: tal(c[20]),
      bla_forsv_stad: tal(c[22]), bla_forsv_isf: tal(c[23]), bla_forsv_ie: tal(c[25]),
      fp: tal(c[27]),
      kvantum_rod_att: tal(c[28]),
      skattis: tal(c[29])
    });
  });

  const lista = [...unika.values()];
  statusEl.style.color = "#cbd5e1";
  statusEl.textContent = `⏳ Läste ${rader.length} rader → importerar ${lista.length} unika byggnader...`;
  try {
    await supabaseFetch("/rest/v1/byggnader?on_conflict=namn,era", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(lista)
    }, session?.access_token);
    statusEl.style.color = "#10b981";
    statusEl.textContent = `✅ Klart! ${lista.length} unika byggnader sparade!`;
    document.getElementById("bygCsvInput").value = "";
    laddaAdminByggnader();
  } catch (err) {
    statusEl.style.color = "#ef4444";
    statusEl.textContent = `❌ Fel: ${err.message}`;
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
