function skapaDuellRapport(info) {
  const { periodData, tillDatum, periodDagar, rubrikPeriod, valdaImpIds, stjarnLag } = info;

  // Sortera alla imperier i vald period efter flest strider
  const impSumma = {};
  periodData.forEach(r => { impSumma[r.impId] = (impSumma[r.impId] || 0) + r.strider; });
  const sorteradeImpIds = Object.keys(impSumma).sort((a, b) => impSumma[b] - impSumma[a]);

  // Lag 1 = första ikryssade, annars stjärnlaget (Excalibur), annars 1:an i perioden
  const stjarnImpObj = Object.values(db.imperier).find(i => stjarnLag && i.namn.toLowerCase().includes(stjarnLag));
  const id1 = valdaImpIds.at(0) || stjarnImpObj?.id || sorteradeImpIds.at(0);

  // Lag 2 = andra ikryssade, annars det högst rankade imperiet som inte är Lag 1
  const id2 = valdaImpIds.at(1) || sorteradeImpIds.find(id => id !== id1);

  const lagEtt = db.imperier[id1]?.namn || "Välj lag 1";
  const lagTva = db.imperier[id2]?.namn || "Välj lag 2";

  const d1 = periodData.filter(r => r.impId === id1);
  const d2 = periodData.filter(r => r.impId === id2);

  const dagRows1 = d1.filter(r => r.datum === tillDatum);
  const dagRows2 = d2.filter(r => r.datum === tillDatum);
  const dagTot1 = dagRows1.reduce((sum, r) => sum + r.strider, 0);
  const dagTot2 = dagRows2.reduce((sum, r) => sum + r.strider, 0);
  const dagDiff = dagTot1 - dagTot2;
  const dagDiffText = dagDiff >= 0 ? `+${formateraTal(dagDiff)}` : formateraTal(dagDiff);
  const dagSp1 = new Set(dagRows1.map(r => r.spelareId)).size;
  const dagSp2 = new Set(dagRows2.map(r => r.spelareId)).size;

  const tot1 = d1.reduce((sum, r) => sum + r.strider, 0);
  const tot2 = d2.reduce((sum, r) => sum + r.strider, 0);
  const diff = tot1 - tot2;
  const diffText = diff >= 0 ? `+${formateraTal(diff)}` : formateraTal(diff);

  const sp1 = new Set(d1.map(r => r.spelareId)).size;
  const sp2 = new Set(d2.map(r => r.spelareId)).size;
  const snitt1 = sp1 === 0 ? 0 : (tot1 / sp1) / periodDagar;
  const snitt2 = sp2 === 0 ? 0 : (tot2 / sp2) / periodDagar;

  const unikaDatum = [...new Set(periodData.map(r => r.datum))].sort();
  let vinster1 = 0;
  let vinster2 = 0;
  unikaDatum.forEach(dat => {
    const s1 = d1.filter(r => r.datum === dat).reduce((sum, r) => sum + r.strider, 0);
    const s2 = d2.filter(r => r.datum === dat).reduce((sum, r) => sum + r.strider, 0);
    if (s1 > s2) vinster1++;
    else if (s2 > s1) vinster2++;
  });

  return `══ 🥊 RIVALDUELLEN (${rubrikPeriod}) ══\n${lagEtt}  VS  ${lagTva}\n\n` +
    `🔥 Strider ${tillDatum}:\n   ↳ ${formateraTal(dagTot1)} (${dagSp1} st)  vs  ${formateraTal(dagTot2)} (${dagSp2} st)  (${dagDiffText})\n\n` +
    `⚔️ Totala strider (${rubrikPeriod}):\n   ↳ ${formateraTal(tot1)}  vs  ${formateraTal(tot2)}  (${diffText})\n\n` +
    `👥 Unika spelare i topp 200:\n   ↳ ${sp1} st  vs  ${sp2} st\n\n` +
    `🎯 Snitt/dag per aktiv spelare:\n   ↳ ${formateraTal(snitt1)}  vs  ${formateraTal(snitt2)} strider/dag\n\n` +
    `🏆 Vunna dagar i inbördes möten:\n   ↳ ${vinster1} – ${vinster2}\n────────────────────\nℹ️ Källa: https://foestats.com/se/se5/players/ (Topp 200 spelare/dag)`;
}

function skapaFormRapport(info) {
  const { periodData, franDatum, tillDatum, arEnskild, valdaImpIds, antalTopp, stjarnLag } = info;
  if (arEnskild) return "Välj minst 2 olika datum (Från datum < Till datum) för att se formkurvan.";

  const filtreradData = valdaImpIds.length > 0
    ? periodData.filter(r => valdaImpIds.includes(r.impId))
    : periodData;

  const dagSp = filtreradData.filter(r => r.datum === tillDatum);

  const formLista = dagSp.map(rad => {
    const tidigare = filtreradData.filter(t => t.spelareId === rad.spelareId && t.datum < tillDatum);
    const tidStr = tidigare.reduce((sum, x) => sum + x.strider, 0);
    const tidDgr = new Set(tidigare.map(x => x.datum)).size;
    const snitt = tidDgr === 0 ? 0 : tidStr / tidDgr;
    const okningPct = snitt === 0 ? 0 : ((rad.strider - snitt) / snitt) * 100;
    return {
      namn: db.spelare[rad.spelareId]?.namn || rad.spelareId,
      impNamn: db.imperier[rad.impId]?.namn || rad.impId,
      idag: rad.strider,
      snitt,
      okningPct
    };
  }).filter(x => x.snitt > 0 && x.okningPct > 0)
    .sort((a, b) => b.okningPct - a.okningPct)
    .slice(0, antalTopp);

  if (formLista.length === 0) return `Inga spelare låg över sitt tidigare snitt under ${tillDatum}.`;

  const rubrikTag = valdaImpIds.length === 1 ? (db.imperier[valdaImpIds.at(0)]?.namn || "").toUpperCase() : `TOPP ${formLista.length}`;
  let text = `══ 🔥 FORMKURVAN: ${rubrikTag} (${tillDatum}) ══\n(Dagens strider vs. eget snitt ${franDatum} – före ${tillDatum})\n\n`;

  text += formLista.map((f, idx) => {
    const prefix = (stjarnLag && f.impNamn.toLowerCase().includes(stjarnLag)) ? "⭐ " : "";
    return `${prefix}${idx + 1}. ${f.namn} [${f.impNamn}] • 🔥 +${Math.round(f.okningPct)}% (${formateraTal(f.idag)} vs snitt ${formateraTal(f.snitt)})`;
  }).join("\n\n");

  return text + `\n\n────────────────────\nℹ️ Källa: https://foestats.com/se/se5/players/ (Topp 200 spelare/dag)`;
}
