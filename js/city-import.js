let stadJsonSaknade = [];
let aktivJsonSaknadIdx = null;

function stangOvrigaStadPaneler(behallId) {
  ["stadSnabbByggBox", "stadNyByggnadBox", "stadHjalpBox", "stadJsonImportBox", "stadBytSimBox"].forEach(id => {
    if (id !== behallId) {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    }
  });
}
let aktivtBytForslag = null;

function vaxlaBytSimulator() {
  const box = document.getElementById("stadBytSimBox");
  if (!box) return;
  const skaVisas = box.style.display === "none";
  if (skaVisas) {
    stangOvrigaStadPaneler("stadBytSimBox");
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
    return a.effPerRuta - b.effPerRuta;
  });

  let frigjordYta = 0, bortIsfTot = 0, bortFpTot = 0;
  const rivLista = new Map();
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
    const bef = rivLista.get(e.radId) || { radId: e.radId, byggnadId: e.byggnad_id, namn: e.namn, antal: 0, yta: e.yta, qiAtg: e.qiAtg };
    bef.antal += 1;
    rivLista.set(e.radId, bef);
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
    attRiva: Array.from(rivLista.values())
  };

  const rivRader = aktivtBytForslag.attRiva.map(info => {
    const qWarn = info.qiAtg > 0 ? ` <span style="color:#fbbf24;">(⚠️ ger ⚡+${info.qiAtg}/h)</span>` : "";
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
        <button type="button" class="btn-mini" onclick="genomforBytSimulator()">✅ Genomför bytet i Min stad</button>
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

    aktivtBytForslag = null;
    const simBox = document.getElementById("stadBytSimBox");
    if (simBox) simBox.style.display = "none";
    await laddaMinStad();
    visaStadKvitto(`✅ Bytet genomfört: +${nyAntal}× ${nyNamn} inlagd!`);
  } catch (fel) {
    alert("Kunde inte genomföra bytet: " + fel.message);
  }
}


function vaxlaStadVerktyg() {
  const box = document.getElementById("stadVerktygPanel");
  if (!box) return;
  const skaVisas = box.style.display === "none";
  if (!skaVisas) stangOvrigaStadPaneler(null);
  box.style.display = skaVisas ? "block" : "none";
}

function vaxlaJsonImport() {
  const vPanel = document.getElementById("stadVerktygPanel");
  if (vPanel) vPanel.style.display = "block";
  const box = document.getElementById("stadJsonImportBox");
  if (!box) return;
  const skaVisas = box.style.display === "none";
  if (skaVisas) stangOvrigaStadPaneler("stadJsonImportBox");
  box.style.display = skaVisas ? "block" : "none";
}

function vaxlaSnabbByggare() {
  const vPanel = document.getElementById("stadVerktygPanel");
  if (vPanel) vPanel.style.display = "block";
  const box = document.getElementById("stadSnabbByggBox");
  if (!box) return;
  const skaVisas = box.style.display === "none";
  if (skaVisas) {
    stangOvrigaStadPaneler("stadSnabbByggBox");
    ritaSnabbByggLista("");
  }
  box.style.display = skaVisas ? "block" : "none";
}

async function vaxlaStadHjalp() {
  const box = document.getElementById("stadHjalpBox");
  if (!box) return;
  const skaVisas = box.style.display === "none";
  if (skaVisas) stangOvrigaStadPaneler("stadHjalpBox");
  box.style.display = skaVisas ? "block" : "none";
  if (skaVisas && !box.dataset.laddad) {
    box.innerHTML = "<p style='color:#94a3b8;margin:0;'>Laddar guide...</p>";
    try {
      const res = await fetch(`pages/byggnader-info.html?v=${Date.now()}`);
      if (!res.ok) throw new Error();
      box.innerHTML = await res.text();
      box.dataset.laddad = "1";
    } catch {
      box.innerHTML = "<p style='color:#ef4444;margin:0;'>Kunde inte ladda pages/byggnader-info.html.</p>";
    }
  }
}

