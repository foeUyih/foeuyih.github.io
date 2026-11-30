let aktivFlik = "imperier";

function startaApp() {
  const sasongEl = document.getElementById("sasongVal");
  const unikaSasonger = db.sasonger.length > 0
    ? db.sasonger
    : [...new Set(db.logg.map(l => l.sasongId))].map(id => ({ id, namn: id }));

  // Vänd ordningen så att nyaste (aktuell) säsong hamnar överst och väljs som standard
  const sorteradeSasonger = [...unikaSasonger].reverse();
  sasongEl.innerHTML = sorteradeSasonger.map(s => `<option value="${s.id}">${s.namn || s.id}</option>`).join("");
  sasongEl.value = sorteradeSasonger.at(0)?.id || "";

  sasongEl.onchange = () => {
    uppdateraDatumMenyer();
    byggImperieLista();
    uppdateraRapport();
  };

  document.getElementById("franDatum").onchange = uppdateraRapport;
  document.getElementById("tillDatum").onchange = uppdateraRapport;
  document.getElementById("stjarnLag").oninput = uppdateraRapport;
  document.getElementById("antalTopp").oninput = uppdateraRapport;

  uppdateraDatumMenyer();
  byggImperieLista();
  uppdateraRapport();
}

function uppdateraDatumMenyer() {
  const valdSasong = document.getElementById("sasongVal").value;
  const dagar = [...new Set(db.logg.filter(l => l.sasongId === valdSasong).map(l => l.datum))].sort();
  const franEl = document.getElementById("franDatum");
  const tillEl = document.getElementById("tillDatum");

  franEl.innerHTML = dagar.map(d => `<option value="${d}">${d}</option>`).join("");
  tillEl.innerHTML = dagar.map(d => `<option value="${d}">${d}</option>`).join("");

  if (dagar.length > 0) {
    franEl.value = dagar.at(0);
    tillEl.value = dagar.at(-1);
  }
}

function byggImperieLista() {
  const valdSasong = document.getElementById("sasongVal").value;
  const impSum = {};
  db.logg.filter(l => l.sasongId === valdSasong).forEach(l => {
    impSum[l.impId] = (impSum[l.impId] || 0) + l.strider;
  });

  const sorterade = Object.keys(impSum).sort((a, b) => impSum[b] - impSum[a]);
  const container = document.getElementById("imperieLista");

  container.innerHTML = sorterade.map(id => {
    const namn = db.imperier[id]?.namn || id;
     return `
      <div class="imp-chip" data-id="${id}" style="display:inline-flex; align-items:center; gap:6px; white-space:nowrap;">
        <label class="main-lbl" title="Visa i lista/graf" style="display:inline-flex; align-items:center; gap:4px; margin:0; cursor:pointer;">
          <input type="checkbox" class="imp-filter" value="${id}" onchange="uppdateraRapport()" style="width:auto; margin:0;">
          <span>${namn}</span>
        </label>
        <label class="par-lbl" title="Sätt ( ) runt namnet vid kopiering" style="display:inline-flex; align-items:center; gap:3px; margin:0; cursor:pointer; opacity:0.8;">
          <input type="checkbox" class="imp-paren" value="${id}" onchange="uppdateraRapport()" style="width:auto; margin:0;">
          <span>( )</span>
        </label>
      </div>`;
  }).join("");
}

function rensaVal() {
  document.querySelectorAll(".imp-filter, .imp-paren").forEach(cb => cb.checked = false);
  uppdateraRapport();
}

function bytFlik(flik, btn) {
  aktivFlik = flik;
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");

  document.getElementById("utskriftPanel").style.display =
    (flik === "kurvor" || flik === "serverpuls" || flik === "guide") ? "none" : "block";
  document.getElementById("kurvorVy").style.display = (flik === "kurvor") ? "block" : "none";
  document.getElementById("serverpulsVy").style.display = (flik === "serverpuls") ? "block" : "none";
  document.getElementById("guideVy").style.display = (flik === "guide") ? "block" : "none";

  if (flik === "guide" && !document.getElementById("guideInnehall").innerHTML.trim()) {
    visaGuideSida("imperium", document.querySelector(".guide-filter"));
  }
  uppdateraRapport();
}

