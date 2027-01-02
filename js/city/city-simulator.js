/**
 * ============================================================================
 * MODUL: js/city/city-simulator.js
 * ANSVAR: Byt-simulator ("Jag vann ny byggnad – vad ska ut?") och verkställande
 *         av byggnadsbyte direkt mot user_stad i Supabase.
 * BEROENDEN: stadByggnadLista, stadRader, aktivAnvandare (city-data.js / auth.js),
 *            hamtaStadEraFaktor, arMaktigByggnad, stangOvrigaStadPaneler
 * PUBLIKA FUNKTIONER: vaxlaBytSimulator(), fyllBytSimDropdown(),
 *                     fyllBytSimUtDropdown(), uppdateraBytUtMaxAntal(),
 *                     korBytSimulator(), genomforBytSimulator()
 * ============================================================================
 */
let aktivtBytForslag = null;

function forifyllBytLedigaRutor(tvinga = false) {
  const inp = document.getElementById("stadBytLedigt");
  if (!inp) return;
  if (!tvinga && inp.dataset.anvandarAndrad === "1") return;
  try {
    const ins = JSON.parse(localStorage.getItem("foe_json_insikter") || "{}");
    if (ins.ledigaRutor !== null && ins.ledigaRutor !== undefined && Number(ins.totUpplastaRutor) > 0) {
      inp.value = Math.max(0, Number(ins.ledigaRutor) || 0);
    }
  } catch {}
}
function vaxlaBytSimulator() {
  const box = document.getElementById("stadBytSimBox");
  if (!box) return;
  const skaVisas = window.getComputedStyle(box).display === "none";
  if (skaVisas) {
    stangOvrigaStadPaneler("stadBytSimBox");
    forifyllBytLedigaRutor(false);
    fyllBytSimDropdown("");
    fyllBytSimUtDropdown("");
    korBytSimulator();
  }
  box.style.display = skaVisas ? "block" : "none";
}

function fyllBytSimDropdown(sokText = "") {
  const sel = document.getElementById("stadBytVal");
  if (!sel) return;
  const q = sokText.trim().toLowerCase();
  const filtrerade = stadByggnadLista
    .filter(b => !arMaktigByggnad(b.era))
    .filter(b => !q || (b.namn || "").toLowerCase().includes(q));

  sel.innerHTML = filtrerade.map(b => {
    const ef = hamtaStadEraFaktor(b.era);
    const eff = (Number(b.eff_per_ruta || 0) * ef).toFixed(1).replace(".", ",");
    const yta = Number(b.effektiv_yta || 0).toFixed(0);
    return `<option value="${b.id}">In: ${escapeHtml(b.namn)} (${yta} rutor • ${eff} Eff/r)</option>`;
  }).join("") || `<option value="">Inga träffar</option>`;

  korBytSimulator();
}

function fyllBytSimUtDropdown(sokText = "") {
  const sel = document.getElementById("stadBytUtVal");
  if (!sel) return;
  const q = sokText.trim().toLowerCase();
  const mina = stadRader
    .filter(r => !arMaktigByggnad(r.era) && (Number(r.antal) || 0) > 0)
    .filter(r => !q || (r.namn || "").toLowerCase().includes(q))
    .sort((a, b) => (Number(a.eff_per_ruta) || 0) - (Number(b.eff_per_ruta) || 0));

  const autoOpt = `<option value="auto">🤖 Auto: Riv svagaste byggnaderna automatiskt</option>`;
  const minaOpts = mina.map(r => {
    const ef = hamtaStadEraFaktor(r.era);
    const eff = (Number(r.eff_per_ruta || 0) * ef).toFixed(1).replace(".", ",");
    const yta = Number(r.effektiv_yta || 0).toFixed(0);
    return `<option value="${r.id}">Ut: ${r.antal}× ${escapeHtml(r.namn)} (${yta} rutor/st • ${eff} Eff/r)</option>`;
  }).join("");

  sel.innerHTML = autoOpt + minaOpts;
  uppdateraBytUtMaxAntal();
}

function uppdateraBytUtMaxAntal() {
  const utVal = document.getElementById("stadBytUtVal")?.value || "auto";
  const antInp = document.getElementById("stadBytUtAntal");
  if (antInp) {
    if (utVal === "auto") {
      antInp.disabled = true;
      antInp.value = 1;
    } else {
      const rad = stadRader.find(r => String(r.id) === String(utVal));
      const maxAnt = Math.max(1, Number(rad?.antal) || 1);
      antInp.disabled = false;
      antInp.max = maxAnt;
      if (Number(antInp.value) > maxAnt) antInp.value = maxAnt;
    }
  }
  korBytSimulator();
}

