/**
 * ============================================================================
 * MODUL: js/reports/stridsindex.js
 * ANSVAR: Viktat stridsindex baserat på strider per dag och mediankvot.
 * BEROENDEN: aggregeraSpelare() (stats-engine.js), formatters.js
 * PUBLIKA FUNKTIONER: skapaEffektivitetsRapport()
 * ============================================================================
 */
function skapaEffektivitetsRapport(info) {
  const { periodData, franDatum, tillDatum, periodDagar, arEnskild, rubrikPeriod, valdaImpIds, antalTopp, stjarnLag } = info;
  const sorterade = aggregeraSpelare(periodData, tillDatum, periodDagar)
    .sort((a, b) => b.index - a.index)
    .map((sp, idx) => ({ ...sp, plac: idx + 1 }));

  const filtrerade = valdaImpIds.length > 0 ? sorterade.filter(s => valdaImpIds.includes(s.impId)) : sorterade;
  const topp = filtrerade.slice(0, antalTopp);
  const underRubrik = arEnskild ? `(Viktat stridsindex • Enskild dag)` : `(Viktat stridsindex • Antal dagar i topp 200 under ${franDatum} – ${tillDatum})`;

  let text = skapaRapportHeader("⚖️", `STRIDSINDEX TOPP ${topp.length}`, rubrikPeriod, underRubrik);
  text += topp.map(sp => {
    const prefix = arStjarnLag(sp.impNamn, stjarnLag) ? "⭐ " : "";
    return `${prefix}${sp.plac}. ${sp.namn} [${sp.impNamn}] • ⚡ ${formateraDecimal(sp.index)} (${sp.antalDagar} dgr)`;
  }).join("\n\n");

  return text + skapaRapportFotnot("Topp 200 spelare/dag");
}
