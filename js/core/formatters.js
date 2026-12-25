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

const RAPPORT_FOTNOT = "\n\n────────────────────\n📊 Forge of Empires (SE) • Beräkningar & analys: FoeUyih (foeuyih.github.io) • Rådata: foestats.com";

function skapaRapportFotnot(extraInfo = "") {
  return extraInfo
    ? `\n\n────────────────────\nℹ️ ${extraInfo} • Forge of Empires (SE) • Beräkningar & analys: FoeUyih (foeuyih.github.io) • Rådata: foestats.com`
    : RAPPORT_FOTNOT;
}
