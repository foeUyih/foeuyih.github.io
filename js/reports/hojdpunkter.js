function skapaHojdpunkterRapport(info) {
  const { sasongLogg, periodData, dagData, tillDatum, periodDagar, rubrikPeriod, stjarnLag } = info;
  const tagga = (str) => arStjarnLag(str, stjarnLag) ? `⭐ ${str}` : str;

  const impKarta = {};
  periodData.forEach(rad => {
    if (!impKarta[rad.impId]) impKarta[rad.impId] = { namn: db.imperier[rad.impId]?.namn || rad.impId, tot: 0, sp: new Set() };
    impKarta[rad.impId].tot += rad.strider;
    impKarta[rad.impId].sp.add(rad.spelareId);
  });
  const impLista = Object.values(impKarta).map(i => ({ ...i, snitt: i.sp.size >= 5 ? (i.tot / i.sp.size) / periodDagar : 0 }));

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

  const unikaDatum = [...new Set(sasongLogg.map(r => r.datum))].sort();
  const nuIndex = unikaDatum.indexOf(tillDatum);
  const forraDatum = nuIndex > 0 ? unikaDatum.at(nuIndex - 1) : null;
  let klattrareText = "Ingen föregående dag att jämföra med.";

  if (forraDatum) {
    const forraKarta = {};
    sasongLogg.filter(r => r.datum === forraDatum).forEach(r => { forraKarta[r.spelareId] = r.strider; });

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

  const kv = typeof hamtaKvantumDag === "function" ? hamtaKvantumDag(tillDatum) : { datum: null, rader: [] };
  let kvBlock = "";
  if (kv.datum && kv.rader.length > 0) {
    const namnAv = r => db.imperier[r.impId]?.namn || r.impNamn || r.impId;
    const varldTagg = (typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5").toUpperCase();
    const qiSorterad = [...kv.rader]
      .sort((a, b) => (Number(b.qiPoints) || 0) - (Number(a.qiPoints) || 0))
      .map((r, idx) => ({ ...r, plac: idx + 1, lagNamn: namnAv(r) }));

    const allaQiDagar = [...new Set((db.kvantum || []).filter(k => k.datum < kv.datum).map(k => k.datum))].sort();
    const forraQiDatum = allaQiDagar.at(-1);
    const forraPlacKarta = {};
    if (forraQiDatum) {
      (db.kvantum || [])
        .filter(k => k.datum === forraQiDatum)
        .sort((a, b) => (Number(b.qiPoints) || 0) - (Number(a.qiPoints) || 0))
        .forEach((r, idx) => { forraPlacKarta[r.impId] = idx + 1; });
    }

    const rankPil = (impId, nuPlac) => {
      const gammal = forraPlacKarta[impId];
      if (!gammal) return "🆕";
      if (nuPlac < gammal) return `▲${gammal - nuPlac}`;
      if (nuPlac > gammal) return `▼${nuPlac - gammal}`;
      return "➖";
    };

    const kvDom = qiSorterad[0];
    const kvRaket = [...qiSorterad].sort((a, b) => (Number(b.deltaStrider) || 0) - (Number(a.deltaStrider) || 0))[0];
    const delta = (Number(kvRaket.deltaStrider) || 0) >= 0 ? `+${formateraTal(kvRaket.deltaStrider)}` : formateraTal(kvRaket.deltaStrider);

    kvBlock =
      `\n\n🌀 Kvantum-dominant (${kv.datum}):\n   ↳ ${tagga(`${kvDom.lagNamn} – ${formateraTal(kvDom.qiStrider)} str (${formateraTal(kvDom.qiPoints)} p)`)}` +
      `\n\n🌀 Dagens Kvantum-raket (${kv.datum}):\n   ↳ ${tagga(`${kvRaket.lagNamn} – ${delta} str`)}`;

    if (stjarnLag) {
      const egetIdx = qiSorterad.findIndex(r => r.lagNamn.toLowerCase().includes(stjarnLag));
      if (egetIdx !== -1) {
        const start = Math.max(0, egetIdx - 3);
        const slut = Math.min(qiSorterad.length, egetIdx + 4);
        const rivaler = qiSorterad.slice(start, slut);
        const egetObj = qiSorterad[egetIdx];

        kvBlock += `\n════════════════════════════\n\n══ 🎯 JÄMBÖRDIGA QI-RIVALER (±3 RUNT ⭐ EGET LAG • ${varldTagg}) ══\n`;
        kvBlock += rivaler.map(r => {
          const arEget = r.impId === egetObj.impId;
          const diffP = (Number(r.qiPoints) || 0) - (Number(egetObj.qiPoints) || 0);
          const diffTxt = arEget ? "⭐ Ditt lag" : `${diffP >= 0 ? "+" : ""}${formateraTal(diffP)} p`;
          return `${arEget ? "⭐" : "  "} ${r.plac}. (${rankPil(r.impId, r.plac)}) ${r.lagNamn} (${varldTagg}) — 🌀 ${formateraTal(r.qiStrider)} str • ${formateraTal(r.qiPoints)} p (${diffTxt})`;
        }).join("\n");
      }
    }

    const topp5Qi = qiSorterad.slice(0, 5).map(r =>
      `${r.plac}. (${rankPil(r.impId, r.plac)}) ${r.lagNamn}: ${formateraTal(r.qiStrider)} str (${formateraTal(r.qiPoints)} p)`
    ).join("\n");
    kvBlock += `\n\n📋 QI Topp 5 (${kv.datum}):\n${topp5Qi}`;
  }

  return `══ ✨ HÖJDPUNKTER (${rubrikPeriod}) ══\n\n` +
    `🏆 Periodens dominant:\n   ↳ ${tagga(`${ettaImp.namn} – ${formateraTal(ettaImp.tot)} strider (+${formateraTal(ettaImp.tot - tvaaImp.tot)} före ${tvaaImp.namn})`)}\n\n` +
    `👥 Bredaste laguppställningen:\n   ↳ ${tagga(`${bredastImp.namn} – ${bredastImp.sp.size} aktiva krigare`)}\n\n` +
    `🎯 Högsta lagsnitt (minst 5 krigare):\n   ↳ ${tagga(`${snittImp.namn} – ${formateraTal(snittImp.snitt)} strider/spelare/dag`)}\n\n` +
    `👑 Periodens stridskung:\n   ↳ ${tagga(`${bastPerSp.namn} [${bastPerSp.impNamn}] – ${formateraTal(bastPerSp.tot)} strider (${bastPerSp.dgr} dgr)`)}\n\n` +
    `⚡ Högsta stridsindex:\n   ↳ ${tagga(`${bastEffSp.namn} [${bastEffSp.impNamn}] – ${formateraDecimal(bastEffSp.index)} (${bastEffSp.dgr} dgr)`)}\n\n` +
    `💥 Vassaste dagstopp (${tillDatum}):\n   ↳ ${tagga(`${bastDagSp.namn} [${bastDagSp.impNamn}] – ${formateraTal(bastDagSp.strider)} strider`)}\n\n` +
    `🚀 Dagens raket (${tillDatum} vs ${forraDatum || "-"}):\n   ↳ ${klattrareText}\n\n` +
    `🌐 Serverns totala strider (${tillDatum}):\n   ↳ ${formateraTal(serverTot)} strider (${dagData.length} aktiva krigare)` +
    kvBlock +
    RAPPORT_FOTNOT;
}


