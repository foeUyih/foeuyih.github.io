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
  if (n >= 5) return ` <span title="Hederssupporter (${n} kaffe${expTxt})" style="display:inline-block;font-size:1.28em;line-height:1;filter:drop-shadow(0 0 4px #f59e0b);">☕</span>`;
  if (n >= 3) return ` <span title="Trogen supporter (${n} kaffe${expTxt})" style="display:inline-block;font-size:1.12em;line-height:1;filter:drop-shadow(0 0 3px #38bdf8);">☕</span>`;
  return ` <span title="Supporter (${n} kaffe${expTxt})" style="display:inline-block;font-size:0.92em;line-height:1;opacity:0.9;">☕</span>`;
}

function taggaSupporter(namn) {
  if (!namn || typeof db === "undefined" || !db.supporters) return namn;
  const info = db.supporters[String(namn).trim().toLowerCase()];
  const niva = typeof info === "object" ? info?.niva : info;
  const till = typeof info === "object" ? info?.till : null;
  if (!niva || /☕/.test(namn)) return namn;
  if (till && String(till) < new Date().toISOString().slice(0, 10)) return namn;
  return `${namn}${hamtaSupporterBadge(niva, false, till)}`;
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





