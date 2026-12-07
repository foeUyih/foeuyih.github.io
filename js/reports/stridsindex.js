function skapaEffektivitetsRapport(info) {
  const { sasongLogg, periodData, franDatum, tillDatum, periodDagar, arEnskild, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag, sortLage } = info;
  const arRullande3 = !arEnskild && sortLage === "sekundar";

  const unikaDagar = [...new Set(sasongLogg.filter(l => l.datum <= tillDatum).map(l => l.datum))].sort();
  const treDagar = unikaDagar.slice(-3);
  const aktivData = arRullande3 ? sasongLogg.filter(l => treDagar.includes(l.datum)) : periodData;
  const aktivaPeriodDagar = arRullande3 ? treDagar.length : periodDagar;

  const karta = {};
  aktivData.forEach(rad => {
    const spObj = db.spelare[rad.spelareId];
    const poang = spObj?.poang || 0;
    if (!karta[rad.spelareId]) {
      karta[rad.spelareId] = {
        spelareId: rad.spelareId,
        namn: spObj?.namn || rad.spelareId,
        impId: rad.impId,
        poang,
        totStrider: 0,
        kvoter: [],
        antalDgr: 0
      };
    }
    karta[rad.spelareId].impId = rad.impId;
    karta[rad.spelareId].totStrider += rad.strider;
    karta[rad.spelareId].antalDgr += 1;
    karta[rad.spelareId].kvoter.push(poang <= 0 ? 0 : (rad.strider / poang) * 100000);
  });

  const minDagar = aktivaPeriodDagar >= 4 ? 3 : (aktivaPeriodDagar >= 2 ? 2 : 1);
  const alla = Object.values(karta)
    .filter(sp => sp.totStrider > 0 && sp.poang > 0 && sp.antalDgr >= minDagar)
    .map(sp => {
      const snittStrider = sp.totStrider / sp.antalDgr;
      const medKvot = beraknaMedian(sp.kvoter);
      return {
        ...sp,
        impNamn: db.imperier[sp.impId]?.namn || sp.impId,
        index: medKvot * Math.sqrt(snittStrider) * 0.1
      };
    })
    .sort((a, b) => (b.index - a.index) || (b.totStrider - a.totStrider));

  alla.forEach((sp, i) => { sp.plac = i + 1; });

  const filtrerade = valdaImpIds.length > 0 ? alla.filter(sp => valdaImpIds.includes(sp.impId)) : alla;
  const topp = valdaImpIds.length > 0 ? filtrerade : filtrerade.slice(0, antalTopp);

  const underRubrik = arEnskild
    ? `(Viktat stridsindex • ${tillDatum})`
    : (arRullande3
      ? `(Viktat stridsindex • Rullande 3 dgr: ${treDagar[0]} – ${tillDatum})`
      : `(Viktat stridsindex • ${franDatum} – ${tillDatum})`);

  let text = `══ ⚔️ STRIDSINDEX TOPP ${topp.length} – ${rubrikPeriod} ══\n${underRubrik}\n\n`;
  if (topp.length === 0) {
    text += "Ingen stridsdata uppfyller kraven för valt urval.";
  } else {
    text += topp.map(sp => {
      const visImp = parentesImpIds.includes(sp.impId) ? `(${sp.impNamn})` : sp.impNamn;
      const prefix = arStjarnLag(sp.impNamn, stjarnLag) ? "⭐ " : "";
      return `${prefix}${sp.plac}. ${sp.namn} [${visImp}] • ⚔️ ${formateraDecimal(sp.index)} (${sp.antalDgr} dgr)`;
    }).join("\n\n");
  }

  return text + RAPPORT_FOTNOT;
}