function vaxlaToppPanel(panelId) {
  const el = document.getElementById(panelId);
  const skaVisas = el.style.display === "none";
  document.getElementById("panelHjalp").style.display = "none";
  document.getElementById("panelOm").style.display = "none";
  if (skaVisas) {
    el.style.display = "block";
    if (panelId === "panelOm") {
      visaGuideSida("om", null, document.getElementById("panelOmInnehall"));
    }
  }
}

function vaxlaHjalp() {
  vaxlaToppPanel("panelHjalp");
}

async function visaGuideSida(sida, btn, malEl) {
  if (btn) {
    document.querySelectorAll(".guide-filter").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  }
  const container = malEl || document.getElementById("guideInnehall");
  try {
    const res = await fetch(`pages/${sida}.html?v=${Date.now()}`);
    if (!res.ok) throw new Error();
    container.innerHTML = await res.text();
  } catch {
    container.innerHTML = `<div class="panel"><p>Kunde inte ladda <b>pages/${sida}.html</b>.</p></div>`;
  }
}

function kopieraText() {
  const text = document.getElementById("utskrift").innerText;
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById("kopieraBtn");
    const orig = btn.innerText;
    btn.innerText = "✅ Kopierat!";
    setTimeout(() => btn.innerText = orig, 1800);
  });
}

function uppdateraRapport() {
  if (!db.logg || db.logg.length === 0) return;

  if (aktivFlik === "kurvor") {
    if (typeof ritaKurvor === "function") ritaKurvor();
    return;
  }
  if (aktivFlik === "serverpuls") {
    if (typeof ritaServerpuls === "function") ritaServerpuls();
    return;
  }
  if (aktivFlik === "guide") return;

  const sasong = document.getElementById("sasongVal").value;
  const fran = document.getElementById("franDatum").value;
  const till = document.getElementById("tillDatum").value;
  const franDatum = fran <= till ? fran : till;
  const tillDatum = fran <= till ? till : fran;

  const sasongObj = db.sasonger.find(s => s.id === sasong);
  const rubrikPeriod = sasongObj?.namn || sasong;
  const sasongLogg = db.logg.filter(l => l.sasongId === sasong);
  const periodData = sasongLogg.filter(l => l.datum >= franDatum && l.datum <= tillDatum);
  const dagData = sasongLogg.filter(l => l.datum === tillDatum);
  const periodDagar = Math.max(1, new Set(periodData.map(l => l.datum)).size);
  const arEnskild = franDatum === tillDatum;

  const valdaImpIds = [...document.querySelectorAll(".imp-filter:checked")].map(cb => cb.value);
  const parentesImpIds = [...document.querySelectorAll(".imp-paren:checked")].map(cb => cb.value);
  const stjarnLag = document.getElementById("stjarnLag").value.trim().toLowerCase();
  const antalTopp = parseInt(document.getElementById("antalTopp").value, 10) || 10;

  const info = {
    sasongLogg,
    periodData,
    dagData,
    franDatum,
    tillDatum,
    periodDagar,
    arEnskild,
    rubrikPeriod,
    valdaImpIds,
    parentesImpIds,
    antalTopp,
    stjarnLag
  };

  let resultat = "";
  if (aktivFlik === "imperier" && typeof skapaImperieRapport === "function") {
    resultat = skapaImperieRapport(info);
  } else if (aktivFlik === "lageff" && typeof skapaLagEffektivitetRapport === "function") {
    resultat = skapaLagEffektivitetRapport(info);
  } else if (aktivFlik === "spelare" && typeof skapaSpelarRapport === "function") {
    resultat = skapaSpelarRapport(info);
  } else if (aktivFlik === "effektivitet" && typeof skapaEffektivitetsRapport === "function") {
    resultat = skapaEffektivitetsRapport(info);
  } else if (aktivFlik === "hojdpunkter" && typeof skapaHojdpunkterRapport === "function") {
    resultat = skapaHojdpunkterRapport(info);
  } else if (aktivFlik === "duell" && typeof skapaDuellRapport === "function") {
    resultat = skapaDuellRapport(info);
  } else if (aktivFlik === "form" && typeof skapaFormRapport === "function") {
    resultat = skapaFormRapport(info);
  }

  document.getElementById("utskrift").innerText = resultat || "Välj alternativ i menyn ovan.";
}

window.addEventListener("DOMContentLoaded", laddaData);
