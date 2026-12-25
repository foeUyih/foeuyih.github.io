const DATUM_GUIDE_RAD = "<div style='margin-top:6px;padding-top:6px;border-top:1px solid rgba(56,189,248,0.25);color:#bae6fd;'>📅 <b>Så styr du perioden:</b> Siffrorna utgår från <b>Säsong</b>, <b>Från datum</b> och <b>Till datum</b> högst upp på sidan. Vill du jämföra ett helt valfritt datumintervall över flera säsonger väljer du <b>🌐 Alla säsonger (Totalhistorik)</b> i säsongsmenyn!</div>";

const FLIK_FORKLARINGAR = {
  total: "<b>🏆 ISF Topplista:</b> Visar imperiernas totala strider i vald period samt senaste dagens strider. Fyll i ditt imperium under <b>Eget lag (⭐)</b> för att se era <b>±3 närmaste rivaler</b>." + DATUM_GUIDE_RAD,
  lagsnitt: "<b>⚖️ Lag-effektivitet:</b> Mäter hur hårt varje aktiv medlem strider i genomsnitt per dag (kräver minst 3 aktiva spelare). Gör det rättvist att jämföra ett litet elitlag med ett stort imperium." + DATUM_GUIDE_RAD,
  kvantum_alla: "<b>🌀 Kvantum (Hela Sverige SE1–SE5):</b> Jämför samtliga svenska imperier utifrån Kvantumpoäng (QI). Varje 10 QI-poäng motsvarar 1 Kvantum-strid." + DATUM_GUIDE_RAD,
  kvantum_varld: "<b>🌀 Kvantum (Vald server):</b> Visar QI-ställningen och era ±3 närmaste rivaler på den valda servern." + DATUM_GUIDE_RAD,
  spelare: "<b>⚔️ Spelartopplista:</b> Rankar enskilda krigare efter totalstrider i perioden eller senaste dagen. Fyll i <b>Mitt spelarnamn (🎯)</b> för att se dina ±3 närmaste rivaler." + DATUM_GUIDE_RAD,
  effektivitet: "<b>⚡ Stridsindex:</b> Mäter stridsprestation i förhållande till spelarens storlek (stadspoäng). Gör att en flitig spelare i lägre tidsålder kan slå en jätte i Rymdhubben!" + DATUM_GUIDE_RAD,
  hojdpunkter: "<b>🔥 Höjdpunkter:</b> Sammanfattar periodens utropstecken (dominant, stridskung, bästa stridsindex och dagens raket) i ett färdigt format att klistra in i spelets chatt." + DATUM_GUIDE_RAD,
  duellen: "<b>⚔️ Imperieduellen:</b> Välj två imperier (t.ex. ert eget lag och en huvudrival) för att jämföra totalstrider, antal aktiva krigare, lagsnitt och starkaste enskilda dag." + DATUM_GUIDE_RAD,
  formkurva: "<b>📈 Formkurvan:</b> Jämför spelarnas dagssnitt under de senaste 3 dagarna mot resten av perioden (🔥 Het = uppåt, 📈 På gång, ❄️ Sval = lugnare tempo)." + DATUM_GUIDE_RAD,
  kurvor_imp: "<b>📈 Stridskurvor – Imperier:</b> Följ imperiernas utveckling dag för dag, ackumulerat eller som <b>Långtidstrend över säsonger</b>. Välj <b>🎯 Mina rivaler (±3)</b> för att isolera ert lag mot närmaste konkurrenter." + DATUM_GUIDE_RAD,
  kurvor_qi: "<b>🌀 Kvantumkurvor (QI):</b> Visar hur Kvantumpoängen utvecklas över tid per imperium. Klicka på valfritt lagnamn ovanför grafen för att tända eller släcka dess linje." + DATUM_GUIDE_RAD,
  kurvor_sp: "<b>⚔️ Stridskurvor – Spelare:</b> Jämför toppkrigare eller dina egna <b>±3 spelarrivaler</b> dag för dag eller säsong för säsong." + DATUM_GUIDE_RAD,
  serverpuls: "<b>💓 Serverpuls:</b> Visar hur aktiv hela servern är över tid (totalstrider, antal aktiva krigare, snitt/median per spelare samt jämförelse mellan SE1–SE5)." + DATUM_GUIDE_RAD
};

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
};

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
let aktivFlik = "imperier";
let rapportSortLage = "primar";

