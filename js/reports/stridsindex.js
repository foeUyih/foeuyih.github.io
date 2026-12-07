function skapaEffektivitetsRapport(info) {
  const { periodData, franDatum, tillDatum, arEnskild, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag } = info;

  const spMap = {};
  periodData.forEach(l => {
    if (l.strider <= 0) return;
    if (!spMap[l.spelareId]) {
      const spObj = db.spelare[l.spelareId] || {};
      spMap[l.spelareId] = { strider: 0, poang: spObj.poang || 0, impId: l.impId };
    }
    spMap[l.spelareId].strider += l.strider;
    spMap[l.spelareId].impId = l.impId;
  });

  const allaServer = Object.entries(spMap)
    .map(([id, s]) => ({ id, ...s, kvot: s.poang > 0 ? s.strider / s.poang : 0 }))
    .filter(s => s.poang > 0);

  const medianKvot = beraknaMedian(allaServer.map(s => s.kvot)) || 1;
  allaServer.forEach(s => {
    s.index = Math.round((s.kvot / medianKvot) * Math.sqrt(s.strider));
  });

  const filtrerade = allaServer.filter(s => valdaImpIds.length === 0 || valdaImpIds.includes(s.impId));
  filtrerade.sort((a, b) => b.index - a.index);
  const visade = valdaImpIds.length > 0 ? filtrerade : filtrerade.slice(0, antalTopp);

  const linjer = [
    arEnskild
      ? `⚡ STRIDSINDEX – EFFEKTIVITET (${tillDatum})`
      : `⚡ STRIDSINDEX – EFFEKTIVITET (${rubrikPeriod}: ${franDatum} – ${tillDatum})`,
    ""
  ];

  visade.forEach((s, idx) => {
    const sp = db.spelare[s.id] || { namn: s.id };
    const impNamn = db.imperier[s.impId]?.namn || s.impId;
    const arEget = stjarnLag && impNamn.toLowerCase().includes(stjarnLag);
    const visImp = parentesImpIds.includes(s.impId) ? `(${impNamn})` : impNamn;
    const prefix = arEget ? `⭐ ${idx + 1}.` : `${idx + 1}.`;

    linjer.push(`${prefix} ${sp.namn} [${visImp}]: Index ${formateraTal(s.index)} (${formateraTal(s.strider)} strider)`);
  });

  if (visade.length === 0) linjer.push("Ingen stridsdata för valt urval.");
  linjer.push(RAPPORT_FOTNOT);
  return linjer.join("\n");
}
