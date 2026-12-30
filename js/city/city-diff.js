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
// --- Beräknar nettoskillnad i FP, Skattis, Stridsbonusar & QI mellan gammal och ny stad ---
function beraknaStadBonusDiff(gamlaRader, nyaRader) {
  const katMap = new Map(stadByggnadLista.map(b => [String(b.id), b]));
  const summera = rader => {
    const s = { rutor: 0, fp: 0, skattis: 0, qi: 0, rodAtt: 0, rodFor: 0, blaAtt: 0, blaFor: 0 };
    (rader || []).forEach(r => {
      const b = katMap.get(String(r.byggnad_id));
      if (!b) return;
      const ant = Number(r.antal) || 1;
      const eb = r.egen_bonus || {};
      s.rutor += (Number(b.storlek) || 0) * ant;
      s.fp += (Number(eb.fp ?? b.fp) || 0) * ant;
      s.skattis += (Number(eb.skattis ?? b.skattis) || 0) * ant;
      s.qi += (Number(b.qi_atgarder) || 0) * ant;
      s.rodAtt += ((Number(eb.rod_att_stad ?? b.rod_att_stad) || 0) + (Number(b.rod_att_isf) || 0)) * ant;
      s.rodFor += ((Number(eb.rod_forsv_stad ?? b.rod_forsv_stad) || 0) + (Number(b.rod_forsv_isf) || 0)) * ant;
      s.blaAtt += ((Number(eb.bla_att_stad ?? b.bla_att_stad) || 0) + (Number(b.bla_att_isf) || 0)) * ant;
      s.blaFor += ((Number(eb.bla_forsv_stad ?? b.bla_forsv_stad) || 0) + (Number(b.bla_forsv_isf) || 0)) * ant;
    });
    return s;
  };
  const g = summera(gamlaRader);
  const n = summera(nyaRader);
  const delar = [];
  const laggTill = (val, etikett, suffix = "") => {
    if (val !== 0) delar.push(`<span style="color:${val > 0 ? "#34d399" : "#f87171"};font-weight:700;">${val > 0 ? "+" : ""}${formateraTal(val)}${suffix}</span> ${etikett}`);
  };
  laggTill(n.fp - g.fp, "FP/dag");
  laggTill(n.skattis - g.skattis, "Skattis");
  laggTill(n.rodAtt - g.rodAtt, "Röd Att", "%");
  laggTill(n.rodFor - g.rodFor, "Röd Försv", "%");
  laggTill(n.blaAtt - g.blaAtt, "Blå Att", "%");
  laggTill(n.blaFor - g.blaFor, "Blå Försv", "%");
  laggTill(n.qi - g.qi, "QI-åtg/h");
  laggTill(n.rutor - g.rutor, "rutor");
  return delar.length > 0
    ? `<div style="margin-top:6px;padding:6px 8px;background:rgba(45,212,191,0.08);border:1px solid rgba(45,212,191,0.3);border-radius:6px;font-size:0.79rem;">📊 <b>Nettoeffekt i staden:</b> ${delar.join(" • ")}</div>`
    : "";
}
function visaStadDiffForhandsgranskning(diff, nyaRader, saknadeLista, gamlaRader = []) {
  const box = document.getElementById("stadJsonImportBox");
  const resEl = document.getElementById("stadJsonResultat");
  if (!box || !resEl) return;

  box.style.display = "block";
  box.scrollIntoView({ behavior: "smooth", block: "nearest" });

  const totAndringar = diff.tillagda.length + diff.andrade.length + diff.borttagna.length; const nettoHtml = beraknaStadBonusDiff(gamlaRader, nyaRader);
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
      ${nettoHtml}${listaHtml("Tillagda byggnader", "#34d399", "➕", diff.tillagda)}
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
// --- Sparar kompakt ögonblicksbild i stad_historik för framtida Tidskapsel / förändring över tid ---
async function sparaStadHistorikSnapshot(nyaRader = null, sammanfattning = "Manuell uppdatering") {
  const lista = Array.isArray(nyaRader) && nyaRader.length > 0 ? nyaRader : (typeof stadRader !== "undefined" && Array.isArray(stadRader) ? stadRader : []);
  if (!aktivAnvandare || lista.length === 0) return;
  try {
    const katMap = new Map(stadByggnadLista.map(b => [String(b.id), b]));
    const s = { rutor: 0, fp: 0, skattis: 0, qi: 0, rodAtt: 0, rodFor: 0, blaAtt: 0, blaFor: 0 };
    lista.forEach(r => {
      const b = katMap.get(String(r.byggnad_id));
      if (!b) return;
      const ant = Number(r.antal) || 1;
      const eb = r.egen_bonus || {};
      s.rutor += (Number(b.storlek) || 0) * ant;
      s.fp += (Number(eb.fp ?? b.fp) || 0) * ant;
      s.skattis += (Number(eb.skattis ?? b.skattis) || 0) * ant;
      s.qi += (Number(b.qi_atgarder) || 0) * ant;
      s.rodAtt += ((Number(eb.rod_att_stad ?? b.rod_att_stad) || 0) + (Number(b.rod_att_isf) || 0)) * ant;
      s.rodFor += ((Number(eb.rod_forsv_stad ?? b.rod_forsv_stad) || 0) + (Number(b.rod_forsv_isf) || 0)) * ant;
      s.blaAtt += ((Number(eb.bla_att_stad ?? b.bla_att_stad) || 0) + (Number(b.bla_att_isf) || 0)) * ant;
      s.blaFor += ((Number(eb.bla_forsv_stad ?? b.bla_forsv_stad) || 0) + (Number(b.bla_forsv_isf) || 0)) * ant;
    });
    const idag = new Date().toISOString().slice(0, 10);
    await supabaseUpsert("stad_historik", "user_id,datum", [{
      user_id: aktivAnvandare.id,
      datum: idag,
      rutor: Math.round(s.rutor),
      fp: Math.round(s.fp),
      skattis: Math.round(s.skattis),
      qi_atgarder: Math.round(s.qi),
      rod_att: Math.round(s.rodAtt),
      rod_forsv: Math.round(s.rodFor),
      bla_att: Math.round(s.blaAtt),
      bla_forsv: Math.round(s.blaFor),
      sammanfattning: String(sammanfattning || "").slice(0, 250)
    }]);
  } catch (e) {
    console.warn("Kunde inte spara stad_historik:", e);
  }
}
async function verkstallStadJsonUppdatering() {
  if (!vantandeStadDiff || !aktivAnvandare) return;
  const { nyaRader, saknadeLista } = vantandeStadDiff;
  vantandeStadDiff = null;

  const resEl = document.getElementById("stadJsonResultat");
  if (resEl) resEl.innerHTML = "<p style='color:#2dd4bf;margin:6px 0;'>⏳ Sparar uppdaterad stad...</p>";

  try {
    await supabaseDelete(`user_stad?user_id=eq.${aktivAnvandare.id}`);
    await supabaseUpsert("user_stad", "user_id,byggnad_id", nyaRader); await sparaStadHistorikSnapshot(nyaRader, `Uppdaterad via JSON (${nyaRader.length} typer)`);

    stadJsonSaknade = saknadeLista || [];
    const totEx = nyaRader.reduce((s, r) => s + r.antal, 0);

    await laddaMinStad();
    ritaJsonSaknadLista(totEx, nyaRader.length);
    visaStadKvitto(`✅ Staden uppdaterad via JSON-Diff: ${totEx} byggnader!`);
  } catch (fel) {
    if (resEl) resEl.innerHTML = `<p style="color:#ef4444;margin:6px 0;">❌ ${escapeHtml(fel.message)}</p>`;
  }
}



