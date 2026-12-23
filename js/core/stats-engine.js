/**
 * ============================================================================
 * MODUL: js/core/stats-engine.js
 * ANSVAR: Gemensam aggregerings- och beräkningsmotor för Imperier (ISF),
 *         Spelare (inkl. Stridsindex/median) och Kvantum (QI + rankpilar).
 * BEROENDEN: db (js/core/data.js), beraknaMedian (js/core/utils.js)
 * PUBLIKA FUNKTIONER: aggregeraImperier(), aggregeraSpelare(),
 *                     hamtaKvantumRankning()
 * ============================================================================
 */
function aggregeraImperier(periodData, tillDatum, periodDagar = 1) {
  const karta = {};
  let serverTotStrider = 0;

  (periodData || []).forEach(rad => {
    serverTotStrider += rad.strider;
    if (!karta[rad.impId]) {
      karta[rad.impId] = {
        impId: rad.impId,
        namn: db.imperier[rad.impId]?.namn || rad.impId,
        totStrider: 0,
        totSpelare: new Set(),
        dagStrider: 0,
        dagSpelare: new Set(),
        spelarDagar: 0
      };
    }
    const imp = karta[rad.impId];
    imp.totStrider += rad.strider;
    imp.totSpelare.add(rad.spelareId);
    imp.spelarDagar += 1;
    if (rad.datum === tillDatum) {
      imp.dagStrider += rad.strider;
      imp.dagSpelare.add(rad.spelareId);
    }
  });

  const dgr = Math.max(1, Number(periodDagar) || 1);
  return Object.values(karta)
    .map(imp => ({
      ...imp,
      antalTotSpelare: imp.totSpelare.size,
      antalDagSpelare: imp.dagSpelare.size,
      snittPerSpelareDag: imp.totSpelare.size > 0 ? (imp.totStrider / imp.totSpelare.size) / dgr : 0,
      serverAndelPct: serverTotStrider > 0 ? (imp.totStrider / serverTotStrider) * 100 : 0
    }))
    .sort((a, b) => b.totStrider - a.totStrider)
    .map((imp, idx) => ({ ...imp, plac: idx + 1 }));
}

function aggregeraSpelare(periodData, tillDatum, periodDagar = 1) {
  const karta = {};
  const dgr = Math.max(1, Number(periodDagar) || 1);

  (periodData || []).forEach(rad => {
    if (!karta[rad.spelareId]) {
      const spObj = db.spelare[rad.spelareId];
      karta[rad.spelareId] = {
        spelareId: rad.spelareId,
        namn: spObj?.namn || rad.spelareId,
        impId: rad.impId,
        totStrider: 0,
        dagStrider: 0,
        dagar: new Set(),
        kvoter: []
      };
    }
    const sp = karta[rad.spelareId];
    sp.impId = rad.impId;
    sp.totStrider += rad.strider;
    sp.dagar.add(rad.datum);
    if (rad.datum === tillDatum) sp.dagStrider += rad.strider;
    sp.kvoter.push(rad.points <= 0 ? 0 : (rad.strider / rad.points) * 100000);
  });

  return Object.values(karta)
    .map(sp => {
      const medianKvot = beraknaMedian(sp.kvoter);
      const index = ((sp.totStrider / dgr) / 100) * medianKvot;
      return {
        ...sp,
        impNamn: db.imperier[sp.impId]?.namn || sp.impId,
        antalDagar: sp.dagar.size,
        medianKvot,
        index
      };
    })
    .sort((a, b) => b.totStrider - a.totStrider)
    .map((sp, idx) => ({ ...sp, plac: idx + 1 }));
}

function hamtaKvantumRankning(tillDatum) {
  const list = (db.kvantum || []).filter(k => k.datum <= tillDatum);
  if (list.length === 0) return { datum: null, forraDatum: null, rader: [] };

  const senaste = list.reduce((max, k) => (k.datum > max ? k.datum : max), "");
  const tidigareDagar = [...new Set(list.filter(k => k.datum < senaste).map(k => k.datum))].sort();
  const forraDatum = tidigareDagar.at(-1) || null;

  const forraPlac = {};
  if (forraDatum) {
    list.filter(k => k.datum === forraDatum)
      .sort((a, b) => (Number(b.qiPoints) || 0) - (Number(a.qiPoints) || 0))
      .forEach((r, idx) => { forraPlac[r.impId] = idx + 1; });
  }

  const rader = list.filter(k => k.datum === senaste)
    .sort((a, b) => (Number(b.qiPoints) || 0) - (Number(a.qiPoints) || 0))
    .map((r, idx) => {
      const plac = idx + 1;
      const gammal = forraPlac[r.impId];
      const rankPil = !gammal ? "🆕" : plac < gammal ? `▲${gammal - plac}` : plac > gammal ? `▼${plac - gammal}` : "➖";
      return {
        ...r,
        plac,
        rankPil,
        namn: db.imperier[r.impId]?.namn || r.impNamn || r.impId
      };
    });

  return { datum: senaste, forraDatum, rader };
}
