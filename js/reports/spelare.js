/**
 * ============================================================================
 * MODUL: js/reports/spelare.js
 * ANSVAR: Chattvänlig topplista över spelarnas strider i vald period.
 * BEROENDEN: aggregeraSpelare() (stats-engine.js), formatters.js
 * PUBLIKA FUNKTIONER: skapaSpelarRapport()
 * ============================================================================
 */
function skapaSpelarRapport(info) {
  const { periodData, franDatum, tillDatum, arEnskild, rubrikPeriod, valdaImpIds, antalTopp, stjarnLag } = info;
  const sorterade = aggregeraSpelare(periodData, tillDatum);
  const filtrerade = valdaImpIds.length > 0 ? sorterade.filter(s => valdaImpIds.includes(s.impId)) : sorterade;
  const topp = filtrerade.slice(0, antalTopp);
  const underRubrik = arEnskild ? `(Strider ${franDatum})` : `(${tillDatum} • Totalt ${franDatum} – ${tillDatum} (dagar i topp 200))`;

  let text = skapaRapportHeader("📊", `SPELARSTATISTIK TOPP ${topp.length}`, rubrikPeriod, underRubrik);
  text += topp.map(sp => {
    const prefix = arStjarnLag(sp.impNamn, stjarnLag) ? "⭐ " : "";
    return `${prefix}${sp.plac}. ${sp.namn} [${sp.impNamn}] • ⚔️ ${formateraTal(sp.dagStrider)} • ⚔️ ${formateraTal(sp.totStrider)} (${sp.antalDagar} dgr)`;
  }).join("\n\n");

  return text + skapaRapportFotnot("Topp 200 spelare/dag");
}
