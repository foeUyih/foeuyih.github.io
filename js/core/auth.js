/**
 * MODUL: js/core/auth.js
 * ANSVAR: Spelarkonton i FoE-stil (direkt anonymt konto med spelarnamn, flyttkod samt valfri E-post + Lösenord).
 * SUPABASE / DATA: Auth API (/auth/v1/) samt tabellen user_profiler (flyttkod, ar_verifierad, imp_id, skylt_ikon, kronjuvel, publik_profil & supporterstatus).
 * BEROENDEN: config.js, api.js.
 * ANVÄNDS AV: index.html (Konto-panelen), profile-card.js, city-data.js, city-tools.js och chat.js.
 */

const AUTH_TOKEN_KEY = "foe_auth_token";
const AUTH_USER_KEY = "foe_auth_user";
const AUTH_REFRESH_KEY = "foe_auth_refresh";

let aktivAnvandare = null;
let aktivProfil = null;

function sparaSession(token, user, refreshToken) {
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    localStorage.setItem("foe_har_haft_konto", "1");
  } else {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  }
  if (refreshToken !== undefined) {
    if (refreshToken) localStorage.setItem(AUTH_REFRESH_KEY, refreshToken);
    else localStorage.removeItem(AUTH_REFRESH_KEY);
  }
  if (user) localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(AUTH_USER_KEY);
  aktivAnvandare = user || null;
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

async function hamtaGiltigAccessToken() {
  let token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (!token || token.split(".").length !== 3) {
    token = await fornyaSession();
  }
  return token;
}

async function hamtaInloggadAnvandare() {
  let token = await hamtaGiltigAccessToken();
  if (!token) return null;
  let res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` }
  });
  if (!res.ok) {
    token = await fornyaSession();
    if (!token) { sparaSession(null, null, null); aktivProfil = null; return null; }
    res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` }
    });
    if (!res.ok) { sparaSession(null, null, null); aktivProfil = null; return null; }
  }
  const user = await res.json();
  sparaSession(token, user);
  return user;
}

async function synkaAnvandarProfil(onskatNamn = "") {
  if (!aktivAnvandare) { aktivProfil = null; return null; }
  const rader = await supabaseGet(`user_profiler?user_id=eq.${aktivAnvandare.id}&select=*`);
  if (rader && rader.length > 0) {
    aktivProfil = rader[0];
  } else {
    const basNamn = (onskatNamn || (aktivAnvandare.email || "Spelare").split("@")[0]).trim().slice(0, 30) || "Spelare";
    const skapad = await supabaseUpsert("user_profiler", "user_id", [{
      user_id: aktivAnvandare.id,
      visningsnamn: basNamn,
      vald_varld: typeof hamtaValdVarld === "function" && hamtaValdVarld() !== "kamp" ? hamtaValdVarld() : "se5",
      ar_verifierad: Boolean(aktivAnvandare.email)
    }]);
    aktivProfil = Array.isArray(skapad) ? skapad[0] : skapad;
  }
  if (aktivAnvandare.email && aktivProfil && !aktivProfil.ar_verifierad) {
    supabaseUpsert("user_profiler", "user_id", [{ user_id: aktivAnvandare.id, ar_verifierad: true }]).catch(() => {});
    aktivProfil.ar_verifierad = true;
  }
  if (aktivProfil?.vald_varld && localStorage.getItem("foe_vald_varld") !== "kamp") {
    localStorage.setItem("foe_vald_varld", aktivProfil.vald_varld);
  }
  if (aktivProfil?.vald_era && !localStorage.getItem("foe_stad_vald_era")) {
    localStorage.setItem("foe_stad_vald_era", aktivProfil.vald_era);
  }
  if (aktivProfil?.imp_namn) {
    const egEl = document.getElementById("egLagInput");
    if (egEl && !egEl.value.trim()) egEl.value = aktivProfil.imp_namn;
  }
  return aktivProfil;
}

function loggaUtAnvandare() {
  sparaSession(null, null, null);
  aktivProfil = null;
  const pa = document.getElementById("panelAuth");
  if (pa) pa.style.display = "none";
  ritaAuthStatus();
}

