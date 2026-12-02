function skapaLagEffektivitetRapport(info) {
  const { periodData, periodDagar, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag } = info;
  const karta = {};
  let serverTotStrider = 0;

  periodData.forEach(rad => {
    serverTotStrider += rad.strider;
    if (!karta[rad.impId]) {
      karta[rad.impId] = { impId: rad.impId, namn: db.imperier[rad.impId]?.namn || rad.impId, totStrider: 0, aktivaSpelare: new Set() };
    }
    karta[rad.impId].totStrider += rad.strider;
    karta[rad.impId].aktivaSpelare.add(rad.spelareId);
  });

  const lista = Object.values(karta)
    .filter(imp => imp.aktivaSpelare.size >= 3 || valdaImpIds.includes(imp.impId))
    .map(imp => ({
      ...imp,
      snittPerSpelareDag: (imp.totStrider / imp.aktivaSpelare.size) / periodDagar,
      serverAndelPct: serverTotStrider > 0 ? (imp.totStrider / serverTotStrider) * 100 : 0
    }))
    .sort((a, b) => b.snittPerSpelareDag - a.snittPerSpelareDag)
    .map((imp, idx) => ({ ...imp, plac: idx + 1 }));

  const visade = valdaImpIds.length > 0 ? lista.filter(i => valdaImpIds.includes(i.impId)) : lista.slice(0, antalTopp);

  let text = `══ ⚖️ LAG-EFFEKTIVITET – ${rubrikPeriod} ══\n(Snitt strider/dag per aktiv spelare • Serverandel i % • Minst 3 aktiva)\n\n`;
  text += visade.map(imp => {
    const namn = parentesImpIds.includes(imp.impId) ? `(${imp.namn})` : imp.namn;
    const prefix = arStjarnLag(imp.namn, stjarnLag) ? "⭐ " : "";
    return `${prefix}${imp.plac}. ${namn}\n   ↳ 🎯 ${formateraTal(imp.snittPerSpelareDag)} /spelare/dag (${imp.aktivaSpelare.size} st)  •  📊 ${formateraDecimal(imp.serverAndelPct)}% av servern`;
  }).join("\n\n");

  return text + RAPPORT_FOTNOT;
}
