let aktivFlik = "imperier";

function startaApp() {
  if (db.logg.length === 0) return;

  const sasongEl = document.getElementById("sasongVal");
  const unikaSasonger = db.sasonger.length > 0
    ? db.sasonger
    : [...new Set(db.logg.map(l => l.sasongId))].map(id => ({ id, namn: id }));

  // Vänd ordningen så att nyaste (aktuell) säsong hamnar överst och väljs som default
  const sorteradeSasonger = [...unikaSasonger].reverse();
  sasongEl.innerHTML = sorteradeSasonger.map(s => `<option value="${s.id}">${s.namn || s.id}</option>`).join("");
  sasongEl.value = sorteradeSasonger.at(0).id;


  sasongEl.addEventListener("change", () => {
    fyllDatumMenyer();
    uppdateraAllt();
  });

  fyllDatumMenyer();
  fyllImperieLista();

  ["franDatum", "tillDatum", "stjarnLag", "antalTopp"].forEach(id => {
    document.getElementById(id).addEventListener("input", uppdateraAllt);
  });

  uppdateraAllt();
}

function fyllDatumMenyer() {
  const valdSasong = document.getElementById("sasongVal").value;
  const sasongLogg = db.logg.filter(l => l.sasongId === valdSasong);
  const datumLista = [...new Set(sasongLogg.map(l => l.datum))].sort();

  const franEl = document.getElementById("franDatum");
  const tillEl = document.getElementById("tillDatum");

  const optionsHtml = datumLista.map(d => `<option value="${d}">${d}</option>`).join("");
  franEl.innerHTML = optionsHtml;
  tillEl.innerHTML = optionsHtml;

  if (datumLista.length > 0) {
    franEl.value = datumLista.at(0);
    tillEl.value = datumLista.at(-1);
  }
}

function fyllImperieLista() {
  const impSumma = {};
  db.logg.forEach(l => {
    impSumma[l.impId] = (impSumma[l.impId] || 0) + l.strider;
  });

  const sorteradeImpIds = Object.keys(db.imperier).sort((a, b) => (impSumma[b] || 0) - (impSumma[a] || 0));

  const listaEl = document.getElementById("imperieLista");
  listaEl.innerHTML = sorteradeImpIds.map(id => {
    const impNamn = db.imperier[id]?.namn || id;
    return `
      <div class="imp-rad">
        <label><input type="checkbox" class="val-imp" value="${id}" onchange="uppdateraAllt()"> ${impNamn}</label>
        <label><input type="checkbox" class="par-imp" value="${id}" onchange="uppdateraAllt()"> ( )</label>
      </div>
    `;
  }).join("");
}

async function vaxlaToppPanel(panelId) {
  const hjalpEl = document.getElementById("panelHjalp");
  const omEl = document.getElementById("panelOm");
  const malEl = document.getElementById(panelId);
  if (!malEl) return;

  const skaOppnas = malEl.style.display === "none";

  // Stäng båda först så att de aldrig krockar
  if (hjalpEl) hjalpEl.style.display = "none";
  if (omEl) omEl.style.display = "none";

  if (skaOppnas) {
    malEl.style.display = "block";
    if (panelId === "panelOm") {
      const innehallEl = document.getElementById("panelOmInnehall");
      if (innehallEl && !innehallEl.dataset.laddad) {
        try {
          const svar = await fetch("pages/om.html?v=" + Date.now());
          if (!svar.ok) throw new Error("Kunde inte ladda pages/om.html");
          innehallEl.innerHTML = await svar.text();
          innehallEl.dataset.laddad = "ja";
        } catch (e) {
          innehallEl.innerHTML = `<span style="color:#f59e0b;">⚠️ ${e.message}</span>`;
        }
      }
    }
  }
}

