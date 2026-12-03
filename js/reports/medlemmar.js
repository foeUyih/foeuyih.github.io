function formateraPoangKort(poang) {
  if (!poang || poang <= 0) return "0 p";
  if (poang >= 1_000_000_000) return `${(poang / 1_000_000_000).toFixed(2).replace(".", ",")} Md`;
  if (poang >= 1_000_000) return `${(poang / 1_000_000).toFixed(1).replace(".", ",")} M`;
  return `${formateraTal(poang)} p`;
}

function skapaMedlemsRapport(info) {
  const { periodData, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag } = info;

  const spStrider = {};
  periodData.forEach(rad => {
    spStrider[rad.spelareId] = (spStrider[rad.spelareId] || 0) + rad.strider;
  });

  const impKarta = {};
  Object.values(db.spelare).forEach(sp => {
    if (!sp.impId || sp.status === "Inaktiv") return;
    if (!impKarta[sp.impId]) {
      impKarta[sp.impId] = {
        impId: sp.impId,
        namn: db.imperier[sp.impId]?.namn || sp.impId,
        medlemmar: [],
        aktivaKrigare: 0,
        totPoang: 0
      };
    }
    const strider = spStrider[sp.id] || 0;
    const poang = Number(sp.poang) || 0;
    if (strider > 0) impKarta[sp.impId].aktivaKrigare++;
    impKarta[sp.impId].totPoang += poang;
    impKarta[sp.impId].medlemmar.push({
      namn: sp.namn,
      tidsalder: sp.tidsalder || "-",
      poang,
      strider
    });
  });

  const sorteradeImp = Object.values(impKarta)
    .map(imp => ({
      ...imp,
      medlemmar: imp.medlemmar.sort((a, b) => b.strider - a.strider || b.poang - a.poang)
    }))
    .sort((a, b) => b.totPoang - a.totPoang || b.medlemmar.length - a.medlemmar.length)
    .map((imp, idx) => ({ ...imp, plac: idx + 1 }));

  const visade = valdaImpIds.length > 0
    ? sorteradeImp.filter(i => valdaImpIds.includes(i.impId))
    : sorteradeImp.slice(0, antalTopp);

  if (visade.length === 0) return "Ingen medlemsdata tillgänglig för urvalet.";

  const arDetaljVy = valdaImpIds.length >= 1 && valdaImpIds.length <= 2;
  let text = `══ 🛡️ LAGUPPSTÄLLNING & POÄNG (${rubrikPeriod}) ══\n`;
  text += arDetaljVy
    ? `(Fullständig medlemslista • Sorterad på strider i perioden)\n\n`
    : `(Sorterat på totalpoäng • Kryssa i 1 lag ovan för full medlemslista)\n\n`;

  text += visade.map(imp => {
    const namn = parentesImpIds.includes(imp.impId) ? `(${imp.namn})` : imp.namn;
    const prefix = arStjarnLag(imp.namn, stjarnLag) ? "⭐ " : "";
    const rubrik = `${prefix}${imp.plac}. ${namn} – ${formateraPoangKort(imp.totPoang)} • ${imp.medlemmar.length} medl. (${imp.aktivaKrigare} aktiva i strid)`;

    if (arDetaljVy) {
      const rader = imp.medlemmar.map((m, i) => {
        const ikon = m.strider > 0 ? `⚔️ ${formateraTal(m.strider)}` : "💤 0";
        const eraTag = m.tidsalder !== "-" ? ` [${m.tidsalder}]` : "";
        return `   ${i + 1}. ${m.namn}${eraTag} • 🏆 ${formateraPoangKort(m.poang)} • ${ikon}`;
      }).join("\n");
      return `${rubrik}\n${rader}`;
    } else {
      const urval = imp.medlemmar.slice(0, 5).map(m => m.namn).join(", ");
      const mer = imp.medlemmar.length > 5 ? ` (+${imp.medlemmar.length - 5} till)` : "";
      return `${rubrik}\n   ↳ Bl.a: ${urval}${mer}`;
    }
  }).join("\n\n");

  return text + RAPPORT_FOTNOT;
}
