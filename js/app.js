let aktivFlik = "imperier";

function initieraKontroller() {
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
      <div class="imp-chip" data-id="${id}">
        <label class="main-lbl" title="Visa i lista/graf">
          <input type="checkbox" class="imp-filter" value="${id}" onchange="uppdateraRapport()">
          <span>${namn}</span>
        </label>
        <label class="par-lbl" title="Sätt ( ) runt namnet vid kopiering">
          <input type="checkbox" class="imp-paren" value="${id}" onchange="uppdateraRapport()">
          <span>( )</span>
        </label>
      </div>`;
  }).join("");
}
function rensaVal() {
  document.querySelectorAll(".imp-cb, .imp-par").forEach(cb => cb.checked = false);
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
    if (typeof ritaKurva === "function") ritaKurva();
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
  const minD = fran <= till ? fran : till;
  const maxD = fran <= till ? till : fran;

  const allaDagar = [...new Set(db.logg.filter(l => l.sasongId === sasong).map(l => l.datum))].sort();
  const periodData = db.logg.filter(l => l.sasongId === sasong && l.datum >= minD && l.datum <= maxD);
  const forraDag = allaDagar[allaDagar.indexOf(minD) - 1] || null;
  const forraData = forraDag ? db.logg.filter(l => l.sasongId === sasong && l.datum === forraDag) : [];

  const valdaImp = [...document.querySelectorAll(".imp-cb:checked")].map(cb => cb.value);
  const parImp = new Set([...document.querySelectorAll(".imp-par:checked")].map(cb => cb.value));
  const stjarnLag = document.getElementById("stjarnLag").value.trim().toLowerCase();
  const antal = parseInt(document.getElementById("antalTopp").value, 10) || 10;
  const rubrikDatum = minD === maxD ? minD : `${minD} – ${maxD}`;

  const ctx = { sasong, minD, maxD, periodData, forraData, valdaImp, parImp, stjarnLag, antal, rubrikDatum, arEnDag: minD === maxD };
  let resultat = "";

  if (aktivFlik === "imperier" && typeof genereraImperieRapport === "function") {
    resultat = genereraImperieRapport(ctx);
  } else if (aktivFlik === "lageff" && typeof genereraLagSnittRapport === "function") {
    resultat = genereraLagSnittRapport(ctx);
  } else if (aktivFlik === "spelare" && typeof genereraSpelarRapport === "function") {
    resultat = genereraSpelarRapport(ctx);
  } else if (aktivFlik === "effektivitet" && typeof genereraStridsindexRapport === "function") {
    resultat = genereraStridsindexRapport(ctx);
  } else if (aktivFlik === "hojdpunkter" && typeof genereraHojdpunkterRapport === "function") {
    resultat = genereraHojdpunkterRapport(ctx);
  } else if (aktivFlik === "duell" && typeof genereraDuellRapport === "function") {
    resultat = genereraDuellRapport(ctx);
  } else if (aktivFlik === "form" && typeof genereraFormkurvaRapport === "function") {
    resultat = genereraFormkurvaRapport(ctx);
  }

  if (resultat) {
    document.getElementById("utskrift").innerText = resultat;
  }
}

window.addEventListener("DOMContentLoaded", () => {
  if (typeof hamtaData === "function") {
    hamtaData();
  } else if (typeof laddaData === "function") {
    laddaData();
  }
});

const startaApp = initieraKontroller;

