/**
 * MODUL: js/core/profile-card.js
 * ANSVAR: Hämtar publika spelarprofiler, ritar klickbara spelarbrickor och öppnar spelarens Visitkort (modal).
 * SUPABASE / DATA: Läser vy_publika_profiler samt matchar mot db.spelare / db.logg.
 * BEROENDEN: config.js, api.js, formatters.js.
 * PUBLIKA FUNKTIONER: laddaPublikaProfiler(), ritaPublikaSpelarBrickor(), oppnaVisitkort()
 * ANVÄNDS AV: index.html (Spelarkorts-rad & Visitkorts-modal), data.js, auth.js.
 */

let publikaProfilerLista = [];

// --- Hämtning & cachning av publika spelarprofiler ---
async function laddaPublikaProfiler() {
  try {
    const rader = await supabaseGet("vy_publika_profiler?select=*&order=visningsnamn.asc");
    publikaProfilerLista = Array.isArray(rader) ? rader : [];
    if (typeof db !== "undefined") {
      db.profiler = {};
      publikaProfilerLista.forEach(p => {
        const nyckel = String(p.visningsnamn || "").trim().toLowerCase();
        if (nyckel) db.profiler[nyckel] = p;
      });
    }
    ritaPublikaSpelarBrickor();
  } catch (e) {
    console.warn("Kunde inte ladda publika profiler:", e);
  }
}

// --- Klickbara spelarbrickor ovanför rapportrutan ---
function ritaPublikaSpelarBrickor() {
  const box = document.getElementById("publikProfilBar");
  if (!box) return;
  if (!publikaProfilerLista.length) {
    box.style.display = "none";
    return;
  }
  const valdV = typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5";
  const filtrerade = valdV === "kamp"
    ? publikaProfilerLista
    : publikaProfilerLista.filter(p => (p.vald_varld || "").toLowerCase() === valdV);
  const listaAttVisa = filtrerade.length > 0 ? filtrerade : publikaProfilerLista;

  box.style.display = "flex";
  const chips = listaAttVisa.slice(0, 24).map(p => {
    const ikon = p.skylt_ikon ? `${escapeHtml(p.skylt_ikon)} ` : "🪪 ";
    const verif = p.ar_verifierad ? " ✅" : "";
    const imp = p.imp_namn ? ` <span style="color:#94a3b8;font-size:0.75em;">[${escapeHtml(p.imp_namn)}]</span>` : "";
    return `<button type="button" class="btn-mini" style="padding:3px 8px;font-size:0.77rem;border-color:#334155;" onclick="oppnaVisitkort('${escapeHtml(p.user_id)}')">${ikon}<b>${escapeHtml(p.visningsnamn)}</b>${verif}${imp}</button>`;
  }).join("");

  box.innerHTML = `<span style="font-size:0.77rem;color:#94a3b8;font-weight:700;white-space:nowrap;">🪪 Spelarkort (${listaAttVisa.length}):</span>${chips}`;
}

