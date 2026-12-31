/**
 * MODUL: js/core/navigation.js
 * ANSVAR: Flik- och underflikshantering (HUVUD_GRUPPER), topp-paneler (Hjälp, Om, Konto) samt inladdning av handbokssidor.
 * SUPABASE / DATA: Hämtar statiska HTML-fragment ur pages/*.html via fetch().
 * BEROENDEN: ui-help.js, app.js (uppdateraRapport), buildings-katalog.js, city-data.js.
 * ANVÄNDS AV: index.html (huvudflikar, underflikar, toppknappar) samt charts.js (snabbKurvFraga).
 */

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

// Växlar mellan de 7 huvudflikarna och ritar ut eventuella underflikar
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
// Aktiverar vald rapport-, kurv- eller stadsvy och döljer övriga paneler
function bytFlik(flik, btn) {
  aktivFlik = flik; if (typeof stangAllaForklaringsRutor === "function") stangAllaForklaringsRutor();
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

    const arStadsFlik = (flik === "byggnader" || flik === "minstad");
  const filterPanel = document.getElementById("varldVal")?.closest(".panel");
  if (filterPanel) filterPanel.style.display = arStadsFlik ? "none" : "block";
  if (typeof uppdateraGlobalTicker === "function") uppdateraGlobalTicker();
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

// Kopierar hela rapporten, enbart topplistan eller enbart rivalerna


// --- Hopfällbar Lagchatt för lugnare startsida (PC & mobil) ---
function vaxlaLagChatt() {
  const chattPanel = document.querySelector("h2.info-rubrik")?.closest(".panel")
    ? [...document.querySelectorAll(".panel")].find(p => p.textContent.includes("💬 Lagchatt"))
    : null;
  if (!chattPanel) return;
  const kropp = chattPanel.querySelectorAll(":scope > div:not(.imp-header)");
  const arDold = chattPanel.dataset.collapsed === "1";
  kropp.forEach(el => { el.style.display = arDold ? "" : "none"; }); const upBtn = chattPanel.querySelector("button[onclick*='laddaMeddelanden']"); if (upBtn) upBtn.style.display = arDold ? "inline-flex" : "none"; const upBtn = chattPanel.querySelector("button[onclick*='laddaMeddelanden']"); if (upBtn) upBtn.style.display = arDold ? "inline-flex" : "none"; const upBtn = chattPanel.querySelector("button[onclick*='laddaMeddelanden']"); if (upBtn) upBtn.style.display = arDold ? "inline-flex" : "none";
  chattPanel.dataset.collapsed = arDold ? "0" : "1";
  const btn = document.getElementById("btnVaxlaChatt");
  if (btn) btn.textContent = arDold ? "▾ Dölj chatt" : "▸ Öppna chatt";
}

window.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    const chattPanel = [...document.querySelectorAll(".panel")].find(p => p.querySelector("h2")?.textContent?.includes("💬 Lagchatt"));
    if (!chattPanel) return;
    const hdr = chattPanel.querySelector(".imp-header");
    if (hdr && !document.getElementById("btnVaxlaChatt")) {
      const btn = document.createElement("button");
      btn.id = "btnVaxlaChatt";
      btn.type = "button";
      btn.className = "btn-mini";
      btn.textContent = "▸ Öppna chatt";
      btn.onclick = vaxlaLagChatt;
      hdr.appendChild(btn);
      chattPanel.querySelectorAll(":scope > div:not(.imp-header)").forEach(el => { el.style.display = "none"; }); const upBtn = chattPanel.querySelector("button[onclick*='laddaMeddelanden']"); if (upBtn) upBtn.style.display = "none"; const upBtn = chattPanel.querySelector("button[onclick*='laddaMeddelanden']"); if (upBtn) upBtn.style.display = "none"; const upBtn = chattPanel.querySelector("button[onclick*='laddaMeddelanden']"); if (upBtn) upBtn.style.display = "none";
      chattPanel.dataset.collapsed = "1";
    }
  }, 500);
});