function ritaSnabbByggLista(sokText = "") {
  const listDiv = document.getElementById("stadSnabbByggLista");
  if (!listDiv) return;
  const q = sokText.trim().toLowerCase();
  const agdaKarta = new Map(stadRader.map(r => [r.byggnad_id, Number(r.antal) || 0]));

  const filtrerade = stadByggnadLista.filter(b =>
    !q || (b.namn || "").toLowerCase().includes(q) || (b.era || "").toLowerCase().includes(q)
  );

  listDiv.innerHTML = filtrerade.map(b => {
    const nuAntal = agdaKarta.get(b.id) || 0;
    const varning = b.verifierad === false ? "⚠️ " : "";
    const eraTag = b.era && b.era !== "Rymdhubben" ? ` (${escapeHtml(b.era)})` : "";
    const maxAttr = arMaktigByggnad(b.era) ? 'max="1"' : "";
    return `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:4px 0; border-bottom:1px solid #1e293b;">
        <span style="flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
          ${varning}<b>${escapeHtml(b.namn)}</b><span style="color:#94a3b8; font-size:0.74rem;">${eraTag} • ${Number(b.eff_per_ruta || 0).toFixed(1)} Eff/r</span>
        </span>
        <input type="number" class="sb-bulk-antal" data-id="${b.id}" data-orig="${nuAntal}" min="0" ${maxAttr} value="${nuAntal}"
               style="width:56px; text-align:center; padding:2px 4px; background:var(--bg-input); color:var(--text-main); border:1px solid var(--border-subtle); border-radius:4px;">
      </div>`;
  }).join("") || "<p style='color:#94a3b8;margin:4px 0;'>Inga byggnader matchar sökningen.</p>";
}

async function sparaSnabbByggare() {
  if (!aktivAnvandare) return;
  const inputs = Array.from(document.querySelectorAll(".sb-bulk-antal"));
  const attUpserta = [];
  const attTaBortIds = [];

  inputs.forEach(inp => {
    const id = Number(inp.dataset.id);
    const orig = Number(inp.dataset.orig) || 0;
    const kat = stadByggnadLista.find(b => b.id === id);
    let nytt = Math.max(0, parseInt(inp.value, 10) || 0);
    if (arMaktigByggnad(kat?.era) && nytt > 1) nytt = 1;

    if (nytt === orig) return;
    if (nytt > 0) {
      attUpserta.push({ user_id: aktivAnvandare.id, byggnad_id: id, antal: nytt });
    } else if (orig > 0 && nytt === 0) {
      attTaBortIds.push(id);
    }
  });

  if (attUpserta.length === 0 && attTaBortIds.length === 0) {
    document.getElementById("stadSnabbByggBox").style.display = "none";
    return;
  }

  try {
    if (attUpserta.length > 0) {
      await supabaseUpsert("user_stad", "user_id,byggnad_id", attUpserta);
    }
    for (const bId of attTaBortIds) {
      await supabaseDelete(`user_stad?user_id=eq.${aktivAnvandare.id}&byggnad_id=eq.${bId}`);
    }
    document.getElementById("stadSnabbByggBox").style.display = "none";
    const totalAndrade = attUpserta.length + attTaBortIds.length;
    visaStadKvitto(`✅ Snabbbyggare sparad (${totalAndrade} byggnad${totalAndrade === 1 ? "" : "er"} uppdaterade)`);
    await laddaMinStad();
  } catch (fel) {
    alert("Fel vid massparande: " + fel.message);
  }
}

