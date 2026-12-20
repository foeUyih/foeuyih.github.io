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
  const { sasongLogg, periodData, dagData, tillDatum, periodDagar, rubrikPeriod, stjarnLag } = info;
  const tagga = (str) => (stjarnLag && str && str.toLowerCase().includes(stjarnLag)) ? `⭐ ${str}` : str;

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

  // Hitta föregående datum i säsongen för Dagens raket
  const unikaDatum = [...new Set(sasongLogg.map(r => r.datum))].sort();
  const nuIndex = unikaDatum.indexOf(tillDatum);
  const forraDatum = nuIndex > 0 ? unikaDatum.at(nuIndex - 1) : null;
  let klattrareText = "Ingen föregående dag att jämföra med.";

  if (forraDatum) {
    const forraKarta = {};
    sasongLogg.filter(r => r.datum === forraDatum).forEach(r => {
      forraKarta[r.spelareId] = r.strider;
    });

    const raketer = dagData
      .filter(r => forraKarta[r.spelareId] !== undefined)
      .map(r => ({
        namn: db.spelare[r.spelareId]?.namn || r.spelareId,
        impNamn: db.imperier[r.impId]?.namn || r.impId,
        diff: r.strider - forraKarta[r.spelareId],
        idag: r.strider,
        igar: forraKarta[r.spelareId]
      }))
      .filter(x => x.diff > 0)
      .sort((a, b) => b.diff - a.diff);

    if (raketer.length > 0) {
      const r1 = raketer.at(0);
      klattrareText = tagga(`${r1.namn} [${r1.impNamn}]: +${formateraTal(r1.diff)} strider (${formateraTal(r1.igar)} → ${formateraTal(r1.idag)})`);
    } else {
      klattrareText = `Ingen spelare ökade sina strider jämfört med ${forraDatum}.`;
    }
  }

  return `══ ✨ HÖJDPUNKTER (${rubrikPeriod}) ══\n\n` +
    `🏆 Periodens dominant:\n   ↳ ${tagga(`${ettaImp.namn} – ${formateraTal(ettaImp.tot)} strider (+${formateraTal(ettaImp.tot - tvaaImp.tot)} före ${tvaaImp.namn})`)}\n\n` +
    `👥 Bredaste laguppställningen:\n   ↳ ${tagga(`${bredastImp.namn} – ${bredastImp.sp.size} aktiva krigare`)}\n\n` +
    `🎯 Högsta lagsnitt (minst 5 krigare):\n   ↳ ${tagga(`${snittImp.namn} – ${formateraTal(snittImp.snitt)} strider/spelare/dag`)}\n\n` +
    `👑 Periodens stridskung:\n   ↳ ${tagga(`${bastPerSp.namn} [${bastPerSp.impNamn}] – ${formateraTal(bastPerSp.tot)} strider (${bastPerSp.dgr} dgr)`)}\n\n` +
    `⚡ Högsta stridsindex:\n   ↳ ${tagga(`${bastEffSp.namn} [${bastEffSp.impNamn}] – ${formateraDecimal(bastEffSp.index)} (${bastEffSp.dgr} dgr)`)}\n\n` +
    `💥 Vassaste dagstopp (${tillDatum}):\n   ↳ ${tagga(`${bastDagSp.namn} [${bastDagSp.impNamn}] – ${formateraTal(bastDagSp.strider)} strider`)}\n\n` +
    `🚀 Dagens raket (${tillDatum} vs ${forraDatum || "-"}):\n   ↳ ${klattrareText}\n\n` +
    `🌐 Serverns totala strider (${tillDatum}):\n   ↳ ${formateraTal(serverTot)} strider (${dagData.length} aktiva krigare)\n` +
    `────────────────────\nℹ️ Källa: https://foestats.com`;
}