async function initAuth() {
  const user = await hamtaInloggadAnvandare();
  if (user) {
    try { await synkaAnvandarProfil(); } catch {}
  }
  ritaAuthStatus();
}

function vaxlaAuthPanel() {
  const el = document.getElementById("panelAuth");
  if (!el) return;
  const skaVisas = el.style.display === "none";
  ["panelHjalp", "panelOm", "panelFeedback"].forEach(id => {
    const p = document.getElementById(id);
    if (p) p.style.display = "none";
  });
  el.style.display = skaVisas ? "block" : "none";
  if (skaVisas) { ritaAuthStatus(); if (typeof uppdateraProfilStadMini === "function") uppdateraProfilStadMini(); }
}

function ritaAuthStatus() {
  const btn = document.getElementById("authHeaderBtn");
  const ug = document.getElementById("authUtloggadGrid");
  const inl = document.getElementById("authInloggad");
  if (!btn || !inl) return;

  if (!aktivAnvandare) {
    const harHaft = Boolean(localStorage.getItem("foe_har_haft_konto"));
    btn.textContent = harHaft ? "🔑 Logga in" : "🕵️ Skapa anonymt konto";
    if (ug) ug.style.display = "flex";
    inl.style.display = "none";

    const nyBox = document.getElementById("authNyBesokareBox");
    const lankBox = document.getElementById("authVisaLoggaInLank");
    const aterBox = document.getElementById("authAterkommandeBox");
    if (nyBox && lankBox && aterBox) {
      nyBox.style.display = harHaft ? "none" : "flex";
      lankBox.style.display = harHaft ? "none" : "block";
      aterBox.style.display = harHaft ? "flex" : "none";
    }

    const fkInp = document.getElementById("authFlyttkodInput");
    if (fkInp && !fkInp.value && localStorage.getItem("foe_senaste_flyttkod")) {
      fkInp.value = localStorage.getItem("foe_senaste_flyttkod");
    }
    return;
  }

  const arVerifierad = Boolean(aktivProfil?.ar_verifierad || aktivAnvandare.email);
  const namn = aktivProfil?.visningsnamn || aktivAnvandare.email || "Spelare";
  const verifBadge = arVerifierad ? " ✅" : "";
  btn.innerHTML = `⚔️ ${escapeHtml(namn)}${verifBadge}${hamtaSupporterBadge(aktivProfil?.supporter_niva, true, aktivProfil?.supporter_till)}`;

  const infoBox = document.getElementById("authAnonymInfoBox");
  if (infoBox) infoBox.style.display = arVerifierad ? "none" : "flex";

  const fkEl = document.getElementById("profilFlyttkodText");
  if (fkEl) fkEl.textContent = aktivProfil?.flyttkod || "—";
  if (aktivProfil?.flyttkod) localStorage.setItem("foe_senaste_flyttkod", aktivProfil.flyttkod);

  if (ug) ug.style.display = "none";
  inl.style.display = "block";
  document.getElementById("profilNamnInput").value = aktivProfil?.visningsnamn || "";
  document.getElementById("profilVarldVal").value = aktivProfil?.vald_varld || "se5";
  document.getElementById("profilEraInput").value = aktivProfil?.vald_era || "Rymdhubben";
  // --- Fyller i imperium, skyltfönster-ikon, Kronjuvel & publik synlighet ---
  const impInp = document.getElementById("profilImpInput"); const impDl = document.getElementById("profilImpDatalist"); if (impInp && impDl && typeof db !== "undefined" && db.imperier) { const lagLista = Object.entries(db.imperier).map(([id, v]) => [id, typeof v === "object" && v !== null ? (v.namn || id) : String(v)]).sort((a, b) => a[1].localeCompare(b[1], "sv")); impDl.innerHTML = lagLista.map(([, n]) => `<option value="${escapeHtml(n)}"></option>`).join(""); impInp.value = aktivProfil?.imp_namn || ""; }
  const skyltEl = document.getElementById("profilSkyltVal");
  if (skyltEl) skyltEl.value = aktivProfil?.skylt_ikon || "";
  const kronEl = document.getElementById("profilKronjuvelInput");
  if (kronEl) kronEl.value = aktivProfil?.kronjuvel || "";
  const pubEl = document.getElementById("profilPublikCheck");
  if (pubEl) pubEl.checked = Boolean(aktivProfil?.publik_profil);
  if (typeof laddaMinStad === "function") laddaMinStad();
}
async function sparaAnvandarProfil() {
  if (!aktivAnvandare) return;
  const msg = document.getElementById("authStatusMsg");
  msg.textContent = "⏳ Sparar...";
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
      vald_era: document.getElementById("profilEraInput").value.trim() || "Rymdhubben", ar_verifierad: Boolean(aktivProfil?.ar_verifierad || aktivAnvandare.email), imp_namn: (document.getElementById("profilImpInput")?.value || "").trim() || null, imp_id: (() => { const n = (document.getElementById("profilImpInput")?.value || "").trim().toLowerCase(); if (!n || typeof db === "undefined" || !db.imperier) return null; const m = Object.entries(db.imperier).find(([, v]) => (typeof v === "object" && v !== null ? (v.namn || "") : String(v)).trim().toLowerCase() === n); return m ? m[0] : null; })(), skylt_ikon: document.getElementById("profilSkyltVal")?.value || "", kronjuvel: (document.getElementById("profilKronjuvelInput")?.value || "").trim().slice(0, 60), publik_profil: Boolean(document.getElementById("profilPublikCheck")?.checked)
    };
    const sparad = await supabaseUpsert("user_profiler", "user_id", [rad]); aktivProfil = Array.isArray(sparad) ? sparad[0] : rad; localStorage.setItem("foe_vald_varld", rad.vald_varld); if (rad.vald_era && typeof andraStadValdEra === "function") andraStadValdEra(rad.vald_era); else if (rad.vald_era) localStorage.setItem("foe_stad_vald_era", rad.vald_era); if (rad.imp_namn) { const egEl = document.getElementById("egLagInput"); if (egEl && !egEl.value.trim()) egEl.value = rad.imp_namn; } ritaAuthStatus(); if (typeof laddaPublikaProfiler === "function") laddaPublikaProfiler();
    const pa = document.getElementById("panelAuth");
    if (pa) pa.style.display = "none";
  } catch (fel) {
    msg.textContent = String(fel.message || "").includes("idx_user_profiler_unikt_namn")
      ? "❌ Det spelarnamnet är redan upptaget. Välj ett annat namn!"
      : `❌ Fel: ${fel.message}`;
  }
}

