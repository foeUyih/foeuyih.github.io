/**
 * MODUL: js/core/formatters.js
 * ANSVAR: Enhetlig formatering av siffror, stjärnmarkeringar, skyltfönster-ikoner, supporterkoppar och fotnötter.
 * SUPABASE / DATA: Inga databas-anrop (rena formateringshjälpare).
 * BEROENDEN: utils.js.
 * ANVÄNDS AV: Samtliga rapportgeneratorer under js/reports/*.js.
 */

function hamtaSupporterBadge(niva, somHtml = false, giltigTill = null) {
  const n = Number(niva) || 0;
  if (n <= 0) return "";
  let expTxt = "";
  if (giltigTill) {
    if (String(giltigTill) < new Date().toISOString().slice(0, 10)) return "";
    const kvar = Math.max(0, Math.ceil((new Date(giltigTill + "T23:59:59") - new Date()) / 86400000));
    expTxt = ` • ${kvar} dgr kvar (t.o.m. ${giltigTill})`;
  }
  if (!somHtml) return " ☕";
  if (n >= 5) return ` <span title="Hederssupporter – Guld (${n} kaffe${expTxt})" style="display:inline-flex;align-items:center;justify-content:center;padding:0px 5px;border-radius:999px;font-size:0.88em;line-height:1.1;vertical-align:middle;background:rgba(234,179,8,0.26);border:1px solid #eab308;box-shadow:0 0 5px rgba(234,179,8,0.4);">☕</span>`;
  if (n >= 3) return ` <span title="Trogen supporter – Silver (${n} kaffe${expTxt})" style="display:inline-flex;align-items:center;justify-content:center;padding:0px 5px;border-radius:999px;font-size:0.84em;line-height:1.1;vertical-align:middle;background:rgba(203,213,225,0.24);border:1px solid #cbd5e1;box-shadow:0 0 4px rgba(203,213,225,0.3);">☕</span>`;
  return ` <span title="Supporter – Brons (${n} kaffe${expTxt})" style="display:inline-flex;align-items:center;justify-content:center;padding:0px 4px;border-radius:999px;font-size:0.8em;line-height:1.1;vertical-align:middle;background:rgba(217,119,6,0.24);border:1px solid #d97706;">☕</span>`;
}

function taggaSupporter(namn) {
  if (!namn || typeof db === "undefined") return namn; const sokProf = String(namn).trim().toLowerCase(); const pInfo = db.profiler?.[sokProf]; const vkBtn = pInfo?.user_id ? ` <button type="button" onclick="oppnaVisitkort('${pInfo.user_id}')" title="Öppna Visitkort" style="background:none;border:none;padding:0 2px;font-size:0.95em;cursor:pointer;vertical-align:baseline;">🪪</button>` : ""; const skyltTagg = (pInfo?.skylt_ikon ? ` ${pInfo.skylt_ikon}` : "") + vkBtn; if (!db.supporters) return `${namn}${skyltTagg}`;
  if (/☕/.test(namn)) return namn;
  const sok = String(namn).trim().toLowerCase();
  let info = db.supporters[sok];
  if (!info && sok.length >= 4) {
    const nyckel = Object.keys(db.supporters).find(k => k.length >= 4 && (sok.includes(k) || k.includes(sok)));
    if (nyckel) info = db.supporters[nyckel];
  }
  const niva = typeof info === "object" ? info?.niva : info;
  const till = typeof info === "object" ? info?.till : null;
  if (!niva) return `${namn}${skyltTagg}`;
  if (till && String(till) < new Date().toISOString().slice(0, 10)) return `${namn}${skyltTagg}`;
  return `${namn}${skyltTagg}${hamtaSupporterBadge(niva, false, till)}`;
}
/**
 * ============================================================================
 * MODUL: js/core/formatters.js
 * ANSVAR: Gemensam formatering av tal, decimaler, stjärntaggar, rubriker och
 *         chattvänliga rapportfotnoter för hela FoE Stridsstatistik & Stadsanalys SE.
 * BEROENDEN: Inga (fristående hjälpfunktioner)
 * PUBLIKA FUNKTIONER: formateraTal(), formateraDecimal(), arStjarnLag(),
 *                     taggaStjarnLag(), skapaRapportHeader(),
 *                     skapaRapportFotnot(), RAPPORT_FOTNOT
 * ============================================================================
 */
function formateraTal(tal) {
  return Math.round(Number(tal) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

function formateraDecimal(tal, dec = 1) {
  return (Number(tal) || 0).toFixed(dec).replace(".", ",");
}

function arStjarnLag(lagNamn, stjarnLag) {
  return Boolean(stjarnLag && lagNamn && lagNamn.toLowerCase().includes(stjarnLag));
}

function taggaStjarnLag(text, lagNamn, stjarnLag) {
  return arStjarnLag(lagNamn, stjarnLag) ? `⭐ ${text}` : text;
}

function skapaRapportHeader(ikon, titel, rubrikPeriod, underRubrik = "") {
  const rad1 = `══ ${ikon} ${titel} – ${rubrikPeriod} ══`;
  return underRubrik ? `${rad1}\n${underRubrik}\n\n` : `${rad1}\n\n`;
}

const RAPPORT_FOTNOT = "\n\n────────────────────\n⚔️ FoeUyih • foeuyih.github.io";

function skapaRapportFotnot(extraInfo = "") {
  return extraInfo
    ? `\n\n────────────────────\nℹ️ ${extraInfo} • FoeUyih (foeuyih.github.io)`
    : RAPPORT_FOTNOT;
}












