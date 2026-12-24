/**
 * ============================================================================
 * MODUL: js/reports/imperier.js
 * ANSVAR: Chattvänlig stridsstatistik per imperium inkl. ±3 jämbördiga rivaler.
 * BEROENDEN: aggregeraImperier() (stats-engine.js), formateraRivalBlock()
 *            (rivals-engine.js), formateraTal(), skapaRapportHeader()
 * PUBLIKA FUNKTIONER: hamtaKvantumDag(), skapaImperieRapport()
 * ============================================================================
 */
function hamtaKvantumDag(tillDatum) {
  const kv = hamtaKvantumRankning(tillDatum);
  return { datum: kv.datum, rader: kv.rader };
}

function skapaImperieRapport(info) {
  const { periodData, franDatum, tillDatum, arEnskild, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag, sortLage } = info;
  const basLista = aggregeraImperier(periodData, tillDatum); const sorterade = (sortLage === "sekundar" ? [...basLista].sort((a, b) => b.dagStrider - a.dagStrider).map((x, i) => ({ ...x, plac: i + 1 })) : basLista);
  const visade = valdaImpIds.length > 0 ? sorterade.filter(i => valdaImpIds.includes(i.impId)) : sorterade.slice(0, antalTopp);
  const underRubrik = arEnskild ? `(${franDatum} (spelare) • Enskild dag)` : `(${tillDatum} (spelare) • Totalt ${franDatum} – ${tillDatum})`;

  let text = skapaRapportHeader("📊", "STRIDSSTATISTIK", rubrikPeriod, underRubrik);
  text += visade.map(imp => {
    const namn = parentesImpIds.includes(imp.impId) ? `(${imp.namn})` : imp.namn;
    const prefix = arStjarnLag(imp.namn, stjarnLag) ? "⭐ " : "";
    return `${prefix}${imp.plac}. ${namn}\n   ↳ ⚔️ ${formateraTal(imp.dagStrider)} (${imp.antalDagSpelare})  •  ⚔️ ${formateraTal(imp.totStrider)} (${imp.antalTotSpelare})`;
  }).join("\n\n");

  if (stjarnLag) {
    const varldTagg = (typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5").toUpperCase();
    text += formateraRivalBlock({
      sorteradLista: sorterade,
      matchFn: i => arStjarnLag(i.namn, stjarnLag),
      rubrik: `🎯 JÄMBÖRDIGA RIVALER (±3 RUNT ⭐ EGET LAG • ${varldTagg})`,
      varldTagg
    });
  }

  return text + skapaRapportFotnot("Topp 200 spelare/dag");
}

