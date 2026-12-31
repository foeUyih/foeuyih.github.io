/**
 * MODUL: js/core/ui-polish.js
 * ANSVAR: Hanterar bakgrundsdimma för svävande topp-modaler (#panelAuth, #panelHjalp,
 *         #panelOm, #panelFeedback), smälter ihop filterpanelen med arbetsytan
 *         samt lägger till hopfällbara extra-filter på mobil (< 768px).
 * BEROENDEN: css/ui-calm.css.
 * ANVÄNDS AV: index.html.
 */

function synkaModalBackdrop() {
  const ids = ["panelAuth", "panelHjalp", "panelOm", "panelFeedback"];
  const nagonOppen = ids.some(id => {
    const el = document.getElementById(id);
    return el && el.style.display !== "none" && el.style.display !== "";
  });

  let dim = document.getElementById("modalBackdropDim");
  if (!dim) {
    dim = document.createElement("div");
    dim.id = "modalBackdropDim";
    dim.style.cssText = "position:fixed;inset:0;background:rgba(2,6,23,0.78);z-index:9400;display:none;";
    dim.onclick = () => {
      ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = "none";
      });
      dim.style.display = "none";
    };
    document.body.appendChild(dim);
  }
  dim.style.display = nagonOppen ? "block" : "none";
}

function initMobilFilterOchSammansmaltning() {
  const varldSel = document.getElementById("varldVal");
  const filterPanel = varldSel ? varldSel.closest(".panel") : null;
  if (!filterPanel) return;

  // 1. Markera filterpanelen så den smälter ihop med rapport-/kurvytan under
  filterPanel.classList.add("filter-panel-kopplad");

  // 2. Lägg till "Fler filter"-knapp för mobilskärmar (< 768px)
  const extraIds = ["franDatum", "tillDatum", "stjarnSpelare", "antalTopp"];
  const extraBoxar = extraIds
    .map(id => document.getElementById(id)?.parentElement)
    .filter(Boolean);
  const impListaEl = document.getElementById("imperieLista")?.parentElement;
  if (impListaEl) extraBoxar.push(impListaEl);

  if (extraBoxar.length > 0 && !document.getElementById("btnMobilFlerFilter")) {
    extraBoxar.forEach(b => b.classList.add("mobil-extra-filter-dold"));
    const forstaRad = filterPanel.querySelector(".row");
    if (forstaRad) {
      const btn = document.createElement("button");
      btn.id = "btnMobilFlerFilter";
      btn.type = "button";
      btn.className = "btn-mini";
      btn.style.cssText = "margin-top:6px;";
      btn.textContent = "🎛️ Fler filter ▾";
      btn.onclick = () => {
        const arDold = extraBoxar[0].classList.contains("mobil-extra-filter-dold");
        extraBoxar.forEach(b => b.classList.toggle("mobil-extra-filter-dold", !arDold));
        btn.textContent = arDold ? "🎛️ Färre filter ▴" : "🎛️ Fler filter ▾";
      };
      // Visa bara knappen på mobilskärmar via enkel media-koll
      const uppdateraKnappSynlighet = () => {
        btn.style.display = window.innerWidth <= 768 ? "inline-flex" : "none";
      };
      uppdateraKnappSynlighet();
      window.addEventListener("resize", uppdateraKnappSynlighet);
      forstaRad.after(btn);
    }
  }
}

// --- Gemensam flikrad överst inuti de 4 svävande rutorna (Profil, Guide, Om, Feedback) ---
function oppnaSvaevandeFlik(malId) {
  const ids = ["panelAuth", "panelHjalp", "panelOm", "panelFeedback"];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = (id === malId) ? "block" : "none";
  });
  if (malId === "panelAuth" && typeof ritaAuthStatus === "function") {
    ritaAuthStatus();
    if (typeof uppdateraProfilStadMini === "function") uppdateraProfilStadMini();
  } else if (malId === "panelHjalp" && typeof visaGuideSida === "function") {
    visaGuideSida("hjalp", null, document.getElementById("panelHjalpInnehall"));
  } else if (malId === "panelOm" && typeof visaGuideSida === "function") {
    visaGuideSida("om", null, document.getElementById("panelOmInnehall"));
  } else if (malId === "panelFeedback" && typeof laddaPublikFeedbackLista === "function") {
    laddaPublikFeedbackLista();
  }
  synkaModalBackdrop();
}

function injiceraModalFlikRader() {
  const flikar = [
    { id: "panelAuth", label: "👤 Profil" },
    { id: "panelHjalp", label: "📖 Guide" },
    { id: "panelOm", label: "ℹ️ Om" },
    { id: "panelFeedback", label: "💡 Feedback" }
  ];
  flikar.forEach(f => {
    const panel = document.getElementById(f.id);
    if (!panel || panel.querySelector(".modal-top-tabs")) return;
    const rad = document.createElement("div");
    rad.className = "modal-top-tabs";
    rad.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;padding-bottom:8px;margin-bottom:10px;border-bottom:1px solid #334155;";
    rad.innerHTML = flikar.map(item => {
      const aktiv = item.id === f.id;
      const bg = aktiv ? "background:rgba(56,189,248,0.22);border-color:#38bdf8;color:#f8fafc;font-weight:700;" : "opacity:0.82;";
      return `<button type="button" class="btn-mini" style="${bg}" onclick="oppnaSvaevandeFlik('${item.id}')">${item.label}</button>`;
    }).join("");
    const hdr = panel.querySelector(".imp-header");
    if (hdr) hdr.after(rad);
    else panel.insertBefore(rad, panel.firstChild);
  });
}
window.addEventListener("DOMContentLoaded", () => {
  injiceraModalFlikRader();
  initMobilFilterOchSammansmaltning();
  ["panelAuth", "panelHjalp", "panelOm", "panelFeedback"].forEach(id => {
    const el = document.getElementById(id);
    if (el && typeof MutationObserver !== "undefined") {
      new MutationObserver(synkaModalBackdrop).observe(el, { attributes: true, attributeFilter: ["style"] });
    }
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      const dim = document.getElementById("modalBackdropDim");
      if (dim && dim.style.display === "block") dim.click();
    }
  });
});


