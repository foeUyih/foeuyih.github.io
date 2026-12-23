/**
 * ============================================================================
 * MODUL: js/reports/lagsnitt.js
 * ANSVAR: Lag-effektivitet (snittstrider/dag per aktiv spelare & serverandel %).
 * BEROENDEN: aggregeraImperier() (stats-engine.js), formatters.js
 * PUBLIKA FUNKTIONER: skapaLagEffektivitetRapport()
 * ============================================================================
 */
function skapaLagEffektivitetRapport(info) {
  const { periodData, tillDatum, periodDagar, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag } = info;
  const lista = aggregeraImperier(periodData, tillDatum, periodDagar)
    .filter(imp => imp.antalTotSpelare >= 3 || valdaImpIds.includes(imp.impId))
    .sort((a, b) => b.snittPerSpelareDag - a.snittPerSpelareDag)
    .map((imp, idx) => ({ ...imp, plac: idx + 1 }));

  const visade = valdaImpIds.length > 0 ? lista.filter(i => valdaImpIds.includes(i.impId)) : lista.slice(0, antalTopp);
  let text = skapaRapportHeader("⚖️", "LAG-EFFEKTIVITET", rubrikPeriod, "(Snitt strider/dag per aktiv spelare • Serverandel i %)");

  text += visade.map(imp => {
    const namn = parentesImpIds.includes(imp.impId) ? `(${imp.namn})` : imp.namn;
    const prefix = arStjarnLag(imp.namn, stjarnLag) ? "⭐ " : "";
    return `${prefix}${imp.plac}. ${namn}\n   ↳ 🎯 ${formateraTal(imp.snittPerSpelareDag)} /spelare/dag (${imp.antalTotSpelare} st)  •  📊 ${formateraDecimal(imp.serverAndelPct)}% av servern`;
  }).join("\n\n");

  return text + skapaRapportFotnot("Minst 3 aktiva spelare i topp 200");
}
