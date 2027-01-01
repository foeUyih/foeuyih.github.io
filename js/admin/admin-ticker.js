/**
 * MODUL: js/admin/admin-ticker.js
 * ANSVAR: Admin-gränssnitt i admin.html för att anpassa LIVE PULS-frågor & statistikmallar.
 * SUPABASE: Läser och sparar nyckeln 'live_puls_cfg' i tabellen app_settings (med Admin Bearer-token).
 */
const ADMIN_TICKER_STD = [
  { id: "serverpuls", etikett: "🌱 Serverpuls", aktiv: true, mall: "🌱 <b>Serverpuls ({{vald_varld}} • {{datum}}):</b> {{server_strider}} strider av {{aktiva_krigare}} aktiva krigare!" },
  { id: "nya_krigare", etikett: "🆕 Nya krigare", aktiv: true, mall: "🆕 <b>Nya krigare ({{datum}}):</b> +{{nya_krigare}} nya aktiva spelare på {{vald_varld}}{{nya_krigare_se}}!" },
  { id: "stridsmaskin", etikett: "🔥 Dagens Stridsmaskin", aktiv: true, mall: "🔥 <b>Dagens Stridsmaskin ({{datum}}):</b> {{dagens_krigare}}{{dagens_krigare_lag}} med <b>{{dagens_krigare_strider}}</b> strider!" },
  { id: "isf_etta", etikett: "🏆 Dagens ISF-etta", aktiv: true, mall: "🏆 <b>Dagens ISF-etta ({{datum}}):</b> {{isf_etta}} drog in <b>{{isf_etta_strider}}</b> strider!" },
  { id: "toppstrid", etikett: "🥈 Toppstriden (1 vs 2)", aktiv: true, mall: "🥈 <b>Toppstriden ({{datum}}):</b> {{isf_tvaa}} jagar {{isf_etta}} – bara <b>{{isf_topp_diff}}</b> strider bakom!" },
  { id: "hetaste_duell", etikett: "⚔️ Hetaste duellen (Topp 10)", aktiv: true, mall: "⚔️ <b>Hetaste duellen ({{datum}}):</b> {{duell_lag_a}} vs {{duell_lag_b}} – skiljer endast <b>{{duell_diff}}</b> strider!" },
  { id: "lag_snitt", etikett: "⚖️ Skarpaste lag-snittet", aktiv: true, mall: "⚖️ <b>Skarpaste lag-snittet ({{datum}}):</b> {{basta_snitt_lag}} snittade <b>{{basta_snitt_varde}}</b> strider/krigare ({{basta_snitt_antal}} st)!" },
  { id: "dagens_raket", etikett: "🚀 Dagens raket (Spelare)", aktiv: true, mall: "🚀 <b>Dagens raket ({{datum}}):</b> {{raket_spelare}} ökade med <b>+{{raket_okning}}</b> strider mot föregående dag!" },
  { id: "maratonkung", etikett: "👑 Maratonkung (Perioden)", aktiv: true, mall: "👑 <b>Maratonkung ({{vald_varld}}):</b> {{maraton_spelare}} leder totalen med <b>{{maraton_strider}}</b> strider!" },
  { id: "intensitet", etikett: "🎯 Serverintensitet", aktiv: true, mall: "🎯 <b>Serverintensitet ({{vald_varld}}):</b> I snitt <b>{{server_snitt_per_sp}}</b> strider per aktiv krigare under {{datum}}." },
  { id: "qi_ledare", etikett: "🌀 Kvantum-ledare (QI)", aktiv: true, mall: "🌀 <b>Kvantum-ledare ({{qi_datum}}):</b> {{qi_etta}} toppar med <b>{{qi_etta_poang}}</b> QI-poäng!" },
  { id: "qi_raket", etikett: "⚡ Kvantum-raket", aktiv: true, mall: "⚡ <b>Kvantum-raket ({{qi_datum}}):</b> {{qi_raket_lag}} klättrade <b>▲{{qi_raket_steg}} placeringar</b> till #{{qi_raket_nu}}!" },
  { id: "visitkort", etikett: "🪪 Spelarprofil (Visitkort)", aktiv: true, mall: "{{visitkort_html}}" },
  { id: "tips", etikett: "💎 Visitkort-tips", aktiv: true, mall: "💎 <b>Skyltfönster &amp; Visitkort:</b> Skapa ett gratis konto under <i>Konto</i> för att visa upp din Kronjuvel, dina badges och din stad!" }
];

