function skapaEffektivitetsRapport(info) {
  const { sasongLogg, periodData, franDatum, tillDatum, periodDagar, arEnskild, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag, sortLage } = info;
  const arRullande3 = !arEnskild && sortLage === "sekundar";

  const unikaDagar = [...new Set(sasongLogg.filter(l => l.datum <= tillDatum).map(l => l.datum))].sort();
  const treDagar = unikaDagar.slice(-3);
  const aktivData = arRullande3 ? sasongLogg.filter(l => treDagar.includes(l.datum)) : periodData;
  const aktivaDagar = arRullande3 ? Math.max(1, treDagar.length) : periodDagar;

  const karta = {};
  aktivData.forEach(rad => {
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
    const index = ((sp.totStrider / aktivaDagar) / 100) * med;
    return { ...sp, index, impNamn: db.imperier[sp.impId]?.namn || sp.impId };
  }).sort((a, b) => b.index - a.index).map((sp, idx) => ({ ...sp, plac: idx + 1 }));

  const filtrerade = valdaImpIds.length > 0 ? sorterade.filter(s => valdaImpIds.includes(s.impId)) : sorterade;
  const topp = filtrerade.slice(0, antalTopp);
  const underRubrik = arEnskild
    ? `(Viktat stridsindex • Enskild dag)`
    : (arRullande3
      ? `(Viktat stridsindex • Rullande 3 dgr: ${treDagar} – ${tillDatum})`
      : `(Viktat stridsindex • ${franDatum} – ${tillDatum})`);

  let text = `══ ⚔️ STRIDSINDEX TOPP ${topp.length} – ${rubrikPeriod} ══\n${underRubrik}\n\n`;
  text += topp.map(sp => {
    const visImp = parentesImpIds && parentesImpIds.includes(sp.impId) ? `(${sp.impNamn})` : sp.impNamn;
    const prefix = arStjarnLag(sp.impNamn, stjarnLag) ? "⭐ " : "";
    return `${prefix}${sp.plac}. ${sp.namn} [${visImp}] • ⚔️ ${formateraDecimal(sp.index)} (${sp.antalDgr} dgr)`;
  }).join("\n\n");

  return text + RAPPORT_FOTNOT;
}
