/**
 * MODUL: js/core/auth.js
 * ANSVAR: Användarkonton, Magic Link & lösenordsinloggning, token-förnyelse och profilsynk.
 * SUPABASE / DATA: Auth API (/auth/v1/) samt tabellen user_profiler (inkl. supporterstatus).
 * BEROENDEN: config.js, api.js.
 * ANVÄNDS AV: index.html (Konto-panelen), city-data.js, city-tools.js och chat.js.
 */

const AUTH_TOKEN_KEY = "foe_auth_token";
const AUTH_USER_KEY = "foe_auth_user";
const AUTH_REFRESH_KEY = "foe_auth_refresh";

let aktivAnvandare = null;
let aktivProfil = null;

function hamtaAuthRedirectUrl() {
  return `${location.origin}${location.pathname}`;
}

function sparaSession(token, user, refreshToken) {
  if (token) { localStorage.setItem(AUTH_TOKEN_KEY, token); localStorage.setItem("foe_har_haft_konto", "1"); }
  else localStorage.removeItem(AUTH_TOKEN_KEY);

  if (refreshToken !== undefined) {
    if (refreshToken) localStorage.setItem(AUTH_REFRESH_KEY, refreshToken);
    else localStorage.removeItem(AUTH_REFRESH_KEY);
  }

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
  const refresh = params.get("refresh_token");
  if (!token) return false;

  localStorage.setItem(AUTH_TOKEN_KEY, token);
  if (refresh) localStorage.setItem(AUTH_REFRESH_KEY, refresh);
  history.replaceState(null, "", `${location.pathname}${location.search}`);
  return true;
}

async function fornyaSession() {
  const refresh = localStorage.getItem(AUTH_REFRESH_KEY);
  if (!refresh) return null;

  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refresh })
  });
  if (!res.ok) return null;

  const data = await res.json();
  if (!data.access_token) return null;

  sparaSession(data.access_token, data.user || aktivAnvandare, data.refresh_token || refresh);
  return data.access_token;
}

