function skapaEffektivitetsRapport(info) {
  const { periodData, dagData, franDatum, tillDatum, arEnskild, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag, sortLage } = info;
  const sorteraPaDag = !arEnskild && sortLage === "sekundar";
  const aktivData = sorteraPaDag ? dagData : periodData;

  const karta = {};
  aktivData.forEach(rad => {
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

  const lista = Object.values(karta)
    .filter(sp => sp.totStrider > 0 && (valdaImpIds.length === 0 || valdaImpIds.includes(sp.impId)))
    .map(sp => ({
      ...sp,
      index: beraknaMedian(sp.kvoter)
    }));

  lista.sort((a, b) => (b.index - a.index) || (b.totStrider - a.totStrider));
  const topp = valdaImpIds.length > 0 ? lista : lista.slice(0, antalTopp);

  const rubrikTag = sorteraPaDag ? ` • Dagsindex ${tillDatum}` : "";
  const underRubrik = arEnskild
    ? `Datum: ${tillDatum}`
    : `${franDatum} – ${tillDatum}${rubrikTag}`;

  let text = `══ ⚔️ STRIDSINDEX TOPP ${topp.length} – ${rubrikPeriod} ══\n${underRubrik}\n\n`;

  if (topp.length === 0) {
    text += "Ingen stridsdata för valt urval.";
  } else {
    text += topp.map((sp, idx) => {
      const impNamn = db.imperier[sp.impId]?.namn || sp.impId;
      const arEget = stjarnLag && impNamn.toLowerCase().includes(stjarnLag);
      const visImp = parentesImpIds.includes(sp.impId) ? `(${impNamn})` : impNamn;
      const prefix = arEget ? "⭐ " : "";
      return `${prefix}${idx + 1}. ${sp.namn} [${visImp}] • ⚔️ ${formateraDecimal(sp.index)} (${sp.antalDgr} dgr)`;
    }).join("\n\n");
  }

  return text + RAPPORT_FOTNOT;
}
