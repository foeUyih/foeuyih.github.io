    // 📋 5-raders chattkvitto för Kvantum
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
