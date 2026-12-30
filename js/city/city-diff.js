/**
 * ============================================================================
 * MODUL: js/city/city-diff.js
 * ANSVAR: Beräknar och visar Smart Diff (tillagda, uppgraderade och borttagna
 *         byggnader) vid uppdatering av en befintlig stad via FoE Helper JSON.
 * SUPABASE / DATA: Jämför nya JSON-rader mot befintlig user_stad och verkställer
 *                  uppdateringen först efter spelarens bekräftelse.
 * BEROENDEN: stadByggnadLista, aktivAnvandare, supabaseGet, supabaseDelete,
 *            supabaseUpsert, laddaMinStad, ritaJsonSaknadLista, visaStadKvitto
 * PUBLIKA FUNKTIONER: beraknaStadDiff(), visaStadDiffForhandsgranskning(),
 *                     verkstallStadJsonUppdatering()
 * ============================================================================
 */

let vantandeStadDiff = null;

// --- Beräknar skillnaden mellan spelarens nuvarande stad och nya JSON-rader ---
function beraknaStadDiff(gamlaRader, nyaRader) {
  const namnKarta = new Map(stadByggnadLista.map(b => [String(b.id), b.namn || `Byggnad #${b.id}`]));
  const gamlaMap = new Map((gamlaRader || []).map(r => [String(r.byggnad_id), r]));
  const nyaMap = new Map((nyaRader || []).map(r => [String(r.byggnad_id), r]));

  const tillagda = [];
  const andrade = [];
  const borttagna = [];

  for (const [bId, ny] of nyaMap.entries()) {
    const gammal = gamlaMap.get(bId);
    const namn = namnKarta.get(bId) || `Byggnad #${bId}`;
    if (!gammal) {
      const nivaTxt = ny.egen_niva ? ` (Nivå ${ny.egen_niva})` : "";
      tillagda.push({ namn, antal: ny.antal, detalj: `${ny.antal}× ${namn}${nivaTxt}` });
    } else {
      const gAnt = Number(gammal.antal) || 1;
      const nAnt = Number(ny.antal) || 1;
      const gNiv = Number(gammal.egen_niva) || 0;
      const nNiv = Number(ny.egen_niva) || 0;
      if (nNiv && gNiv && nNiv !== gNiv) {
        andrade.push({ namn, detalj: `${namn}: Nivå ${gNiv} → ${nNiv}` });
      } else if (nAnt !== gAnt) {
        andrade.push({ namn, detalj: `${namn}: ${gAnt} → ${nAnt} st` });
      }
    }
  }

  for (const [bId, gammal] of gamlaMap.entries()) {
    if (!nyaMap.has(bId)) {
      const namn = namnKarta.get(bId) || `Byggnad #${bId}`;
      const gAnt = Number(gammal.antal) || 1;
      const nivaTxt = gammal.egen_niva ? ` (Nivå ${gammal.egen_niva})` : "";
      borttagna.push({ namn, antal: gAnt, detalj: `${gAnt}× ${namn}${nivaTxt}` });
    }
  }

  return { tillagda, andrade, borttagna };
}

// --- Visar interaktiv Diff-förhandsgranskning innan staden skrivs över ---
function visaStadDiffForhandsgranskning(diff, nyaRader, saknadeLista) {
  const box = document.getElementById("stadJsonImportBox");
  const resEl = document.getElementById("stadJsonResultat");
  if (!box || !resEl) return;

  box.style.display = "block";
  box.scrollIntoView({ behavior: "smooth", block: "nearest" });

  const totAndringar = diff.tillagda.length + diff.andrade.length + diff.borttagna.length;
  if (totAndringar === 0) {
    stadJsonSaknade = saknadeLista || [];
    const totEx = nyaRader.reduce((s, r) => s + r.antal, 0);
    ritaJsonSaknadLista(totEx, nyaRader.length);
    resEl.insertAdjacentHTML("afterbegin", '<div style="color:#38bdf8;font-weight:600;margin-bottom:4px;">ℹ️ Inga ändringar hittades mot din sparade stad – allt är redan i synk!</div>');
    return;
  }

  vantandeStadDiff = { nyaRader, saknadeLista };

  const listaHtml = (titel, farg, ikon, poster) => poster.length === 0 ? "" : `
    <div style="margin-top:6px;">
      <div style="color:${farg};font-weight:700;font-size:0.8rem;">${ikon} ${titel} (${poster.length})</div>
      <ul style="margin:2px 0 0 16px;padding:0;color:#e2e8f0;font-size:0.79rem;">
        ${poster.map(p => `<li>${escapeHtml(p.detalj)}</li>`).join("")}
      </ul>
    </div>`;

  resEl.innerHTML = `
    <div style="padding:10px;background:rgba(15,23,42,0.85);border:1px solid #38bdf8;border-radius:8px;">
      <div style="font-weight:700;color:#38bdf8;font-size:0.88rem;">🔄 Smart JSON-Diff: Ändringar sedan din senaste sparning</div>
      ${listaHtml("Tillagda byggnader", "#34d399", "➕", diff.tillagda)}
      ${listaHtml("Uppgraderade / ändrade", "#fbbf24", "⬆️", diff.andrade)}
      ${listaHtml("Borttagna byggnader", "#f87171", "➖", diff.borttagna)}
      ${saknadeLista?.length ? `<div style="margin-top:6px;color:#fbbf24;font-size:0.78rem;">⚠️ Dessutom ${saknadeLista.length} okända byggnadstyper som saknas i katalogen.</div>` : ""}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
        <button type="button" class="btn-mini" style="border-color:#34d399;color:#34d399;font-weight:700;" onclick="verkstallStadJsonUppdatering()">✅ Bekräfta &amp; uppdatera staden</button>
        <button type="button" class="btn-mini" onclick="vantandeStadDiff=null;document.getElementById('stadJsonResultat').innerHTML='<span style=\'color:#94a3b8;\'>Uppdatering avbruten – din gamla stad behölls oförändrad.</span>';">✖ Avbryt</button>
      </div>
    </div>
  `;
}

// --- Verkställer sparningen i Supabase när användaren bekräftat Diffen ---
async function verkstallStadJsonUppdatering() {
  if (!vantandeStadDiff || !aktivAnvandare) return;
  const { nyaRader, saknadeLista } = vantandeStadDiff;
  vantandeStadDiff = null;

  const resEl = document.getElementById("stadJsonResultat");
  if (resEl) resEl.innerHTML = "<p style='color:#2dd4bf;margin:6px 0;'>⏳ Sparar uppdaterad stad...</p>";

  try {
    await supabaseDelete(`user_stad?user_id=eq.${aktivAnvandare.id}`);
    await supabaseUpsert("user_stad", "user_id,byggnad_id", nyaRader);

    stadJsonSaknade = saknadeLista || [];
    const totEx = nyaRader.reduce((s, r) => s + r.antal, 0);

    await laddaMinStad();
    ritaJsonSaknadLista(totEx, nyaRader.length);
    visaStadKvitto(`✅ Staden uppdaterad via JSON-Diff: ${totEx} byggnader!`);
  } catch (fel) {
    if (resEl) resEl.innerHTML = `<p style="color:#ef4444;margin:6px 0;">❌ ${escapeHtml(fel.message)}</p>`;
  }
}
