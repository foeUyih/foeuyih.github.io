/**
 * MODUL: js/reports/medlemmar.js
 * ANSVAR: Skapar laguppställnings- och medlemsrapport per imperium (poäng & aktiva krigare).
 * SUPABASE / DATA: Läser från globala db.spelare och filtrerad perioddata.
 * BEROENDEN: stats-engine.js, formatters.js.
 * ANVÄNDS AV: uppdateraRapport() i app.js (fliken Spelare -> Laguppställning).
 */

function skapaMedlemsRapport(info) {
  const { periodData, franDatum, tillDatum, arEnskild, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag, sortLage } = info;
  const sorteraPaAktiva = sortLage === "sekundar";

  const impSpelare = {};
  Object.values(db.spelare).forEach(sp => {
    if (!sp.impId) return;
    if (!impSpelare[sp.impId]) impSpelare[sp.impId] = [];
    impSpelare[sp.impId].push(sp);
  });

  const aktivaPerImp = {};
  const striderPerSp = {};
  periodData.forEach(l => {
    striderPerSp[l.spelareId] = (striderPerSp[l.spelareId] || 0) + l.strider;
    if (l.strider > 0) {
      if (!aktivaPerImp[l.impId]) aktivaPerImp[l.impId] = new Set();
      aktivaPerImp[l.impId].add(l.spelareId);
    }
  });

  let impIds = valdaImpIds.length > 0 ? valdaImpIds : Object.keys(impSpelare);
  const impStats = impIds.map(id => {
    const lista = impSpelare[id] || [];
    const totPoang = lista.reduce((s, sp) => s + (sp.poang || 0), 0);
    const aktiva = aktivaPerImp[id] ? aktivaPerImp[id].size : 0;
    return { id, lista, totPoang, aktiva };
  });

  impStats.sort((a, b) => sorteraPaAktiva
    ? (b.aktiva - a.aktiva) || (b.totPoang - a.totPoang)
    : (b.totPoang - a.totPoang)
  );
  const visade = valdaImpIds.length > 0 ? impStats : impStats.slice(0, antalTopp);

  const linjer = [
    arEnskild
      ? `👥 LAGUPPSTÄLLNING & POÄNG (${tillDatum})`
      : `👥 LAGUPPSTÄLLNING & POÄNG (${rubrikPeriod}: ${franDatum} – ${tillDatum})`,
    ""
  ];

  visade.forEach((imp, idx) => {
    const namn = db.imperier[imp.id]?.namn || imp.id;
    const arEget = stjarnLag && namn.toLowerCase().includes(stjarnLag);
    const visNamn = parentesImpIds.includes(imp.id) ? `(${namn})` : namn;
    const prefix = arEget ? `⭐ ${idx + 1}.` : `${idx + 1}.`;

    linjer.push(`${prefix} ${visNamn}: ${formateraTal(imp.totPoang)} p (${imp.lista.length} reg • ${imp.aktiva} aktiva)`);

    if (valdaImpIds.length > 0 && valdaImpIds.length <= 2) {
      const sortSp = [...imp.lista].sort((a, b) => sorteraPaAktiva
        ? ((striderPerSp[b.id] || 0) - (striderPerSp[a.id] || 0)) || ((b.poang || 0) - (a.poang || 0))
        : ((b.poang || 0) - (a.poang || 0))
      );
      sortSp.forEach((sp, sIdx) => {
        const str = striderPerSp[sp.id] || 0;
        linjer.push(`   ${sIdx + 1}. ${sp.namn} (${sp.tidsalder}): ${formateraTal(sp.poang)} p • ${formateraTal(str)} strider`);
      });
      linjer.push("");
    }
  });

  if (visade.length === 0) linjer.push("Ingen medlemsdata för valt urval.");
  linjer.push(RAPPORT_FOTNOT);
  return linjer.join("\n");
}

