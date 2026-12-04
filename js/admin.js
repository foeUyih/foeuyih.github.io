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

    <!-- INLOGGNINGSRUTA -->
    <div id="loginPanel" class="panel sektion-avstand" style="max-width:420px; margin:40px auto;">
      <h2 class="info-rubrik" style="margin-top:0;">🔐 Logga in som administratör</h2>
      <p style="font-size:0.84rem; color:#94a3b8; margin-bottom:14px;">
        Logga in med ditt adminkonto från Supabase för att hantera säsonger, byggnader och chatt.
      </p>
      <form onsubmit="loggaInAdmin(event)" style="display:flex; flex-direction:column; gap:12px;">
        <div>
          <label for="adminEmail">E-postadress:</label>
          <input type="email" id="adminEmail" required placeholder="namn@exempel.se" style="width:100%;">
        </div>
        <div>
          <label for="adminPass">Lösenord:</label>
          <input type="password" id="adminPass" required placeholder="••••••••" style="width:100%;">
        </div>
        <button type="submit" id="loginBtn" style="margin-top:6px;">Logga in</button>
      </form>
      <p id="loginFel" style="color:#ef4444; font-size:0.84rem; margin-top:10px; display:none;"></p>
    </div>

    <!-- HUVUDINNEHÅLL -->
    <div id="adminContent" style="display:none;">
      <div class="tabs sektion-avstand">
        <button class="tab-btn active" onclick="bytAdminFlik('sasonger', this)">🏆 Säsonger</button>
        <button class="tab-btn" onclick="bytAdminFlik('byggnader', this)">🏰 Byggnader</button>
        <button class="tab-btn" onclick="bytAdminFlik('chatt', this)">💬 Chattmoderering</button>
        <button class="tab-btn" onclick="bytAdminFlik('import', this)">📥 CSV-import</button>
      </div>

      <!-- FLIK 1: SÄSONGER -->
      <div id="adm-sasonger" class="panel flik-innehall">
        <h2 class="info-rubrik" style="margin-top:0;">🏆 Skapa ny säsong</h2>
        <form onsubmit="sparaSasong(event)" class="row" style="align-items:flex-end;">
          <div>
            <label for="nySasongVarld">Värld:</label>
            <select id="nySasongVarld">
              <option value="se5" selected>SE5 – East-Nagach</option>
              <option value="se1">SE1 – Arvahall</option>
              <option value="se2">SE2 – Brisgard</option>
              <option value="se3">SE3 – Cirgard</option>
              <option value="se4">SE4 – Dinegu</option>
            </select>
          </div>
          <div>
            <label for="nySasongId">Säsongs-ID:</label>
            <input type="text" id="nySasongId" required placeholder="T.ex. S_03">
          </div>
          <div>
            <label for="nySasongNamn">Visningsnamn:</label>
            <input type="text" id="nySasongNamn" required placeholder="T.ex. ISF Säsong 3 (Dec)">
          </div>
          <div>
            <label for="nySasongStart">Startdatum:</label>
            <input type="date" id="nySasongStart" required>
          </div>
          <div>
            <button type="submit">➕ Spara säsong</button>
          </div>
        </form>
        <div id="sasongListaAdmin" style="margin-top:18px; font-size:0.86rem; color:#cbd5e1;">Laddar säsonger...</div>
      </div>

      <!-- FLIK 2: BYGGNADER -->
      <div id="adm-byggnader" class="panel flik-innehall" style="display:none;">
        <h2 class="info-rubrik" style="margin-top:0;">🏰 Lägg till / uppdatera global byggnad</h2>
        <form onsubmit="sparaByggnad(event)">
          <div class="row">
            <div>
              <label for="bygNamn">Byggnadsnamn & Nivå:</label>
              <input type="text" id="bygNamn" required placeholder="T.ex. CdM nivå 103">
            </div>
            <div>
              <label for="bygEra">Era:</label>
              <input type="text" id="bygEra" placeholder="T.ex. Rymdålder Titan">
            </div>
            <div>
              <label for="bygStorlek">Yta (rutor):</label>
              <input type="number" id="bygStorlek" step="0.5" required value="25" oninput="raknaByggnadPreview()">
            </div>
            <div>
              <label for="bygVag">Kräver väg:</label>
              <select id="bygVag" onchange="raknaByggnadPreview()">
                <option value="1" selected>Ja (1)</option>
                <option value="0">Nej / Väglös (0)</option>
              </select>
            </div>
            <div>
              <label for="bygFp">FP / dygn:</label>
              <input type="number" id="bygFp" value="0">
            </div>
          </div>

          <div class="row" style="margin-top:10px;">
            <div><label>🔴 Att Stad %</label><input type="number" id="rAttStad" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔴 Att ISF %</label><input type="number" id="rAttIsf" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔴 Att IE %</label><input type="number" id="rAttIe" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔴 Försv Stad %</label><input type="number" id="rForStad" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔴 Försv ISF %</label><input type="number" id="rForIsf" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔴 Försv IE %</label><input type="number" id="rForIe" value="0" oninput="raknaByggnadPreview()"></div>
          </div>

          <div class="row" style="margin-top:10px;">
            <div><label>🔵 Att Stad %</label><input type="number" id="bAttStad" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔵 Att ISF %</label><input type="number" id="bAttIsf" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔵 Att IE %</label><input type="number" id="bAttIe" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔵 Försv Stad %</label><input type="number" id="bForStad" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔵 Försv ISF %</label><input type="number" id="bForIsf" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔵 Försv IE %</label><input type="number" id="bForIe" value="0" oninput="raknaByggnadPreview()"></div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:14px; flex-wrap:wrap; gap:10px;">
            <span id="bygPreview" style="font-size:0.86rem; color:#2dd4bf; font-weight:600;">Eff/ruta: 0,0 • Ren ISF E/R: 0,0</span>
            <button type="submit">💾 Spara byggnad i databasen</button>
          </div>
        </form>
        <div id="byggnadListaAdmin" style="margin-top:18px; font-size:0.85rem; color:#cbd5e1;"></div>
      </div>

      <!-- FLIK 3: CHATTMODERERING -->
      <div id="adm-chatt" class="panel flik-innehall" style="display:none;">
        <div class="imp-header">
          <h2 class="info-rubrik" style="margin:0;">💬 Moderera lagchatt</h2>
          <button type="button" class="btn-mini" onclick="laddaAdminChatt()">🔄 Uppdatera</button>
        </div>
        <div id="chattListaAdmin" style="margin-top:12px;">Laddar meddelanden...</div>
      </div>

      <!-- FLIK 4: CSV-IMPORT -->
      <div id="adm-import" class="panel flik-innehall" style="display:none;">
        <h2 class="info-rubrik" style="margin-top:0;">📥 Snabbimport från CSV (Google Sheets)</h2>
        <p style="font-size:0.84rem; color:#94a3b8;">
          Klistra in rader med formatet: <code>varld_id;sasong_id;datum;spelare_id;imp_id;points;strider</code> (semikolon- eller kommaseparerat).
        </p>
        <textarea id="csvInput" rows="8" style="width:100%; background:var(--bg-input); color:var(--text-main); border:1px solid var(--border-subtle); border-radius:6px; padding:10px; font-family:monospace; font-size:0.82rem;" placeholder="se5;S_02;2026-12-02;SP_001;IMP_01;45000000;320"></textarea>
        <div style="margin-top:10px; display:flex; justify-content:space-between; align-items:center;">
          <span id="importStatus" style="font-size:0.84rem; color:#94a3b8;"></span>
          <button type="button" onclick="importeraCsvData()">🚀 Importera rader till Supabase</button>
        </div>
      </div>
    </div>
  </div>

  <script src="js/config.js?v=6"></script>
  <script src="js/admin.js?v=6"></script>
</body>
</html>
