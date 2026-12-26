/**
 * ============================================================================
 * MODUL: js/admin/admin-supporters.js
 * ANSVAR: Hantering av Ko-fi Supporter-kaffekoppar (Brons/Silver/Guld)
 *         samt 90-dagars rullande giltighetstid i adminpanelen.
 * SUPABASE / DATA: Läser och uppdaterar `user_profiler` (`supporter_niva`, `supporter_till`).
 * BEROENDEN: hamtaSparadSession() och supabaseFetch() från js/admin/admin-core.js.
 * ANVÄNDS AV: admin.html (flik Chattmoderering -> 🔄 Ladda profiler, ➕ +1 ☕, ✖).
 * VIKTIGA REGLER: Varje +1 ☕ plussar på totalantalet koppar och sätter nytt
 *                 utgångsdatum till dagens datum + 90 dagar.
 * ============================================================================
 */

// Hämtar användarprofiler och ritar ut supporterstatus samt dagar kvar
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

// Uppdaterar antal kaffekoppar och förlänger giltighetstiden med 90 dagar framåt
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

// Hämtar och hanterar inskickad feedback i admin.html
async function laddaAdminFeedback() {
  const el = document.getElementById("adminFeedbackLista");
  if (!el) return;
  el.innerHTML = "⏳ Hämtar feedback...";
  try {
    const rader = await supabaseFetch("/rest/v1/portal_feedback?select=*&order=skapad.desc&limit=50");
    if (!rader || !rader.length) { el.innerHTML = "<span style='color:#94a3b8;'>Inga inskickade förslag ännu.</span>"; return; }
    el.innerHTML = rader.map(r => {
      const dat = String(r.skapad || "").slice(0, 10);
      const mdRad = `| ${dat} | ${r.flik} | ${r.typ} | ${String(r.meddelande || "").replace(/\|/g, "/")} (${r.avsandare}) | ${r.status} |`;
      return `<div style="padding:6px 8px;border-bottom:1px solid #334155;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <div><b>${r.typ}</b> [${r.flik}] <span style="color:#94a3b8;">(${dat} • ${r.avsandare})</span>: ${r.meddelande} <b>${r.status}</b></div>
        <div style="display:flex;gap:4px;">
          <button type="button" class="btn-mini" onclick="navigator.clipboard.writeText(decodeURIComponent('${encodeURIComponent(mdRad)}'));this.textContent='✅ Kopierad!'">📋 MD</button>
          <button type="button" class="btn-mini" onclick="markeraFeedbackKlar(${r.id}, '${r.status === "✅ Klar" ? "⏳ Kvar" : "✅ Klar"}')">${r.status === "✅ Klar" ? "↩️ Öppna" : "✅ Klar"}</button>
          <button type="button" class="btn-mini" style="border-color:#ef4444;color:#fca5a5;" onclick="raderaFeedback(${r.id})">🗑️</button>
        </div>
      </div>`;
    }).join("");
  } catch (err) {
    el.innerHTML = `<span style="color:#f87171;">Fel: ${err.message}</span>`;
  }
}

async function markeraFeedbackKlar(id, nyStatus) {
  const sess = hamtaSparadSession();
  await fetch(`${SUPABASE_URL}/rest/v1/portal_feedback?id=eq.${id}`, {
    method: "PATCH",
    headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": `Bearer ${sess?.access_token || SUPABASE_ANON_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ status: nyStatus })
  });
  laddaAdminFeedback();
}

async function raderaFeedback(id) {
  const sess = hamtaSparadSession();
  await fetch(`${SUPABASE_URL}/rest/v1/portal_feedback?id=eq.${id}`, {
    method: "DELETE",
    headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": `Bearer ${sess?.access_token || SUPABASE_ANON_KEY}` }
  });
  laddaAdminFeedback();
}
