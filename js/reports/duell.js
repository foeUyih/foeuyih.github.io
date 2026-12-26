/**
 * MODUL: js/reports/duell.js
 * ANSVAR: Skapar head-to-head jämförelserapport mellan två valda imperier.
 * SUPABASE / DATA: Läser från filtrerad perioddata via uppdateraRapport() i app.js.
 * BEROENDEN: stats-engine.js, formatters.js.
 * ANVÄNDS AV: uppdateraRapport() i app.js (fliken Höjdpunkter -> Duellen).
 */

function skapaDuellRapport(info) {
  const { periodData, tillDatum, periodDagar, rubrikPeriod, valdaImpIds, stjarnLag } = info;

  const impSumma = {};
  periodData.forEach(r => { impSumma[r.impId] = (impSumma[r.impId] || 0) + r.strider; });
  const sorteradeImpIds = Object.keys(impSumma).sort((a, b) => impSumma[b] - impSumma[a]);

  const stjarnImpObj = Object.values(db.imperier).find(i => arStjarnLag(i.namn, stjarnLag));
  const id1 = valdaImpIds.at(0) || stjarnImpObj?.id || sorteradeImpIds.at(0);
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

  const kv = hamtaKvantumDag(tillDatum);
  const k1 = kv.rader.find(r => r.impId === id1);
  const k2 = kv.rader.find(r => r.impId === id2);
  let kvBlock = "";
  if (kv.datum && (k1 || k2)) {
    const fmt = r => r
      ? `${formateraTal(r.qiStrider)} str (${r.deltaStrider >= 0 ? "+" : ""}${formateraTal(r.deltaStrider)})`
      : "–";

    kvBlock = `\n\n🌀 Kvantum (${kv.datum}):\n   ↳ ${fmt(k1)}  vs  ${fmt(k2)}`;
  }

  return `══ 🥊 RIVALDUELLEN (${rubrikPeriod}) ══\n${lagEtt}  VS  ${lagTva}\n\n` +
    `🔥 Strider ${tillDatum}:\n   ↳ ${formateraTal(dagTot1)} (${dagSp1} st)  vs  ${formateraTal(dagTot2)} (${dagSp2} st)  (${dagDiffText})\n\n` +
    `⚔️ Totala strider (${rubrikPeriod}):\n   ↳ ${formateraTal(tot1)}  vs  ${formateraTal(tot2)}  (${diffText})\n\n` +
    `👥 Unika aktiva krigare:\n   ↳ ${sp1} st  vs  ${sp2} st\n\n` +
    `🎯 Snitt/dag per aktiv spelare:\n   ↳ ${formateraTal(snitt1)}  vs  ${formateraTal(snitt2)} strider/dag\n\n` +
    `🏆 Vunna dagar i inbördes möten:\n   ↳ ${vinster1} – ${vinster2}` +
    kvBlock +
    RAPPORT_FOTNOT;
}

