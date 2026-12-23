/**
 * ============================================================================
 * MODUL: js/core/utils.js
 * ANSVAR: Matematiska grundhjälpare (median) och Unicode-namnrensning.
 * BEROENDEN: Inga (fristående hjälpfunktioner)
 * PUBLIKA FUNKTIONER: beraknaMedian(), renaNamn()
 * ============================================================================
 */
function beraknaMedian(lista) {
  if (!lista || lista.length === 0) return 0;
  const sorterad = [...lista].sort((a, b) => a - b);
  const mitt = Math.floor(sorterad.length / 2);
  return sorterad.length % 2 !== 0
    ? sorterad.at(mitt)
    : (sorterad.at(mitt - 1) + sorterad.at(mitt)) / 2;
}

function renaNamn(str) {
  if (!str) return "";
  let s = String(str)
    .replace(/å/g, "___aa___").replace(/ä/g, "___ae___").replace(/ö/g, "___oe___")
    .replace(/Å/g, "___AA___").replace(/Ä/g, "___AE___").replace(/Ö/g, "___OE___");
  s = s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  s = s
    .replace(/___aa___/g, "å").replace(/___ae___/g, "ä").replace(/___oe___/g, "ö")
    .replace(/___AA___/g, "Å").replace(/___AE___/g, "Ä").replace(/___OE___/g, "Ö");
  s = s.replace(/[^\p{L}\p{N}\s\-_.,!&'()[\]/+*]/gu, "").replace(/\s+/g, " ").trim();
  return s || String(str).trim();
}
