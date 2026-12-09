const AUTH_TOKEN_KEY = "foe_auth_token";
const AUTH_USER_KEY = "foe_auth_user";

let aktivAnvandare = null;
let aktivProfil = null;

function hamtaAuthRedirectUrl() {
  return `${location.origin}${location.pathname}`;
}

function sparaSession(token, user) {
  if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
  else localStorage.removeItem(AUTH_TOKEN_KEY);

  if (user) localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(AUTH_USER_KEY);

  aktivAnvandare = user || null;
}

async function skickaMagicLink(epost) {
  const ren = String(epost || "").trim().toLowerCase();
  if (!ren || !ren.includes("@")) throw new Error("Ange en giltig e-postadress.");

  const res = await fetch(`${SUPABASE_URL}/auth/v1/otp`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      email: ren,
      create_user: true,
      options: { emailRedirectTo: hamtaAuthRedirectUrl() }
    })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.msg || err.error_description || `HTTP ${res.status}`);
  }
}

async function lasSessionFranUrl() {
  const hash = location.hash.startsWith("#") ? location.hash.slice(1) : "";
  if (!hash.includes("access_token=")) return false;

  const params = new URLSearchParams(hash);
  const token = params.get("access_token");
  if (!token) return false;

  localStorage.setItem(AUTH_TOKEN_KEY, token);
  history.replaceState(null, "", `${location.pathname}${location.search}`);
  return true;
}

async function hamtaInloggadAnvandare() {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (!token) return null;

  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` }
  });
  if (!res.ok) {
    sparaSession(null, null);
    aktivProfil = null;
    return null;
  }
  const user = await res.json();
  sparaSession(token, user);
  return user;
}

async function synkaAnvandarProfil() {
  if (!aktivAnvandare) {
    aktivProfil = null;
    return null;
  }
  const rader = await supabaseGet(`user_profiler?user_id=eq.${aktivAnvandare.id}&select=*`);
  if (rader && rader.length > 0) {
    aktivProfil = rader[0];
    return aktivProfil;
  }

  const standardNamn = (aktivAnvandare.email || "Spelare").split("@")[0].slice(0, 30);
  const skapad = await supabaseUpsert("user_profiler", "user_id", [{
    user_id: aktivAnvandare.id,
    visningsnamn: standardNamn,
    vald_varld: typeof hamtaValdVarld === "function" && hamtaValdVarld() !== "kamp" ? hamtaValdVarld() : "se5"
  }]);
  aktivProfil = Array.isArray(skapad) ? skapad[0] : skapad;
  return aktivProfil;
}

function loggaUtAnvandare() {
  sparaSession(null, null);
  aktivProfil = null;
  if (typeof ritaAuthStatus === "function") ritaAuthStatus();
}

async function initAuth() {
  await lasSessionFranUrl();
  const user = await hamtaInloggadAnvandare();
  if (user) {
    try { await synkaAnvandarProfil(); } catch {}
  }
  if (typeof ritaAuthStatus === "function") ritaAuthStatus();
}
function vaxlaAuthPanel() {
  const el = document.getElementById("panelAuth");
  if (!el) return;
  const skaVisas = el.style.display === "none";
  ["panelHjalp", "panelOm"].forEach(id => {
    const p = document.getElementById(id);
    if (p) p.style.display = "none";
  });
  el.style.display = skaVisas ? "block" : "none";
  if (skaVisas) ritaAuthStatus();
}

function ritaAuthStatus() {
  const btn = document.getElementById("authHeaderBtn");
  const ut = document.getElementById("authUtloggad");
  const inl = document.getElementById("authInloggad");
  if (!btn || !ut || !inl) return;

  if (!aktivAnvandare) {
    btn.textContent = "👤 Logga in";
    ut.style.display = "flex";
    inl.style.display = "none";
    return;
  }
 
  const namn = aktivProfil?.visningsnamn || aktivAnvandare.email || "Konto";
  btn.textContent = `👤 ${namn}`;
  ut.style.display = "none";
  inl.style.display = "block";
  document.getElementById("profilNamnInput").value = aktivProfil?.visningsnamn || "";
  document.getElementById("profilVarldVal").value = aktivProfil?.vald_varld || "se5";
  document.getElementById("profilEraInput").value = aktivProfil?.vald_era || "";
  if (typeof laddaMinStad === "function") laddaMinStad();
}

async function hanteraSkickaMagicLink() {
  const msg = document.getElementById("authStatusMsg");
  const epost = document.getElementById("authEpostInput")?.value || "";
  msg.textContent = "Skickar länk...";
  try {
    await skickaMagicLink(epost);
    msg.textContent = "Kolla inkorgen (och skräppost) och klicka på länken.";
  } catch (fel) {
    msg.textContent = `Fel: ${fel.message}`;
  }
}

async function sparaAnvandarProfil() {
  if (!aktivAnvandare) return;
  const msg = document.getElementById("authStatusMsg");
  msg.textContent = "Sparar...";
  try {
    const rad = {
      user_id: aktivAnvandare.id,
      visningsnamn: document.getElementById("profilNamnInput").value.trim().slice(0, 30) || "Spelare",
      vald_varld: document.getElementById("profilVarldVal").value || "se5",
      vald_era: document.getElementById("profilEraInput").value.trim() || "Rymdhubben"
    };
    const sparad = await supabaseUpsert("user_profiler", "user_id", [rad]);
    aktivProfil = Array.isArray(sparad) ? sparad[0] : rad;
    ritaAuthStatus();
    msg.textContent = "Profil sparad.";
  } catch (fel) {
    msg.textContent = `Fel: ${fel.message}`;
  }
}

window.addEventListener("DOMContentLoaded", initAuth);
