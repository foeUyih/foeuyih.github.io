/**
 * ============================================================================
 * MODUL: js/city/city-tools.js
 * ANSVAR: Panelväxling i Min stad, Snabbbyggare för mobil/surfplatta,
 *         3 färdiga stadsmallar samt formulär för att föreslå/redigera byggnader.
 * BEROENDEN: stadByggnadLista, stadRader, aktivAnvandare, supabaseUpsert/Delete
 * PUBLIKA FUNKTIONER: stangOvrigaStadPaneler(), vaxlaStadVerktyg(),
 *                     vaxlaJsonImport(), vaxlaSnabbByggare(), vaxlaStadHjalp(),
 *                     ritaSnabbByggLista(), sparaSnabbByggare(),
 *                     laddaStadStartMall(), oppnaStadByggnadForm(),
 *                     sparaStadEgenByggnad()
 * ============================================================================
 */
function stangOvrigaStadPaneler(behallId) {
  ["stadSnabbByggBox", "stadNyByggnadBox", "stadHjalpBox", "stadJsonImportBox", "stadBytSimBox"].forEach(id => {
    if (id !== behallId) {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    }
  });
}

function vaxlaStadVerktyg() {
  const box = document.getElementById("stadVerktygPanel");
  if (!box) return;
  const skaVisas = window.getComputedStyle(box).display === "none";
  if (!skaVisas) stangOvrigaStadPaneler(null);
  box.style.display = skaVisas ? "block" : "none";
}

function vaxlaJsonImport() {
  const vPanel = document.getElementById("stadVerktygPanel");
  if (vPanel) vPanel.style.display = "block";
  const box = document.getElementById("stadJsonImportBox");
  if (!box) return;
  const skaVisas = window.getComputedStyle(box).display === "none";
  if (skaVisas) stangOvrigaStadPaneler("stadJsonImportBox");
  box.style.display = skaVisas ? "block" : "none";
}

function vaxlaSnabbByggare() {
  const vPanel = document.getElementById("stadVerktygPanel");
  if (vPanel) vPanel.style.display = "block";
  const box = document.getElementById("stadSnabbByggBox");
  if (!box) return;
  const skaVisas = window.getComputedStyle(box).display === "none";
  if (skaVisas) {
    stangOvrigaStadPaneler("stadSnabbByggBox");
    ritaSnabbByggLista("");
  }
  box.style.display = skaVisas ? "block" : "none";
}

