let spelarSortLage = "total";

function bytSpelarSort(lage, btn) {
  spelarSortLage = lage;
  document.querySelectorAll(".sp-sort-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  if (typeof uppdateraRapport === "function") uppdateraRapport();
}

function skapaSpelarRapport(info) {
  const { periodData, dagData, franDatum, tillDatum, arEnskild, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag } = info;
  const sorteraPaDag = !arEnskild && spelarSortLage === "dag";

  const spPer = {};
  periodData.forEach(l => {
    if (!spPer[l.spelareId]) spPer[l.spelareId] = { tot: 0, dagar: new Set(), impId: l.impId };
    spPer[l.spelareId].tot += l.strider;
    if (l.strider > 0) spPer[l.spelareId].dagar.add(l.datum);
    spPer[l.spelareId].impId = l.impId;
  });

  const spDag = {};
  dagData.forEach(l => {
    spDag[l.spelareId] = (spDag[l.spelareId] || 0) + l.strider;
  });

  let spIds = Object.keys(spPer).filter(id => {
    if (valdaImpIds.length > 0 && !valdaImpIds.includes(spPer[id].impId)) return false;
    return sorteraPaDag ? (spDag[id] || 0) > 0 : spPer[id].tot > 0;
  });

  spIds.sort((a, b) => sorteraPaDag
    ? ((spDag[b] || 0) - (spDag[a] || 0)) || (spPer[b].tot - spPer[a].tot)
    : (spPer[b].tot - spPer[a].tot) || ((spDag[b] || 0) - (spDag[a] || 0))
  );

  if (valdaImpIds.length === 0) spIds = spIds.slice(0, antalTopp);

  const rubrikTag = sorteraPaDag ? ` • Dagsbäst ${tillDatum}` : "";
  const linjer = [
    arEnskild
      ? `⚔️ TOPPLISTA SPELARE (${tillDatum})`
      : `⚔️ TOPPLISTA SPELARE (${rubrikPeriod}: ${franDatum} – ${tillDatum}${rubrikTag})`,
    ""
  ];

  spIds.forEach((id, idx) => {
    const sp = db.spelare[id] || { namn: id };
    const impId = spPer[id].impId;
    const impNamn = db.imperier[impId]?.namn || impId;
    const arEget = stjarnLag && impNamn.toLowerCase().includes(stjarnLag);
    const visImp = parentesImpIds.includes(impId) ? `(${impNamn})` : impNamn;
    const prefix = arEget ? `⭐ ${idx + 1}.` : `${idx + 1}.`;

    const totStr = formateraTal(spPer[id].tot);
    const dagStr = formateraTal(spDag[id] || 0);
    const dAntal = spPer[id].dagar.size;

    if (arEnskild) {
      linjer.push(`${prefix} ${sp.namn} [${visImp}]: ${totStr} strider`);
    } else if (sorteraPaDag) {
      linjer.push(`${prefix} ${sp.namn} [${visImp}]: ${dagStr} idag (Tot: ${totStr} • ${dAntal}d)`);
    } else {
      linjer.push(`${prefix} ${sp.namn} [${visImp}]: ${totStr} (Idag: ${dagStr} • ${dAntal}d)`);
    }
  });

  if (spIds.length === 0) linjer.push("Ingen stridsdata för valt urval.");
  linjer.push(RAPPORT_FOTNOT);
  return linjer.join("\n");
}
// SLUT PÅ SPELARE.JS