const ADMIN_TICKER_PALETT = [
  { tagg: "{{vald_varld}}", desc: "Vald värld (t.ex. SE5)" },
  { tagg: "{{datum}}", desc: "Senaste stridsdatum" },
  { tagg: "{{server_strider}}", desc: "Dagens totalstrider" },
  { tagg: "{{aktiva_krigare}}", desc: "Antal aktiva spelare" },
  { tagg: "{{server_snitt_per_sp}}", desc: "Snittstrider/spelare" },
  { tagg: "{{dagens_krigare}}", desc: "Dagens #1 spelare" },
  { tagg: "{{dagens_krigare_strider}}", desc: "Dagens #1 strider" },
  { tagg: "{{isf_etta}}", desc: "Dagens #1 lag" },
  { tagg: "{{isf_etta_strider}}", desc: "Dagens #1 lag strider" },
  { tagg: "{{isf_tvaa}}", desc: "Dagens #2 lag" },
  { tagg: "{{isf_topp_diff}}", desc: "Diff mellan #1 och #2" },
  { tagg: "{{basta_snitt_lag}}", desc: "Högst snitt/spelare (lag)" },
  { tagg: "{{basta_snitt_varde}}", desc: "Värde för högsta lag-snitt" },
  { tagg: "{{maraton_spelare}}", desc: "Periodens #1 spelare" },
  { tagg: "{{maraton_strider}}", desc: "Periodens #1 strider" },
  { tagg: "{{qi_etta}}", desc: "Kvantum #1 lag" },
  { tagg: "{{qi_etta_poang}}", desc: "Kvantum #1 QI-poäng" }
];

let adminTickerCfg = { mallar: ADMIN_TICKER_STD.map(m => ({ ...m })), egna: [] };