function korBytSimulator() {
  const resEl = document.getElementById("stadBytResultat");
  const nyId = Number(document.getElementById("stadBytVal")?.value);
  const utVal = document.getElementById("stadBytUtVal")?.value || "auto";
  const utInp = document.getElementById("stadBytUtAntal");
  let utMaxAntal = Math.max(1, parseInt(utInp?.value, 10) || 1);
  if (utVal !== "auto") {
    const valdRad = stadRader.find(r => String(r.id) === String(utVal));
    const maxIStad = Math.max(1, Number(valdRad?.antal) || 1);
    if (utMaxAntal > maxIStad) {
      utMaxAntal = maxIStad;
      if (utInp) utInp.value = maxIStad;
    }
  }
  const nyAntal = Math.max(1, parseInt(document.getElementById("stadBytAntal")?.value, 10) || 1);
  const ledigYta = Math.max(0, Number(document.getElementById("stadBytLedigt")?.value) || 0);
  if (!resEl || !nyId) return;

  const nyBygg = stadByggnadLista.find(b => b.id === nyId);
  if (!nyBygg) return;

  const efNy = hamtaStadEraFaktor(nyBygg.era);
  const behovYta = (Number(nyBygg.effektiv_yta) || 0) * nyAntal;
  const attFrigora = Math.max(0, behovYta - ledigYta);
  const nyIsfTot = (Number(nyBygg.er_isf_tot) || 0) * efNy * behovYta;
  const nyFpTot = (Number(nyBygg.fp) || 0) * nyAntal;

  const katKarta = new Map(stadByggnadLista.map(b => [b.id, b]));
  const enheter = [];
  stadRader.forEach(r => {
    if (arMaktigByggnad(r.era)) return;
    const kat = katKarta.get(r.byggnad_id);
    if (kat?.verifierad === false && Number(r.eff_per_ruta) === 0) return;
    const ef = hamtaStadEraFaktor(r.era);
    const yta1 = Number(r.effektiv_yta) || 1;
    const effPerRuta = (Number(r.eff_per_ruta) || 0) * ef;
    const isfPerRuta = (Number(r.er_isf_tot) || 0) * ef;
    const arValdRad = utVal !== "auto" && String(r.id) === String(utVal);
    for (let i = 0; i < (Number(r.antal) || 0); i++) {
      enheter.push({
        radId: r.id,
        byggnadId: r.byggnad_id,
        namn: r.namn,
        yta: yta1,
        isfTot: isfPerRuta * yta1,
        fp: Number(r.fp) || 0,
        effPerRuta,
        qiAtg: Number(r.qi_atgarder ?? kat?.qi_atgarder ?? 0),
        arValdUt: arValdRad && i < utMaxAntal
      });
    }
  });

  enheter.sort((a, b) => {
    if (a.arValdUt !== b.arValdUt) return a.arValdUt ? -1 : 1;
    const skyddA = (a.qiAtg > 0 ? 5000 : 0) + ((a.fp / Math.max(1, a.yta)) * 18);
    const skyddB = (b.qiAtg > 0 ? 5000 : 0) + ((b.fp / Math.max(1, b.yta)) * 18);
    return (a.effPerRuta + skyddA) - (b.effPerRuta + skyddB);
  });

  let frigjordYta = 0, bortIsfTot = 0, bortFpTot = 0;
  const rivLista = new Map();
  for (const e of enheter) {
    if (utVal !== "auto") {
      if (!e.arValdUt) continue;
    } else {
      if (frigjordYta >= attFrigora) break;
    }
    frigjordYta += e.yta;
    bortIsfTot += e.isfTot;
    bortFpTot += e.fp;
    const bef = rivLista.get(e.radId) || { radId: e.radId, byggnadId: e.byggnad_id, namn: e.namn, antal: 0, yta: e.yta, qiAtg: e.qiAtg, fp: e.fp };
    bef.antal += 1;
    rivLista.set(e.radId, bef);
  }

  if (stadRader.length === 0) {
    const valEra = typeof stadValdEra !== "undefined" ? stadValdEra : "Rymdhubben";
    const efEra = hamtaStadEraFaktor(valEra);
    const katEv = stadByggnadLista.filter(b => b.verifierad !== false && !arMaktigByggnad(b.era) && Number(b.effektiv_yta) > 0);
    const snittIsfPerR = katEv.length > 0 ? katEv.reduce((s, b) => s + (Number(b.er_isf_tot) || 0), 0) / katEv.length : 0;
    const snittFpPerR = katEv.length > 0 ? katEv.reduce((s, b) => s + ((Number(b.fp) || 0) / Math.max(1, Number(b.effektiv_yta) || 1)), 0) / katEv.length : 0;
    const jmfIsf = Math.round(snittIsfPerR * efEra * behovYta);
    const jmfFp = Math.round(snittFpPerR * efEra * behovYta);
    const dIsf = Math.round(nyIsfTot - jmfIsf);
    const dFp = Math.round(nyFpTot - jmfFp);
    resEl.innerHTML = `<div style="background:rgba(30,41,59,0.7);border-radius:6px;padding:8px;">
      <div style="margin-bottom:4px;"><b>In:</b> ${nyAntal}× ${escapeHtml(nyBygg.namn)} (${behovYta.toFixed(0)} rutor)</div>
      <div style="color:#94a3b8;font-size:0.8rem;margin-bottom:6px;">📊 Du har ingen stad sparad ännu — jämförs mot en genomsnittsbyggnad i <b>${escapeHtml(valEra)}</b> (${behovYta.toFixed(0)} rutor):</div>
      <div style="border-top:1px solid #334155;padding-top:6px;display:flex;gap:14px;flex-wrap:wrap;">
        <span>🛡️ ISF vs snitt: <b style="color:${dIsf >= 0 ? "#6ee7b7" : "#f87171"};">${dIsf >= 0 ? "+" : ""}${dIsf.toLocaleString("sv-SE")}%</b></span>
        <span>📚 FP/dygn vs snitt: <b style="color:${dFp >= 0 ? "#6ee7b7" : "#f87171"};">${dFp >= 0 ? "+" : ""}${dFp.toLocaleString("sv-SE")} FP</b></span>
      </div>
    </div>`;
    return;
  }

  if (frigjordYta < attFrigora) {
    aktivtBytForslag = null;
    const saknas = Math.ceil(attFrigora - frigjordYta);
    resEl.innerHTML = `<p style="color:#f87171;margin:4px 0;font-weight:600;">⛔ Otillräcklig yta: Du frigör ${frigjordYta.toFixed(0)} rutor (+ ${ledigYta} lediga), men behöver ${behovYta.toFixed(0)} rutor (saknar ${saknas} rutor). Öka antal ut, öka lediga rutor eller minska antal nya byggnader.</p>`;
    return;
  }

  const diffIsf = Math.round(nyIsfTot - bortIsfTot);
  const diffFp = Math.round(nyFpTot - bortFpTot);
  const overskott = (ledigYta + frigjordYta) - behovYta;
  const isfFarg = diffIsf >= 0 ? "#6ee7b7" : "#f87171";
  const fpFarg = diffFp >= 0 ? "#6ee7b7" : "#f87171";

  aktivtBytForslag = {
    nyByggnadId: nyBygg.id,
    nyNamn: nyBygg.namn,
    nyAntal,
    behovYta,
    frigjordYta,
    attRiva: Array.from(rivLista.values())
  };

  const rivRader = aktivtBytForslag.attRiva.map(info => {
    const varningar = []; if (info.qiAtg > 0) varningar.push(`⚡+${info.qiAtg}/h`); if ((info.fp * info.antal) >= 40) varningar.push(`📚 ${Math.round(info.fp * info.antal)} FP/dag`); const qWarn = varningar.length > 0 ? ` <span style="color:#fbbf24;">(⚠️ ger ${varningar.join(", ")})</span>` : "";
    return `<li><b>${info.antal}× ${escapeHtml(info.namn)}</b> (${(info.antal * info.yta).toFixed(0)} rutor)${qWarn}</li>`;
  }).join("");

  const rivSektion = (attFrigora === 0 && rivLista.size === 0)
    ? `<div style="color:#6ee7b7;margin-bottom:6px;">✨ Får plats direkt på dina ${ledigYta} lediga rutor (${overskott.toFixed(0)} rutor kvar)!</div>`
    : `<div style="margin-bottom:4px;"><b>Riv för att frigöra plats (${frigjordYta.toFixed(0)} rutor${ledigYta > 0 ? ` + ${ledigYta} lediga` : ""}${overskott > 0 ? `, +${overskott.toFixed(0)} över` : ""}):</b></div>
       <ul style="margin:0 0 6px 18px;padding:0;">${rivRader}</ul>`;

  resEl.innerHTML = `
    <div style="background:rgba(30,41,59,0.7);border-radius:6px;padding:8px;">
      <div style="margin-bottom:4px;"><b>In:</b> ${nyAntal}× ${escapeHtml(nyBygg.namn)} (${behovYta.toFixed(0)} rutor)</div>
      ${rivSektion}
      <div style="border-top:1px solid #334155;padding-top:6px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <div style="display:flex;gap:14px;flex-wrap:wrap;">
          <span>🛡️ ISF-förändring: <b style="color:${isfFarg};">${diffIsf >= 0 ? "+" : ""}${diffIsf.toLocaleString("sv-SE")}%</b></span>
          <span>📚 FP-förändring: <b style="color:${fpFarg};">${diffFp >= 0 ? "+" : ""}${diffFp.toLocaleString("sv-SE")} FP/dygn</b></span>
        </div>
        <button type="button" class="btn-mini" onclick="genomforBytSimulator()">${aktivtBytForslag.attRiva.length === 0 ? "✅ Lägg in på lediga rutor (ingen rivning)" : "✅ Genomför bytet i Min stad"}</button>
      </div>
    </div>`;
}


