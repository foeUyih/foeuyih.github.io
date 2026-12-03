function formateraTal(tal) {
  return Math.round(tal).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

function formateraDecimal(tal) {
  return tal.toFixed(1).replace(".", ",");
}

function beraknaMedian(lista) {
  if (!lista || lista.length === 0) return 0;
  const sorterad = [...lista].sort((a, b) => a - b);
  const mitt = Math.floor(sorterad.length / 2);
  return sorterad.length % 2 !== 0
    ? sorterad.at(mitt)
    : (sorterad.at(mitt - 1) + sorterad.at(mitt)) / 2;
}

function arStjarnLag(lagNamn, stjarnLag) {
  return Boolean(stjarnLag && lagNamn && lagNamn.toLowerCase().includes(stjarnLag));
}

const RAPPORT_FOTNOT = "\n\n────────────────────\n📊 Analys: foeuyih.github.io • Datakälla: foestats.com";