async function vaxlaStadHjalp() {
  const box = document.getElementById("stadHjalpBox");
  if (!box) return;
  const skaVisas = window.getComputedStyle(box).display === "none";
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
async function laddaStadStartMall(typ, btnEl = null) { const b = btnEl || window.event?.currentTarget || window.event?.target; if (stadRader.length > 0 && b && b.dataset.bekrafta !== "1") { const orig = b.innerHTML; b.dataset.bekrafta = "1"; b.style.borderColor = "#f59e0b"; b.style.color = "#fde68a"; b.innerHTML = "⚠️ Bekräfta: Fyll på med mallen?"; setTimeout(() => { if (b) { b.dataset.bekrafta = ""; b.style.borderColor = ""; b.style.color = ""; b.innerHTML = orig; } }, 4500); return; }
  if (!aktivAnvandare) return;

  const godkanda = stadByggnadLista.filter(b => b.verifierad !== false);
  const allaMb = godkanda.filter(b => arMaktigByggnad(b.era));
  const allaEvent = godkanda.filter(b => !arMaktigByggnad(b.era));
  if (allaEvent.length === 0) return;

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

  if (typ === "endgame") {
    rubrik = "⚔️ Slagfält & Strid";
    valdaMb = plockaMb(["zeus", "cdm", "aachen", "terracotta", "hydra", "pegasus", "stjärnkrig", "observatorium", "arken", "orangeri", "galax", "katalysator"]);
    const isfTopp = allaEvent.slice().sort((a, b) => (Number(b.er_isf_tot) || 0) - (Number(a.er_isf_tot) || 0));
    valdaEvent = isfTopp.slice(0, 20).map((b, i) => ({ b, antal: i < 5 ? 6 : i < 12 ? 3 : 2 }));
  } else if (typ === "utveckling") {
    rubrik = "🌱 Utvecklingsstad";
    valdaMb = plockaMb(["zeus", "cdm", "aachen", "arken", "observatorium", "frontenac", "tempel", "alcatraz"]);
    const utanRenQi = allaEvent
      .filter(b => (Number(b.kvantum_bidrag) || 0) === 0 && (Number(b.qi_atgarder) || 0) === 0)
      .sort((a, b) => totalStyrka(a) - totalStyrka(b));
    valdaEvent = utanRenQi.slice(0, 18).map((b, i) => ({ b, antal: i < 8 ? 3 : 2 }));
  } else {
    rubrik = "⚖️ Balanserad Allround-stad";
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
  await laddaMinStad(); if (typeof visaStadToast === "function") visaStadToast("✅ Startmall tillagd i staden!");
  visaStadKvitto(`${rubrik} inlagd (${rader.length} byggnadstyper) – justera antal med +/−!`);
}

function forifyllFranGrundNamn() {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  if (stadRedigerarByggnadId) return;
  const bas = (document.getElementById("sbNamn")?.value || "").trim().toLowerCase();
  const niva = (document.getElementById("sbNivaVal")?.value || "").trim().toLowerCase();
  const valdEra = (document.getElementById("sbEra")?.value || "").trim() || "Rymdhubben";
  const yta = Math.max(1, Number(document.getElementById("sbStorlek")?.value) || 16);

  const matchar = bas.length >= 2 ? stadByggnadLista.filter(x => {
    const xBas = String(x.namn || "").replace(/\s*[–-]\s*(nivå\s*\d+|silver|guld|upphöjd).*$/i, "").trim().toLowerCase();
    return xBas === bas || xBas.startsWith(bas);
  }) : [];

  if (matchar.length === 0) {
    const ef = typeof hamtaStadEraFaktor === "function" ? hamtaStadEraFaktor(valdEra) : 1;
    let nivaFaktor = 1;
    const mNiv = niva.match(/nivå\s*(\d+)/i);
    if (mNiv) nivaFaktor = Math.min(1.15, Math.max(0.25, Number(mNiv[1]) / 10));
    else if (niva === "silver") nivaFaktor = 1.1;
    else if (niva === "guld" || niva === "upphöjd") nivaFaktor = 1.25;
    const est = beraknaKatalogSnittDefaults(yta);
    set("sbFp", Math.round(est.fp * ef * nivaFaktor));
    set("sbSkattis", Math.round(est.skattis * nivaFaktor));
    set("sbRAttIsf", Math.round(est.rod_att_isf * ef * nivaFaktor));
    set("sbRForIsf", Math.round(est.rod_forsv_isf * ef * nivaFaktor));
    set("sbBAttIsf", Math.round(est.bla_att_isf * ef * nivaFaktor));
    set("sbBForIsf", Math.round(est.bla_forsv_isf * ef * nivaFaktor));
    const rub = document.getElementById("sbFormRubrik");
    if (rub) rub.textContent = `🤖 Riktvärden beräknade för ${valdEra}${niva ? " (" + niva + ")" : ""} • ${yta} rutor`;
    return;
  }

  const exaktNiva = niva ? matchar.find(x => String(x.namn || "").toLowerCase().includes(niva)) : null;
  const exaktEra = valdEra ? matchar.find(x => String(x.era || "").toLowerCase() === valdEra.toLowerCase()) : null;
  const mall = exaktNiva || exaktEra || matchar[0];

  if (!valdEra) set("sbEra", mall.era || "Rymdhubben");
  set("sbStorlek", mall.storlek ?? 16);
  set("sbVag", mall.vag ?? 1);
  set("sbFp", mall.fp ?? 0);
  set("sbSkattis", mall.skattis ?? 0);
  set("sbQiAtgarder", mall.qi_atgarder ?? 0);
  set("sbRAttStad", mall.rod_att_stad ?? 0);   set("sbRAttIsf", mall.rod_att_isf ?? 0);   set("sbRAttIe", mall.rod_att_ie ?? 0);
  set("sbRForStad", mall.rod_forsv_stad ?? 0); set("sbRForIsf", mall.rod_forsv_isf ?? 0); set("sbRForIe", mall.rod_forsv_ie ?? 0);
  set("sbBAttStad", mall.bla_att_stad ?? 0);   set("sbBAttIsf", mall.bla_att_isf ?? 0);   set("sbBAttIe", mall.bla_att_ie ?? 0);
  set("sbBForStad", mall.bla_forsv_stad ?? 0); set("sbBForIsf", mall.bla_forsv_isf ?? 0); set("sbBForIe", mall.bla_forsv_ie ?? 0);
  set("sbKvRAtt", mall.kvantum_rod_att ?? 0);  set("sbKvRFor", mall.kvantum_rod_forsv ?? 0);
  set("sbKvBAtt", mall.kvantum_bla_att ?? 0);  set("sbKvBFor", mall.kvantum_bla_forsv ?? 0);

  const rub = document.getElementById("sbFormRubrik");
  if (rub) rub.textContent = `📋 Förifylld från "${mall.namn}" – justera värdena för din nivå`;
}

function beraknaKatalogSnittDefaults(yta = 16) {
  const kat = Array.isArray(stadByggnadLista) ? stadByggnadLista.filter(x => x.verifierad !== false && Number(x.effektiv_yta) > 0 && !String(x.era || "").toLowerCase().includes("mäktig")) : [];
  if (kat.length === 0) return { fp: 24, skattis: 20, rod_att_isf: 30, rod_forsv_isf: 30, bla_att_isf: 25, bla_forsv_isf: 25 };
  const med = arr => { const s = [...arr].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] || 0; };
  const perR = fn => med(kat.map(x => fn(x) / Math.max(1, Number(x.effektiv_yta) || 1)));
  return {
    fp: Math.round(perR(x => Number(x.fp) || 0) * yta),
    skattis: Math.round(perR(x => Number(x.skattis) || 0) * yta),
    rod_att_isf: Math.round(perR(x => (Number(x.rod_att_stad) || 0) + (Number(x.rod_att_isf) || 0)) * yta),
    rod_forsv_isf: Math.round(perR(x => (Number(x.rod_forsv_stad) || 0) + (Number(x.rod_forsv_isf) || 0)) * yta),
    bla_att_isf: Math.round(perR(x => (Number(x.bla_att_stad) || 0) + (Number(x.bla_att_isf) || 0)) * yta),
    bla_forsv_isf: Math.round(perR(x => (Number(x.bla_forsv_stad) || 0) + (Number(x.bla_forsv_isf) || 0)) * yta)
  };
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

  const dl = document.getElementById("sbGrundNamnLista");
  if (dl) {
    const basNamnSet = new Set(
      stadByggnadLista
        .filter(x => x.verifierad !== false)
        .map(x => String(x.namn || "").replace(/\s*[–-]\s*(nivå\s*\d+|silver|guld|upphöjd).*$/i, "").trim())
        .filter(Boolean)
    );
    dl.innerHTML = [...basNamnSet].sort((a, b) => a.localeCompare(b, "sv")).map(n => `<option value="${escapeHtml(n)}"></option>`).join("");
  }
  let basStr = "", nivaStr = "";
  if (b?.namn) {
    const m = String(b.namn).match(/^(.*?)\s*[–-]\s*(nivå\s*\d+|silver|guld|upphöjd)$/i);
    if (m) {
      basStr = m[1].trim();
      nivaStr = somMall ? "" : m[2].replace(/^nivå/i, "Nivå").replace(/^silver$/i, "Silver").replace(/^guld$/i, "Guld").replace(/^upphöjd$/i, "Upphöjd");
    } else {
      basStr = String(b.namn).replace(/\s*\(ny nivå\)$/i, "").trim();
    }
  }
  set("sbNamn", basStr);
  set("sbNivaVal", nivaStr);
  set("sbEra", b?.era || aktivProfil?.vald_era || "Rymdhubben");
  set("sbStorlek", b?.storlek ?? 16);
  set("sbVag", b?.vag ?? 1);
  const aktEra = (typeof stadValdEra !== "undefined" && stadValdEra) ? stadValdEra : "Rymdhubben"; if (!b) set("sbEra", aktEra); const efInit = (!b && typeof hamtaStadEraFaktor === "function") ? hamtaStadEraFaktor(aktEra) : 1; const est = b ? null : beraknaKatalogSnittDefaults(16); set("sbFp", b?.fp ?? Math.round(est.fp * efInit));
  set("sbSkattis", b?.skattis ?? est.skattis);
  set("sbQiAtgarder", b?.qi_atgarder ?? 0);
  set("sbRAttStad", b?.rod_att_stad ?? 0);   set("sbRAttIsf", b?.rod_att_isf ?? Math.round(est.rod_att_isf * efInit));   set("sbRAttIe", b?.rod_att_ie ?? 0);
  set("sbRForStad", b?.rod_forsv_stad ?? 0); set("sbRForIsf", b?.rod_forsv_isf ?? 0); set("sbRForIe", b?.rod_forsv_ie ?? 0);
  set("sbBAttStad", b?.bla_att_stad ?? 0);   set("sbBAttIsf", b?.bla_att_isf ?? Math.round(est.bla_att_isf * efInit));   set("sbBAttIe", b?.bla_att_ie ?? 0);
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
      if (arMaktigByggnad(era)) {
        const basMb = namn.replace(/[-–,]?\s*nivå\s*\d+.*$/i, "").replace(/\([^)]*\)/g, "").trim().toLowerCase();
        const gamlaRader = (stadRader || []).filter(r => {
          if (!arMaktigByggnad(r.era) || r.byggnad_id === rad.id) return false;
          const gBas = String(r.namn || "").replace(/[-–,]?\s*nivå\s*\d+.*$/i, "").replace(/\([^)]*\)/g, "").trim().toLowerCase();
          return basMb && gBas === basMb;
        });
        for (const g of gamlaRader) {
          await supabaseDelete(`user_stad?user_id=eq.${aktivAnvandare.id}&byggnad_id=eq.${g.byggnad_id}`);
        }
      }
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












// Rensar samtliga byggnader i användarens stad efter tvåstegs-bekräftelse
async function rensaHelaMinStad() {
  if (!aktivAnvandare) return;
  const btn = document.getElementById("rensaStadBtn");
  if (btn && btn.dataset.bekrafta !== "1") {
    btn.dataset.bekrafta = "1";
    btn.textContent = "⚠️ Bekräfta: Töm hela staden?";
    setTimeout(() => {
      if (btn) { btn.dataset.bekrafta = ""; btn.textContent = "🗑️ Rensa hela staden"; }
    }, 4500);
    return;
  }
  try {
    await supabaseDelete(`user_stad?user_id=eq.${aktivAnvandare.id}`);
    stadRader = [];
    if (typeof visaStadToast === "function") visaStadToast("🗑️ Hela staden är rensad – välj startmall eller importera JSON!");
    ritaMinStad();
  } catch (err) {
    alert("Kunde inte rensa staden: " + err.message);
  }
}

