async function genomforBytSimulator() {
  if (!aktivAnvandare || !aktivtBytForslag) return;
  const { nyByggnadId, nyNamn, nyAntal, attRiva } = aktivtBytForslag;

  try {
    for (const riv of attRiva) {
      const befRad = stadRader.find(r => r.id === riv.radId);
      if (!befRad) continue;
      const bId = riv.byggnadId || befRad.byggnad_id;
      const nyttAntal = (Number(befRad.antal) || 0) - riv.antal;
      if (nyttAntal <= 0) {
        await supabaseDelete(`user_stad?id=eq.${riv.radId}`);
      } else if (bId) {
        await supabaseUpsert("user_stad", "user_id,byggnad_id", [{
          user_id: aktivAnvandare.id,
          byggnad_id: bId,
          antal: nyttAntal
        }]);
      }
    }

    if (nyByggnadId) {
      const befNy = stadRader.find(r => r.byggnad_id === nyByggnadId);
      const slutAntalNy = (Number(befNy?.antal) || 0) + nyAntal;
      await supabaseUpsert("user_stad", "user_id,byggnad_id", [{
        user_id: aktivAnvandare.id,
        byggnad_id: nyByggnadId,
        antal: slutAntalNy
      }]);
    }

    const forbrukadLedigYta = Math.max(0, (Number(aktivtBytForslag.behovYta) || 0) - (Number(aktivtBytForslag.frigjordYta) || 0));
    let nyLedigKvar = null;
    try {
      const ins = JSON.parse(localStorage.getItem("foe_json_insikter") || "{}");
      if (ins.ledigaRutor !== null && ins.ledigaRutor !== undefined && Number(ins.totUpplastaRutor) > 0) {
        nyLedigKvar = Math.max(0, Math.round((Number(ins.ledigaRutor) || 0) - forbrukadLedigYta));
        ins.ledigaRutor = nyLedigKvar;
        localStorage.setItem("foe_json_insikter", JSON.stringify(ins));
      }
    } catch {}

    const rivTxt = attRiva.length > 0
      ? `Raderade: ${attRiva.map(r => `${r.antal}× ${escapeHtml(r.namn)}`).join(", ")}`
      : "Placerades direkt på dina lediga rutor (ingen byggnad behövde rivas)";
    const ledigTxt = nyLedigKvar !== null ? ` • 📐 Kvarvarande lediga rutor: <b>${nyLedigKvar}</b>` : "";

    aktivtBytForslag = null;
    await laddaMinStad();

    const simBox = document.getElementById("stadBytSimBox");
    const resEl = document.getElementById("stadBytResultat");
    if (simBox && resEl) {
      simBox.style.display = "block";
      const ledigInp = document.getElementById("stadBytLedigt");
      if (ledigInp && nyLedigKvar !== null) { ledigInp.dataset.anvandarAndrad = ""; ledigInp.value = nyLedigKvar; }
      resEl.innerHTML = `<div style="background:rgba(16,185,129,0.14);border:1px solid #34d399;border-radius:8px;padding:10px 12px;margin-top:6px;color:#ecfdf5;">
        <div style="font-weight:700;color:#6ee7b7;margin-bottom:4px;">✅ Klart! Lade till ${nyAntal}× ${escapeHtml(nyNamn)} i din stad!</div>
        <div style="font-size:0.81rem;color:#cbd5e1;margin-bottom:8px;">${rivTxt}${ledigTxt}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn-mini" onclick="bytHuvudFlik('byggnader', document.getElementById('tabByggnaderBtn'))">← Tillbaka till Byggnader</button>
          <button type="button" class="btn-mini" onclick="window._simFokusLage=false;stadSubFlik='';ritaMinStad()">🏙️ Visa hela Min stad</button>
        </div>
      </div>`;
    }
    visaStadKvitto(`✅ Klart: +${nyAntal}× ${nyNamn} tillagd i din stad!`);
  } catch (fel) {
    alert("Kunde inte genomföra bytet: " + fel.message);
  }
}











