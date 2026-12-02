function skapaSpelarRapport(info) {
  const { periodData, franDatum, tillDatum, arEnskild, rubrikPeriod, valdaImpIds, antalTopp, stjarnLag } = info;
  const karta = {};

  periodData.forEach(rad => {
    if (!karta[rad.spelareId]) {
      const spObj = db.spelare[rad.spelareId];
      karta[rad.spelareId] = { spelareId: rad.spelareId, namn: spObj?.namn || rad.spelareId, impId: rad.impId, totStrider: 0, dagStrider: 0, dagar: new Set() };
    }
    karta[rad.spelareId].impId = rad.impId;
    karta[rad.spelareId].totStrider += rad.strider;
    karta[rad.spelareId].dagar.add(rad.datum);
    if (rad.datum === tillDatum) karta[rad.spelareId].dagStrider += rad.strider;
  });

  const sorterade = Object.values(karta)
    .sort((a, b) => b.totStrider - a.totStrider)
    .map((sp, idx) => ({ ...sp, plac: idx + 1, impNamn: db.imperier[sp.impId]?.namn || sp.impId }));

  const filtrerade = valdaImpIds.length > 0 ? sorterade.filter(s => valdaImpIds.includes(s.impId)) : sorterade;
  const topp = filtrerade.slice(0, antalTopp);
  const underRubrik = arEnskild ? `(Strider ${franDatum})` : `(${tillDatum} • Totalt ${franDatum} – ${tillDatum})`;

  let text = `══ 📊 SPELARSTATISTIK TOPP ${topp.length} – ${rubrikPeriod} ══\n${underRubrik}\n\n`;
  text += topp.map(sp => {
    const prefix = arStjarnLag(sp.impNamn, stjarnLag) ? "⭐ " : "";
    return `${prefix}${sp.plac}. ${sp.namn} [${sp.impNamn}] • ⚔️ ${formateraTal(sp.dagStrider)} • ⚔️ ${formateraTal(sp.totStrider)} (${sp.dagar.size} dgr)`;
  }).join("\n\n");

  return text + RAPPORT_FOTNOT;
}
