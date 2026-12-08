function hamtaKvantumDag(tillDatum) {
  const list = (db.kvantum || []).filter(k => k.datum <= tillDatum);
  if (list.length === 0) return { datum: null, rader: [] };
  const senaste = list.reduce((max, k) => (k.datum > max ? k.datum : max), "");
  return { datum: senaste, rader: list.filter(k => k.datum === senaste) };
}

function skapaImperieRapport(info) {
  const { periodData, dagData, franDatum, tillDatum, arEnskild, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag, sortLage } = info;

  if (sortLage === "kvantum") {
    const { datum, rader } = hamtaKvantumDag(tillDatum);
    let lista = valdaImpIds.length > 0
      ? rader.filter(r => valdaImpIds.includes(r.impId))
      : [...rader];
    lista.sort((a, b) => (b.qiPoints - a.qiPoints) || (a.ranking - b.ranking));
    if (valdaImpIds.length === 0) lista = lista.slice(0, antalTopp);

    const linjer = [
      `🌀 IMPERIER – KVANTUM (${datum || tillDatum})`,
      "(10 QI = 1 strid • omgångens ställning)",
      ""
    ];

    lista.forEach((r, idx) => {
      const namn = db.imperier[r.impId]?.namn || r.impNamn || r.impId;
      const arEget = stjarnLag && namn.toLowerCase().includes(stjarnLag);
      const visNamn = parentesImpIds.includes(r.impId) ? `(${namn})` : namn;
      const prefix = arEget ? `⭐ ${idx + 1}.` : `${idx + 1}.`;
      const delta = r.deltaStrider >= 0 ? `+${formateraTal(r.deltaStrider)}` : formateraTal(r.deltaStrider);

      linjer.push(`${prefix} ${visNamn}: ${formateraTal(r.qiStrider)} str (${delta} • ${r.rewardTier} • 🏆 ${r.championships})`);
    });

    if (lista.length === 0) linjer.push("Ingen Kvantumdata sparad t.o.m. valt datum.");
    linjer.push(RAPPORT_FOTNOT);
    return linjer.join("\n");
  }

  const sorteraPaDag = !arEnskild && sortLage === "sekundar";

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
  impIds.sort((a, b) => sorteraPaDag
    ? ((dagTot[b] || 0) - (dagTot[a] || 0)) || ((perTot[b] || 0) - (perTot[a] || 0))
    : ((perTot[b] || 0) - (perTot[a] || 0)) || ((dagTot[b] || 0) - (dagTot[a] || 0))
  );
  if (valdaImpIds.length === 0) impIds = impIds.slice(0, antalTopp);

  const rubrikTag = sorteraPaDag ? ` • Dagsbäst ${tillDatum}` : "";
  const linjer = [
    arEnskild
      ? `🏆 IMPERIER – STRIDER (${tillDatum})`
      : `🏆 IMPERIER – STRIDER (${rubrikPeriod}: ${franDatum} – ${tillDatum}${rubrikTag})`,
    ""
  ];

  impIds.forEach((id, idx) => {
    const namn = db.imperier[id]?.namn || id;
    const arEget = stjarnLag && namn.toLowerCase().includes(stjarnLag);
    const visNamn = parentesImpIds.includes(id) ? `(${namn})` : namn;
    const prefix = arEget ? `⭐ ${idx + 1}.` : `${idx + 1}.`;

    const dStr = formateraTal(dagTot[id] || 0);
    const dAnt = dagSp[id] ? dagSp[id].size : 0;
    const pStr = formateraTal(perTot[id] || 0);
    const pAnt = perSp[id] ? perSp[id].size : 0;

    if (arEnskild) {
      linjer.push(`${prefix} ${visNamn}: ${dStr} (${dAnt} st)`);
    } else if (sorteraPaDag) {
      linjer.push(`${prefix} ${visNamn}: ${dStr} (${dAnt} st) idag | Tot: ${pStr} (${pAnt} st)`);
    } else {
      linjer.push(`${prefix} ${visNamn}: ${dStr} (${dAnt} st) | Tot: ${pStr} (${pAnt} st)`);
    }
  });

  if (impIds.length === 0) linjer.push("Ingen stridsdata för valt urval.");
  linjer.push(RAPPORT_FOTNOT);
  return linjer.join("\n");
}