async function hamtaInloggadAnvandare() {
  let token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (!token) return null;

  let res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` }
  });
  if (!res.ok) {
    token = await fornyaSession();
    if (!token) {
      sparaSession(null, null, null);
      aktivProfil = null;
      return null;
    }
    res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      sparaSession(null, null, null);
      aktivProfil = null;
      return null;
    }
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
  } else {
    const standardNamn = (aktivAnvandare.email || "Spelare").split("@")[0].slice(0, 30);
    const skapad = await supabaseUpsert("user_profiler", "user_id", [{
      user_id: aktivAnvandare.id,
      visningsnamn: standardNamn,
      vald_varld: typeof hamtaValdVarld === "function" && hamtaValdVarld() !== "kamp" ? hamtaValdVarld() : "se5"
    }]);
    aktivProfil = Array.isArray(skapad) ? skapad[0] : skapad;
  }

  if (aktivProfil?.vald_varld && localStorage.getItem("foe_vald_varld") !== "kamp") {
    localStorage.setItem("foe_vald_varld", aktivProfil.vald_varld);
  }
  return aktivProfil;
}

function loggaUtAnvandare() {
  sparaSession(null, null, null);
  aktivProfil = null;
  if (aktivAnvandare?.email && aktivProfil && !aktivProfil.ar_verifierad) { supabaseUpsert("user_profiler", "user_id", [{ user_id: aktivAnvandare.id, ar_verifierad: true }]).catch(() => {}); aktivProfil.ar_verifierad = true; } if (typeof ritaAuthStatus === "function") ritaAuthStatus();
}

async function initAuth() {
  await lasSessionFranUrl();
  const user = await hamtaInloggadAnvandare();
  if (user) {
    try { await synkaAnvandarProfil(); } catch {}
  }
  if (aktivAnvandare?.email && aktivProfil && !aktivProfil.ar_verifierad) { supabaseUpsert("user_profiler", "user_id", [{ user_id: aktivAnvandare.id, ar_verifierad: true }]).catch(() => {}); aktivProfil.ar_verifierad = true; } if (typeof ritaAuthStatus === "function") ritaAuthStatus();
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
    btn.textContent = localStorage.getItem("foe_har_haft_konto") ? "🔑 Logga in" : "🕵️ Kom igång anonymt";
    ut.style.display = "none"; const as = document.getElementById("authAnonymStart"); if (as) as.style.display = "flex"; const tw = document.getElementById("authEpostToggleWrap"); if (tw) tw.style.display = "block";
    inl.style.display = "none";
    return;
  }

  const namn = aktivProfil?.visningsnamn || aktivAnvandare.email || "Anonym spelare"; const verifBadge = (aktivProfil?.ar_verifierad || aktivAnvandare.email) ? " ✅" : "";
  btn.innerHTML = `👤 ${escapeHtml(namn)}${verifBadge}${hamtaSupporterBadge(aktivProfil?.supporter_niva, true, aktivProfil?.supporter_till)}`; const fkEl = document.getElementById("profilFlyttkodText"); if (fkEl) fkEl.textContent = aktivProfil?.flyttkod || "—"; const vb = document.getElementById("profilVerifieraBox"); if (vb) vb.style.display = (aktivProfil?.ar_verifierad || aktivAnvandare.email) ? "none" : "flex";
  ut.style.display = "none"; const ug = document.getElementById("authUtloggadGrid"); if (ug) ug.style.display = "none";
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
    msg.textContent = String(fel.message || "").includes("idx_user_profiler_unikt_namn") ? "❌ Det visningsnamnet är redan upptaget av en annan spelare. Välj ett annat namn!" : `Fel: ${fel.message}`;
  }
}

async function sparaAnvandarProfil() {
  if (!aktivAnvandare) return;
  const msg = document.getElementById("authStatusMsg");
  msg.textContent = "Sparar...";
  try {
    const nyttNamn = document.getElementById("profilNamnInput").value.trim().slice(0, 30) || "Spelare";
    const egetNuNamn = (aktivProfil?.visningsnamn || "").trim().toLowerCase();
    if (nyttNamn.toLowerCase() !== egetNuNamn) {
      const supCheck = await supabaseGet(`vy_supporters?visningsnamn=ilike.${encodeURIComponent(nyttNamn)}&select=visningsnamn`);
      if (supCheck && supCheck.length > 0) {
        msg.textContent = `❌ Namnet "${nyttNamn}" är skyddat av en supporter. Välj ett annat visningsnamn.`;
        return;
      }
    }
    const rad = {
      user_id: aktivAnvandare.id,
      visningsnamn: nyttNamn,
      vald_varld: document.getElementById("profilVarldVal").value || "se5",
      vald_era: document.getElementById("profilEraInput").value.trim() || "Rymdhubben"
    };
    if (aktivAnvandare?.email) rad.ar_verifierad = true; const sparad = await supabaseUpsert("user_profiler", "user_id", [rad]);
    aktivProfil = Array.isArray(sparad) ? sparad[0] : rad;
    localStorage.setItem("foe_vald_varld", rad.vald_varld);
    ritaAuthStatus();
    msg.textContent = "Profil sparad.";
  } catch (fel) {
    msg.textContent = String(fel.message || "").includes("idx_user_profiler_unikt_namn") ? "❌ Det visningsnamnet är redan upptaget av en annan spelare. Välj ett annat namn!" : `Fel: ${fel.message}`;
  }
}
async function loggaInMedLosenord(epost, losenord) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      email: String(epost || "").trim().toLowerCase(),
      password: String(losenord || "")
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.msg || `HTTP ${res.status}`);
  }
  localStorage.setItem("foe_anon_skapad", String(Date.now())); localStorage.setItem("foe_anon_skapad", String(Date.now())); sparaSession(data.access_token, data.user, data.refresh_token);
  await synkaAnvandarProfil();
  if (aktivAnvandare?.email && aktivProfil && !aktivProfil.ar_verifierad) { supabaseUpsert("user_profiler", "user_id", [{ user_id: aktivAnvandare.id, ar_verifierad: true }]).catch(() => {}); aktivProfil.ar_verifierad = true; } if (typeof ritaAuthStatus === "function") ritaAuthStatus();
}

async function hanteraLosenordsInloggning() {
  const msg = document.getElementById("authStatusMsg");
  const epost = document.getElementById("authEpostInput")?.value || "";
  const losen = document.getElementById("authLosenInput")?.value || "";
  if (!epost || !losen) {
    msg.textContent = "Fyll i både e-post och lösenord.";
    return;
  }
  msg.textContent = "Loggar in...";
  try {
    await loggaInMedLosenord(epost, losen);
    msg.textContent = "Inloggad.";
  } catch (fel) {
    msg.textContent = String(fel.message || "").includes("idx_user_profiler_unikt_namn") ? "❌ Det visningsnamnet är redan upptaget av en annan spelare. Välj ett annat namn!" : `Fel: ${fel.message}`;
  }
}


// Skapar ett 100 % anonymt konto med 1 klick (0 e-post) via Supabase Anonymous Sign-Ins
async function hanteraSkapaAnonymtKonto() {
  const sistAnon = Number(localStorage.getItem("foe_anon_skapad") || 0);
  if (Date.now() - sistAnon < 86400000) {
    const m = document.getElementById("authStatusMsg");
    if (m) m.innerHTML = "⏳ Du har redan skapat ett anonymt konto på denna enhet. Använd din <b>🔑 flyttkod</b> för att hämta kontot — eller koppla din <b>✅ e-postadress</b> i profilen för att verifiera ditt konto!";
    return;
  }
  const msg = document.getElementById("authStatusMsg");
  if (msg) msg.textContent = "⏳ Skapar anonymt konto...";
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({})
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) {
      throw new Error(data.error_description || data.msg || "Kunde inte skapa anonymt konto (kontrollera att Anonymous Sign-Ins är aktiverat i Supabase).");
    }
    localStorage.setItem("foe_anon_skapad", String(Date.now()));
    sparaSession(data.access_token, data.user, data.refresh_token);
    await synkaAnvandarProfil();
    if (aktivAnvandare?.email && aktivProfil && !aktivProfil.ar_verifierad) { supabaseUpsert("user_profiler", "user_id", [{ user_id: aktivAnvandare.id, ar_verifierad: true }]).catch(() => {}); aktivProfil.ar_verifierad = true; } if (typeof ritaAuthStatus === "function") ritaAuthStatus();
    if (msg) msg.innerHTML = '<span style="color:#34d399;">✅ Anonymt konto skapat! Spara gärna din hemliga flyttkod om du vill öppna kontot på mobilen.</span>';
  } catch (fel) {
    if (msg) msg.textContent = `❌ Fel: ${fel.message}`;
  }
}

// Flyttar en anonym profil och dess stad till denna enhet med hjälp av 8-teckens flyttkod
async function hanteraAterstallFlyttkod() {
  const msg = document.getElementById("authStatusMsg");
  const kod = (document.getElementById("authFlyttkodInput")?.value || "").trim().toUpperCase();
  if (!kod || kod.length < 6) {
    if (msg) msg.textContent = "⚠️ Ange din 8-teckens flyttkod (t.ex. FOE-8K2P-9X).";
    return;
  }
  if (msg) msg.textContent = "⏳ Hämtar konto med flyttkod...";
  try {
    if (!aktivAnvandare) {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
        method: "POST",
        headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({})
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.access_token) throw new Error(data.msg || "Kunde inte starta session.");
      localStorage.setItem("foe_anon_skapad", String(Date.now())); localStorage.setItem("foe_anon_skapad", String(Date.now())); sparaSession(data.access_token, data.user, data.refresh_token);
    }
    const rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/koppla_via_flyttkod`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${localStorage.getItem(AUTH_TOKEN_KEY)}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ p_flyttkod: kod })
    });
    const svar = await rpcRes.json().catch(() => ({}));
    if (!rpcRes.ok || !svar.ok) throw new Error(svar.fel || "Ogiltig flyttkod.");
    await synkaAnvandarProfil();
    if (aktivAnvandare?.email && aktivProfil && !aktivProfil.ar_verifierad) { supabaseUpsert("user_profiler", "user_id", [{ user_id: aktivAnvandare.id, ar_verifierad: true }]).catch(() => {}); aktivProfil.ar_verifierad = true; } if (typeof ritaAuthStatus === "function") ritaAuthStatus();
    if (msg) msg.innerHTML = `<span style="color:#34d399;">✅ ${escapeHtml(svar.info || "Kontot är flyttat!")}</span>`;
  } catch (fel) {
    if (msg) msg.textContent = `❌ Fel: ${fel.message}`;
  }
}

