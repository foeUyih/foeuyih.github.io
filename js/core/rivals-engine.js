/**
 * ============================================================================
 * MODUL: js/core/rivals-engine.js
 * ANSVAR: Återanvändbar motor för att hitta och formatera ±N jämbördiga
 *         rivaler runt eget lag eller sökt spelare (ISF, Kvantum & v3.1).
 * BEROENDEN: formateraTal() (js/core/formatters.js)
 * PUBLIKA FUNKTIONER: hamtaRivalerRunt(), formateraRivalBlock()
 * ============================================================================
 */
function hamtaRivalerRunt(sorteradLista, matchFn, antalRunt = 3) {
  if (!Array.isArray(sorteradLista) || sorteradLista.length === 0) return null;
  const egetIdx = sorteradLista.findIndex(matchFn);
  if (egetIdx === -1) return null;

  const start = Math.max(0, egetIdx - antalRunt);
  const slut = Math.min(sorteradLista.length, egetIdx + antalRunt + 1);
  return {
    egetIdx,
    egetObj: sorteradLista[egetIdx],
    rivaler: sorteradLista.slice(start, slut)
  };
}

function formateraRivalBlock(opts) {
  const {
    sorteradLista,
    matchFn,
    idFalt = "impId",
    namnFalt = "namn",
    vardeFalt = "totStrider",
    enhet = "strider",
    rubrik = "🎯 JÄMBÖRDIGA RIVALER (±3 RUNT ⭐ EGET LAG)",
    varldTagg = "",
    antalRunt = 3
  } = opts;

  const resultat = hamtaRivalerRunt(sorteradLista, matchFn, antalRunt);
  if (!resultat) return "";

  const { egetObj, rivaler } = resultat;
  const egetVal = Number(egetObj[vardeFalt]) || 0;
  const vSuffix = varldTagg ? ` (${varldTagg})` : "";

  const rader = rivaler.map(item => {
    const arEget = item[idFalt] === egetObj[idFalt];
    const val = Number(item[vardeFalt]) || 0;
    const diff = val - egetVal;
    const diffTxt = arEget ? "⭐ Ditt val" : `${diff >= 0 ? "+" : ""}${formateraTal(diff)} ${enhet}`;
    const pil = item.rankPil ? `(${item.rankPil}) ` : "";
    return `${arEget ? "⭐" : "  "} ${item.plac}. ${pil}${item[namnFalt]}${vSuffix} — ⚔️ ${formateraTal(val)} (${diffTxt})`;
  }).join("\n\n");

  return `\n════════════════════════════\n\n══ ${rubrik} ══\n\n${rader}`;
}



