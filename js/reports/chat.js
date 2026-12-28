/**
 * MODUL: js/reports/chat.js
 * ANSVAR: Hämtar och skickar meddelanden i Lagchatten samt skickar spelarfeedback till portal_feedback.
 * SUPABASE / DATA: Läser och skriver till tabellen chatt (med SQL spam-trigger).
 * BEROENDEN: supabaseGet(), supabaseUpsert() (api.js), hamtaSupporterBadge() (auth.js).
 * ANVÄNDS AV: index.html (Lagchatt-panelen).
 */

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function laddaMeddelanden() {
  const listaEl = document.getElementById("chatLista");
  if (!listaEl) return;

  const varldId = typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5";
  const arKamp = varldId === "kamp";
  const filter = arKamp ? "" : `varld_id=eq.${varldId}&`;

  try {
    const url = `${SUPABASE_URL}/rest/v1/chatt?${filter}select=*&order=skapad_tid.desc&limit=30`;
    const svar = await fetch(url, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
    const meddelanden = await svar.json(); let supMap = new Map(); try { const sRes = await fetch(`${SUPABASE_URL}/rest/v1/vy_supporters?select=visningsnamn,supporter_niva`, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } }); if (sRes.ok) { (await sRes.json()).forEach(p => { if (p.visningsnamn) supMap.set(p.visningsnamn.trim().toLowerCase(), p); }); } } catch {}

    if (meddelanden.length === 0) {
      listaEl.innerHTML = `<p style='color:#94a3b8;'>Inga meddelanden för ${arKamp ? "Sverige" : varldId.toUpperCase()} ännu. Bli först med att skriva!</p>`;
      return;
    }

    listaEl.innerHTML = meddelanden.map(m => {
      const tidStr = m.skapad_tid
        ? new Date(m.skapad_tid).toLocaleString("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
        : "";
      const tagg = arKamp && m.varld_id ? ` [${escapeHtml(m.varld_id.toUpperCase())}]` : ""; const spObj = supMap.get(String(m.namn || "").trim().toLowerCase()); const supIkon = (spObj && typeof hamtaSupporterBadge === "function") ? hamtaSupporterBadge(spObj.supporter_niva ?? spObj, true, spObj.supporter_till || null) : "";
      return `
        <div class="chat-msg">
          <div class="chat-meta"><strong>${escapeHtml(m.namn)}${supIkon}${tagg}</strong> • <span>${escapeHtml(tidStr)}</span></div>
          <div class="chat-body">${escapeHtml(m.meddelande)}</div>
        </div>`;
    }).join("");
  } catch {
    listaEl.innerHTML = "<p style='color:#ef4444;'>Kunde inte ladda meddelanden just nu.</p>";
  }
}

async function skickaMeddelande() {
  const namnEl = document.getElementById("chatNamn");
  const textEl = document.getElementById("chatText");
  const btn = document.getElementById("chatBtn");

  const namn = namnEl.value.trim() || "Anonym";
  const meddelande = textEl.value.trim();
  if (!meddelande) return;

  const valt = typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5";
  const varldId = valt === "kamp" ? "se5" : valt;
  localStorage.setItem("foe_chat_namn", namn);

  btn.disabled = true;
  btn.textContent = "Skickar...";

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/chatt`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ varld_id: varldId, namn, meddelande })
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    textEl.value = "";
    await laddaMeddelanden();
  } catch {
    alert("Kunde inte skicka meddelandet just nu.");
  } finally {
    btn.disabled = false;
    btn.textContent = "📨 Skicka";
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const sparadVarld = localStorage.getItem("foe_vald_varld");
  const varldEl = document.getElementById("varldVal");
  if (sparadVarld && varldEl) varldEl.value = sparadVarld;

  const sparatNamn = localStorage.getItem("foe_chat_namn");
  const namnEl = document.getElementById("chatNamn");
  if (sparatNamn && namnEl) namnEl.value = sparatNamn;

  laddaMeddelanden();
});
// SLUT PÅ CHAT.JS






// Skickar buggrapport eller förbättringsförslag till portal_feedback i Supabase
async function skickaPortalFeedback() {
  const txtEl = document.getElementById("fbTextInput");
  const statusEl = document.getElementById("fbStatusMsg");
  const btn = document.getElementById("fbSkickaBtn");
  const msg = (txtEl?.value || "").trim();
  if (msg.length < 3) {
    if (statusEl) statusEl.innerHTML = '<span style="color:#fbbf24;">⚠️ Skriv minst 3 tecken innan du skickar.</span>';
    return;
  }
  const sist = Number(localStorage.getItem("foe_fb_ts") || 0);
  if (Date.now() - sist < 30000) {
    if (statusEl) statusEl.innerHTML = '<span style="color:#fbbf24;">⏳ Vänta 30 sekunder mellan två förslag.</span>';
    return;
  }
  const typ = document.getElementById("fbTypVal")?.value || "💡 Idé";
  const flik = document.getElementById("fbFlikVal")?.value || "Allmänt";
  const namn = (document.getElementById("fbNamnInput")?.value || "").trim() ||
               (typeof aktivProfil !== "undefined" && aktivProfil?.visningsnamn) || "Anonym";
  if (btn) btn.disabled = true;
  try {
    await supabaseUpsert("portal_feedback", "id", [{ avsandare: namn, flik, typ, meddelande: msg }]);
    localStorage.setItem("foe_fb_ts", String(Date.now()));
    if (txtEl) txtEl.value = ""; laddaPublikFeedbackLista();
    if (statusEl) statusEl.innerHTML = '<span style="color:#34d399;">✅ Tack! Ditt förslag är sparat i utvecklingsloggen.</span>';
  } catch (err) {
    if (statusEl) statusEl.innerHTML = '<span style="color:#f87171;">❌ Kunde inte skicka: ' + escapeHtml(err.message) + '</span>';
  } finally {
    if (btn) btn.disabled = false;
  }
}




// Hämtar de 10 senaste inskickade förslagen så spelare ser vad som redan rapporterats
async function laddaPublikFeedbackLista() {
  const el = document.getElementById("fbPublikLista");
  if (!el) return;
  el.innerHTML = '<span style="color:#94a3b8;">⏳ Laddar rapporterade förslag...</span>';
  try {
    const rader = await supabaseGet("portal_feedback?select=skapad,avsandare,flik,typ,meddelande,status&order=skapad.desc&limit=10");
    if (!rader || !rader.length) { el.innerHTML = ""; return; }
    el.innerHTML = '<div style="font-weight:600;color:#94a3b8;margin-bottom:4px;">📋 Senaste inskickade förslag &amp; status:</div>' +
      rader.map(r => {
        const dat = String(r.skapad || "").slice(0, 10);
        const farg = r.status === "✅ Klar" ? "#34d399" : "#fbbf24";
        return `<div style="padding:3px 0;border-bottom:1px solid rgba(51,65,85,0.45);display:flex;justify-content:space-between;gap:8px;">
          <span><b>${escapeHtml(r.typ)}</b> [${escapeHtml(r.flik)}] ${escapeHtml(r.meddelande)} <span style="color:#64748b;">(${dat})</span></span>
          <span style="color:${farg};white-space:nowrap;font-weight:600;">${escapeHtml(r.status)}</span>
        </div>`;
      }).join("");
  } catch (_) { el.innerHTML = ""; }
}
