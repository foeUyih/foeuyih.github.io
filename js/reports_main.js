function formateraTal(tal) {
  return Math.round(tal).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

function formateraDecimal(tal) {
  return tal.toFixed(1).replace(".", ",");
}

function beraknaMedian(lista) {
  if (lista.length === 0) return 0;
  const sorterad = [...lista].sort((a, b) => a - b);
  const mitt = Math.floor(sorterad.length / 2);
  return sorterad.length % 2 !== 0
    ? sorterad.at(mitt)
    : (sorterad.at(mitt - 1) + sorterad.at(mitt)) / 2;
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

function skapaEffektivitetsRapport(info) {
  const { periodData, franDatum, tillDatum, periodDagar, arEnskild, rubrikPeriod, valdaImpIds, antalTopp, stjarnLag } = info;
  const karta = {};

  periodData.forEach(rad => {
    if (!karta[rad.spelareId]) {
      const spObj = db.spelare[rad.spelareId];
      karta[rad.spelareId] = { spelareId: rad.spelareId, namn: spObj?.namn || rad.spelareId, impId: rad.impId, totStrider: 0, kvoter: [], antalDgr: 0 };
    }
    karta[rad.spelareId].impId = rad.impId;
    karta[rad.spelareId].totStrider += rad.strider;
    karta[rad.spelareId].antalDgr += 1;
    const kvot = rad.points <= 0 ? 0 : (rad.strider / rad.points) * 100000;
    karta[rad.spelareId].kvoter.push(kvot);
  });

  const sorterade = Object.values(karta).map(sp => {
    const med = beraknaMedian(sp.kvoter);
    const index = ((sp.totStrider / periodDagar) / 100) * med;
    return { ...sp, index, impNamn: db.imperier[sp.impId]?.namn || sp.impId };
  }).sort((a, b) => b.index - a.index).map((sp, idx) => ({ ...sp, plac: idx + 1 }));

  const filtrerade = valdaImpIds.length > 0 ? sorterade.filter(s => valdaImpIds.includes(s.impId)) : sorterade;
  const topp = filtrerade.slice(0, antalTopp);
  const underRubrik = arEnskild ? `(Viktat stridsindex • Enskild dag)` : `(Viktat stridsindex • Antal dagar i topp 200 under ${franDatum} – ${tillDatum})`;

  let text = `══ ⚔️ STRIDSINDEX TOPP ${topp.length} – ${rubrikPeriod} ══\n${underRubrik}\n\n`;
  text += topp.map(sp => {
    const prefix = (stjarnLag && sp.impNamn.toLowerCase().includes(stjarnLag)) ? "⭐ " : "";
    return `${prefix}${sp.plac}. ${sp.namn} [${sp.impNamn}] • ⚔️ ${formateraDecimal(sp.index)} (${sp.antalDgr} dgr)`;
  }).join("\n\n");

  return text + `\n\n────────────────────\nℹ️ Källa: https://foestats.com (Topp 200 spelare/dag)`;
}

function skapaHojdpunkterRapport(info) {
  const { sasongLogg, periodData, dagData, tillDatum, periodDagar, rubrikPeriod } = info;

  const impKarta = {};
  periodData.forEach(rad => {
    if (!impKarta[rad.impId]) impKarta[rad.impId] = { namn: db.imperier[rad.impId]?.namn || rad.impId, tot: 0, sp: new Set() };
    impKarta[rad.impId].tot += rad.strider;
    impKarta[rad.impId].sp.add(rad.spelareId);
  });
  const impLista = Object.values(impKarta).map(i => ({
    ...i,
    snitt: i.sp.size >= 5 ? (i.tot / i.sp.size) / periodDagar : 0
  }));

  const sorteraTot = [...impLista].sort((a, b) => b.tot - a.tot);
  const ettaImp = sorteraTot.at(0) || { namn: "-", tot: 0, sp: new Set() };
  const tvaaImp = sorteraTot.at(1) || { namn: "Ingen", tot: 0 };
  const bredastImp = [...impLista].sort((a, b) => b.sp.size - a.sp.size).at(0) || { namn: "-", sp: new Set() };
  const snittImp = [...impLista].sort((a, b) => b.snitt - a.snitt).at(0) || { namn: "-", snitt: 0 };

  const bastDagRad = [...dagData].sort((a, b) => b.strider - a.strider).at(0);
  const bastDagSp = bastDagRad
    ? { namn: db.spelare[bastDagRad.spelareId]?.namn || bastDagRad.spelareId, impNamn: db.imperier[bastDagRad.impId]?.namn || bastDagRad.impId, strider: bastDagRad.strider }
    : { namn: "-", impNamn: "-", strider: 0 };
  const serverTot = dagData.reduce((sum, r) => sum + r.strider, 0);

  const spKarta = {};
  periodData.forEach(rad => {
    if (!spKarta[rad.spelareId]) {
      spKarta[rad.spelareId] = { namn: db.spelare[rad.spelareId]?.namn || rad.spelareId, impId: rad.impId, tot: 0, dgr: 0, kvoter: [] };
    }
    spKarta[rad.spelareId].impId = rad.impId;
    spKarta[rad.spelareId].tot += rad.strider;
    spKarta[rad.spelareId].dgr += 1;
    spKarta[rad.spelareId].kvoter.push(rad.points <= 0 ? 0 : (rad.strider / rad.points) * 100000);
  });
  const spLista = Object.values(spKarta).map(s => ({
    ...s,
    impNamn: db.imperier[s.impId]?.namn || s.impId,
    index: ((s.tot / periodDagar) / 100) * beraknaMedian(s.kvoter)
  }));
  const bastPerSp = [...spLista].sort((a, b) => b.tot - a.tot).at(0) || { namn: "-", impNamn: "-", tot: 0, dgr: 0 };
  const bastEffSp = [...spLista].sort((a, b) => b.index - a.index).at(0) || { namn: "-", impNamn: "-", index: 0, dgr: 0 };

  // Hitta föregående datum i säsongen
  const unikaDatum = [...new Set(sasongLogg.map(r => r.datum))].sort();
  const nuIndex = unikaDatum.indexOf(tillDatum);
  const forraDatum = nuIndex > 0 ? unikaDatum.at(nuIndex - 1) : null;
  let klattrareText = "Ingen föregående dag att jämföra med";

  if (forraDatum) {
    const forraData = sasongLogg.filter(r => r.datum === forraDatum);
    const klattrare = dagData.map(r => {
      const igar = forraData.find(f => f.spelareId === r.spelareId)?.strider || 0;
      return {
        namn: db.spelare[r.spelareId]?.namn || r.spelareId,
        impNamn: db.imperier[r.impId]?.namn || r.impId,
        diff: r.strider - igar,
        idag: r.strider
      };
    }).sort((a, b) => b.diff - a.diff).at(0);
    if (klattrare) {
      klattrareText = `${klattrare.namn} [${klattrare.impNamn}] – +${formateraTal(klattrare.diff)} strider (tot. ${formateraTal(klattrare.idag)})`;
    }
  }

  return `══ 🏆 HÖJDPUNKTER – ${rubrikPeriod} ══\n\n` +
    `🔥 Mest aktiva imperium (${rubrikPeriod}):\n   ↳ ${ettaImp.namn} – ${formateraTal(ettaImp.tot)} strider (${ettaImp.sp.size} unika spelare)\n\n` +
    `⚖️ Toppstriden (1:an vs 2:an):\n   ↳ ${ettaImp.namn} leder före ${tvaaImp.namn} med ${formateraTal(ettaImp.tot - tvaaImp.tot)} strider\n\n` +
    `👥 Bredaste trupp (${rubrikPeriod}):\n   ↳ ${bredastImp.namn} – ${bredastImp.sp.size} unika spelare i topp 200\n\n` +
    `🎯 Bäst snitt/dag per spelare (min. 5 st):\n   ↳ ${snittImp.namn} – ${formateraTal(snittImp.snitt)} strider/dag\n\n` +
    `⚔️ Bästa enskilda dagsprestation (${tillDatum}):\n   ↳ ${bastDagSp.namn} [${bastDagSp.impNamn}] – ${formateraTal(bastDagSp.strider)} strider\n\n` +
    `📈 Dagens klättrare (${forraDatum || "?"} → ${tillDatum}):\n   ↳ ${klattrareText}\n\n` +
    `🏅 Flest strider totalt (${rubrikPeriod}):\n   ↳ ${bastPerSp.namn} [${bastPerSp.impNamn}] – ${formateraTal(bastPerSp.tot)} strider (${bastPerSp.dgr}/${periodDagar} dgr)\n\n` +
    `⚡ Mest effektiva spelare (${rubrikPeriod}):\n   ↳ ${bastEffSp.namn} [${bastEffSp.impNamn}] – index ${formateraDecimal(bastEffSp.index)} (${bastEffSp.dgr}/${periodDagar} dgr)\n\n` +
    `🌡️ Totalt i topp 200 (${tillDatum}): ${formateraTal(serverTot)} strider (snitt ${formateraTal(serverTot / 200)}/spelare)\n────────────────────\nℹ️ Källa: https://foestats.com (Topp 200 spelare/dag)`;
}



















    
