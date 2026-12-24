/**
 * ============================================================================
 * MODUL: js/reports/imperier.js
 * ANSVAR: Chattvänlig stridsstatistik per imperium (ISF) + Kvantum (QI).
 * BEROENDEN: aggregeraImperier(), hamtaKvantumRankning(), formateraRivalBlock()
 * PUBLIKA FUNKTIONER: hamtaKvantumDag(), skapaImperieRapport(), skapaKvantumRapport()
 * ============================================================================
 */
let _qiAllaCache = null;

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
  const { tillDatum, rubrikPeriod, antalTopp, stjarnLag, qiAllaServrar = true } = info;
  const valdV = typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5";

  if (qiAllaServrar && valdV !== "kamp" && !_qiAllaCache) {
    hamtaAllaRaderSupabase("kvantum_logg", "kamp", "datum.asc,varld_id.asc,imp_id.asc")
      .then(rader => {
        _qiAllaCache = (rader || []).map(k => ({
          varldId: k.varld_id,
          datum: k.datum,
          impId: `${k.varld_id}_${k.imp_id}`,
          impNamn: k.imp_namn,
          qiPoints: Number(k.qi_points) || 0
        }));
        if (typeof uppdateraRapport === "function") uppdateraRapport();
      })
      .catch(() => { _qiAllaCache = db.kvantum || []; });
    return "⏳ Hämtar Kvantum-statistik för hela Sverige (SE1–SE5)...";
  }

  const allaQi = (qiAllaServrar && valdV !== "kamp" && Array.isArray(_qiAllaCache) && _qiAllaCache.length > 0)
    ? _qiAllaCache
    : (db.kvantum || []);

  if (allaQi.length === 0) return `Ingen Kvantum-statistik (QI) inlagd ännu.`;

  const giltiga = allaQi.filter(k => !tillDatum || (k.datum || "") <= tillDatum);
  const aktivLista = giltiga.length > 0 ? giltiga : allaQi;
  const senaste = aktivLista.reduce((max, k) => (k.datum > max ? k.datum : max), "");
  const tidigare = [...new Set(aktivLista.filter(k => k.datum < senaste).map(k => k.datum))].sort();
  const forraDatum = tidigare.at(-1) || null;

  const forraPlac = {};
  if (forraDatum) {
    aktivLista.filter(k => k.datum === forraDatum)
      .sort((a, b) => (Number(b.qiPoints) || 0) - (Number(a.qiPoints) || 0))
      .forEach((r, idx) => { forraPlac[String(r.impId)] = idx + 1; });
  }

  const sorterade = aktivLista.filter(k => k.datum === senaste)
    .sort((a, b) => (Number(b.qiPoints) || 0) - (Number(a.qiPoints) || 0))
    .map((r, idx) => {
      const plac = idx + 1;
      const id = String(r.impId);
      const gammal = forraPlac[id];
      const rankPil = !gammal ? "🆕" : plac < gammal ? `▲${gammal - plac}` : plac > gammal ? `▼${plac - gammal}` : "➖";
      const vRaw = r.varldId || (valdV !== "kamp" ? valdV : "");
      const vTagg = vRaw ? ` [${String(vRaw).toUpperCase()}]` : "";
      const basNamn = db.imperier[id]?.namn || r.impNamn || id;
      const visasMedTagg = basNamn.includes("[SE") ? basNamn : `${basNamn}${vTagg}`;
      return {
        impId: id,
        namn: visasMedTagg,
        rawNamn: basNamn,
        totStrider: Number(r.qiPoints) || 0,
        plac,
        rankPil
      };
    });

  const topp = sorterade.slice(0, antalTopp);
  const rubrikOmrade = (qiAllaServrar || valdV === "kamp") ? "HELA SVERIGE (SE1–SE5)" : valdV.toUpperCase();
  let text = skapaRapportHeader("🌀", `KVANTUM (QI) TOPP ${topp.length} – ${rubrikOmrade}`, rubrikPeriod, `(Mätning ${senaste}${forraDatum ? ` • Jämfört med ${forraDatum}` : ""})`);

  text += topp.map(r => {
    const prefix = arStjarnLag(r.rawNamn, stjarnLag) ? "⭐ " : "";
    return `${prefix}${r.plac}. (${r.rankPil}) ${r.namn} — 🌀 ${formateraTal(r.totStrider)} p`;
  }).join("\n\n");

  if (stjarnLag) {
    text += formateraRivalBlock({
      sorteradLista: sorterade,
      matchFn: i => arStjarnLag(i.rawNamn, stjarnLag),
      enhet: "p",
      rubrik: `🎯 JÄMBÖRDIGA QI-RIVALER (±3 RUNT ⭐ EGET LAG • ${rubrikOmrade})`
    });
  }

  return text + skapaRapportFotnot("Kvantum (QI) rankning");
}