// Kopplar en valfri e-postadress till ett anonymt konto för Magic Link och ✅ Verifierad-badge
async function hanteraKopplaEpost() {
  const msg = document.getElementById("authStatusMsg");
  const epost = (document.getElementById("profilKopplaEpostInput")?.value || "").trim().toLowerCase();
  if (!epost || !epost.includes("@")) {
    if (msg) msg.textContent = "⚠️ Ange en giltig e-postadress.";
    return;
  }
  if (msg) msg.textContent = "⏳ Skickar bekräftelselänk till din e-post...";
  try {
    let tok = localStorage.getItem(AUTH_TOKEN_KEY);
    if ((!tok || tok.split(".").length !== 3) && typeof fornyaAuthToken === "function") {
      tok = await fornyaAuthToken();
    }
    if (!tok || tok.split(".").length !== 3) {
      throw new Error("Din session hade gått ut – ladda om sidan (F5) och försök igen.");
    }
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: "PUT",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${tok}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email: epost, data: { redirect_to: hamtaAuthRedirectUrl() } })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.msg || data.error_description || `HTTP ${res.status}`);
    if (msg) msg.innerHTML = '<span style="color:#34d399;">✉️ Bekräftelselänk skickad! Klicka på länken i din mejl så aktiveras din <b>✅ Verifierad</b>-badge automatiskt.</span>';
  } catch (fel) {
    if (msg) msg.textContent = `❌ Fel: ${fel.message}`;
  }
}

window.addEventListener("DOMContentLoaded", initAuth);














