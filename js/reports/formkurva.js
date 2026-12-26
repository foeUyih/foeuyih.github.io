/**
 * MODUL: js/reports/formkurva.js
 * ANSVAR: Beräknar spelarnas formkurva (senaste 3 dagarna mot resten av perioden).
 * SUPABASE / DATA: Läser från periodData via uppdateraRapport() i app.js.
 * BEROENDEN: stats-engine.js, formatters.js.
 * ANVÄNDS AV: uppdateraRapport() i app.js (fliken Höjdpunkter -> Formkurvan).
 */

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
    const prefix = arStjarnLag(f.impNamn, stjarnLag) ? "⭐ " : "";
    return `${prefix}${idx + 1}. ${f.namn} [${f.impNamn}] • 🔥 +${Math.round(f.okningPct)}% (${formateraTal(f.idag)} vs snitt ${formateraTal(f.snitt)})`;
  }).join("\n\n");

  return text + RAPPORT_FOTNOT;
}

