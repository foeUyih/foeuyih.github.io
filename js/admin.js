async function kontrolleraAdminSession() {
  const statusEl = document.getElementById("adminStatus");
  if (!supabaseClient) {
    statusEl.style.color = "#f59e0b";
    statusEl.textContent = "⚠️ Fyll i SUPABASE_URL och SUPABASE_ANON_KEY i js/config.js för att aktivera.";
    return;
  }

  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session) {
    visaInloggatLage(session.user);
  } else {
    statusEl.textContent = "Utloggad • Kräver adminbehörighet";
    document.getElementById("loginPanel").style.display = "block";
    document.getElementById("adminContent").style.display = "none";
    document.getElementById("logoutBtn").style.display = "none";
  }
}

function visaInloggatLage(user) {
  const statusEl = document.getElementById("adminStatus");
  statusEl.style.color = "#10b981";
  statusEl.textContent = `✅ Inloggad som ${user.email}`;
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
  if (!supabaseClient) return;

  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPass").value;

  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) {
    felEl.textContent = `❌ Inloggning misslyckades: ${error.message}`;
    felEl.style.display = "block";
  } else {
    visaInloggatLage(data.user);
  }
}

async function loggaUtAdmin() {
  if (supabaseClient) await supabaseClient.auth.signOut();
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
  const { data, error } = await supabaseClient.from("sasonger").select("*").order("start_datum", { ascending: false });
  if (error) { box.textContent = `Fel: ${error.message}`; return; }
  box.innerHTML = data.map(s => `<div class="imp-rad"><span><b>[${s.varld_id.toUpperCase()}]</b> ${s.id} – ${s.namn}</span><span>Start: ${s.start_datum}</span></div>`).join("") || "Inga säsonger ännu.";
}

async function sparaSasong(e) {
  e.preventDefault();
  const rad = {
    varld_id: document.getElementById("nySasongVarld").value,
    id: document.getElementById("nySasongId").value.trim(),
    namn: document.getElementById("nySasongNamn").value.trim(),
    start_datum: document.getElementById("nySasongStart").value
  };
  const { error } = await supabaseClient.from("sasonger").upsert(rad);
  if (error) alert("Kunde inte spara: " + error.message);
  else { e.target.reset(); laddaAdminSasonger(); }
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
  const { data, error } = await supabaseClient.from("vy_byggnader").select("*").order("eff_per_ruta", { ascending: false }).limit(20);
  if (error) { box.textContent = `Fel: ${error.message}`; return; }
  box.innerHTML = data.map(b => `<div class="imp-rad"><span><b>${b.namn}</b> (${b.era || "-"})</span><span>Eff/ruta: <b>${b.eff_per_ruta}</b> • ISF E/R: ${b.er_isf_tot}</span></div>`).join("");
}

async function sparaByggnad(e) {
  e.preventDefault();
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
  const { error } = await supabaseClient.from("byggnader").insert(rad);
  if (error) alert("Fel vid sparande: " + error.message);
  else { e.target.reset(); raknaByggnadPreview(); laddaAdminByggnader(); }
}

// --- CHATTMODERERING ---
async function laddaAdminChatt() {
  const box = document.getElementById("chattListaAdmin");
  const { data, error } = await supabaseClient.from("chatt").select("*").order("skapad_tid", { ascending: false }).limit(30);
  if (error) { box.textContent = `Fel: ${error.message}`; return; }
  box.innerHTML = data.map(m => `
    <div class="imp-rad">
      <span><b>${m.namn}:</b> ${m.meddelande}</span>
      <button type="button" class="btn-mini" style="border-color:#ef4444; color:#fca5a5;" onclick="raderaChattRad(${m.id})">🗑️ Radera</button>
    </div>`).join("") || "Inga chattmeddelanden.";
}

async function raderaChattRad(id) {
  const { error } = await supabaseClient.from("chatt").delete().eq("id", id);
  if (!error) laddaAdminChatt();
}

// --- CSV-IMPORT ---
async function importeraCsvData() {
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
  const { error } = await supabaseClient.from("stridslogg").upsert(objektLista, { onConflict: "varld_id,datum,spelare_id" });
  statusEl.textContent = error ? `❌ Fel: ${error.message}` : `✅ Klart! ${objektLista.length} rader importerade.`;
}

window.addEventListener("DOMContentLoaded", kontrolleraAdminSession);
