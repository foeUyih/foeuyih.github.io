function skapaEffektivitetsRapport(info) {
  const { periodData, franDatum, tillDatum, periodDagar, arEnskild, rubrikPeriod, valdaImpIds, antalTopp, stjarnLag } = info;
  const karta = {};

  periodData.forEach(rad => {
    if (!karta[rad.spelareId]) {
      const spObj = db.spelare[rad.spelareId];
      karta[rad.spelareId] = {
        spelareId: rad.spelareId,
        namn: spObj?.namn || rad.spelareId,
        impId: rad.impId,
        totStrider: 0,
        kvoter: [],
        antalDgr: 0
      };
    }
    karta[rad.spelareId].impId = rad.impId;
    karta[rad.spelareId].totStrider += rad.strider;
    karta[rad.spelareId].antalDgr += 1;
    karta[rad.spelareId].kvoter.push(rad.points <= 0 ? 0 : (rad.strider / rad.points) * 100000);
  });

  const minDagar = periodDagar >= 4 ? 3 : (periodDagar >= 2 ? 2 : 1);
  const alla = Object.values(karta)
    .filter(sp => sp.totStrider > 0 && sp.antalDgr >= minDagar)
    .map(sp => ({
      ...sp,
      impNamn: db.imperier[sp.impId]?.namn || sp.impId,
      index: beraknaMedian(sp.kvoter)
    }))
    .sort((a, b) => (b.index - a.index) || (b.totStrider - a.totStrider));

  alla.forEach((sp, i) => { sp.plac = i + 1; });

  const filtrerade = valdaImpIds.length > 0
    ? alla.filter(sp => valdaImpIds.includes(sp.impId))
    : alla;
  const topp = valdaImpIds.length > 0 ? filtrerade : filtrerade.slice(0, antalTopp);

  const underRubrik = arEnskild
    ? `Datum: ${tillDatum}`
    : `${franDatum} – ${tillDatum} (minst ${minDagar} aktiva dgr)`;

  let text = `══ ⚔️ STRIDSINDEX TOPP ${topp.length} – ${rubrikPeriod} ══\n${underRubrik}\n\n`;
  if (topp.length === 0) {
    text += "Ingen stridsdata uppfyller kraven för valt urval.";
  } else {
    text += topp.map(sp => {
      const prefix = arStjarnLag(sp.impNamn, stjarnLag) ? "⭐ " : "";
      return `${prefix}${sp.plac}. ${sp.namn} [${sp.impNamn}] • ⚔️ ${formateraDecimal(sp.index)} (${sp.antalDgr} dgr)`;
    }).join("\n\n");
  }

  return text + RAPPORT_FOTNOT;
}
