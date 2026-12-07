function skapaLagEffektivitetRapport(info) {
  const { periodData, dagData, franDatum, tillDatum, periodDagar, arEnskild, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag, sortLage } = info;
  const sorteraPaDag = !arEnskild && sortLage === "sekundar";

  const serverTot = periodData.reduce((s, l) => s + l.strider, 0);
  const serverDag = dagData.reduce((s, l) => s + l.strider, 0);

  const perTot = {}, perSp = {};
  periodData.forEach(l => {
    perTot[l.impId] = (perTot[l.impId] || 0) + l.strider;
    if (l.strider > 0) {
      if (!perSp[l.impId]) perSp[l.impId] = new Set();
      perSp[l.impId].add(l.spelareId);
    }
  });

  const dagTot = {}, dagSp = {};
  dagData.forEach(l => {
    dagTot[l.impId] = (dagTot[l.impId] || 0) + l.strider;
    if (l.strider > 0) {
      if (!dagSp[l.impId]) dagSp[l.impId] = new Set();
      dagSp[l.impId].add(l.spelareId);
    }
  });

  let impIds = valdaImpIds.length > 0 ? valdaImpIds : Object.keys(perTot);
  const stats = impIds.map(id => {
    const tot = perTot[id] || 0;
    const aktiva = perSp[id] ? perSp[id].size : 0;
    const snitt = aktiva > 0 ? (tot / aktiva / periodDagar) : 0;
    const dTot = dagTot[id] || 0;
    const dAkt = dagSp[id] ? dagSp[id].size : 0;
    const dSnitt = dAkt > 0 ? (dTot / dAkt) : 0;
    const andel = sorteraPaDag
      ? (serverDag > 0 ? (dTot / serverDag) * 100 : 0)
      : (serverTot > 0 ? (tot / serverTot) * 100 : 0);
    return { id, tot, aktiva, snitt, dTot, dAkt, dSnitt, andel };
  });

  stats.sort((a, b) => sorteraPaDag ? b.dSnitt - a.dSnitt : b.snitt - a.snitt);
  const visade = valdaImpIds.length > 0 ? stats : stats.slice(0, antalTopp);

  const linjer = [
    arEnskild
      ? `📊 LAG-SNITT & SERVERANDEL (${tillDatum})`
      : `📊 LAG-SNITT & SERVERANDEL (${rubrikPeriod}: ${franDatum} – ${tillDatum}${sorteraPaDag ? ` • Dagssnitt ${tillDatum}` : ""})`,
    ""
  ];

  visade.forEach((s, idx) => {
    const namn = db.imperier[s.id]?.namn || s.id;
    const arEget = stjarnLag && namn.toLowerCase().includes(stjarnLag);
    const visNamn = parentesImpIds.includes(s.id) ? `(${namn})` : namn;
    const prefix = arEget ? `⭐ ${idx + 1}.` : `${idx + 1}.`;
    const snittStr = sorteraPaDag ? Math.round(s.dSnitt) : Math.round(s.snitt);
    const aktStr = sorteraPaDag ? s.dAkt : s.aktiva;
    const andelStr = s.andel.toFixed(1).replace(".", ",");

    linjer.push(`${prefix} ${visNamn}: ${formateraTal(snittStr)}/krigare/dag (${aktStr} aktiva • ${andelStr}% av servern)`);
  });

  if (visade.length === 0) linjer.push("Ingen stridsdata för valt urval.");
  linjer.push(RAPPORT_FOTNOT);
  return linjer.join("\n");
}
