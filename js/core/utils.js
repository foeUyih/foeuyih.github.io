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
function renaNamn(str) {
  if (!str) return "";
  // Skydda svenska åäö/ÅÄÖ före Unicode-normalisering
  let s = String(str)
    .replace(/å/g, "___aa___").replace(/ä/g, "___ae___").replace(/ö/g, "___oe___")
    .replace(/Å/g, "___AA___").replace(/Ä/g, "___AE___").replace(/Ö/g, "___OE___");

  // Gör om udda stil-bokstäver (t.ex. Ą, Đ, 𝕊) till vanliga bokstäver
  s = s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

  // Återställ svenska åäö/ÅÄÖ
  s = s
    .replace(/___aa___/g, "å").replace(/___ae___/g, "ä").replace(/___oe___/g, "ö")
    .replace(/___AA___/g, "Å").replace(/___AE___/g, "Ä").replace(/___OE___/g, "Ö");

  // Ta bort dekorativa symboler men behåll vanliga bokstäver, siffror, [SE1-5] och skiljetecken
  s = s.replace(/[^\p{L}\p{N}\s\-_.,!&'()[\]/+*]/gu, "").replace(/\s+/g, " ").trim();
  return s || String(str).trim();
}

const RAPPORT_FOTNOT = "\n\n────────────────────\n📊 Analys: foeuyih.github.io • Datakälla: foestats.com";