// --- Visitkorts-modal med imperiebricka, Kronjuvel & stridsstatistik ---
function oppnaVisitkort(userId) {
  const p = publikaProfilerLista.find(x => String(x.user_id) === String(userId));
  if (!p) return;

  let modal = document.getElementById("visitkortModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "visitkortModal";
    modal.style.cssText = "position:fixed;inset:0;background:rgba(2,6,23,0.78);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";
    modal.onclick = e => { if (e.target === modal) modal.style.display = "none"; };
    document.body.appendChild(modal);
  }

  let stridHtml = "";
  if (typeof db !== "undefined" && db.spelare && Array.isArray(db.logg)) {
    const sok = String(p.visningsnamn || "").trim().toLowerCase();
    const spEntry = Object.entries(db.spelare).find(([, val]) => {
      const spNamn = typeof val === "object" && val !== null ? (val.namn || "") : String(val || "");
      return spNamn.trim().toLowerCase() === sok;
    });
    if (spEntry) {
      const spId = spEntry[0];
      const fDat = document.getElementById("franDatum")?.value || ""; const tDat = document.getElementById("tillDatum")?.value || ""; const spRader = db.logg.filter(r => String(r.spelareId ?? r.spelare_id) === String(spId) && (!fDat || r.datum >= fDat) && (!tDat || r.datum <= tDat));
      const tot = spRader.reduce((s, r) => s + (Number(r.strider) || 0), 0);
      const bast = spRader.reduce((m, r) => Math.max(m, Number(r.strider) || 0), 0);
      if (tot > 0) {
        stridHtml = `<div style="margin-top:10px;padding:8px 10px;background:rgba(15,23,42,0.8);border:1px solid #334155;border-radius:8px;font-size:0.82rem;">
          <div style="color:#94a3b8;font-size:0.75rem;margin-bottom:3px;">⚔️ Stridsstatistik på ${(p.vald_varld || "SE").toUpperCase()} (vald period)</div>
          <div><b>${formateraTal(tot)}</b> strider totalt (${spRader.length} aktiva dgr) • Bästa dag: <b>${formateraTal(bast)}</b></div>
        </div>`;
      }
    }
  }

  const verif = p.ar_verifierad ? ' <span title="Verifierat konto">✅</span>' : "";
  const kopp = typeof hamtaSupporterBadge === "function" ? hamtaSupporterBadge(p.supporter_niva, true, p.supporter_till) : "";
  const skylt = p.skylt_ikon ? `<span style="font-size:1.25rem;margin-right:4px;">${escapeHtml(p.skylt_ikon)}</span>` : "🪪 ";
  const impBadge = p.imp_namn
    ? `<span style="padding:2px 8px;border-radius:999px;background:rgba(56,189,248,0.15);border:1px solid rgba(56,189,248,0.4);color:#38bdf8;font-size:0.78rem;">🛡️ ${escapeHtml(p.imp_namn)}</span>`
    : "";
  const varldBadge = `<span style="padding:2px 8px;border-radius:999px;background:rgba(148,163,184,0.15);border:1px solid #334155;color:#cbd5e1;font-size:0.78rem;">🌍 ${(p.vald_varld || "SE5").toUpperCase()}</span>`;
  const eraBadge = p.vald_era
    ? `<span style="padding:2px 8px;border-radius:999px;background:rgba(168,85,247,0.15);border:1px solid rgba(168,85,247,0.4);color:#d8b4fe;font-size:0.78rem;">🏛️ ${escapeHtml(p.vald_era)}</span>`
    : "";
  const kronjuvelHtml = p.kronjuvel
    ? `<div style="margin-top:10px;padding:8px 10px;background:rgba(234,179,8,0.08);border:1px solid rgba(234,179,8,0.35);border-radius:8px;font-size:0.83rem;color:#fef08a;">💎 <b>Kronjuvel:</b> ${escapeHtml(p.kronjuvel)}</div>`
    : "";

  modal.innerHTML = `
    <div style="background:#0f172a;border:1px solid #38bdf8;border-radius:12px;max-width:440px;width:100%;padding:16px;box-shadow:0 20px 45px rgba(0,0,0,0.65);">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid #1e293b;padding-bottom:10px;">
        <div style="font-size:1.05rem;font-weight:700;color:#f8fafc;">${skylt}${escapeHtml(p.visningsnamn)}${verif}${kopp}</div>
        <button type="button" class="btn-mini" onclick="document.getElementById('visitkortModal').style.display='none'">✖ Stäng</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;">${varldBadge}${impBadge}${eraBadge}</div>
      ${kronjuvelHtml}
      ${stridHtml}
    </div>
  `;
  modal.style.display = "flex";
}

// --- Lägger till klickbar 🪪-knapp bredvid publika spelarnamn i rapporterna (#utskrift) ---
function lankaVisitkortIUtskrift() {
  const utEl = document.getElementById("utskrift");
  if (!utEl || !publikaProfilerLista.length) return;
  let rader = utEl.innerHTML.split("\n");
  let andrad = false;

  rader = rader.map(rad => {
    if (rad.includes("══") || rad.includes("────") || rad.includes(".github.io")) return rad;
    let nyRad = rad;
    publikaProfilerLista.forEach(p => {
      const namn = escapeHtml(p.visningsnamn || "").trim();
      const uid = escapeHtml(p.user_id || "");
      if (!namn || namn.length < 2 || !uid) return;
      const markor = "oppnaVisitkort('" + uid + "')";
      if (nyRad.includes(markor)) return;

      const idxNamn = nyRad.toLowerCase().indexOf(namn.toLowerCase());
      if (idxNamn === -1) return;
      const fore = idxNamn > 0 ? nyRad[idxNamn - 1] : " ";
      const efter = nyRad[idxNamn + namn.length] || " ";
      const arOrdGrans = !/[A-Za-zÅÄÖåäö0-9_-]/.test(fore) && !/[A-Za-zÅÄÖåäö0-9_-]/.test(efter);
      if (arOrdGrans) {
        const exaktDel = nyRad.slice(idxNamn, idxNamn + namn.length);
        const btn = ' <button type="button" onclick="' + markor + '" title="Öppna Visitkort för ' + exaktDel + '" style="background:none;border:none;padding:0 2px;font-size:0.95em;cursor:pointer;vertical-align:baseline;">🪪</button>';
        nyRad = nyRad.slice(0, idxNamn) + exaktDel + btn + nyRad.slice(idxNamn + namn.length);
        andrad = true;
      }
    });
    return nyRad;
  });

  if (andrad) {
    utEl.dataset.vkLankad = "1";
    utEl.innerHTML = rader.join("\n");
  }
}

window.addEventListener("DOMContentLoaded", () => {
  setTimeout(laddaPublikaProfiler, 400);
  setInterval(lankaVisitkortIUtskrift, 900);
});
