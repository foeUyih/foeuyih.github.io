function startaApp() {
  const sasongEl = document.getElementById("sasongVal");
  const unikaSasonger = db.sasonger.length > 0
    ? db.sasonger
    : [...new Set(db.logg.map(l => l.sasongId))].map(id => ({ id, namn: id }));

  // Vänd ordningen så att nyaste (aktuell) säsong hamnar överst och väljs som default
  const sorteradeSasonger = [...unikaSasonger].reverse();
  sasongEl.innerHTML = sorteradeSasonger.map(s => `<option value="${s.id}">${s.namn || s.id}</option>`).join("");
  sasongEl.value = sorteradeSasonger.at(0).id;

  fyllDatumMenyer();
  byggImperieValjare();
  uppdateraAllt();
}

function fyllDatumMenyer() {
  const valdSasong = document.getElementById("sasongVal").value;
  const dagar = [...new Set(db.logg.filter(l => l.sasongId === valdSasong).map(l => l.datum))].sort();
  const franEl = document.getElementById("franDatum");
  const tillEl = document.getElementById("tillDatum");

  franEl.innerHTML = dagar.map(d => `<option value="${d}">${d}</option>`).join("");
  tillEl.innerHTML = dagar.map(d => `<option value="${d}">${d}</option>`).join("");

  if (dagar.length > 0) {
    franEl.value = dagar[0];
    tillEl.value = dagar[dagar.length - 1];
  }
}

function byggImperieValjare() {
  const valdSasong = document.getElementById("sasongVal").value;
  const impSum = {};
  db.logg.filter(l => l.sasongId === valdSasong).forEach(l => {
    impSum[l.impId] = (impSum[l.impId] || 0) + l.strider;
  });

  const sorteradeImp = Object.keys(impSum).sort((a, b) => impSum[b] - impSum[a]);
  const container = document.getElementById("impCheckboxes");

  container.innerHTML = sorteradeImp.map(id => {
    const namn = db.imperier[id]?.namn || id;
    return `
      <div class="imp-chip" data-id="${id}">
        <label class="main-lbl" title="Visa i lista/graf">
          <input type="checkbox" class="imp-filter" value="${id}" onchange="uppdateraAllt()">
          <span>${namn}</span>
        </label>
        <label class="par-lbl" title="Sätt ( ) runt namnet vid kopiering">
          <input type="checkbox" class="imp-paren" value="${id}">
          <span>( )</span>
        </label>
      </div>`;
  }).join("");
}

function rensaImperieVal() {
  document.querySelectorAll(".imp-filter, .imp-paren").forEach(cb => cb.checked = false);
  uppdateraAllt();
}

function hamtaFiltreradData() {
  const sasong = document.getElementById("sasongVal").value;
  const fran = document.getElementById("franDatum").value;
  const till = document.getElementById("tillDatum").value;

  const allaDagar = [...new Set(db.logg.filter(l => l.sasongId === sasong).map(l => l.datum))].sort();
  const minD = fran <= till ? fran : till;
  const maxD = fran <= till ? till : fran;

  const periodData = db.logg.filter(l => l.sasongId === sasong && l.datum >= minD && l.datum <= maxD);
  const forraDatum = allaDagar[allaDagar.indexOf(minD) - 1] || null;
  const forraData = forraDatum ? db.logg.filter(l => l.sasongId === sasong && l.datum === forraDatum) : [];

  const valdaImp = [...document.querySelectorAll(".imp-filter:checked")].map(cb => cb.value);
  const parImp = new Set([...document.querySelectorAll(".imp-paren:checked")].map(cb => cb.value));
  const hemmaLag = document.getElementById("hemmaLag").value.trim().toLowerCase();
  const antal = parseInt(document.getElementById("antalRader").value, 10) || 10;

  return {
    sasong, minD, maxD, periodData, forraData, valdaImp, parImp, hemmaLag, antal,
    arEnDag: minD === maxD,
    datumLista: allaDagar.filter(d => d >= minD && d <= maxD)
  };
}

function uppdateraAllt() {
  if (!db.logg.length) return;
  const f = hamtaFiltreradData();
  const rubrikDatum = f.arEnDag ? f.minD : `${f.minD} – ${f.maxD}`;

  uppdateraGrundRapporter(f, rubrikDatum);
  uppdateraExtraRapporter(f, rubrikDatum);
  uppdateraLagEffektivitet(f, rubrikDatum);

  if (!document.getElementById("tab-kurvor").classList.contains("hidden")) {
    ritaKurva();
  }
  if (!document.getElementById("tab-serverpuls").classList.contains("hidden")) {
    ritaServerpuls();
  }
}

function bytFlik(flik, btn) {
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  btn.classList.add("active");
  ["rapport", "kurvor", "serverpuls", "guide"].forEach(id => {
    document.getElementById("tab-" + id).classList.toggle("hidden", id !== flik);
  });
  if (flik === "kurvor") ritaKurva();
  if (flik === "serverpuls") ritaServerpuls();
}

function toggleInfo(id) {
  const el = document.getElementById(id);
  const skaOppnas = el.classList.contains("hidden");
  ["info-hjalp", "info-om"].forEach(boxId => document.getElementById(boxId).classList.add("hidden"));
  if (skaOppnas) {
    el.classList.remove("hidden");
    if (id === "info-om") laddaSida("om", document.getElementById("info-om-innehall"));
  }
}

async function laddaSida(sida, targetEl, btn) {
  if (btn) {
    document.querySelectorAll(".guide-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  }
  const mal = targetEl || document.getElementById("guideInnehall");
  try {
    const res = await fetch(`pages/${sida}.html?v=${Date.now()}`);
    if (!res.ok) throw new Error();
    mal.innerHTML = await res.text();
  } catch {
    mal.innerHTML = `<p class="sub">Kunde inte ladda sidan <strong>pages/${sida}.html</strong>.</p>`;
  }
}

window.addEventListener("DOMContentLoaded", laddaData);