async function laddaStadStartMall(typ = "allround") {
  if (!aktivAnvandare) return;

  const godkanda = stadByggnadLista.filter(b => b.verifierad !== false);
  const allaMb = godkanda.filter(b => arMaktigByggnad(b.era));
  const allaEvent = godkanda.filter(b => !arMaktigByggnad(b.era));
  if (allaEvent.length === 0) return;

  const skalanMb = (mb, faktor) => {
    if (faktor >= 1) return { egen_niva: null, egen_bonus: null };
    const b = {};
    const falt = [
      "rod_att_stad", "rod_att_isf", "rod_att_ie",
      "rod_forsv_stad", "rod_forsv_isf", "rod_forsv_ie",
      "bla_att_stad", "bla_att_isf", "bla_att_ie",
      "bla_forsv_stad", "bla_forsv_isf", "bla_forsv_ie",
      "fp", "skattis"
    ];
    falt.forEach(k => {
      if (Number(mb[k]) > 0) b[k] = Math.round(Number(mb[k]) * faktor);
    });
    return { egen_niva: null, egen_bonus: Object.keys(b).length ? b : null };
  };

  const mbPoang = mb =>
    (Number(mb.eff_per_ruta) || 0) * 10 + (Number(mb.skattis) || 0) + (Number(mb.fp) || 0) * 5;

  const plockaMb = nyckelOrd => {
    const resultat = [];
    const tagnaIds = new Set();
    nyckelOrd.forEach(ord => {
      const basta = allaMb
        .filter(mb => !tagnaIds.has(mb.id) && (mb.namn || "").toLowerCase().includes(ord))
        .sort((a, b) => mbPoang(b) - mbPoang(a))[0];
      if (basta) {
        tagnaIds.add(basta.id);
        resultat.push(basta);
      }
    });
    return resultat;
  };


  const totalStyrka = b =>
    (Number(b.eff_per_ruta) || 0) +
    ((Number(b.kvantum_bidrag) || 0) / Math.max(1, Number(b.effektiv_yta) || 1)) * 1.5 +
    ((Number(b.fp) || 0) / Math.max(1, Number(b.effektiv_yta) || 1)) * 4;

  let valdaMb = [];
  let valdaEvent = [];
  let rubrik = "";
  let mbFaktor = 1.0;

  if (typ === "endgame") {
    rubrik = "⚔️ Slagfält & Strid";
    mbFaktor = 1.0;
    valdaMb = plockaMb(["zeus", "cdm", "aachen", "terracotta", "hydra", "pegasus", "stjärnkrig", "observatorium", "arken", "orangeri", "galax", "katalysator"]);
    const isfTopp = allaEvent.slice().sort((a, b) => (Number(b.er_isf_tot) || 0) - (Number(a.er_isf_tot) || 0));
    valdaEvent = isfTopp.slice(0, 20).map((b, i) => ({ b, antal: i < 5 ? 6 : i < 12 ? 3 : 2 }));
  } else if (typ === "utveckling") {
    rubrik = "🌱 Utvecklingsstad";
    mbFaktor = 0.5;
    valdaMb = plockaMb(["zeus", "cdm", "aachen", "arken", "observatorium", "frontenac", "tempel", "alcatraz"]);
    const utanRenQi = allaEvent
      .filter(b => (Number(b.kvantum_bidrag) || 0) === 0 && (Number(b.qi_atgarder) || 0) === 0)
      .sort((a, b) => totalStyrka(a) - totalStyrka(b));
    valdaEvent = utanRenQi.slice(0, 18).map((b, i) => ({ b, antal: i < 8 ? 3 : 2 }));
  } else {
    rubrik = "⚖️ Balanserad Allround-stad";
    mbFaktor = 0.75;
    valdaMb = plockaMb(["zeus", "cdm", "aachen", "terracotta", "observatorium", "arken", "orangeri", "galax", "frontenac", "hydra"]);
    const allround = allaEvent.slice().sort((a, b) => totalStyrka(b) - totalStyrka(a));
    valdaEvent = allround.slice(0, 20).map((b, i) => ({ b, antal: i < 6 ? 4 : 2 }));
  }

  const raderMap = new Map();
    valdaMb.forEach(mb => {
    raderMap.set(mb.id, { user_id: aktivAnvandare.id, byggnad_id: mb.id, antal: 1, egen_niva: null, egen_bonus: null });
  });

  valdaEvent.forEach(({ b, antal }) => {
    raderMap.set(b.id, { user_id: aktivAnvandare.id, byggnad_id: b.id, antal, egen_niva: null, egen_bonus: null });
  });

  const rader = Array.from(raderMap.values());
  if (rader.length === 0) return;

  await supabaseUpsert("user_stad", "user_id,byggnad_id", rader);
  await laddaMinStad();
  visaStadKvitto(`${rubrik} inlagd (${rader.length} byggnadstyper) – justera antal med +/−!`);
}

