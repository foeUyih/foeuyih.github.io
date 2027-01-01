/**
 * ============================================================================
 * MODUL: js/core/ui-help.js
 * ANSVAR: Kontextuella, utfällbara förklaringar (inline-hjälp) per flik.
 * SUPABASE / DATA: Inga egna databas-anrop (ren UI-text).
 * BEROENDEN: Läser globala `aktivFlik` från js/core/app.js.
 * ANVÄNDS AV: index.html (❓ Förklaring-knapparna) samt bytFlik() i app.js.
 * VIKTIGA REGLER: Använd inline-utfällning under knappen – aldrig popups.
 * ============================================================================
 */

const DATUM_GUIDE_RAD = "<div style='margin-top:6px;padding-top:6px;border-top:1px solid rgba(56,189,248,0.25);color:#bae6fd;'>📅 <b>Så styr du perioden:</b> Siffrorna utgår från <b>Säsong</b>, <b>Från datum</b> och <b>Till datum</b> högst upp på sidan. Vill du jämföra ett helt valfritt datumintervall över flera säsonger väljer du <b>🌐 Alla säsonger (Totalhistorik)</b> i säsongsmenyn!</div>";

const FLIK_FORKLARINGAR = {
  imperier: "<b>🏆 ISF Topplista:</b> Visar imperiernas totala strider i vald period samt senaste dagens strider. Fyll i ditt imperium under <b>Eget lag (⭐)</b> för att se era <b>±3 närmaste rivaler</b>."
    + DATUM_GUIDE_RAD,
  lageff: "<b>⚖️ Lag-effektivitet:</b> Mäter hur hårt varje aktiv medlem strider i genomsnitt per dag (kräver minst 3 aktiva spelare). Gör det rättvist att jämföra ett litet elitlag med ett stort imperium."
    + DATUM_GUIDE_RAD,
  kvantum_alla: "<b>🌀 Kvantum (Hela Sverige SE1–SE5):</b> Jämför samtliga svenska imperier utifrån Kvantumpoäng (QI). Varje 10 QI-poäng motsvarar 1 Kvantum-strid."
    + DATUM_GUIDE_RAD,
  kvantum_vald: "<b>🌀 Kvantum (Vald server):</b> Visar QI-ställningen och era ±3 närmaste rivaler på den valda servern."
    + DATUM_GUIDE_RAD,
  kvantum_topp: "<b>🌀 QI Topplista:</b> Rankar imperiernas totala Kvantumpoäng (QI) för den värld du valt i huvudfiltret ovan (välj <b>🌍 Världskampen</b> för hela Sverige SE1–SE5). Varje 10 QI-poäng motsvarar 1 Kvantum-strid."
    + DATUM_GUIDE_RAD,
  kvantum_snitt: "<b>⚡ QI per spelare:</b> Delar lagets Kvantumpoäng med antal aktiva krigare i laget (kräver minst 3 aktiva spelare). Gör det rättvist att jämföra mindre elitlag mot fulltaliga imperier."
    + DATUM_GUIDE_RAD,
  spelare: "<b>⚔️ Spelartopplista:</b> Rankar enskilda krigare efter totalstrider i perioden eller senaste dagen. Fyll i <b>Mitt spelarnamn (🎯)</b> för att se dina ±3 närmaste rivaler."
    + DATUM_GUIDE_RAD,
  medlemmar: "<b>📋 Laguppställning:</b> Bocka i 1–2 imperier i filterrutan <b>Välj imperier</b> ovanför rapporten för att visa total rankingpoäng, antal medlemmar, aktiva krigare samt hela laguppställningen spelare för spelare."
    + DATUM_GUIDE_RAD,
  effektivitet: "<b>⚡ Stridsindex:</b> Mäter stridsprestation i förhållande till spelarens storlek (stadspoäng). Gör att en flitig spelare i lägre tidsålder kan slå en jätte i Rymdhubben!"
    + DATUM_GUIDE_RAD,
  hojdpunkter: "<b>🔥 Höjdpunkter:</b> Sammanfattar periodens utropstecken (dominant, stridskung, bästa stridsindex och dagens raket) i ett färdigt format att klistra in i spelets chatt."
    + DATUM_GUIDE_RAD,
  duell: "<b>🥊 Imperieduellen:</b> Bocka i exakt <b>två imperier</b> i filterrutan <b>Välj imperier</b> ovanför rapporten (t.ex. ert eget lag och en huvudrival) för att ställa totalstrider, antal aktiva krigare, lagsnitt och starkaste enskilda dag mot varandra."
    + DATUM_GUIDE_RAD,
  form: "<b>📈 Formkurvan:</b> Jämför spelarnas dagssnitt under de senaste 3 dagarna mot resten av perioden (🔥 Het = uppåt, 📈 På gång, ❄️ Sval = lugnare tempo)."
    + DATUM_GUIDE_RAD,
  kurvor_imp: "<b>📈 Stridskurvor – Imperier:</b> Följ imperiernas utveckling dag för dag, ackumulerat eller som <b>Långtidstrend över säsonger</b>. Välj <b>🎯 Mina rivaler (±3)</b> för att isolera ert lag mot närmaste konkurrenter."
    + DATUM_GUIDE_RAD,
  kurvor_qi: "<b>🌀 Kvantumkurvor (QI):</b> Visar hur Kvantumpoängen utvecklas över tid per imperium. Klicka på valfritt lagnamn ovanför grafen för att tända eller släcka dess linje."
    + DATUM_GUIDE_RAD,
  kurvor_sp: "<b>⚔️ Stridskurvor – Spelare:</b> Jämför toppkrigare eller dina egna <b>±3 spelarrivaler</b> dag för dag eller säsong för säsong."
    + DATUM_GUIDE_RAD,
  serverpuls: "<b>💓 Serverpuls:</b> Visar hur aktiv hela servern är över tid (totalstrider, antal aktiva krigare, snitt/median per spelare samt jämförelse mellan SE1–SE5)." + DATUM_GUIDE_RAD
};

// Döljer samtliga öppna förklaringsrutor automatiskt vid flikbyte
function stangAllaForklaringsRutor() {
  ["rapportKontextHjalp", "kurvorKontextHjalp", "pulsKontextHjalp"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });
}

// Visar eller döljer inline-förklaringen för den aktiva fliken
function vaxlaRapportForklaring(targetBoxId = "rapportKontextHjalp", anchorEl = null) {
  let box = document.getElementById(targetBoxId);
  if (!box) {
    box = document.createElement("div");
    box.id = targetBoxId;
    box.style.cssText = "display:none;background:rgba(56,189,248,0.08);border:1px solid #38bdf8;border-radius:8px;padding:10px 12px;margin-bottom:10px;font-size:0.82rem;color:#e2e8f0;line-height:1.45;";
    const ref = anchorEl || document.getElementById("utskrift");
    if (ref) ref.before(box);
  }
  const skaVisas = box.style.display === "none";
  const text = FLIK_FORKLARINGAR[aktivFlik] || "Välj en flik ovan för att se statistik och kopiera färdiga rapporter till spelets chatt.";
  box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;"><div>${text}</div><button type="button" class="btn-mini" style="flex-shrink:0;" onclick="this.parentElement.parentElement.style.display='none'">✖</button></div>`;
  box.style.display = skaVisas ? "block" : "none";
}






