/**
 * ============================================================================
 * MODUL: js/reports/stridsindex.js
 * ANSVAR: Viktat stridsindex baserat på strider per dag och mediankvot.
 * BEROENDEN: aggregeraSpelare() (stats-engine.js), formateraRivalBlock(), formatters.js
 * PUBLIKA FUNKTIONER: skapaEffektivitetsRapport()
 * ============================================================================
 */
function skapaEffektivitetsRapport(info) {
  const { periodData, franDatum, tillDatum, periodDagar, arEnskild, rubrikPeriod, valdaImpIds, antalTopp, stjarnLag, stjarnSpelare, sortLage } = info;

  let aktivData = periodData;
  let aktivDagar = periodDagar;
  let spanText = arEnskild ? "Enskild dag" : `${franDatum} – ${tillDatum}`;

  if (sortLage === "sekundar" && periodData.length > 0) {
    const dagar = [...new Set(periodData.map(l => l.datum))].sort();
    const senaste3 = dagar.slice(-3);
    aktivData = periodData.filter(l => senaste3.includes(l.datum));
    aktivDagar = Math.max(1, senaste3.length);
    spanText = senaste3.length === 1 ? `Senaste dagen (${senaste3[0]})` : `Senaste ${senaste3.length} dgr (${senaste3[0]} – ${senaste3.at(-1)})`;
  }

  const sorterade = aggregeraSpelare(aktivData, tillDatum, aktivDagar)
    .sort((a, b) => b.index - a.index)
    .map((sp, idx) => ({ ...sp, plac: idx + 1 }));

  const filtrerade = valdaImpIds.length > 0 ? sorterade.filter(s => valdaImpIds.includes(s.impId)) : sorterade;
  const topp = filtrerade.slice(0, antalTopp);
  const underRubrik = `(Viktat stridsindex • ${spanText})`;

  let text = skapaRapportHeader("⚖️", `STRIDSINDEX TOPP ${topp.length}`, rubrikPeriod, underRubrik);
  text += topp.map(sp => {
    const arJag = stjarnSpelare && sp.namn.toLowerCase().includes(stjarnSpelare);
    const prefix = arJag ? "🎯 " : (arStjarnLag(sp.impNamn, stjarnLag) ? "⭐ " : "");
    return `${prefix}${sp.plac}. ${taggaSupporter(sp.namn)} [${sp.impNamn}] • ⚡ ${formateraDecimal(sp.index)} (${sp.antalDagar} dgr)`;
  }).join("\n\n");

  if (stjarnSpelare) {
    const varldTagg = (typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5").toUpperCase();
    const rivalLista = sorterade.map(s => ({
      ...s,
      impId: s.spelareId || s.namn,
      namn: `${taggaSupporter(s.namn)} [${s.impNamn}]`,
      rawNamn: s.namn,
      stridsIndex: Math.round((Number(s.index) || 0) * 100) / 100
    }));
    text += formateraRivalBlock({
      sorteradLista: rivalLista,
      matchFn: i => i.rawNamn.toLowerCase().includes(stjarnSpelare),
      vardeFalt: "stridsIndex",
      enhet: "index",
      rubrik: `🎯 JÄMBÖRDIGA INDEX-RIVALER (±3 RUNT ${stjarnSpelare.toUpperCase()} • ${varldTagg})`,
      varldTagg
    });
  }

  return text + RAPPORT_FOTNOT;
}