function oppnaStadByggnadForm(byggnadId = null, somMall = false) {
  if (typeof aktivAnvandare === "undefined" || !aktivAnvandare) return;
  const vPanel = document.getElementById("stadVerktygPanel");
  if (vPanel) vPanel.style.display = "block";
  const box = document.getElementById("stadNyByggnadBox");
  if (!box) return;

  const b = byggnadId
    ? (stadByggnadLista.find(x => x.id === byggnadId) || (typeof allaByggnader !== "undefined" ? allaByggnader.find(x => x.id === byggnadId) : null))
    : null;
  stadRedigerarByggnadId = (b && !somMall) ? byggnadId : null;

  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  set("sbNamn", b ? (somMall ? `${b.namn} (ny nivå)` : b.namn) : "");
  set("sbEra", b?.era || aktivProfil?.vald_era || "Rymdhubben");
  set("sbStorlek", b?.storlek ?? 16);
  set("sbVag", b?.vag ?? 1);
  set("sbFp", b?.fp ?? 0);
  set("sbSkattis", b?.skattis ?? 0);
  set("sbRAttStad", b?.rod_att_stad ?? 0);   set("sbRAttIsf", b?.rod_att_isf ?? 0);   set("sbRAttIe", b?.rod_att_ie ?? 0);
  set("sbRForStad", b?.rod_forsv_stad ?? 0); set("sbRForIsf", b?.rod_forsv_isf ?? 0); set("sbRForIe", b?.rod_forsv_ie ?? 0);
  set("sbBAttStad", b?.bla_att_stad ?? 0);   set("sbBAttIsf", b?.bla_att_isf ?? 0);   set("sbBAttIe", b?.bla_att_ie ?? 0);
  set("sbBForStad", b?.bla_forsv_stad ?? 0); set("sbBForIsf", b?.bla_forsv_isf ?? 0); set("sbBForIe", b?.bla_forsv_ie ?? 0);
  set("sbKvRAtt", b?.kvantum_rod_att ?? 0);  set("sbKvRFor", b?.kvantum_rod_forsv ?? 0);
  set("sbKvBAtt", b?.kvantum_bla_att ?? 0);  set("sbKvBFor", b?.kvantum_bla_forsv ?? 0);

  const rub = document.getElementById("sbFormRubrik");
  if (rub) {
    if (b && !somMall) rub.textContent = `✏️ Redigera "${b.namn}" (⚠️ overifierad)`;
    else if (b && somMall) rub.textContent = `📋 Ny variant utifrån "${b.namn}" (ändra namn/nivå & spara)`;
    else rub.textContent = "➕ Föreslå ny byggnad (märks med ⚠️ tills admin godkänt)";
  }
  stangOvrigaStadPaneler("stadNyByggnadBox");
  box.style.display = "block";
  document.getElementById("sbNamn")?.focus();
}

function extraheraMbPersonligData(ent) {
  if (!ent || ent.type !== "greatbuilding") return { egen_niva: null, egen_bonus: null };
  const niva = Number(ent.level) || null;
  const bonus = {};

  for (const b of (ent.bonuses || [])) {
    if (b.isBonusMultiplier) continue;
    const val = Number(b.value) || 0;
    const target = b.targetedFeature || "all";
    if (target !== "all") continue;

    if (b.type === "military_boost") {
      bonus.rod_att_stad = (bonus.rod_att_stad || 0) + val;
      bonus.rod_forsv_stad = (bonus.rod_forsv_stad || 0) + val;
    } else if (b.type === "fierce_resistance") {
      bonus.bla_att_stad = (bonus.bla_att_stad || 0) + val;
      bonus.bla_forsv_stad = (bonus.bla_forsv_stad || 0) + val;
    } else if (b.type === "advanced_tactics") {
      bonus.rod_att_stad = (bonus.rod_att_stad || 0) + val;
      bonus.rod_forsv_stad = (bonus.rod_forsv_stad || 0) + val;
      bonus.bla_att_stad = (bonus.bla_att_stad || 0) + val;
      bonus.bla_forsv_stad = (bonus.bla_forsv_stad || 0) + val;
    } else if (b.type === "clan_goods" || b.type === "clan_goods_extended") {
      bonus.skattis = (bonus.skattis || 0) + val * 5;
    }
  }

  const prods = ent.state?.current_product?.products || [];
  let fpSum = 0;
  for (const p of prods) {
    if (p.name === "strategy_points" && p.product?.resources?.strategy_points) {
      fpSum += Number(p.product.resources.strategy_points) || 0;
    }
  }
  if (fpSum > 0) bonus.fp = fpSum;

  return { egen_niva: niva, egen_bonus: Object.keys(bonus).length > 0 ? bonus : null };
}

