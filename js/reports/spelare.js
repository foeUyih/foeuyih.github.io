/**
 * ============================================================================
 * MODUL: js/reports/spelare.js
 * ANSVAR: Chattvänlig topplista över spelarnas strider + jämbördiga spelarrivaler.
 * BEROENDEN: aggregeraSpelare() (stats-engine.js), formateraRivalBlock(), formatters.js
 * PUBLIKA FUNKTIONER: skapaSpelarRapport()
 * ============================================================================
 */
function skapaSpelarRapport(info) {
  const { periodData, franDatum, tillDatum, arEnskild, rubrikPeriod, valdaImpIds, antalTopp, stjarnLag, stjarnSpelare, sortLage } = info;
  const basSp = aggregeraSpelare(periodData, tillDatum);
  const sorterade = sortLage === "sekundar"
    ? [...basSp].sort((a, b) => b.dagStrider - a.dagStrider).map((x, i) => ({ ...x, plac: i + 1 }))
    : basSp;

  const filtrerade = valdaImpIds.length > 0 ? sorterade.filter(s => valdaImpIds.includes(s.impId)) : sorterade;
  const topp = filtrerade.slice(0, antalTopp);
  const sortLabel = sortLage === "sekundar" ? " • Sorterat på senaste dagen" : "";
  const underRubrik = arEnskild
    ? `(Strider ${franDatum})`
    : `(${tillDatum} • Totalt ${franDatum} – ${tillDatum} (aktiva dagar)${sortLabel})`;

  let text = skapaRapportHeader("📊", `SPELARSTATISTIK TOPP ${topp.length}`, rubrikPeriod, underRubrik);
  text += topp.map(sp => {
    const arJag = stjarnSpelare && sp.namn.toLowerCase().includes(stjarnSpelare);
    const prefix = arJag ? "🎯 " : (arStjarnLag(sp.impNamn, stjarnLag) ? "⭐ " : "");
    return `${prefix}${sp.plac}. ${taggaSupporter(sp.namn)} [${sp.impNamn}] • ⚔️ ${formateraTal(sp.dagStrider)} • ⚔️ ${formateraTal(sp.totStrider)} (${sp.antalDagar} dgr)`;
  }).join("\n\n");

  if (stjarnSpelare) {
    const varldTagg = (typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5").toUpperCase();
    const rivalLista = sorterade.map(s => ({ ...s, impId: s.spelareId || s.namn, namn: `${taggaSupporter(s.namn)} [${s.impNamn}]`, rawNamn: s.namn }));
    text += formateraRivalBlock({
      sorteradLista: rivalLista,
      matchFn: i => i.rawNamn.toLowerCase().includes(stjarnSpelare),
      vardeFalt: sortLage === "sekundar" ? "dagStrider" : "totStrider",
      rubrik: `🎯 JÄMBÖRDIGA SPELARRIVALER (±3 RUNT ${stjarnSpelare.toUpperCase()} • ${varldTagg})`,
      varldTagg
    });
  }

  return text + RAPPORT_FOTNOT;
}

