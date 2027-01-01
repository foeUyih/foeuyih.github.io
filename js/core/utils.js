/**
 * ============================================================================
 * MODUL: js/core/utils.js
 * ANSVAR: Gemensamma, rena hjälpfunktioner för hela portalen (HTML-escaping,
 *         namnuppslag för spelare & imperier, strängtvätt samt medianberäkning).
 * BEROENDEN: Inga (laddas som kärnmodul #2 före alla andra skript).
 * PUBLIKA FUNKTIONER: escapeHtml(), renaNamn(), beraknaMedian(),
 *                     beraknaMedianTal(), hamtaSpelarNamn(), hamtaImpNamn()
 * ============================================================================
 */

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renaNamn(namn) {
  return String(namn || "").trim().replace(/\s+/g, " ");
}

function beraknaMedian(lista) {
  const sorterad = (lista || [])
    .map(Number)
    .filter(n => !isNaN(n))
    .sort((a, b) => a - b);
  if (sorterad.length === 0) return 0;
  const mitt = Math.floor(sorterad.length / 2);
  return sorterad.length % 2 !== 0
    ? sorterad[mitt]
    : Math.round((sorterad[mitt - 1] + sorterad[mitt]) / 2);
}

// Alias för bakåtkompatibilitet med chart-engine.js
const beraknaMedianTal = beraknaMedian;

function hamtaSpelarNamn(spId) {
  if (typeof db === "undefined" || !db.spelare) return spId;
  const spObj = db.spelare[spId];
  return typeof spObj === "object" ? (spObj?.namn || spId) : (spObj || spId);
}

function hamtaImpNamn(impId) {
  if (typeof db === "undefined" || !db.imperier) return impId;
  const impObj = db.imperier[impId];
  return typeof impObj === "object" ? (impObj?.namn || impId) : (impObj || impId);
}