function extraheraKatalogDefaultsFranDef(def) {
  const res = {
    storlek: 16, vag: 1, fp: 0, skattis: 0, qi_atgarder: 0,
    rod_att_stad: 0, rod_att_isf: 0, rod_att_ie: 0,
    rod_forsv_stad: 0, rod_forsv_isf: 0, rod_forsv_ie: 0,
    bla_att_stad: 0, bla_att_isf: 0, bla_att_ie: 0,
    bla_forsv_stad: 0, bla_forsv_isf: 0, bla_forsv_ie: 0,
    kvantum_rod_att: 0, kvantum_rod_forsv: 0, kvantum_bla_att: 0, kvantum_bla_forsv: 0
  };
  if (!def || typeof def !== "object") return res;

  const comp = def.components || {};
  const allAge = comp.AllAge || {};
  const sz = allAge.placement?.size;
  if (sz) res.storlek = (Number(sz.x) || 0) * (Number(sz.y) || 0) || 16;
  res.vag = Number(allAge.placement?.streetConnectionRequirement?.requiredLevel) > 0 ? 1 : 0;

  const eraComp = comp.StellarAgeDiscovery || comp.SpaceAgeSpaceHub || comp.SpaceAgeTitan || allAge;
  const allaBoosts = [
    ...(eraComp.boosts?.boosts || []),
    ...(eraComp !== allAge ? (allAge.boosts?.boosts || []) : [])
  ];

  for (const b of allaBoosts) {
    if (b.isBonusMultiplier) continue;
    const val = Number(b.value) || 0;
    const target = b.targetedFeature || "all";
    const t = b.type || "";

    if (t === "guild_raids_action_points_collection" || t.includes("action_points")) {
      res.qi_atgarder += val;
      continue;
    }

    const arAll = t === "att_def_boost_attacker_defender" || t === "advanced_tactics";
    const arRodBoth = t === "att_def_boost_attacker" || t === "military_boost";
    const arBlaBoth = t === "att_def_boost_defender" || t === "fierce_resistance";
    const arRodAtt = t === "att_boost_attacker" || t === "attack_boost";
    const arRodFor = t === "def_boost_attacker" || t === "attacker_defense_boost";
    const arBlaAtt = t === "att_boost_defender" || t === "defender_attack_boost";
    const arBlaFor = t === "def_boost_defender" || t === "defense_boost";

    if (target === "guild_raids" || target === "quantum_invasion" || t.includes("quantum")) {
      if (arAll) {
        res.kvantum_rod_att += val; res.kvantum_rod_forsv += val;
        res.kvantum_bla_att += val; res.kvantum_bla_forsv += val;
      } else if (arRodBoth) {
        res.kvantum_rod_att += val; res.kvantum_rod_forsv += val;
      } else if (arBlaBoth) {
        res.kvantum_bla_att += val; res.kvantum_bla_forsv += val;
      } else if (arRodAtt) {
        res.kvantum_rod_att += val;
      } else if (arRodFor) {
        res.kvantum_rod_forsv += val;
      } else if (arBlaAtt) {
        res.kvantum_bla_att += val;
      } else if (arBlaFor) {
        res.kvantum_bla_forsv += val;
      }
      continue;
    }

    const sfx = target === "battleground" ? "isf" : target === "guild_expedition" ? "ie" : "stad";
    if (arAll) {
      res[`rod_att_${sfx}`] += val; res[`rod_forsv_${sfx}`] += val;
      res[`bla_att_${sfx}`] += val; res[`bla_forsv_${sfx}`] += val;
    } else if (arRodBoth) {
      res[`rod_att_${sfx}`] += val; res[`rod_forsv_${sfx}`] += val;
    } else if (arBlaBoth) {
      res[`bla_att_${sfx}`] += val; res[`bla_forsv_${sfx}`] += val;
    } else if (arRodAtt) {
      res[`rod_att_${sfx}`] += val;
    } else if (arRodFor) {
      res[`rod_forsv_${sfx}`] += val;
    } else if (arBlaAtt) {
      res[`bla_att_${sfx}`] += val;
    } else if (arBlaFor) {
      res[`bla_forsv_${sfx}`] += val;
    }
  }

  const opts = eraComp.production?.options || allAge.production?.options || [];
  if (opts.length > 0) {
    const valdOpt = opts.find(o => Number(o.time) === 86400) ||
      opts.slice().sort((a, b) => (Number(b.time) || 0) - (Number(a.time) || 0))[0];
    for (const p of (valdOpt?.products || [])) {
      const pRes = p.playerResources?.resources || {};
      if (pRes.strategy_points) res.fp += Number(pRes.strategy_points) || 0;
      const gRes = p.guildResources?.resources || {};
      for (const [gKey, gVal] of Object.entries(gRes)) {
        res.skattis += Number(gVal) || 0;
      }
    }
  }

  return res;
}
function ritaJsonSaknadLista(totEx = null, antalTyper = null) {
  const box = document.getElementById("stadJsonImportBox");
  const res = document.getElementById("stadJsonResultat");
  if (!box || !res) return;
  box.style.display = "block";
  box.scrollIntoView({ behavior: "smooth", block: "nearest" });

  const arAdmin = aktivProfil?.roll === "admin" || aktivProfil?.roll === "mod";
  const rubrikHtml = totEx !== null
    ? `<div style="color:#6ee7b7;font-weight:600;">✅ Importerade ${totEx} byggnader (${antalTyper} olika typer)!</div>`
    : `<div style="color:#6ee7b7;font-weight:600;">✅ Byggnad sparad till katalogen och inlagd i din stad!</div>`;

  const saknadeHtml = stadJsonSaknade.length > 0
    ? `<div style="margin-top:8px;padding-top:8px;border-top:1px solid #334155;">
         <div style="color:#fbbf24;font-weight:600;margin-bottom:4px;">⚠️ ${stadJsonSaknade.length} byggnadstyper saknas i katalogen:</div>
         <div style="max-height:180px;overflow-y:auto;">
           ${stadJsonSaknade.map((s, i) => `
             <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:3px 0;border-bottom:1px solid #1e293b;">
               <span>${s.antal}× <b>${escapeHtml(s.namn)}</b> <span style="color:#94a3b8;font-size:0.74rem;">(${s.storlek} rutor • ${s.vag ? "Väg" : "Väglös"})</span></span>
               ${arAdmin
                 ? `<button type="button" class="btn-mini" style="padding:1px 6px;" onclick="oppnaJsonSaknadForm(${i})">➕ Lägg till</button>`
                 : `<button type="button" class="btn-mini" style="padding:1px 6px;" onclick="onskaJsonSaknadByggnad(${i})">💡 Önska</button>`}
             </div>`).join("")}
         </div>
       </div>`
    : `<div style="margin-top:6px;color:#2dd4bf;">🎉 Samtliga byggnader i din JSON-fil finns nu i katalogen!</div>`;

  res.innerHTML = rubrikHtml + saknadeHtml;
}



