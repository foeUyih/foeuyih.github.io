function skapaEffektivitetsRapport(info) {
  const { periodData, franDatum, tillDatum, periodDagar, arEnskild, rubrikPeriod, valdaImpIds, antalTopp, stjarnLag } = info;
  const karta = {};

  periodData.forEach(rad => {
    if (!karta[rad.spelareId]) {
      const spObj = db.spelare[rad.spelareId];
      karta[rad.spelareId] = { spelareId: rad.spelareId, namn: spObj?.namn || rad.spelareId, impId: rad.impId, totStrider: 0, kvoter: [], antalDgr: 0 };
    }
    karta[rad.spelareId].impId = rad.impId;
    karta[rad.spelareId].totStrider += rad.strider;
    karta[rad.spelareId].antalDgr += 1;
    karta[rad.spelareId].kvoter.push(rad.points <= 0 ? 0 : (rad.strider / rad.points) * 100000);
  });

  const sorterade = Object.values(karta).map(sp => {
    const med = beraknaMedian(sp.kvoter);
    const index = ((sp.totStrider / periodDagar) / 100) * med;
    return { ...sp, index, impNamn: db.imperier[sp.impId]?.namn || sp.impId };
  }).sort((a, b) => b.index - a.index).map((sp, idx) => ({ ...sp, plac: idx + 1 }));

  const filtrerade = valdaImpIds.length > 0 ? sorterade.filter(s => valdaImpIds.includes(s.impId)) : sorterade;
  const topp = filtrerade.slice(0, antalTopp);
  const underRubrik = arEnskild ? `(Viktat stridsindex • Enskild dag)` : `(Viktat stridsindex • ${franDatum} – ${tillDatum})`;

  let text = `══ ⚔️ STRIDSINDEX TOPP ${topp.length} – ${rubrikPeriod} ══\n${underRubrik}\n\n`;
  text += topp.map(sp => {
    const prefix = arStjarnLag(sp.impNamn, stjarnLag) ? "⭐ " : "";
    return `${prefix}${sp.plac}. ${sp.namn} [${sp.impNamn}] • ⚔️ ${formateraDecimal(sp.index)} (${sp.antalDgr} dgr)`;
  }).join("\n\n");

  return text + RAPPORT_FOTNOT;
}