function bytRapportSort(lage, btn) {
  rapportSortLage = lage;
  document.querySelectorAll(".rep-sort-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  uppdateraRapport();
}

function startaApp() {
    const sasongEl = document.getElementById("sasongVal");
  const idagStr = new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD
  const unikaSasonger = db.sasonger.length > 0
    ? db.sasonger
    : [...new Set(db.logg.map(l => l.sasongId))].map(id => ({ id, namn: id }));

  const aktivaSasonger = unikaSasonger.filter(s => {
    const start = s.startDatum || s.start_datum || "";
    return !start || start <= idagStr;
  });

  const sorteradeSasonger = [...(aktivaSasonger.length > 0 ? aktivaSasonger : unikaSasonger)].reverse();
  const aktivaSasongIds = new Set([
    ...(typeof allaPoster !== "undefined" ? allaPoster : []).map(p => String(p.sasong_id ?? p.sasong ?? "")),
    ...(typeof allaKvantumPoster !== "undefined" ? allaKvantumPoster : []).map(p => String(p.sasong_id ?? p.sasong ?? ""))
  ].filter(Boolean));

  const synligaSasonger = aktivaSasongIds.size > 0
    ? sorteradeSasonger.filter(s => aktivaSasongIds.has(String(s.id)))
    : sorteradeSasonger;

  sasongEl.innerHTML = [
    `<option value="ALLA">🌐 Alla säsonger (Totalhistorik)</option>`,
    ...synligaSasonger.map(s => `<option value="${s.id}">${s.namn || s.id}</option>`)
  ].join("");
  sasongEl.value = synligaSasonger[0]?.id || "ALLA";

  // Påminnelse om att lägga in nya säsonger när sista inlagda säsong närmar sig slut
  const sistaSasong = [...unikaSasonger].sort((a, b) =>
    String(a.startDatum || a.start_datum || "").localeCompare(String(b.startDatum || b.start_datum || ""))
  ).at(-1);

  const sistaStart = sistaSasong?.startDatum || sistaSasong?.start_datum;
  if (sistaStart) {
    const startMs = new Date(`${sistaStart}T00:00:00Z`).getTime();
    const arMellan = String(sistaSasong.id || "").startsWith("M");
    const slutMs = startMs + (arMellan ? 3 : 11) * 86400000;
    const dagarKvar = Math.ceil((slutMs - Date.now()) / 86400000);

    if (dagarKvar <= 3) {
      const varningId = "sasongPaminnelse";
      let box = document.getElementById(varningId);
      if (!box) {
        box = document.createElement("div");
        box.id = varningId;
        box.style.cssText = "background:rgba(245,158,11,0.14);border:1px solid #f59e0b;color:#fde68a;padding:8px 12px;border-radius:8px;margin-bottom:10px;font-size:0.83rem;";
        sasongEl.closest(".panel, .controls, div")?.parentElement?.insertBefore(box, sasongEl.closest(".panel, .controls, div"));
      }
      box.innerHTML = `⏰ <b>Admin-påminnelse:</b> Sista inlagda säsong (<b>${sistaSasong.namn || sistaSasong.id}</b>) tar slut om <b>${Math.max(0, dagarKvar)} dagar</b>. Dags att fylla på med nya säsonger!`;
    }
  }

  sasongEl.onchange = () => {
    uppdateraDatumMenyer();
    byggImperieLista();
    uppdateraRapport();
  };

  document.getElementById("franDatum").onchange = uppdateraRapport;
  document.getElementById("tillDatum").onchange = uppdateraRapport;
  document.getElementById("antalTopp").oninput = uppdateraRapport;
  document.getElementById("stjarnLag").oninput = () => {
    byggImperieLista();
    uppdateraRapport();
  };

  uppdateraDatumMenyer();
  byggImperieLista();
  uppdateraRapport();
}

function hamtaSasongLogg(valdSasong) {
  return valdSasong === "ALLA"
    ? db.logg
    : db.logg.filter(l => l.sasongId === valdSasong);
}

function uppdateraDatumMenyer() {
  const valdSasong = document.getElementById("sasongVal").value;
  const dagar = [...new Set(hamtaSasongLogg(valdSasong).map(l => l.datum))].sort();
  const franEl = document.getElementById("franDatum");
  const tillEl = document.getElementById("tillDatum");

  franEl.innerHTML = dagar.map(d => `<option value="${d}">${d}</option>`).join("");
  tillEl.innerHTML = dagar.map(d => `<option value="${d}">${d}</option>`).join("");

  if (dagar.length > 0) {
    const arKamp = typeof hamtaValdVarld === "function" && hamtaValdVarld() === "kamp";
    franEl.value = (arKamp && dagar.includes("2026-12-03")) ? "2026-12-03" : dagar.at(0);
    tillEl.value = dagar.at(-1);
  }
}

function byggImperieLista() {
  const valdSasong = document.getElementById("sasongVal").value;
  const egetLag = (document.getElementById("stjarnLag")?.value || "").trim().toLowerCase();
  const impSum = {};

  hamtaSasongLogg(valdSasong).forEach(l => {
    if (l.impId) impSum[l.impId] = (impSum[l.impId] || 0) + l.strider;
  });

  const unikaPerNamn = new Map();
  Object.keys(impSum).forEach(id => {
    const namn = db.imperier[id]?.namn || id;
    const nyckel = namn.toLowerCase();
    const befId = unikaPerNamn.get(nyckel);
    if (!befId || impSum[id] > impSum[befId]) {
      unikaPerNamn.set(nyckel, id);
    }
  });

  const sorterade = [...unikaPerNamn.values()].sort((a, b) => {
    const namnA = db.imperier[a]?.namn || a;
    const namnB = db.imperier[b]?.namn || b;
    const arEgetA = egetLag && namnA.toLowerCase().includes(egetLag);
    const arEgetB = egetLag && namnB.toLowerCase().includes(egetLag);

    if (arEgetA !== arEgetB) return arEgetA ? -1 : 1;
    if (impSum[b] !== impSum[a]) return impSum[b] - impSum[a];
    return namnA.localeCompare(namnB, "sv", { sensitivity: "base" });
  });

  const container = document.getElementById("imperieLista");
  container.innerHTML = sorterade.map(id => {
    const namn = db.imperier[id]?.namn || id;
    return `
      <div class="imp-rad" data-namn="${namn.toLowerCase()}">
        <label><input type="checkbox" class="imp-filter" value="${id}" onchange="uppdateraRapport()"> ${namn}</label>
        <label title="Sätt ( ) runt namnet vid kopiering"><input type="checkbox" class="imp-paren" value="${id}" onchange="uppdateraRapport()"> ( )</label>
      </div>`;
  }).join("");

  filtreraImperieLista();
}

function filtreraImperieLista() {
  const sok = (document.getElementById("impSokInput")?.value || "").trim().toLowerCase();
  document.querySelectorAll("#imperieLista .imp-rad").forEach(rad => {
    const namn = rad.getAttribute("data-namn") || "";
    rad.style.display = (!sok || namn.includes(sok)) ? "flex" : "none";
  });
}

function rensaVal() {
  document.querySelectorAll(".imp-filter, .imp-paren").forEach(cb => cb.checked = false);
  uppdateraRapport();
}

const HUVUD_GRUPPER = {
  grp_imperier: [
    { id: "imperier", label: "🏆 ISF Topplista" },
    { id: "lageff", label: "⚖️ Lag-snitt" }
  ],
  grp_kvantum: [
    { id: "kvantum_alla", label: "🌍 Hela Sverige (SE1–SE5)" },
    { id: "kvantum_vald", label: "🎯 Vald server" }
  ],
  grp_spelare: [
    { id: "spelare", label: "⚔️ Topplista" },
    { id: "medlemmar", label: "📋 Laguppställning" },
    { id: "effektivitet", label: "⚡ Stridsindex" }
  ],
  grp_hojdpunkter: [
    { id: "hojdpunkter", label: "🔥 Höjdpunkter" },
    { id: "duell", label: "🥊 Duellen" },
    { id: "form", label: "📈 Formkurvan" }
  ],
  grp_kurvor: [
    { id: "kurvor_imp", label: "🏆 Imperier" },
    { id: "kurvor_qi", label: "🌀 Kvantum" },
    { id: "kurvor_sp", label: "⚔️ Spelare" },
    { id: "serverpuls", label: "💓 Serverpuls" }
  ]
};

function valjEndastMittLag() {
  const sok = (document.getElementById("stjarnLag")?.value || "").trim().toLowerCase();
  if (!sok) return alert("Skriv in ditt imperiums namn i rutan Eget lag först.");
  let traff = 0;
  document.querySelectorAll("#imperieLista .imp-rad").forEach(rad => {
    const namn = rad.getAttribute("data-namn") || "";
    const cb = rad.querySelector(".imp-filter");
    if (cb) {
      const match = namn.includes(sok);
      cb.checked = match;
      if (match) traff++;
    }
  });
  if (traff === 0) alert(`Hittade inget imperium som matchar "${sok}" i aktuell säsong.`);
  uppdateraRapport();
}

function bytHuvudFlik(gruppId, btn) {
  if (btn && btn.classList.contains("tab-btn")) { document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active")); btn.classList.add("active"); }
  if (btn) btn.classList.add("active");
  const underRad = document.getElementById("underFlikRad");
  const barn = HUVUD_GRUPPER[gruppId];
  if (barn && underRad) {
    underRad.style.display = "flex";
    underRad.innerHTML = barn.map((u, idx) =>
      `<button type="button" class="btn-mini under-tab-btn ${idx === 0 ? "active" : ""}" onclick="bytUnderFlik('${u.id}', this)">${u.label}</button>`
    ).join("");
    bytFlik(barn[0].id, btn);
  } else {
    if (underRad) underRad.style.display = "none";
    bytFlik(gruppId, btn);
  }
}

function bytUnderFlik(flik, btn) {
  document.querySelectorAll(".under-tab-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  bytFlik(flik, document.querySelector(".tab-btn.active"));
}
function bytFlik(flik, btn) {
  aktivFlik = flik; ["rapportKontextHjalp", "kurvorKontextHjalp", "pulsKontextHjalp"].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = "none"; });
  rapportSortLage = "primar";
  if (btn && btn.classList.contains("tab-btn")) { document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active")); btn.classList.add("active"); }
  if (btn) btn.classList.add("active");

  document.querySelectorAll(".rep-sort-btn").forEach((b, idx) => {
    b.classList.toggle("active", idx === 0);
  });

  const sortEl = document.getElementById("rapportSortGrupp");
  const sortFlikar = {
    imperier: ["🏆 Total", "🔥 Senaste dagen"],
    lageff: ["🎯 Period-snitt", "🔥 Dagssnitt"],
    spelare: ["🏆 Total", "🔥 Senaste dagen"],
    effektivitet: ["⚡ Periodens index", "🔥 Senaste 3 dgr"],
    medlemmar: ["🏛️ Poäng", "👥 Aktiva krigare"]
  };
  if (sortEl) {
    if (sortFlikar[flik]) {
      sortEl.style.display = "flex";
      document.getElementById("sortBtn1").innerText = sortFlikar[flik][0];
      document.getElementById("sortBtn2").innerText = sortFlikar[flik][1];
    } else {
      sortEl.style.display = "none";
    }
    const btn3 = document.getElementById("sortBtn3");
    if (btn3) btn3.style.display = "none";
  }

  document.getElementById("utskriftPanel").style.display =
    (flik.startsWith("kurvor") || flik === "serverpuls" || flik === "regler" || flik === "byggnader" || flik === "minstad") ? "none" : "block";
  document.getElementById("kurvorVy").style.display = flik.startsWith("kurvor") ? "block" : "none";
  document.getElementById("serverpulsVy").style.display = (flik === "serverpuls") ? "block" : "none";

  document.getElementById("byggnaderVy").style.display = (flik === "byggnader") ? "block" : "none";
  const minStadEl = document.getElementById("minStadVy");
  if (minStadEl) minStadEl.style.display = (flik === "minstad") ? "block" : "none";

  if (false) {
    visaGuideSida("imperium", document.querySelector(".guide-filter"));
  }
  if (flik === "byggnader" && typeof laddaByggnaderVy === "function") {
    laddaByggnaderVy();
    return;
  }
  if (flik === "minstad") {
    const arInloggad = typeof aktivAnvandare !== "undefined" && !!aktivAnvandare;
    const utEl = document.getElementById("minStadUtloggad");
    const inEl = document.getElementById("minStadInloggad");
    if (utEl) utEl.style.display = arInloggad ? "none" : "block";
    if (inEl) inEl.style.display = arInloggad ? "block" : "none";
    if (arInloggad && typeof laddaMinStad === "function") laddaMinStad();
    return;
  }
  uppdateraRapport();
}

function vaxlaToppPanel(panelId) {
  const el = document.getElementById(panelId);
  const skaVisas = el.style.display === "none";
  document.getElementById("panelHjalp").style.display = "none";
  document.getElementById("panelOm").style.display = "none";
  const authPanel = document.getElementById("panelAuth");
  if (authPanel) authPanel.style.display = "none";
  if (skaVisas) {
    el.style.display = "block";
    if (panelId === "panelHjalp") {
      visaGuideSida("hjalp", null, document.getElementById("panelHjalpInnehall"));
    } else if (panelId === "panelOm") {
      visaGuideSida("om", null, document.getElementById("panelOmInnehall"));
    }
  }
}


async function visaGuideSida(sida, btn, malEl) {
  if (btn) {
    document.querySelectorAll(".guide-filter").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  }
  const container = malEl || document.getElementById("reglerInnehall");
  try {
    const res = await fetch(`pages/${sida}.html?v=${Date.now()}`);
    if (!res.ok) throw new Error();
    container.innerHTML = await res.text();
  } catch {
    container.innerHTML = `<div class="panel"><p>Kunde inte ladda <b>pages/${sida}.html</b>.</p></div>`;
  }
}

function kopieraText(del = "alla", btnEl = null) {
  const fullText = document.getElementById("utskrift").innerText;
  let text = fullText;
  const rivalIdx = fullText.indexOf("\n════════════════════════════");
  const fotnotIdx = fullText.indexOf("\n\n────────────────────");
  const fotnot = fotnotIdx !== -1 ? fullText.slice(fotnotIdx) : "";

  if (rivalIdx !== -1 && del === "topp") {
    text = fullText.slice(0, rivalIdx) + fotnot;
  } else if (rivalIdx !== -1 && del === "rivaler") {
    const rivalDel = fotnotIdx !== -1 ? fullText.slice(rivalIdx + 30, fotnotIdx) : fullText.slice(rivalIdx + 30);
    text = rivalDel + fotnot;
  }

  navigator.clipboard.writeText(text).then(() => {
    const btn = btnEl || document.getElementById("kopieraBtn");
    if (!btn) return;
    const orig = btn.innerText;
    btn.innerText = "✅ Kopierat!";
    setTimeout(() => btn.innerText = orig, 1800);
  });
}

function uppdateraRapport() {
  if (aktivFlik === "regler" || aktivFlik === "byggnader") return;

  if (!db.logg || db.logg.length === 0) {
    document.getElementById("utskrift").innerText = `Ingen stridsstatistik inlagd för ${hamtaValdVarld().toUpperCase()} ännu.`;
    return;
  }

  if (aktivFlik.startsWith("kurvor")) {
    if (typeof ritaKurvor === "function") ritaKurvor();
    return;
  }
  if (aktivFlik === "serverpuls") {
    if (typeof ritaServerpuls === "function") ritaServerpuls();
    return;
  }

  const sasong = document.getElementById("sasongVal").value;
  const fran = document.getElementById("franDatum").value;
  const till = document.getElementById("tillDatum").value;
  const franDatum = fran <= till ? fran : till;
  const tillDatum = fran <= till ? till : fran;

  const sasongObj = db.sasonger.find(s => s.id === sasong);
  const rubrikPeriod = sasong === "ALLA" ? "Alla säsonger" : (sasongObj?.namn || sasong);
  const sasongLogg = hamtaSasongLogg(sasong);
  const periodData = sasongLogg.filter(l => l.datum >= franDatum && l.datum <= tillDatum);
  const dagData = sasongLogg.filter(l => l.datum === tillDatum);
  const periodDagar = Math.max(1, new Set(periodData.map(l => l.datum)).size);
  const arEnskild = franDatum === tillDatum;

  const valdaImpIds = [...document.querySelectorAll(".imp-filter:checked")].map(cb => cb.value);
  const parentesImpIds = [...document.querySelectorAll(".imp-paren:checked")].map(cb => cb.value);
  const stjarnLag = document.getElementById("stjarnLag").value.trim().toLowerCase(); const stjarnSpelare = (document.getElementById("stjarnSpelare")?.value || document.getElementById("profilNamnInput")?.value || "").trim().toLowerCase();
  const antalTopp = parseInt(document.getElementById("antalTopp").value, 10) || 10;

  const info = {
    sasongLogg, periodData, dagData, franDatum, tillDatum,
    periodDagar, arEnskild, rubrikPeriod, valdaImpIds,
    parentesImpIds, antalTopp, stjarnLag, stjarnSpelare, sortLage: rapportSortLage
  };

  let resultat = "";
  if ((aktivFlik === "kvantum_alla" || aktivFlik === "kvantum_vald") && typeof skapaKvantumRapport === "function") {
    resultat = skapaKvantumRapport({ ...info, qiAllaServrar: aktivFlik === "kvantum_alla" });
  } else if (aktivFlik === "imperier" && typeof skapaImperieRapport === "function") resultat = skapaImperieRapport(info);
  else if (aktivFlik === "lageff" && typeof skapaLagEffektivitetRapport === "function") resultat = skapaLagEffektivitetRapport(info);
  else if (aktivFlik === "spelare" && typeof skapaSpelarRapport === "function") resultat = skapaSpelarRapport(info);
  else if (aktivFlik === "effektivitet" && typeof skapaEffektivitetsRapport === "function") resultat = skapaEffektivitetsRapport(info);
  else if (aktivFlik === "hojdpunkter" && typeof skapaHojdpunkterRapport === "function") resultat = skapaHojdpunkterRapport(info);
  else if (aktivFlik === "medlemmar" && typeof skapaMedlemsRapport === "function") resultat = skapaMedlemsRapport(info);
  else if (aktivFlik === "duell" && typeof skapaDuellRapport === "function") resultat = skapaDuellRapport(info);
  else if (aktivFlik === "form" && typeof skapaFormRapport === "function") resultat = skapaFormRapport(info);
  document.getElementById("utskrift").innerText = resultat || "Välj alternativ i menyn ovan."; let supLegend = document.getElementById("utskriftSupLegend"); if (!supLegend) { supLegend = document.createElement("div"); supLegend.id = "utskriftSupLegend"; supLegend.style.cssText = "font-size:0.76rem;color:#94a3b8;margin-top:6px;"; document.getElementById("utskrift")?.after(supLegend); } supLegend.innerHTML = (resultat || "").includes("☕") ? "☕ <i>Supporter som bjudit portalen på kaffe via Ko-fi (Brons / Silver / Guld).</i>" : ""; const harRivaler = (resultat || "").includes("════════════════════════════\n\n══ 🎯"); const rk = document.getElementById("kopieraDelGrupp"); if (rk) rk.style.display = harRivaler ? "inline-flex" : "none";
}
window.addEventListener("DOMContentLoaded", () => {
  const varldEl = document.getElementById("varldVal");
  const sparad = localStorage.getItem("foe_vald_varld");
  if (varldEl && sparad && [...varldEl.options].some(o => o.value === sparad)) {
    varldEl.value = sparad;
  }
  bytHuvudFlik("grp_imperier", document.querySelector(".tab-btn")); laddaData();
});

// SLUT PÅ APP.JS

// --- KAKFRI BESÖKSRÄKNARE (1 LOGGNING PER KALENDERDAG) ---
async function loggaAnonymsBesok() {
  try {
    const idag = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem("foe_besok_dag") === idag) return;
    localStorage.setItem("foe_besok_dag", idag);
    await fetch(`${SUPABASE_URL}/rest/v1/besoks_logg`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ datum: idag, varld_id: typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5" })
    });
  } catch { /* Tyst fallback */ }
}