function oppnaJsonSaknadForm(idx) {
  const item = stadJsonSaknade[idx];
  if (!item) return;
  aktivJsonSaknadIdx = idx;
  oppnaStadByggnadForm(null, false);
  const d = item.defaults || {};
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? 0; };
  set("sbNamn", item.namn);
  set("sbStorlek", d.storlek ?? item.storlek ?? 16);
  set("sbVag", d.vag ?? item.vag ?? 1);
  set("sbFp", d.fp);
  set("sbSkattis", d.skattis);
  set("sbQiAtgarder", d.qi_atgarder);
  set("sbRAttStad", d.rod_att_stad);   set("sbRAttIsf", d.rod_att_isf);   set("sbRAttIe", d.rod_att_ie);
  set("sbRForStad", d.rod_forsv_stad); set("sbRForIsf", d.rod_forsv_isf); set("sbRForIe", d.rod_forsv_ie);
  set("sbBAttStad", d.bla_att_stad);   set("sbBAttIsf", d.bla_att_isf);   set("sbBAttIe", d.bla_att_ie);
  set("sbBForStad", d.bla_forsv_stad); set("sbBForIsf", d.bla_forsv_isf); set("sbBForIe", d.bla_forsv_ie);
  set("sbKvRAtt", d.kvantum_rod_att);  set("sbKvRFor", d.kvantum_rod_forsv);
  set("sbKvBAtt", d.kvantum_bla_att);  set("sbKvBFor", d.kvantum_bla_forsv);

  const rub = document.getElementById("sbFormRubrik");
  if (rub) rub.textContent = `➕ Förifyllt från FoE Helper: "${item.namn}" (kontrollera & spara)`;
}

