/**
 * ============================================================================
 * MODUL: js/reports/imperier.js
 * ANSVAR: Chattvänlig stridsstatistik per imperium (ISF) + Kvantum (SE1–SE5).
 * BEROENDEN: aggregeraImperier(), hamtaKvantumRankning(), formateraRivalBlock()
 * PUBLIKA FUNKTIONER: hamtaKvantumDag(), skapaImperieRapport(), skapaKvantumRapport()
 * ============================================================================
 */
function hamtaKvantumDag(tillDatum) {
  const kv = hamtaKvantumRankning(tillDatum);
  return { datum: kv.datum, rader: kv.rader };
}

function skapaImperieRapport(info) {
  const { periodData, franDatum, tillDatum, arEnskild, rubrikPeriod, valdaImpIds, parentesImpIds, antalTopp, stjarnLag, sortLage } = info;
  const basLista = aggregeraImperier(periodData, tillDatum);
  const sorterade = sortLage === "sekundar"
    ? [...basLista].sort((a, b) => b.dagStrider - a.dagStrider).map((x, i) => ({ ...x, plac: i + 1 }))
    : basLista;

  const visade = valdaImpIds.length > 0 ? sorterade.filter(i => valdaImpIds.includes(i.impId)) : sorterade.slice(0, antalTopp);
  const sortLabel = sortLage === "sekundar" ? " • Sorterat på senaste dagen" : "";
  const underRubrik = arEnskild
    ? `(${franDatum} (spelare) • Enskild dag)`
    : `(${tillDatum} (spelare) • Totalt ${franDatum} – ${tillDatum}${sortLabel})`;

  let text = skapaRapportHeader("📊", "STRIDSSTATISTIK", rubrikPeriod, underRubrik);
  text += visade.map(imp => {
    const namn = parentesImpIds.includes(imp.impId) ? `(${imp.namn})` : imp.namn;
    const prefix = arStjarnLag(imp.namn, stjarnLag) ? "⭐ " : "";
    return `${prefix}${imp.plac}. ${namn}\n   ↳ ⚔️ ${formateraTal(imp.dagStrider)} (${imp.antalDagSpelare})  •  ⚔️ ${formateraTal(imp.totStrider)} (${imp.antalTotSpelare})`;
  }).join("\n\n");

  if (stjarnLag) {
    const varldTagg = (typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5").toUpperCase();
    text += formateraRivalBlock({
      sorteradLista: sorterade,
      matchFn: i => arStjarnLag(i.namn, stjarnLag),
      rubrik: `🎯 JÄMBÖRDIGA RIVALER (±3 RUNT ⭐ EGET LAG • ${varldTagg})`,
      varldTagg
    });
  }

  return text + skapaRapportFotnot("Topp 200 spelare/dag");
}

function skapaKvantumRapport(info) {
  const { tillDatum, rubrikPeriod, antalTopp, stjarnLag } = info;
  const allaQi = (typeof allaKvantumPoster !== "undefined" && allaKvantumPoster.length > 0)
    ? allaKvantumPoster
    : (db.kvantum || []);

  const giltiga = allaQi.filter(k => (k.datum || "") <= tillDatum);
  if (giltiga.length === 0) return `Ingen Kvantum-statistik (QI) inlagd till och med ${tillDatum} ännu.`;

  const senaste = giltiga.reduce((max, k) => (k.datum > max ? k.datum : max), "");
  const tidigare = [...new Set(giltiga.filter(k => k.datum < senaste).map(k => k.datum))].sort();
  const forraDatum = tidigare.at(-1) || null;

  const forraPlac = {};
  if (forraDatum) {
    giltiga.filter(k => k.datum === forraDatum)
      .sort((a, b) => (Number(b.qi_points ?? b.qiPoints) || 0) - (Number(a.qi_points ?? a.qiPoints) || 0))
      .forEach((r, idx) => { forraPlac[`${r.varld_id || ""}_${r.imp_id ?? r.impId}`] = idx + 1; });
  }

  const sorterade = giltiga.filter(k => k.datum === senaste)
    .sort((a, b) => (Number(b.qi_points ?? b.qiPoints) || 0) - (Number(a.qi_points ?? a.qiPoints) || 0))
    .map((r, idx) => {
      const plac = idx + 1;
      const nyckel = `${r.varld_id || ""}_${r.imp_id ?? r.impId}`;
      const gammal = forraPlac[nyckel];
      const rankPil = !gammal ? "🆕" : plac < gammal ? `▲${gammal - plac}` : plac > gammal ? `▼${plac - gammal}` : "➖";
      const vTagg = r.varld_id ? ` [${String(r.varld_id).toUpperCase()}]` : "";
      const basNamn = db.imperier[r.imp_id ?? r.impId]?.namn || r.imp_namn || r.impNamn || String(r.imp_id ?? r.impId);
      return {
        impId: nyckel,
        namn: `${basNamn}${vTagg}`,
        rawNamn: basNamn,
        totStrider: Number(r.qi_points ?? r.qiPoints) || 0,
        plac,
        rankPil
      };
    });

  const topp = sorterade.slice(0, antalTopp);
  let text = skapaRapportHeader("🌀", `KVANTUM (QI) TOPP ${topp.length} – HELA SVERIGE`, rubrikPeriod, `(Mätning ${senaste}${forraDatum ? ` • Jämfört med ${forraDatum}` : ""})`);

  text += topp.map(r => {
    const prefix = arStjarnLag(r.rawNamn, stjarnLag) ? "⭐ " : "";
    return `${prefix}${r.plac}. (${r.rankPil}) ${r.namn} — 🌀 ${formateraTal(r.totStrider)} p`;
  }).join("\n\n");

  if (stjarnLag) {
    text += formateraRivalBlock({
      sorteradLista: sorterade,
      matchFn: i => arStjarnLag(i.rawNamn, stjarnLag),
      enhet: "p",
      rubrik: "🎯 JÄMBÖRDIGA QI-RIVALER (±3 RUNT ⭐ EGET LAG • SE1–SE5)"
    });
  }

  return text + skapaRapportFotnot("Kvantum (QI) sammanslaget över SE1–SE5");
}
