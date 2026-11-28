let aktivFlik = "imperier";

function startaApp() {
  if (allaRader.length === 0) return;

  const dagar = allaRader.map(r => r.dag);
  document.getElementById("franDag").value = Math.min(...dagar);
  document.getElementById("tillDag").value = Math.max(...dagar);

  const impSumma = {};
  allaRader.forEach(r => {
    impSumma[r.imperium] = (impSumma[r.imperium] || 0) + r.strider;
  });
  const unikaImp = Object.keys(impSumma).sort((a, b) => impSumma[b] - impSumma[a]);

  const listaEl = document.getElementById("imperieLista");
  listaEl.innerHTML = unikaImp.map(imp => `
    <div class="imp-rad">
      <label><input type="checkbox" class="val-imp" value="${imp}" onchange="uppdateraAllt()"> ${imp}</label>
      <label><input type="checkbox" class="par-imp" value="${imp}" onchange="uppdateraAllt()"> ( )</label>
    </div>
  `).join("");

  ["franDag", "tillDag", "stjarnLag", "antalTopp"].forEach(id => {
    document.getElementById(id).addEventListener("input", uppdateraAllt);
  });

  uppdateraAllt();
}

async function visaGuideSida(filNamn, knapp) {
  if (knapp) {
    document.querySelectorAll(".guide-filter").forEach(b => b.classList.remove("active"));
    knapp.classList.add("active");
  }

  const malEl = document.getElementById("guideInnehall");
  if (!malEl) return;
  malEl.innerHTML = "<div class='panel'>Laddar...</div>";

  try {
    const svar = await fetch(`pages/${filNamn}.html?v=` + Date.now());
    if (!svar.ok) throw new Error("Kunde inte ladda sidan");
    malEl.innerHTML = await svar.text();
  } catch (e) {
    malEl.innerHTML = "<div class='panel'>Kunde inte ladda guiden.</div>";
  }
}

function bytFlik(flik, knapp) {
  aktivFlik = flik;
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  knapp.classList.add("active");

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
    const aktivKnapp = document.querySelector(".guide-filter.active");
    visaGuideSida("imperium", aktivKnapp);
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
  const franDag = parseInt(document.getElementById("franDag").value, 10) || 1;
  const tillDag = parseInt(document.getElementById("tillDag").value, 10) || 1;
  const arEnskild = franDag === tillDag;
  const stjarnLagRaw = document.getElementById("stjarnLag").value.trim();

  const info = {
    franDag,
    tillDag,
    periodDagar: Math.max(1, tillDag - franDag + 1),
    arEnskild,
    rubrikPeriod: arEnskild ? `DAG ${franDag}` : `DAG ${franDag}–${tillDag}`,
    stjarnLagRaw,
    stjarnLag: stjarnLagRaw.toLowerCase(),
    antalTopp: parseInt(document.getElementById("antalTopp").value, 10) || 10,
    valdaImp: Array.from(document.querySelectorAll(".val-imp:checked")).map(cb => cb.value),
    parentesImp: Array.from(document.querySelectorAll(".par-imp:checked")).map(cb => cb.value),
    periodData: allaRader.filter(r => r.dag >= franDag && r.dag <= tillDag),
    dagData: allaRader.filter(r => r.dag === tillDag)
  };

  let resultat = "";
  if (aktivFlik === "imperier") resultat = skapaImperieRapport(info);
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