async function onskaJsonSaknadByggnad(idx) {
  const item = stadJsonSaknade[idx];
  if (!item || !aktivAnvandare) return;

  const payload = {
    namn: item.namn,
    era: "Rymdhubben",
    storlek: item.storlek || 16,
    vag: item.vag ?? 1,
    fp: 0, skattis: 0,
    rod_att_stad: 0, rod_att_isf: 0, rod_att_ie: 0,
    rod_forsv_stad: 0, rod_forsv_isf: 0, rod_forsv_ie: 0,
    bla_att_stad: 0, bla_att_isf: 0, bla_att_ie: 0,
    bla_forsv_stad: 0, bla_forsv_isf: 0, bla_forsv_ie: 0,
    kvantum_rod_att: 0, kvantum_rod_forsv: 0,
    kvantum_bla_att: 0, kvantum_bla_forsv: 0,
    verifierad: false,
    skapad_av: aktivAnvandare.id,
    ...(item.eid ? { foe_entity_id: item.eid } : {})
  };

  try {
    const sparad = await supabaseUpsert("byggnader", "namn,era", [payload]);
    const rad = Array.isArray(sparad) ? sparad[0] : sparad;
    if (rad?.id) {
      await supabaseUpsert("user_stad", "user_id,byggnad_id", [{
        user_id: aktivAnvandare.id,
        byggnad_id: rad.id,
        antal: item.antal || 1
      }]);
    }
    stadJsonSaknade.splice(idx, 1);
    visaStadKvitto(`💡 Önskemål skickat: ${item.antal}× ${item.namn} (tänds automatiskt när admin godkänt)`);
    await laddaMinStad(true);
    ritaJsonSaknadLista();
  } catch (fel) {
    alert("Kunde inte skicka önskemål: " + fel.message);
  }
}
async function hanteraFoeHelperJson(inputEl) {
  const fil = inputEl?.files?.[0];
  if (!fil || !aktivAnvandare) return;
  const resEl = document.getElementById("stadJsonResultat");
  if (resEl) resEl.innerHTML = "<p style='color:#2dd4bf;margin:6px 0;'>⏳ Läser och matchar din stad...</p>";

  try {
    const rawText = await fil.text();
    const json = JSON.parse(rawText);
    const mapData = json.CityMapData || json.cityMapData || {};
    const entities = Object.values(mapData);
    if (entities.length === 0) throw new Error("Hittade ingen CityMapData i filen.");

    const defKarta = new Map();
    const hamtaDefs = obj => {
      if (!obj || typeof obj !== "object") return;
      for (const [k, v] of Object.entries(obj)) {
        if (k === "CityMapData" || k === "cityMapData") continue;
        if (v && typeof v === "object" && typeof v.name === "string" && (v.id || v.asset_id)) {
          defKarta.set(v.id || k, v);
        }
      }
    };
    hamtaDefs(json);
    Object.values(json).forEach(val => { if (val && typeof val === "object" && !Array.isArray(val)) hamtaDefs(val); });

    const byEntityId = new Map();
    const byNamn = new Map();
    stadByggnadLista.forEach(b => {
      if (b.foe_entity_id) {
        const key = b.foe_entity_id.toLowerCase();
        if (!byEntityId.has(key)) byEntityId.set(key, []);
        byEntityId.get(key).push(b);
      }
      const nKey = (b.namn || "").trim().toLowerCase();
      if (!byNamn.has(nKey) || b.era === "Rymdhubben") byNamn.set(nKey, b);
    });

    const stadObjKarta = new Map();
    const saknadeMap = new Map();
        const ignoreraTyper = new Set([
      "street", "main_building", "off_grid", "friends_tavern", "port",
      "antiques_dealer", "pvp_arena", "cultural_outpost", "hub_main", "hub_part"
    ]);

    for (const ent of entities) {
      if (!ent || ignoreraTyper.has(ent.type)) continue;
      const eid = String(ent.cityentity_id || "").trim();
      if (!eid || eid.startsWith("S_") || eid.startsWith("O_") || eid.startsWith("U_") || eid.startsWith("Y_")) continue;

      const def = defKarta.get(eid);
      const svNamn = (def?.name || "").trim();

      const kandidater = byEntityId.get(eid.toLowerCase()) || [];
      let match = null;
      if (kandidater.length === 1) {
        match = kandidater[0];
      } else if (kandidater.length > 1) {
        const entLevel = Number(ent.level) || 0;
        match = [...kandidater].sort((a, b) => {
          const la = Number((a.namn.match(/nivå\s*(\d+)/i) || [])[1]) || 0;
          const lb = Number((b.namn.match(/nivå\s*(\d+)/i) || [])[1]) || 0;
          return Math.abs(la - entLevel) - Math.abs(lb - entLevel);
        })[0];
      }
      if (!match && svNamn) {
        match = byNamn.get(svNamn.toLowerCase()) ||
                byNamn.get(svNamn.replace(/\s*-\s*nivå\s*/i, " nivå ").toLowerCase());
      }

      if (match) {
        const bef = stadObjKarta.get(match.id);
        const arMb = arMaktigByggnad(match.era);
        if (arMb) {
          const mbData = extraheraMbPersonligData(ent);
          stadObjKarta.set(match.id, {
            user_id: aktivAnvandare.id, byggnad_id: match.id, antal: 1,
            egen_niva: mbData.egen_niva, egen_bonus: mbData.egen_bonus
          });
        } else {
          stadObjKarta.set(match.id, {
            user_id: aktivAnvandare.id, byggnad_id: match.id, antal: (bef?.antal || 0) + 1,
            egen_niva: null, egen_bonus: null
          });
        }
      } else {
        const visNamn = svNamn || eid;
        const defs = extraheraKatalogDefaultsFranDef(def);
        const bef = saknadeMap.get(visNamn) || { eid, namn: visNamn, antal: 0, storlek: defs.storlek, vag: defs.vag, defaults: defs };
        bef.antal += 1;
        saknadeMap.set(visNamn, bef);
      }
    }

    if (stadObjKarta.size === 0) throw new Error("Kunde inte matcha någon byggnad mot katalogen.");

    await supabaseDelete(`user_stad?user_id=eq.${aktivAnvandare.id}`);
    const nyaRader = [...stadObjKarta.values()];
    await supabaseUpsert("user_stad", "user_id,byggnad_id", nyaRader);

    stadJsonSaknade = [...saknadeMap.values()].sort((a, b) => b.antal - a.antal);
    const totEx = nyaRader.reduce((s, r) => s + r.antal, 0);

    await laddaMinStad();
    ritaJsonSaknadLista(totEx, nyaRader.length);
    visaStadKvitto(`✅ FoE Helper-import klar: ${totEx} byggnader inlagda!`);
  } catch (fel) {
    if (resEl) resEl.innerHTML = `<p style="color:#ef4444;margin:6px 0;">❌ ${escapeHtml(fel.message)}</p>`;
  } finally {
    inputEl.value = "";
  }
}

