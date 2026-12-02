function skapaImperieRapport(info) {
  const { periodData, franDatum, tillDatum, arEnskild, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag } = info;
  const karta = {};

  periodData.forEach(rad => {
    if (!karta[rad.impId]) {
      karta[rad.impId] = { impId: rad.impId, namn: db.imperier[rad.impId]?.namn || rad.impId, totStrider: 0, totSpelare: new Set(), dagStrider: 0, dagSpelare: new Set() };
    }
    karta[rad.impId].totStrider += rad.strider;
    karta[rad.impId].totSpelare.add(rad.spelareId);
    if (rad.datum === tillDatum) {
      karta[rad.impId].dagStrider += rad.strider;
      karta[rad.impId].dagSpelare.add(rad.spelareId);
    }
  });

  const sorterade = Object.values(karta)
    .sort((a, b) => b.totStrider - a.totStrider)
    .map((imp, idx) => ({ ...imp, plac: idx + 1 }));

  const visade = valdaImpIds.length > 0 ? sorterade.filter(i => valdaImpIds.includes(i.impId)) : sorterade.slice(0, antalTopp);
  const underRubrik = arEnskild ? `(${franDatum} (spelare) • Enskild dag)` : `(${tillDatum} (spelare) • Totalt ${franDatum} – ${tillDatum})`;

  let text = `══ 📊 STRIDSSTATISTIK – ${rubrikPeriod} ══\n${underRubrik}\n\n`;
  text += visade.map(imp => {
    const namn = parentesImpIds.includes(imp.impId) ? `(${imp.namn})` : imp.namn;
    const prefix = arStjarnLag(imp.namn, stjarnLag) ? "⭐ " : "";
    return `${prefix}${imp.plac}. ${namn}\n   ↳ ⚔️ ${formateraTal(imp.dagStrider)} (${imp.dagSpelare.size})  •  ⚔️ ${formateraTal(imp.totStrider)} (${imp.totSpelare.size})`;
  }).join("\n\n");

  return text + RAPPORT_FOTNOT;
}