async function hanteraSkapaAnonymtKonto() {
  const sistAnon = Number(localStorage.getItem("foe_anon_skapad") || 0);
  if (Date.now() - sistAnon < 86400000) {
    const m = document.getElementById("authStatusMsg");
    if (m) m.innerHTML = "⏳ Du har redan skapat ett anonymt konto på denna enhet. Använd din <b>🔑 flyttkod</b> eller säkra kontot med <b>e-post + lösenord</b>!";
    return;
  }
  const msg = document.getElementById("authStatusMsg");
  const onskatNamn = (document.getElementById("authNyttNamnInput")?.value || "").trim().slice(0, 30);
  if (msg) msg.textContent = "⏳ Skapar anonymt spelarkonto...";
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({})
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) throw new Error(data.error_description || data.msg || "Kunde inte skapa anonymt konto.");
    localStorage.setItem("foe_anon_skapad", String(Date.now()));
    sparaSession(data.access_token, data.user, data.refresh_token);
    await synkaAnvandarProfil(onskatNamn);
    ritaAuthStatus();
    if (msg) msg.innerHTML = '<span style="color:#34d399;">✅ Välkommen! Kopiera din hemliga flyttkod nedan (eller säkra med e-post + lösenord) innan du stänger rutan.</span>';
  } catch (fel) {
    if (msg) msg.textContent = String(fel.message || "").includes("idx_user_profiler_unikt_namn")
      ? "❌ Det spelarnamnet är redan upptaget – prova ett annat namn!"
      : `❌ Fel: ${fel.message}`;
  }
}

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
      sparaSession(data.access_token, data.user, data.refresh_token);
    }
    const tok = await hamtaGiltigAccessToken();
    const rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/koppla_via_flyttkod`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${tok}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_flyttkod: kod })
    });
    const svar = await rpcRes.json().catch(() => ({}));
    if (!rpcRes.ok || !svar.ok) throw new Error(svar.fel || "Ogiltig flyttkod.");
    await synkaAnvandarProfil();
    ritaAuthStatus();
    const pa = document.getElementById("panelAuth");
    if (pa) pa.style.display = "none";
  } catch (fel) {
    if (msg) msg.textContent = `❌ Fel: ${fel.message}`;
  }
}

async function hanteraLosenordsInloggning() {
  const msg = document.getElementById("authStatusMsg");
  const epost = (document.getElementById("authEpostInput")?.value || "").trim().toLowerCase();
  const losen = document.getElementById("authLosenInput")?.value || "";
  if (!epost || !losen) {
    if (msg) msg.textContent = "⚠️ Fyll i både e-postadress och lösenord.";
    return;
  }
  if (msg) msg.textContent = "⏳ Loggar in...";
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email: epost, password: losen })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) throw new Error(data.error_description || data.msg || "Fel e-post eller lösenord.");
    sparaSession(data.access_token, data.user, data.refresh_token);
    await synkaAnvandarProfil();
    ritaAuthStatus();
    const pa = document.getElementById("panelAuth");
    if (pa) pa.style.display = "none";
  } catch (fel) {
    if (msg) msg.textContent = `❌ Fel: ${fel.message}`;
  }
}

async function hanteraSakraMedLosenord() {
  const msg = document.getElementById("authStatusMsg");
  const epost = (document.getElementById("profilKopplaEpostInput")?.value || "").trim().toLowerCase();
  const losen = document.getElementById("profilKopplaLosenInput")?.value || "";
  if (!epost || !epost.includes("@")) {
    if (msg) msg.textContent = "⚠️ Ange en giltig e-postadress.";
    return;
  }
  if (losen.length < 6) {
    if (msg) msg.textContent = "⚠️ Lösenordet måste vara minst 6 tecken.";
    return;
  }
  if (msg) msg.textContent = "⏳ Säkrar kontot...";
  try {
    let tok = await hamtaGiltigAccessToken();
    let res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: "PUT",
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${tok}`, "Content-Type": "application/json" },
      body: JSON.stringify({ email: epost, password: losen })
    });
    if (res.status === 401 || res.status === 403) {
      tok = await fornyaSession();
      if (tok) {
        res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
          method: "PUT",
          headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${tok}`, "Content-Type": "application/json" },
          body: JSON.stringify({ email: epost, password: losen })
        });
      }
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.msg || data.error_description || `HTTP ${res.status}`);
    if (aktivAnvandare) aktivAnvandare.email = epost;
    await supabaseUpsert("user_profiler", "user_id", [{ user_id: aktivAnvandare.id, ar_verifierad: true }]);
    if (aktivProfil) aktivProfil.ar_verifierad = true;
    ritaAuthStatus();
    if (msg) msg.innerHTML = '<span style="color:#34d399;">✅ Kontot är nu säkrat med e-post &amp; lösenord och har fått din <b>✅ Verifierad</b>-badge!</span>';
    setTimeout(() => { const pa = document.getElementById("panelAuth"); if (pa) pa.style.display = "none"; }, 2200);
  } catch (fel) {
    if (msg) msg.textContent = `❌ Fel: ${fel.message}`;
  }
}

window.addEventListener("DOMContentLoaded", initAuth);






// --- Visar kompakt summering av spelarens stad (FP, Röd/Blå ISF, IE & QI) högst upp i Profilen ---
async function uppdateraProfilStadMini() {
  const inl = document.getElementById("authInloggad");
  if (!inl || !aktivAnvandare) return;
  let box = document.getElementById("profilStadMiniBox");
  if (!box) {
    box = document.createElement("div");
    box.id = "profilStadMiniBox";
    box.style.cssText = "margin-bottom:10px;padding:8px 10px;background:rgba(45,212,191,0.08);border:1px solid rgba(45,212,191,0.35);border-radius:8px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-size:0.79rem;color:#e2e8f0;";
    inl.insertBefore(box, inl.firstChild);
  }
  try {
    if ((!Array.isArray(stadRader) || stadRader.length === 0) && typeof laddaMinStad === "function") {
      await laddaMinStad();
    }
    if (Array.isArray(stadRader) && stadRader.length > 0 && typeof beraknaStadNyckeltal === "function") {
      const katKarta = new Map((stadByggnadLista || []).map(b => [b.id, b]));
      let totFp = 0, totQiAtg = 0, totIsfRod = 0, totIsfBla = 0, totKvRod = 0, totKvBla = 0, totIeRod = 0, totIeBla = 0;

      for (const r of stadRader) {
        const ant = Number(r.antal) || 0;
        const ef = typeof hamtaStadEraFaktor === "function" ? hamtaStadEraFaktor(r.era) : 1;
        const basKat = katKarta.get(r.byggnad_id);
        const kat = (basKat && r.egen_bonus) ? { ...basKat, ...r.egen_bonus } : basKat;
        totFp += Number(r.total_fp ?? (Number(kat?.fp || 0) * ant)) || 0;
        totQiAtg += Number(r.qi_atgarder ?? kat?.qi_atgarder ?? 0) * ant;
        if (!kat) continue;
        const m = beraknaStadNyckeltal(kat);
        totIsfRod += m.isfRodSum * ef * ant;
        totIsfBla += m.isfBlaSum * ef * ant;
        totKvRod += m.kvRodSum * ef * ant;
        totKvBla += m.kvBlaSum * ef * ant;
        const ieRod = (Number(kat.rod_att_stad) || 0) + (Number(kat.rod_att_ie) || 0) +
                      (Number(kat.rod_forsv_stad) || 0) + (Number(kat.rod_forsv_ie) || 0);
        const ieBla = (Number(kat.bla_att_stad) || 0) + (Number(kat.bla_att_ie) || 0) +
                      (Number(kat.bla_forsv_stad) || 0) + (Number(kat.bla_forsv_ie) || 0);
        totIeRod += ieRod * ef * ant;
        totIeBla += ieBla * ef * ant;
      }

      box.innerHTML = `<div style="line-height:1.45;">
        <div>🏙️ <b>Min stad:</b> 📈 <b>${formateraTal(Math.round(totFp))}</b> FP/dag • ⚡ <b>${formateraTal(Math.round(totQiAtg))}</b> QI/h</div>
        <div style="color:#cbd5e1;">🛡️ ISF: 🔴 <b>${formateraTal(Math.round(totIsfRod))}%</b> / 🔵 <b>${formateraTal(Math.round(totIsfBla))}%</b> • 🗿 IE: 🔴 <b>${formateraTal(Math.round(totIeRod))}%</b> / 🔵 <b>${formateraTal(Math.round(totIeBla))}%</b> • 🌀 QI: 🔴 <b>${formateraTal(Math.round(totKvRod))}%</b> / 🔵 <b>${formateraTal(Math.round(totKvBla))}%</b></div>
      </div><button type="button" class="btn-mini" onclick="vaxlaAuthPanel();bytHuvudFlik('minstad',document.getElementById('tabMinStadBtn'))">Öppna Min stad →</button>`;
      return;
    }
    box.innerHTML = '<span>🏙️ <b>Min stad:</b> Ingen stad analyserad ännu.</span><button type="button" class="btn-mini" onclick="vaxlaAuthPanel();bytHuvudFlik(\'minstad\',document.getElementById(\'tabMinStadBtn\'))">Öppna Min stad →</button>';
  } catch {
    box.style.display = "none";
  }
}