async function sparaStadEgenByggnad() {
  if (!aktivAnvandare) return;
  const n = id => Number(document.getElementById(id)?.value) || 0;
  const namn = (document.getElementById("sbNamn")?.value || "").trim();
  if (!namn) return alert("Ange byggnadsnamn.");

  const era = (document.getElementById("sbEra")?.value || "Rymdhubben").trim();
  if (!stadRedigerarByggnadId) {
    const finnsRedan = stadByggnadLista.some(
      b => (b.namn || "").trim().toLowerCase() === namn.toLowerCase() &&
           (b.era || "").trim().toLowerCase() === era.toLowerCase()
    );
    if (finnsRedan) return alert(`"${namn}" (${era}) finns redan i katalogen.`);
  }

  const jsonPost = (aktivJsonSaknadIdx !== null) ? stadJsonSaknade[aktivJsonSaknadIdx] : null;
  const payload = {
    namn, era, storlek: n("sbStorlek") || 1, vag: n("sbVag"), fp: n("sbFp"), skattis: n("sbSkattis"), qi_atgarder: n("sbQiAtgarder"),
    rod_att_stad: n("sbRAttStad"), rod_att_isf: n("sbRAttIsf"), rod_att_ie: n("sbRAttIe"),
    rod_forsv_stad: n("sbRForStad"), rod_forsv_isf: n("sbRForIsf"), rod_forsv_ie: n("sbRForIe"),
    bla_att_stad: n("sbBAttStad"), bla_att_isf: n("sbBAttIsf"), bla_att_ie: n("sbBAttIe"),
    bla_forsv_stad: n("sbBForStad"), bla_forsv_isf: n("sbBForIsf"), bla_forsv_ie: n("sbBForIe"),
    kvantum_rod_att: n("sbKvRAtt"), kvantum_rod_forsv: n("sbKvRFor"),
    kvantum_bla_att: n("sbKvBAtt"), kvantum_bla_forsv: n("sbKvBFor"),
    verifierad: false, skapad_av: aktivAnvandare.id,
    ...(jsonPost?.eid ? { foe_entity_id: jsonPost.eid } : {})
  };

  try {
    const sparad = stadRedigerarByggnadId
      ? await supabaseUpsert("byggnader", "id", [{ id: stadRedigerarByggnadId, ...payload }])
      : await supabaseUpsert("byggnader", "namn,era", [payload]);
    const rad = Array.isArray(sparad) ? sparad[0] : sparad;
    const antalIStad = jsonPost?.antal || 1;
    if (rad?.id && !stadRedigerarByggnadId) {
      await supabaseUpsert("user_stad", "user_id,byggnad_id", [{
        user_id: aktivAnvandare.id, byggnad_id: rad.id, antal: antalIStad
      }]);
    }
    const varJsonFlode = aktivJsonSaknadIdx !== null;
    if (varJsonFlode) stadJsonSaknade.splice(aktivJsonSaknadIdx, 1);
    aktivJsonSaknadIdx = null;
    stadRedigerarByggnadId = null;

    visaStadKvitto(`✅ Sparat: ${antalIStad}× ${namn} (⚠️ väntar på granskning)`);
    await laddaMinStad(true);
    if (varJsonFlode) ritaJsonSaknadLista();
  } catch (fel) {
    alert("Kunde inte spara byggnad: " + fel.message);
  }
}