function escAdmHtml(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

async function laddaAdminTickerConfig() {
  const statusEl = document.getElementById("adminTickerStatus");
  if (statusEl) statusEl.textContent = "⏳ Hämtar sparade LIVE PULS-mallar...";
  try {
    const rader = await supabaseFetch("/rest/v1/app_settings?nyckel=eq.live_puls_cfg&select=varde");
    if (Array.isArray(rader) && rader[0]?.varde?.mallar) {
      adminTickerCfg = rader[0].varde;
      if (!Array.isArray(adminTickerCfg.egna)) adminTickerCfg.egna = [];
    }
    if (statusEl) statusEl.textContent = "✅ Redo (FoE-slumpgeneratorn fördelar samtliga aktiva nyheter över dagens 5 pass).";
  } catch (e) {
    if (statusEl) statusEl.textContent = "ℹ️ Visar standardmallar (kör SQL-tabellen app_settings för att publicera globalt).";
  }
  ritaAdminTickerEditor();
}

function ritaAdminTickerEditor() {
  const box = document.getElementById("adminTickerEditor");
  if (!box) return;

  const stdHtml = adminTickerCfg.mallar.map((m, i) => `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
      <input type="checkbox" ${m.aktiv ? "checked" : ""} onchange="adminTickerCfg.mallar[${i}].aktiv=this.checked">
      <span style="min-width:185px;color:#94a3b8;font-size:0.8rem;">${escAdmHtml(m.etikett)}</span>
      <input type="text" value="${escAdmHtml(m.mall)}" onchange="adminTickerCfg.mallar[${i}].mall=this.value" style="flex:1;padding:5px 8px;font-size:0.8rem;">
    </div>`).join("");

  const egnaHtml = (adminTickerCfg.egna || []).map((e, i) => `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
      <input type="checkbox" ${e.aktiv !== false ? "checked" : ""} onchange="adminTickerCfg.egna[${i}].aktiv=this.checked">
      <input type="text" value="${escAdmHtml(e.mall)}" onchange="adminTickerCfg.egna[${i}].mall=this.value" style="flex:1;padding:5px 8px;font-size:0.8rem;border-color:#fbbf24;">
      <button type="button" class="btn-mini" style="color:#f87171;" onclick="adminTickerCfg.egna.splice(${i},1);ritaAdminTickerEditor();">🗑️</button>
    </div>`).join("");

  const palettHtml = ADMIN_TICKER_PALETT.map(p =>
    `<button type="button" class="btn-mini" style="padding:3px 7px;font-size:0.75rem;" title="${escAdmHtml(p.desc)}" onclick="infogaAdminTickerTagg('${p.tagg}')">${p.tagg}</button>`
  ).join("");

  box.innerHTML = `
    <div style="margin-bottom:14px;">${stdHtml}</div>
    <div style="border-top:1px solid var(--border-subtle);padding-top:12px;">
      <h3 class="info-rubrik" style="margin-top:0;font-size:0.95rem;">➕ Egna nyheter &amp; Statistik-palett (klicka på en stat för att infoga i texten)</h3>
      ${egnaHtml}
      <div style="display:flex;gap:8px;margin:8px 0;">
        <input type="text" id="adminNyTickerInput" placeholder="Skriv egen nyhet, t.ex. 🔥 {{dagens_krigare}} leder på {{vald_varld}} med {{dagens_krigare_strider}} strider!" style="flex:1;">
        <button type="button" class="btn-mini" onclick="laggTillAdminEgenTicker()">➕ Lägg till rad</button>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">${palettHtml}</div>
    </div>`;
}

function infogaAdminTickerTagg(tagg) {
  const inp = document.getElementById("adminNyTickerInput");
  if (!inp) return;
  const pos = inp.selectionStart ?? inp.value.length;
  inp.value = inp.value.slice(0, pos) + tagg + inp.value.slice(pos);
  inp.focus();
}

function laggTillAdminEgenTicker() {
  const inp = document.getElementById("adminNyTickerInput");
  if (!inp || !inp.value.trim()) return;
  adminTickerCfg.egna.push({ aktiv: true, mall: inp.value.trim() });
  inp.value = "";
  ritaAdminTickerEditor();
}

function aterstallAdminTickerMallar() {
  adminTickerCfg = { mallar: ADMIN_TICKER_STD.map(m => ({ ...m })), egna: [] };
  ritaAdminTickerEditor();
}

async function sparaAdminTickerConfig() {
  const statusEl = document.getElementById("adminTickerStatus");
  const session = hamtaSparadSession();
  if (!session?.access_token) {
    if (statusEl) statusEl.textContent = "❌ Du måste vara inloggad som admin för att spara.";
    return;
  }
  if (statusEl) statusEl.textContent = "⏳ Publicerar LIVE PULS till portalen...";
  try {
    await supabaseFetch("/rest/v1/app_settings?on_conflict=nyckel", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify([{ nyckel: "live_puls_cfg", varde: adminTickerCfg, uppdaterad: new Date().toISOString() }])
    }, session.access_token);
    if (statusEl) {
      statusEl.style.color = "#10b981";
      statusEl.textContent = "✅ Publicerat! Alla besökare ser nu dina uppdaterade LIVE PULS-nyheter.";
    }
  } catch (e) {
    if (statusEl) {
      statusEl.style.color = "#ef4444";
      statusEl.textContent = "❌ Kunde inte spara: " + e.message;
    }
  }
}
