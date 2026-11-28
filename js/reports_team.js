function skapaLagEffektivitetRapport(info) {
  const { periodData, periodDagar, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag } = info;
  const karta = {};
  let serverTotStrider = 0;

  periodData.forEach(rad => {
    serverTotStrider += rad.strider;
    if (!karta[rad.impId]) {
      karta[rad.impId] = {
        impId: rad.impId,
        namn: db.imperier[rad.impId]?.namn || rad.impId,
        totStrider: 0,
        aktivaSpelare: new Set(),
        spelarDagar: 0
      };
    }
    karta[rad.impId].totStrider += rad.strider;
    karta[rad.impId].aktivaSpelare.add(rad.spelareId);
    karta[rad.impId].spelarDagar += 1;
  });

  // Beräkna snitt per aktiv spelare & dag samt andel av serverns totala strider
  const lista = Object.values(karta)
    .filter(imp => imp.aktivaSpelare.size >= 3 || valdaImpIds.includes(imp.impId))
    .map(imp => {
      const snittPerSpelareDag = (imp.totStrider / imp.aktivaSpelare.size) / periodDagar;
      const serverAndelPct = serverTotStrider > 0 ? (imp.totStrider / serverTotStrider) * 100 : 0;
      return {
        ...imp,
        snittPerSpelareDag,
        serverAndelPct
      };
    })
    .sort((a, b) => b.snittPerSpelareDag - a.snittPerSpelareDag)
    .map((imp, idx) => ({ ...imp, plac: idx + 1 }));

  const visade = valdaImpIds.length > 0
    ? lista.filter(i => valdaImpIds.includes(i.impId))
    : lista.slice(0, antalTopp);

  let text = `══ ⚖️ LAG-EFFEKTIVITET – ${rubrikPeriod} ══\n(Snitt strider/dag per aktiv spelare • Serverandel i %)\n\n`;

  text += visade.map(imp => {
    const namn = parentesImpIds.includes(imp.impId) ? `(${imp.namn})` : imp.namn;
    const prefix = (stjarnLag && imp.namn.toLowerCase().includes(stjarnLag)) ? "⭐ " : "";
    return `${prefix}${imp.plac}. ${namn}\n   ↳ 🎯 ${formateraTal(imp.snittPerSpelareDag)} /spelare/dag (${imp.aktivaSpelare.size} st)  •  📊 ${formateraDecimal(imp.serverAndelPct)}% av servern`;
  }).join("\n\n");

  return text + `\n\n────────────────────\nℹ️ Minst 3 aktiva spelare i topp 200 • Källa: foestats.com`;
}
