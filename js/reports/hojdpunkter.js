/**
 * ============================================================================
 * MODUL: js/reports/hojdpunkter.js
 * ANSVAR: Snärtig, chattvänlig sammanfattning av periodens höjdpunkter.
 * BEROENDEN: beraknaMedian(), hamtaKvantumDag(), formatters.js
 * PUBLIKA FUNKTIONER: skapaHojdpunkterRapport()
 * ============================================================================
 */
function skapaHojdpunkterRapport(info) {
  const { sasongLogg, periodData, dagData, tillDatum, periodDagar, rubrikPeriod, stjarnLag } = info;
  const taggaLag = (lagNamn, text) => arStjarnLag(lagNamn, stjarnLag) ? `⭐ ${text}` : text;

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
    sasongLogg.filter(r => r.datum === forraDatum).forEach(r => {
      const spNamn = (db.spelare[r.spelareId]?.namn || r.spelareId).toLowerCase();
      forraKarta[r.spelareId] = r.strider;
      forraKarta[spNamn] = r.strider;
    });

    const raketer = dagData
      .map(r => {
        const namn = db.spelare[r.spelareId]?.namn || r.spelareId;
        const igar = forraKarta[r.spelareId] ?? forraKarta[namn.toLowerCase()];
        if (igar === undefined) return null;
        return {
          namn,
          impNamn: db.imperier[r.impId]?.namn || r.impId,
          diff: r.strider - igar,
          idag: r.strider,
          igar
        };
      })
      .filter(x => x && x.diff > 0)
      .sort((a, b) => b.diff - a.diff);

    if (raketer.length > 0) {
      const r1 = raketer.at(0);
      klattrareText = taggaLag(r1.impNamn, `${taggaSupporter(r1.namn)} [${r1.impNamn}]: +${formateraTal(r1.diff)} strider (${formateraTal(r1.igar)} → ${formateraTal(r1.idag)})`);
    } else {
      klattrareText = `Ingen spelare ökade sina strider jämfört med ${forraDatum}.`;
    }
  }

  const kv = typeof hamtaKvantumDag === "function" ? hamtaKvantumDag(tillDatum) : { datum: null, rader: [] };
  let kvRad = "";
  if (kv.datum && kv.rader.length > 0) {
    const kvDom = [...kv.rader].sort((a, b) => (Number(b.qiPoints) || 0) - (Number(a.qiPoints) || 0))[0];
    const kvNamn = db.imperier[kvDom.impId]?.namn || kvDom.impNamn || kvDom.impId;
    kvRad = `\n\n🌀 Kvantum-etta (${kv.datum}):\n   ↳ ${taggaLag(kvNamn, `${kvNamn} – ${formateraTal(kvDom.qiPoints)} p`)}`;
  }

  return `══ ✨ HÖJDPUNKTER (${rubrikPeriod}) ══\n\n` +
    `🏆 Periodens dominant:\n   ↳ ${taggaLag(ettaImp.namn, `${ettaImp.namn} – ${formateraTal(ettaImp.tot)} strider (+${formateraTal(ettaImp.tot - tvaaImp.tot)} före ${tvaaImp.namn})`)}\n\n` +
    `👥 Bredaste laguppställningen:\n   ↳ ${taggaLag(bredastImp.namn, `${bredastImp.namn} – ${bredastImp.sp.size} aktiva krigare`)}\n\n` +
    `🎯 Högsta lagsnitt (minst 5 krigare):\n   ↳ ${taggaLag(snittImp.namn, `${snittImp.namn} – ${formateraTal(snittImp.snitt)} strider/spelare/dag`)}\n\n` +
    `👑 Periodens stridskung:\n   ↳ ${taggaLag(bastPerSp.impNamn, `${taggaSupporter(bastPerSp.namn)} [${bastPerSp.impNamn}] – ${formateraTal(bastPerSp.tot)} strider (${bastPerSp.dgr} dgr)`)}\n\n` +
    `⚡ Högsta stridsindex:\n   ↳ ${taggaLag(bastEffSp.impNamn, `${taggaSupporter(bastEffSp.namn)} [${bastEffSp.impNamn}] – ${formateraDecimal(bastEffSp.index)} (${bastEffSp.dgr} dgr)`)}\n\n` +
    `💥 Vassaste dagstopp (${tillDatum}):\n   ↳ ${taggaLag(bastDagSp.impNamn, `${taggaSupporter(bastDagSp.namn)} [${bastDagSp.impNamn}] – ${formateraTal(bastDagSp.strider)} strider`)}\n\n` +
    `🚀 Dagens raket (${tillDatum} vs ${forraDatum || "-"}):\n   ↳ ${klattrareText}\n\n` +
    `🌐 Serverns totala strider (${tillDatum}):\n   ↳ ${formateraTal(serverTot)} strider (${dagData.length} aktiva krigare)` +
    kvRad +
    RAPPORT_FOTNOT;
}