async function visaGuideSida(filNamn, knapp) {
  document.querySelectorAll(".guide-filter").forEach(b => b.classList.remove("active"));
  if (knapp) {
    knapp.classList.add("active");
  } else {
    const match = document.querySelector(`.guide-filter[data-sida="${filNamn}"]`);
    if (match) match.classList.add("active");
  }

  const malEl = document.getElementById("guideInnehall");
  if (!malEl) return;
  malEl.innerHTML = "<div class='panel'>Laddar...</div>";

  try {
    const svar = await fetch(`pages/${filNamn}.html?v=` + Date.now());
    if (!svar.ok) throw new Error(`Kunde inte hitta pages/${filNamn}.html (404)`);
    malEl.innerHTML = await svar.text();
  } catch (e) {
    malEl.innerHTML = `<div class='panel' style='color:#f59e0b;'>⚠️ ${e.message} – kontrollera att filen ligger i mappen <b>pages/</b> med små bokstäver.</div>`;
  }
}

function bytFlik(flik, knapp, startGuideSida = "imperium") {
  aktivFlik = flik;
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  if (knapp) knapp.classList.add("active");

  const utskriftPanel = document.getElementById("utskriftPanel");
  const kurvorVy = document.getElementById("kurvorVy");
  const guideVy = document.getElementById("guideVy");

  utskriftPanel.style.display = "none";
  kurvorVy.style.display = "none";
  guideVy.style.display = "none";

  if (flik === "kurvor") {
    kurvorVy.style.display = "block";
    if (typeof ritaKurva === "function") ritaKurva();
  } else if (flik === "guide") {
    guideVy.style.display = "block";
    visaGuideSida(startGuideSida, null);
  } else {
    utskriftPanel.style.display = "block";
    uppdateraUtskrift();
  }
}

function rensaVal() {
  document.querySelectorAll(".val-imp, .par-imp").forEach(cb => cb.checked = false);
  uppdateraAllt();
}

function uppdateraAllt() {
  if (aktivFlik === "kurvor") {
    if (typeof ritaKurva === "function") ritaKurva();
  } else if (aktivFlik !== "guide") {
    uppdateraUtskrift();
  }
}

function uppdateraUtskrift() {
  const valdSasong = document.getElementById("sasongVal").value;
  const franDatum = document.getElementById("franDatum").value;
  const tillDatum = document.getElementById("tillDatum").value;
  const arEnskild = franDatum === tillDatum;
  const stjarnLagRaw = document.getElementById("stjarnLag").value.trim();

  const sasongLogg = db.logg.filter(l => l.sasongId === valdSasong);
  const periodData = sasongLogg.filter(l => l.datum >= franDatum && l.datum <= tillDatum);
  const dagData = sasongLogg.filter(l => l.datum === tillDatum);
  const unikaDagarIPeriod = new Set(periodData.map(l => l.datum));

  const info = {
    valdSasong,
    sasongLogg,
    franDatum,
    tillDatum,
    periodDagar: Math.max(1, unikaDagarIPeriod.size),
    arEnskild,
    rubrikPeriod: arEnskild ? franDatum : `${franDatum} – ${tillDatum}`,
    stjarnLagRaw,
    stjarnLag: stjarnLagRaw.toLowerCase(),
    antalTopp: parseInt(document.getElementById("antalTopp").value, 10) || 10,
    valdaImpIds: Array.from(document.querySelectorAll(".val-imp:checked")).map(cb => cb.value),
    parentesImpIds: Array.from(document.querySelectorAll(".par-imp:checked")).map(cb => cb.value),
    periodData,
    dagData
  };

  let resultat = "";
  if (aktivFlik === "imperier") resultat = skapaImperieRapport(info);
  else if (aktivFlik === "lageff") resultat = skapaLagEffektivitetRapport(info);
  else if (aktivFlik === "spelare") resultat = skapaSpelarRapport(info);
  else if (aktivFlik === "effektivitet") resultat = skapaEffektivitetsRapport(info);
  else if (aktivFlik === "hojdpunkter") resultat = skapaHojdpunkterRapport(info);
  else if (aktivFlik === "duell") resultat = skapaDuellRapport(info);
  else if (aktivFlik === "form") resultat = skapaFormRapport(info);

  document.getElementById("utskrift").textContent = resultat;
}

function kopieraText() {
  const text = document.getElementById("utskrift").textContent;
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById("kopieraBtn");
    btn.textContent = "✅ Kopierat!";
    setTimeout(() => { btn.textContent = "📋 Kopiera till spelet"; }, 2500);
  });
}
laddaData();
