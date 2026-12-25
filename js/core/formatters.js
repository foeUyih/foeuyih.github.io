function hamtaSupporterBadge(niva) {
  const n = Number(niva) || 0;
  if (n >= 5) return " 👑";
  if (n >= 3) return " 🏆☕";
  if (n >= 1) return " ☕";
  return "";
}

function taggaSupporter(namn) {
  if (!namn || typeof db === "undefined" || !db.supporters) return namn;
  const niva = db.supporters[String(namn).trim().toLowerCase()];
  if (!niva || /👑|🏆☕|☕/.test(namn)) return namn; return `${namn}${hamtaSupporterBadge(niva)}`;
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




