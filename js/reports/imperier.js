function hamtaKvantumDag(tillDatum) {
  const list = (db.kvantum || []).filter(k => k.datum <= tillDatum);
  if (list.length === 0) return { datum: null, rader: [] };
  const senaste = list.reduce((max, k) => (k.datum > max ? k.datum : max), "");
  return { datum: senaste, rader: list.filter(k => k.datum === senaste) };
}

function skapaImperieRapport(info) {
  const { periodData, franDatum, tillDatum, arEnskild, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag } = info;
  const karta = {};

  periodData.forEach(rad => {
    if (!karta[rad.impId]) {
      karta[rad.impId] = { impId: rad.impId, namn: db.imperier[rad.impId]?.namn || rad.impId, totStrider: 0, totSpelare: new Set(), dagStrider: 0, dagSpelare: new Set() };
    }
    karta[rad.impId].totStrider += rad.strider;
    karta[rad.impId].totSpelare.add(rad.spelareId);
    if (rad.datum === tillDatum) {
      karta[rad.impId].dagStrider += rad.strider;
      karta[rad.impId].dagSpelare.add(rad.spelareId);
    }
  });

  const sorterade = Object.values(karta)
    .sort((a, b) => b.totStrider - a.totStrider)
    .map((imp, idx) => ({ ...imp, plac: idx + 1 }));

  const visade = valdaImpIds.length > 0 ? sorterade.filter(i => valdaImpIds.includes(i.impId)) : sorterade.slice(0, antalTopp);
  const underRubrik = arEnskild ? `(${franDatum} (spelare) • Enskild dag)` : `(${tillDatum} (spelare) • Totalt ${franDatum} – ${tillDatum})`;

  let text = `══ 📊 STRIDSSTATISTIK – ${rubrikPeriod} ══\n${underRubrik}\n\n`;
  text += visade.map(imp => {
    const namn = parentesImpIds.includes(imp.impId) ? `(${imp.namn})` : imp.namn;
    const prefix = (stjarnLag && imp.namn.toLowerCase().includes(stjarnLag)) ? "⭐ " : "";
    return `${prefix}${imp.plac}. ${namn}\n   ↳ ⚔️ ${formateraTal(imp.dagStrider)} (${imp.dagSpelare.size})  •  ⚔️ ${formateraTal(imp.totStrider)} (${imp.totSpelare.size})`;
  }).join("\n\n");

  if (stjarnLag) {
    const egetIdx = sorterade.findIndex(i => i.namn.toLowerCase().includes(stjarnLag));
    if (egetIdx !== -1) {
      const varldTagg = (typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5").toUpperCase();
      const start = Math.max(0, egetIdx - 3);
      const slut = Math.min(sorterade.length, egetIdx + 4);
      const rivaler = sorterade.slice(start, slut);
      const egetLagObj = sorterade[egetIdx];

      text += `\n\n══ 🎯 JÄMBÖRDIGA RIVALER (±3 RUNT ⭐ EGET LAG • ${varldTagg}) ══\n`;
      text += rivaler.map(imp => {
        const arEget = imp.impId === egetLagObj.impId;
        const diff = imp.totStrider - egetLagObj.totStrider;
        const diffTxt = arEget ? "⭐ Ditt lag" : `${diff >= 0 ? "+" : ""}${formateraTal(diff)} strider`;
        return `${arEget ? "⭐" : "  "} ${imp.plac}. ${imp.namn} (${varldTagg}) — ⚔️ ${formateraTal(imp.totStrider)} (${diffTxt})`;
      }).join("\n");
    }
  }

  return text + `\n\n────────────────────\nℹ️ Källa: https://foestats.com (Topp 200 spelare/dag)`;
}

function skapaSpelarRapport(info) {
  const { periodData, franDatum, tillDatum, arEnskild, rubrikPeriod, valdaImpIds, antalTopp, stjarnLag } = info;
  const karta = {};

  periodData.forEach(rad => {
    if (!karta[rad.spelareId]) {
      const spObj = db.spelare[rad.spelareId];
      karta[rad.spelareId] = { spelareId: rad.spelareId, namn: spObj?.namn || rad.spelareId, impId: rad.impId, totStrider: 0, dagStrider: 0, dagar: new Set() };
    }
    karta[rad.spelareId].impId = rad.impId;
    karta[rad.spelareId].totStrider += rad.strider;
    karta[rad.spelareId].dagar.add(rad.datum);
    if (rad.datum === tillDatum) karta[rad.spelareId].dagStrider += rad.strider;
  });

  const sorterade = Object.values(karta)
    .sort((a, b) => b.totStrider - a.totStrider)
    .map((sp, idx) => ({ ...sp, plac: idx + 1, impNamn: db.imperier[sp.impId]?.namn || sp.impId }));

  const filtrerade = valdaImpIds.length > 0 ? sorterade.filter(s => valdaImpIds.includes(s.impId)) : sorterade;
  const topp = filtrerade.slice(0, antalTopp);
  const underRubrik = arEnskild ? `(Strider ${franDatum})` : `(${tillDatum} • Totalt ${franDatum} – ${tillDatum} (dagar i topp 200))`;

  let text = `══ 📊 SPELARSTATISTIK TOPP ${topp.length} – ${rubrikPeriod} ══\n${underRubrik}\n\n`;
  text += topp.map(sp => {
    const prefix = (stjarnLag && sp.impNamn.toLowerCase().includes(stjarnLag)) ? "⭐ " : "";
    return `${prefix}${sp.plac}. ${sp.namn} [${sp.impNamn}] • ⚔️ ${formateraTal(sp.dagStrider)} • ⚔️ ${formateraTal(sp.totStrider)} (${sp.dagar.size} dgr)`;
  }).join("\n\n");

  return text + `\n\n────────────────────\nℹ️ Källa: https://foestats.com (Topp 200 spelare/dag)`;
}
