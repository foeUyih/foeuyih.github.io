let stadByggnadLista = [];
let stadRader = [];
let stadSortering = "eff_per_ruta";
let stadSortRiktning = "desc";
let stadRedigerarByggnadId = null;
let stadKvittoText = "";
let stadKvittoTyp = "ok";
let stadKvittoTimer = null;
let bekraftaTaBortStadId = null;
let bekraftaTaBortTimer = null;

function arMaktigByggnad(era) {
  return String(era || "").trim().toLowerCase() === "mb";
}

function visaStadKvitto(text, typ = "ok", ms = 5000) {
  stadKvittoText = text;
  stadKvittoTyp = typ;
  clearTimeout(stadKvittoTimer);

  let el = document.getElementById("stadToastFloating");
  if (!el) {
    el = document.createElement("div");
    el.id = "stadToastFloating";
    el.style.cssText = "position:fixed;bottom:20px;right:20px;z-index:9999;max-width:340px;padding:10px 14px;border-radius:8px;font-size:0.84rem;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,0.45);transition:opacity 0.2s;";
    document.body.appendChild(el);
  }

  if (!text) {
    el.style.display = "none";
    return;
  }

  el.textContent = text;
  el.style.background = typ === "varning" ? "#450a0a" : "#064e3b";
  el.style.border = `1px solid ${typ === "varning" ? "#ef4444" : "#10b981"}`;
  el.style.color = typ === "varning" ? "#fca5a5" : "#6ee7b7";
  el.style.display = "block";

  stadKvittoTimer = setTimeout(() => {
    stadKvittoText = "";
    el.style.display = "none";
  }, ms);
}

function beraknaStadNyckeltal(b) {
  const isfAttRod = (Number(b.rod_att_stad) || 0) + (Number(b.rod_att_isf) || 0);
  const isfForsvRod = (Number(b.rod_forsv_stad) || 0) + (Number(b.rod_forsv_isf) || 0);
  const isfAttBla = (Number(b.bla_att_stad) || 0) + (Number(b.bla_att_isf) || 0);
  const isfForsvBla = (Number(b.bla_forsv_stad) || 0) + (Number(b.bla_forsv_isf) || 0);
  const kvAttRod = Number(b.kvantum_rod_att) || 0;
  const kvForsvRod = Number(b.kvantum_rod_forsv) || 0;
  const kvAttBla = Number(b.kvantum_bla_att) || 0;
  const kvForsvBla = Number(b.kvantum_bla_forsv) || 0;
  return {
    isfAttRod, isfForsvRod, isfRodSum: isfAttRod + isfForsvRod,
    isfAttBla, isfForsvBla, isfBlaSum: isfAttBla + isfForsvBla,
    kvAttRod, kvForsvRod, kvRodSum: kvAttRod + kvForsvRod,
    kvAttBla, kvForsvBla, kvBlaSum: kvAttBla + kvForsvBla
  };
}

function formateraStadFargPar(prick, att, forsv) {
  return `<span style="display:inline-flex;align-items:center;justify-content:flex-start;min-width:72px;font-variant-numeric:tabular-nums;"><span style="display:inline-block;width:1.35em;text-align:center;">${prick}</span><span>${att}% / ${forsv}%</span></span>`;
}

function hamtaStadSortVarde(rad, kat, kol) {
  if (kol === "namn") return rad.namn || "";
  if (kol === "antal") return Number(rad.antal) || 0;
  if (kol === "total_yta" || kol === "effektiv_yta") return Number(rad.effektiv_yta) || 0;
  if (kol === "eff_per_ruta") return Number(rad.eff_per_ruta) || 0;
  if (kol === "er_isf_tot") return Number(rad.er_isf_tot) || 0;
  if (kol === "fp_per_ruta") {
    return Number(rad.effektiv_yta) > 0 ? (Number(rad.fp || 0) / Number(rad.effektiv_yta)) : 0;
  }
  if (kol === "skattis") return Number(rad.skattis ?? kat?.skattis ?? 0);

  const effKat = (kat && rad.egen_bonus) ? { ...kat, ...rad.egen_bonus } : kat;
  if (!effKat) return 0;
  const m = beraknaStadNyckeltal(effKat);
  if (kol === "isf_rod") return m.isfRodSum;
  if (kol === "isf_bla") return m.isfBlaSum;
  if (kol === "kv_rod") return m.kvRodSum;
  if (kol === "kv_bla") return m.kvBlaSum;
  return Number(effKat[kol]) || 0;
}

function sorteraMinStad(kolumn) {
  if (stadSortering === kolumn) {
    stadSortRiktning = stadSortRiktning === "desc" ? "asc" : "desc";
  } else {
    stadSortering = kolumn;
    stadSortRiktning = kolumn === "namn" ? "asc" : "desc";
  }
  ritaMinStad();
}

function fyllStadByggnadDropdown(sokText = "") {
  const sel = document.getElementById("stadByggnadVal");
  if (!sel) return;
  const q = sokText.trim().toLowerCase();
  const filtrerade = stadByggnadLista.filter(b =>
    !q || (b.namn || "").toLowerCase().includes(q) || (b.era || "").toLowerCase().includes(q)
  );
  sel.innerHTML = filtrerade.map(b => {
    const varning = b.verifierad === false ? "⚠️ " : "";
    const eraTag = b.era && b.era !== "Rymdhubben" ? ` • ${b.era}` : "";
    return `<option value="${b.id}">${varning}${escapeHtml(b.namn)} (${Number(b.eff_per_ruta || 0).toFixed(1)} Eff/r${eraTag})</option>`;
  }).join("") || `<option value="">Inga träffar</option>`;
}

async function laddaMinStad(tvingaKatalog = false) {
  const utEl = document.getElementById("minStadUtloggad");
const inEl = document.getElementById("minStadInloggad");
if (utEl) utEl.style.display = aktivAnvandare ? "none" : "block";
if (inEl) inEl.style.display = aktivAnvandare ? "block" : "none";
  const listaEl = document.getElementById("stadLista");
  if (!aktivAnvandare || !listaEl) return;

  try {
    if (stadByggnadLista.length === 0 || tvingaKatalog) {
      stadByggnadLista = await supabaseGet("vy_byggnader?select=*&order=namn.asc");
      fyllStadByggnadDropdown(document.getElementById("stadSokByggnadInput")?.value || "");
    }
    stadRader = await supabaseGet(`vy_user_stad_analys?user_id=eq.${aktivAnvandare.id}&order=eff_per_ruta.desc`);
    ritaMinStad();
  } catch (fel) {
    listaEl.innerHTML = `<p style="color:#ef4444;">Kunde inte ladda staden: ${escapeHtml(fel.message)}</p>`;
  }
}

async function andraStadAntal(radId, delta) {
  if (!aktivAnvandare) return;
  const rad = stadRader.find(r => r.id === radId);
  if (!rad) return;

  if (delta > 0 && arMaktigByggnad(rad.era)) return;

  const nyttAntal = (Number(rad.antal) || 1) + delta;
  if (nyttAntal <= 0) {
    await taBortStadByggnad(radId);
    return;
  }
  await supabaseUpsert("user_stad", "user_id,byggnad_id", [{
    user_id: aktivAnvandare.id,
    byggnad_id: rad.byggnad_id,
    antal: nyttAntal
  }]);
  visaStadKvitto(`✅ Uppdaterat: ${nyttAntal}× ${rad.namn}`);
  await laddaMinStad();
}

async function laggTillStadByggnad() {
  if (!aktivAnvandare) return;
  const byggnadId = Number(document.getElementById("stadByggnadVal")?.value);
  if (!byggnadId) return;

  const kat = stadByggnadLista.find(b => b.id === byggnadId);
  const arMb = arMaktigByggnad(kat?.era);
  let antal = Math.max(1, parseInt(document.getElementById("stadAntalInput")?.value, 10) || 1);
  if (arMb) antal = 1;

  await supabaseUpsert("user_stad", "user_id,byggnad_id", [{
    user_id: aktivAnvandare.id,
    byggnad_id: byggnadId,
    antal
  }]);
  visaStadKvitto(`✅ Sparat: ${antal}× ${kat?.namn || "byggnad"}`);
  await laddaMinStad();

  const antalEl = document.getElementById("stadAntalInput");
  if (antalEl) antalEl.value = 1;

  const sokInput = document.getElementById("stadSokByggnadInput");
  if (sokInput) {
    sokInput.value = "";
    fyllStadByggnadDropdown("");
    sokInput.focus();
  }
}

async function taBortStadByggnad(radId) {
  if (!aktivAnvandare || !radId) return;
  const rad = stadRader.find(r => r.id === radId);
  const namn = rad?.namn || "byggnaden";

  if (bekraftaTaBortStadId !== radId) {
    if (bekraftaTaBortStadId) {
      const gammal = document.querySelector(`[data-del-id="${bekraftaTaBortStadId}"]`);
      if (gammal) { gammal.textContent = "✖"; gammal.style.cssText = "padding:1px 6px;"; }
    }
    bekraftaTaBortStadId = radId;
    clearTimeout(bekraftaTaBortTimer);

    const btn = document.querySelector(`[data-del-id="${radId}"]`);
    if (btn) {
      btn.textContent = "Ta bort?";
      btn.style.cssText = "padding:1px 6px;border-color:#ef4444;background:rgba(239,68,68,0.25);color:#fca5a5;font-weight:700;";
    }
    visaStadKvitto(`⚠️ Klicka på "Ta bort?" igen inom 6 sek för att radera "${namn}"`, "varning", 6000);

    bekraftaTaBortTimer = setTimeout(() => {
      const b = document.querySelector(`[data-del-id="${radId}"]`);
      if (b) { b.textContent = "✖"; b.style.cssText = "padding:1px 6px;"; }
      bekraftaTaBortStadId = null;
    }, 6000);
    return;
  }

  bekraftaTaBortStadId = null;
  clearTimeout(bekraftaTaBortTimer);

  await supabaseDelete(`user_stad?id=eq.${radId}&user_id=eq.${aktivAnvandare.id}`);
  visaStadKvitto(`🗑️ Borttagen: ${namn}`, "ok", 5000);
  await laddaMinStad();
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
  if (typeof stangOvrigaStadPaneler === "function") stangOvrigaStadPaneler("stadNyByggnadBox");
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
    if (finnsRedan) {
      return alert(`"${namn}" (${era}) finns redan i katalogen. Ändra namnet (t.ex. lägg till nivå) innan du sparar.`);
    }
  }

  const jsonPost = (aktivJsonSaknadIdx !== null) ? stadJsonSaknade[aktivJsonSaknadIdx] : null;

  const payload = {
    namn,
    era,
    storlek: n("sbStorlek") || 1,
    vag: n("sbVag"),
    fp: n("sbFp"),
    skattis: n("sbSkattis"),
    rod_att_stad: n("sbRAttStad"), rod_att_isf: n("sbRAttIsf"), rod_att_ie: n("sbRAttIe"),
    rod_forsv_stad: n("sbRForStad"), rod_forsv_isf: n("sbRForIsf"), rod_forsv_ie: n("sbRForIe"),
    bla_att_stad: n("sbBAttStad"), bla_att_isf: n("sbBAttIsf"), bla_att_ie: n("sbBAttIe"),
    bla_forsv_stad: n("sbBForStad"), bla_forsv_isf: n("sbBForIsf"), bla_forsv_ie: n("sbBForIe"),
    kvantum_rod_att: n("sbKvRAtt"), kvantum_rod_forsv: n("sbKvRFor"),
    kvantum_bla_att: n("sbKvBAtt"), kvantum_bla_forsv: n("sbKvBFor"),
    verifierad: false,
    skapad_av: aktivAnvandare.id,
    ...(jsonPost?.eid ? { foe_entity_id: jsonPost.eid } : {})
  };

  try {
    let sparad;
    if (stadRedigerarByggnadId) {
      sparad = await supabaseUpsert("byggnader", "id", [{ id: stadRedigerarByggnadId, ...payload }]);
    } else {
      sparad = await supabaseUpsert("byggnader", "namn,era", [payload]);
    }
    const rad = Array.isArray(sparad) ? sparad[0] : sparad;
    const antalIStad = jsonPost?.antal || 1;
    if (rad?.id && !stadRedigerarByggnadId) {
      await supabaseUpsert("user_stad", "user_id,byggnad_id", [{
        user_id: aktivAnvandare.id,
        byggnad_id: rad.id,
        antal: antalIStad
      }]);
    }

    const varJsonFlode = aktivJsonSaknadIdx !== null;
    if (varJsonFlode) {
      stadJsonSaknade.splice(aktivJsonSaknadIdx, 1);
    }
    aktivJsonSaknadIdx = null;
    stadRedigerarByggnadId = null;

    visaStadKvitto(`✅ Sparat: ${antalIStad}× ${namn} (⚠️ väntar på granskning)`);
    await laddaMinStad(true);

    if (varJsonFlode) {
      ritaJsonSaknadLista();
    }
  } catch (fel) {
    alert("Kunde inte spara byggnad: " + fel.message);
  }
}

function stangOvrigaStadPaneler(behallId) {
  ["stadSnabbByggBox", "stadNyByggnadBox", "stadHjalpBox", "stadJsonImportBox"].forEach(id => {
    if (id !== behallId) {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    }
  });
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
    const maxAttr = arMaktigByggnad(b.era) ? `max="1"` : "";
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
  const inputs = [...document.querySelectorAll(".sb-bulk-antal")];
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

let stadJsonSaknade = [];
function vaxlaStadVerktyg() {
  const box = document.getElementById("stadVerktygPanel");
  if (!box) return;
  const skaVisas = box.style.display === "none";
  if (!skaVisas) stangOvrigaStadPaneler(null);
  box.style.display = skaVisas ? "block" : "none";
}

async function laddaStadStartMall() {
  if (!aktivAnvandare) return;
  const eventByggnader = stadByggnadLista.filter(b => !arMaktigByggnad(b.era));
  if (eventByggnader.length === 0) return;

  const kandidater = [...eventByggnader]
    .sort((a, b) => (Number(a.eff_per_ruta) || 0) - (Number(b.eff_per_ruta) || 0))
    .slice(0, 12);

  const rader = kandidater.map(b => ({
    user_id: aktivAnvandare.id,
    byggnad_id: b.id,
    antal: 1,
    egen_niva: null,
    egen_bonus: null
  }));

  await supabaseUpsert("user_stad", "user_id,byggnad_id", rader);
  await laddaMinStad();
  visaStadKvitto(`🏗️ Startmall inlagd (${rader.length} rivningskandidater) – justera antal med +/−!`);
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

function extraheraKatalogDefaultsFranDef(def) {
  const res = {
    storlek: 16, vag: 1, fp: 0, skattis: 0,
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

  const eraComp = comp.SpaceAgeSpaceHub || comp.SpaceAgeTitan || comp.AllAge || {};

  for (const b of (eraComp.boosts?.boosts || [])) {
    if (b.isBonusMultiplier) continue;
    const val = Number(b.value) || 0;
    const target = b.targetedFeature || "all";
    const t = b.type || "";

    if (target === "quantum_invasion" || t.includes("quantum")) {
      if (t.includes("att_def_boost_attacker_defender") || t.includes("advanced_tactics")) {
        res.kvantum_rod_att += val; res.kvantum_rod_forsv += val;
        res.kvantum_bla_att += val; res.kvantum_bla_forsv += val;
      } else if (t.includes("military_boost")) {
        res.kvantum_rod_att += val; res.kvantum_rod_forsv += val;
      } else if (t.includes("fierce_resistance")) {
        res.kvantum_bla_att += val; res.kvantum_bla_forsv += val;
      } else if (t.includes("attacker_defense")) {
        res.kvantum_rod_forsv += val;
      } else if (t.includes("attack")) {
        res.kvantum_rod_att += val;
      } else if (t.includes("defender_attack")) {
        res.kvantum_bla_att += val;
      } else if (t.includes("defense")) {
        res.kvantum_bla_forsv += val;
      }
      continue;
    }

    const sfx = target === "battleground" ? "isf" : target === "guild_expedition" ? "ie" : "stad";
    if (t === "att_def_boost_attacker_defender" || t === "advanced_tactics") {
      res[`rod_att_${sfx}`] += val; res[`rod_forsv_${sfx}`] += val;
      res[`bla_att_${sfx}`] += val; res[`bla_forsv_${sfx}`] += val;
    } else if (t === "military_boost") {
      res[`rod_att_${sfx}`] += val; res[`rod_forsv_${sfx}`] += val;
    } else if (t === "fierce_resistance") {
      res[`bla_att_${sfx}`] += val; res[`bla_forsv_${sfx}`] += val;
    } else if (t === "attack_boost") {
      res[`rod_att_${sfx}`] += val;
    } else if (t === "attacker_defense_boost") {
      res[`rod_forsv_${sfx}`] += val;
    } else if (t === "defender_attack_boost") {
      res[`bla_att_${sfx}`] += val;
    } else if (t === "defense_boost") {
      res[`bla_forsv_${sfx}`] += val;
    }
  }

  const opts = eraComp.production?.options || [];
  if (opts.length > 0) {
    const valdOpt = opts.find(o => Number(o.time) === 86400) || [...opts].sort((a, b) => (Number(b.time) || 0) - (Number(a.time) || 0))[0];
    for (const p of (valdOpt?.products || [])) {
      const pRes = p.playerResources?.resources || {};
      if (pRes.strategy_points) res.fp += Number(pRes.strategy_points) || 0;
      const gRes = p.guildResources?.resources || {};
      for (const [gKey, gVal] of Object.entries(gRes)) {
        const num = Number(gVal) || 0;
        res.skattis += (gKey === "all_goods_of_age" || gKey === "all_goods_of_previous_age") ? num * 5 : num;
      }
    }
  }

  return res;
}

let aktivJsonSaknadIdx = null;

function ritaJsonSaknadLista(totEx = null, antalTyper = null) {
  const box = document.getElementById("stadJsonImportBox");
  const res = document.getElementById("stadJsonResultat");
  if (!box || !res) return;
  box.style.display = "block";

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
      bonus.skattis = (bonus.skattis || 0) + val;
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

  return {
    egen_niva: niva,
    egen_bonus: Object.keys(bonus).length > 0 ? bonus : null
  };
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
    const ignoreraTyper = new Set(["street", "main_building", "off_grid", "friends_tavern", "port", "antiques_dealer", "pvp_arena", "cultural_outpost"]);

    for (const ent of entities) {
      if (!ent || ignoreraTyper.has(ent.type)) continue;
      const eid = String(ent.cityentity_id || "").trim();
      if (!eid || eid.startsWith("S_")) continue;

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
            user_id: aktivAnvandare.id,
            byggnad_id: match.id,
            antal: 1,
            egen_niva: mbData.egen_niva,
            egen_bonus: mbData.egen_bonus
          });
        } else {
          stadObjKarta.set(match.id, {
            user_id: aktivAnvandare.id,
            byggnad_id: match.id,
            antal: (bef?.antal || 0) + 1,
            egen_niva: null,
            egen_bonus: null
          });
        }
      } else {
        const visNamn = svNamn || eid;
        const defs = extraheraKatalogDefaultsFranDef(def);
        const bef = saknadeMap.get(visNamn) || {
          eid,
          namn: visNamn,
          antal: 0,
          storlek: defs.storlek,
          vag: defs.vag,
          defaults: defs
        };
        bef.antal += 1;
        saknadeMap.set(visNamn, bef);
      }
    }

    if (stadObjKarta.size === 0) {
      throw new Error("Kunde inte matcha någon byggnad mot katalogen. Kontrollera att du laddade upp rätt JSON-fil.");
    }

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


function ritaMinStad() {
  const listaEl = document.getElementById("stadLista");
  if (!listaEl) return;

  const tomStad = stadRader.length === 0;

  const startKortHtml = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin-bottom:12px;">
      <div style="background:rgba(15,23,42,0.8);border:1px solid #38bdf8;border-radius:10px;padding:12px;">
        <div style="font-weight:700;color:#38bdf8;margin-bottom:4px;">1. 💻 PC med FoE Helper</div>
        <p style="font-size:0.8rem;color:#cbd5e1;margin:0 0 10px 0;">Ladda ner JSON-filen i FoE Helper så läses hela din stad och dina MB in på några sekunder.</p>
        <button type="button" class="btn-mini" onclick="vaxlaJsonImport()">📂 Importera JSON</button>
      </div>
      <div style="background:rgba(15,23,42,0.8);border:1px solid #2dd4bf;border-radius:10px;padding:12px;">
        <div style="font-weight:700;color:#2dd4bf;margin-bottom:4px;">2. 📱 Mobil: Rivningsbänken</div>
        <p style="font-size:0.8rem;color:#cbd5e1;margin:0 0 10px 0;">Lägg bara in de 10–15 svagaste byggnaderna du funderar på att riva — inte hela staden.</p>
        <button type="button" class="btn-mini" onclick="vaxlaSnabbByggare()">⚡ Öppna Snabbbyggare</button>
      </div>
      <div style="background:rgba(15,23,42,0.8);border:1px solid #a855f7;border-radius:10px;padding:12px;">
        <div style="font-weight:700;color:#c084fc;margin-bottom:4px;">3. 🏗️ Snabbstart med mall</div>
        <p style="font-size:0.8rem;color:#cbd5e1;margin:0 0 10px 0;">Fyll i 12 typiska rivningskandidater med ett klick och justera antalen med +/−.</p>
        <button type="button" class="btn-mini" onclick="laddaStadStartMall()">🏗️ Ladda startmall</button>
      </div>
    </div>`;

  const verktygHtml = `
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:10px;width:100%;">
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        ${tomStad ? "" : `<button type="button" class="btn-mini" onclick="vaxlaStadVerktyg()">⚙️ Hantera byggnader</button>`}
        <button type="button" class="btn-mini" onclick="vaxlaStadHjalp()">❓ Hjälp &amp; Mål</button>
      </div>
    </div>

    ${tomStad ? startKortHtml : ""}

    <div id="stadVerktygPanel" style="display:none;width:100%;box-sizing:border-box;background:rgba(15,23,42,0.65);border:1px solid #334155;border-radius:8px;padding:10px;margin-bottom:10px;">
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
        <input type="text" id="stadSokByggnadInput" placeholder="🔍 Sök i katalogen..." oninput="fyllStadByggnadDropdown(this.value)" style="flex:1;min-width:140px;">
        <select id="stadByggnadVal" style="flex:2;min-width:180px;"></select>
        <input type="number" id="stadAntalInput" value="1" min="1" max="200" style="width:65px;">
        <button type="button" class="btn-mini" onclick="laggTillStadByggnad()">➕ Spara</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <button type="button" class="btn-mini" onclick="vaxlaJsonImport()">📂 Importera JSON</button>
        <button type="button" class="btn-mini" onclick="vaxlaSnabbByggare()">⚡ Snabbbyggare</button>
        <button type="button" class="btn-mini" onclick="oppnaStadByggnadForm()">➕ Ny byggnad</button>
      </div>
    </div>
    <div id="stadJsonImportBox" style="display:none;width:100%;box-sizing:border-box;background:rgba(15,23,42,0.85);border:1px solid #38bdf8;border-radius:8px;padding:10px;margin-bottom:10px;font-size:0.8rem;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <strong style="color:#38bdf8;">📂 Importera hel stad från FoE Helper (.json)</strong>
        <button type="button" class="btn-mini" onclick="document.getElementById('stadJsonImportBox').style.display='none'">✖</button>
      </div>
      <p style="color:#cbd5e1;margin:0 0 8px 0;">Exportera din stad som JSON i FoE Helper och välj filen nedan. Nuvarande lista ersätts automatiskt (dubbletter slås ihop).</p>
      <input type="file" accept=".json,application/json" onchange="hanteraFoeHelperJson(this)" style="font-size:0.8rem;color:#cbd5e1;">
      <div id="stadJsonResultat"></div>
    </div>

    <div id="stadSnabbByggBox" style="display:none;width:100%;box-sizing:border-box;background:rgba(15,23,42,0.85);border:1px solid var(--accent-secondary);border-radius:8px;padding:10px;margin-bottom:10px;font-size:0.8rem;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
        <strong style="color:var(--accent-secondary);">⚡ Snabbbyggare (sätt antal för flera byggnader samtidigt)</strong>
        <button type="button" class="btn-mini" onclick="document.getElementById('stadSnabbByggBox').style.display='none'">✖</button>
      </div>
      <input type="text" placeholder="🔍 Filtrera listan..." oninput="ritaSnabbByggLista(this.value)" style="width:100%;box-sizing:border-box;margin-bottom:8px;">
      <div id="stadSnabbByggLista" style="max-height:260px;overflow-y:auto;padding-right:4px;"></div>
      <div style="margin-top:8px;text-align:right;">
        <button type="button" class="btn-mini" onclick="sparaSnabbByggare()">💾 Spara ändringar i staden</button>
      </div>
    </div>

    <div id="stadHjalpBox" style="display:none;width:100%;box-sizing:border-box;margin-bottom:10px;"></div>

    <div id="stadNyByggnadBox" style="display:none;width:100%;box-sizing:border-box;background:rgba(15,23,42,0.85);border:1px solid var(--accent-primary);border-radius:8px;padding:10px;margin-bottom:10px;font-size:0.8rem;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong id="sbFormRubrik" style="color:var(--accent-primary);">➕ Föreslå ny byggnad</strong>
        <button type="button" class="btn-mini" onclick="document.getElementById('stadNyByggnadBox').style.display='none'">✖</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px;">
        <div><label>Namn</label><input type="text" id="sbNamn" style="width:100%;box-sizing:border-box;"></div>
        <div><label>Era</label><input type="text" id="sbEra" value="Rymdhubben" style="width:100%;box-sizing:border-box;"></div>
        <div><label>Yta</label><input type="number" id="sbStorlek" step="0.5" value="16" style="width:100%;box-sizing:border-box;"></div>
        <div><label>Väg (1/0)</label><input type="number" id="sbVag" min="0" max="1" value="1" style="width:100%;box-sizing:border-box;"></div>
        <div><label>FP</label><input type="number" id="sbFp" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>Skattis</label><input type="number" id="sbSkattis" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔴 Att Stad</label><input type="number" id="sbRAttStad" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔴 Att ISF</label><input type="number" id="sbRAttIsf" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔴 Att IE</label><input type="number" id="sbRAttIe" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔴 Försv Stad</label><input type="number" id="sbRForStad" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔴 Försv ISF</label><input type="number" id="sbRForIsf" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔴 Försv IE</label><input type="number" id="sbRForIe" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔵 Att Stad</label><input type="number" id="sbBAttStad" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔵 Att ISF</label><input type="number" id="sbBAttIsf" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔵 Att IE</label><input type="number" id="sbBAttIe" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔵 Försv Stad</label><input type="number" id="sbBForStad" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔵 Försv ISF</label><input type="number" id="sbBForIsf" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔵 Försv IE</label><input type="number" id="sbBForIe" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔴 QI Att</label><input type="number" id="sbKvRAtt" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔴 QI Försv</label><input type="number" id="sbKvRFor" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔵 QI Att</label><input type="number" id="sbKvBAtt" value="0" style="width:100%;box-sizing:border-box;"></div>
        <div><label>🔵 QI Försv</label><input type="number" id="sbKvBFor" value="0" style="width:100%;box-sizing:border-box;"></div>
      </div>
      <div style="margin-top:8px;text-align:right;">
        <button type="button" class="btn-mini" onclick="sparaStadEgenByggnad()">💾 Spara byggnad</button>
      </div>
    </div>`;

  if (tomStad) {
    listaEl.innerHTML = verktygHtml;
    if (typeof fyllStadByggnadDropdown === "function") fyllStadByggnadDropdown("");
    return;
  }

  const katKarta = new Map(stadByggnadLista.map(b => [b.id, b]));
  const faktor = stadSortRiktning === "asc" ? 1 : -1;

  const sorterade = [...stadRader].sort((a, b) => {
    const ka = katKarta.get(a.byggnad_id);
    const kb = katKarta.get(b.byggnad_id);
    const va = hamtaStadSortVarde(a, ka, stadSortering);
    const vb = hamtaStadSortVarde(b, kb, stadSortering);
    if (typeof va === "string") return faktor * va.localeCompare(vb, "sv");
    return faktor * (va - vb) || a.namn.localeCompare(b.namn, "sv");
  });

  const totYta = sorterade.reduce((s, r) => s + (Number(r.total_yta) || 0), 0);
  const totFp = sorterade.reduce((s, r) => s + (Number(r.total_fp) || 0), 0);
  const totSkattis = sorterade.reduce((s, r) => {
  const kat = katKarta.get(r.byggnad_id);
  const sk = Number(r.skattis ?? kat?.skattis ?? 0);
  return s + sk * (Number(r.antal) || 0);
}, 0);
  const viktadEff = sorterade.reduce((s, r) => s + (Number(r.eff_per_ruta) || 0) * (Number(r.total_yta) || 0), 0);
  const snittEff = totYta > 0 ? (viktadEff / totYta) : 0;
  const totIsf = sorterade.reduce((s, r) => s + (Number(r.isf_bidrag) || 0), 0);
  const totKv = sorterade.reduce((s, r) => s + (Number(r.kvantum_bidrag) || 0), 0);

  const coachKol = ["namn", "antal", "total_yta"].includes(stadSortering) ? "eff_per_ruta" : stadSortering;
  const coachEtiketter = {
    eff_per_ruta: "Eff/r", er_isf_tot: "ISF E/R", isf_rod: "ISF Röd",
    isf_bla: "ISF Blå", kv_rod: "QI Röd", kv_bla: "QI Blå",
    fp_per_ruta: "FP/r", skattis: "Skattis"
  };

  const bytbaraRader = sorterade.filter(r =>
    !arMaktigByggnad(r.era) &&
    !String(katKarta.get(r.byggnad_id)?.foe_entity_id || "").startsWith("X_")
  );

  const svagaste = [...bytbaraRader]
    .filter(r => katKarta.get(r.byggnad_id)?.verifierad !== false || Number(r.eff_per_ruta) > 0)
    .sort((a, b) => hamtaStadSortVarde(a, katKarta.get(a.byggnad_id), coachKol) - hamtaStadSortVarde(b, katKarta.get(b.byggnad_id), coachKol))
    .slice(0, 3);

  const agdaIds = new Set(stadRader.map(r => r.byggnad_id));
  const agdaEntityIds = new Set(
    stadRader.map(r => katKarta.get(r.byggnad_id)?.foe_entity_id).filter(Boolean)
  );
  const toppKatalog = stadByggnadLista
    .filter(b =>
      !agdaIds.has(b.id) &&
      !(b.foe_entity_id && agdaEntityIds.has(b.foe_entity_id)) &&
      !arMaktigByggnad(b.era) &&
      !String(b.foe_entity_id || "").startsWith("X_")
    )
    .sort((a, b) => hamtaStadSortVarde(b, b, coachKol) - hamtaStadSortVarde(a, a, coachKol))
    .slice(0, 3);

  const formateraCoachVarde = v => coachKol === "fp_per_ruta" ? v.toFixed(2).replace(".", ",") : v.toFixed(1).replace(".", ",");
  const malEtikett = coachEtiketter[coachKol] || "Eff/r";

  const coachHtml = `<div style="background:rgba(45,212,191,0.08);border:1px solid var(--accent-primary);border-radius:8px;padding:8px 12px;margin-bottom:10px;font-size:0.81rem;">
    <div style="margin-bottom:4px;"><strong style="color:var(--accent-primary);">💡 Coach (Mål: ${malEtikett}) – Byt ut först:</strong> ${svagaste.length ? svagaste.map(s => `${escapeHtml(s.namn)} (${formateraCoachVarde(hamtaStadSortVarde(s, katKarta.get(s.byggnad_id), coachKol))})`).join(" • ") : "Alla byggnader är Mäktiga Byggnader"}</div>
    ${toppKatalog.length ? `<div><strong style="color:var(--accent-secondary);">🚀 Bäst i katalogen du saknar:</strong> ${toppKatalog.map(b => `${escapeHtml(b.namn)} (${formateraCoachVarde(hamtaStadSortVarde(b, b, coachKol))})`).join(" • ")}</div>` : ""}
  </div>`;
  const th = (kol, etikett, align = "right") => {
    const aktiv = stadSortering === kol;
    const pil = aktiv ? (stadSortRiktning === "asc" ? " ▲" : " ▼") : "";
    const farg = aktiv ? "color:var(--accent-primary);" : "";
    return `<th style="padding:6px 4px;text-align:${align};cursor:pointer;user-select:none;white-space:nowrap;${farg}" onclick="sorteraMinStad('${kol}')">${etikett}${pil}</th>`;
  };

      const raderHtml = sorterade.map(r => {
    const basKat = katKarta.get(r.byggnad_id);
    const kat = (basKat && r.egen_bonus) ? { ...basKat, ...r.egen_bonus } : basKat;
    const m = kat ? beraknaStadNyckeltal(kat) : { isfAttRod: 0, isfForsvRod: 0, isfAttBla: 0, isfForsvBla: 0, kvAttRod: 0, kvForsvRod: 0, kvAttBla: 0, kvForsvBla: 0 };
    const overifierad = kat?.verifierad === false;
    const kanRedigera = overifierad && kat?.skapad_av === aktivAnvandare?.id;
    const varningTag = overifierad ? `<span title="Ej granskad av admin ännu">⚠️ </span>` : "";
    const eraTag = r.era && r.era !== "Rymdhubben" ? ` (${escapeHtml(r.era)})` : "";
    const fpPerRuta = Number(r.effektiv_yta) > 0
      ? (Number(r.fp || 0) / Number(r.effektiv_yta)).toFixed(2).replace(".", ",")
      : "0,00";
    const arMb = arMaktigByggnad(r.era);

    return `<tr style="border-bottom:1px solid var(--border-subtle);">
      <td style="padding:6px 4px;white-space:nowrap;">
        <div style="display:inline-flex;align-items:center;gap:4px;">
          <button type="button" class="btn-mini" style="padding:1px 6px;" onclick="andraStadAntal(${r.id}, -1)">−</button>
          <b style="min-width:1.6em;text-align:center;font-variant-numeric:tabular-nums;">${r.antal}×</b>
          ${arMb
            ? `<span style="display:inline-block;width:22px;"></span>`
            : `<button type="button" class="btn-mini" style="padding:1px 6px;" onclick="andraStadAntal(${r.id}, 1)">+</button>`}
        </div>
      </td>
      <td style="padding:6px 4px;">${varningTag}<b>${escapeHtml(r.namn)}</b><span style="font-size:0.74rem;color:#94a3b8;">${eraTag}</span></td>
      <td style="padding:6px 4px;text-align:right;color:#94a3b8;font-variant-numeric:tabular-nums;">${Number(r.effektiv_yta || 0).toFixed(1).replace(".", ",")}</td>
      <td style="padding:6px 4px;text-align:right;color:#2dd4bf;font-weight:700;font-variant-numeric:tabular-nums;">${Number(r.eff_per_ruta || 0).toFixed(1).replace(".", ",")}</td>
      <td style="padding:6px 4px;text-align:right;color:#38bdf8;font-weight:600;font-variant-numeric:tabular-nums;">${Number(r.er_isf_tot || 0).toFixed(1).replace(".", ",")}</td>
      <td style="padding:6px 4px;text-align:left;font-size:0.78rem;white-space:nowrap;">${formateraStadFargPar("🔴", m.isfAttRod, m.isfForsvRod)}</td>
      <td style="padding:6px 4px;text-align:left;font-size:0.78rem;white-space:nowrap;">${formateraStadFargPar("🔵", m.isfAttBla, m.isfForsvBla)}</td>
      <td style="padding:6px 4px;text-align:left;font-size:0.78rem;white-space:nowrap;">${formateraStadFargPar("🔴", m.kvAttRod, m.kvForsvRod)}</td>
      <td style="padding:6px 4px;text-align:left;font-size:0.78rem;white-space:nowrap;">${formateraStadFargPar("🔵", m.kvAttBla, m.kvForsvBla)}</td>
      <td style="padding:6px 4px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;">${r.fp || 0} <span style="font-size:0.73rem;color:#94a3b8;">(${fpPerRuta}/r)</span></td>
      <td style="padding:6px 4px;text-align:right;font-variant-numeric:tabular-nums;">${r.skattis ?? kat?.skattis ?? 0}</td>
      <td style="padding:6px 4px;text-align:right;white-space:nowrap;">
        ${kanRedigera
          ? `<button type="button" class="btn-mini" style="padding:1px 6px;" title="Redigera eget förslag" onclick="oppnaStadByggnadForm(${r.byggnad_id}, false)">✏️</button> `
          : `<button type="button" class="btn-mini" style="padding:1px 6px;" title="Använd som mall för ny variant" onclick="oppnaStadByggnadForm(${r.byggnad_id}, true)">📋</button> `}
        <button type="button" class="btn-mini" data-del-id="${r.id}" style="padding:1px 6px;" onclick="taBortStadByggnad(${r.id})">✖</button>
      </td>
    </tr>`;
  }).join("");


  listaEl.innerHTML = `
    ${verktygHtml}
    <div style="display:flex;gap:12px;flex-wrap:wrap;background:rgba(15,23,42,0.65);border:1px solid #334155;border-radius:8px;padding:8px 12px;margin-bottom:8px;font-size:0.82rem;">
      <span>📐 Yta: <b>${totYta.toFixed(1).replace(".", ",")}</b> rutor</span>
      <span>⚡ Snitt Eff/r: <b style="color:#2dd4bf;">${snittEff.toFixed(1).replace(".", ",")}</b></span>
      <span>🛡️ ISF-summa: <b style="color:#38bdf8;">${Math.round(totIsf).toLocaleString("sv-SE")}</b></span>
      <span>🌀 QI-summa: <b style="color:#a855f7;">${Math.round(totKv).toLocaleString("sv-SE")}</b></span>
      <span>📚 FP: <b>${totFp.toLocaleString("sv-SE")}</b></span>
      <span>🏛️ Skattis: <b>${Math.round(totSkattis).toLocaleString("sv-SE")}</b></span>
    </div>
    ${coachHtml}
    <div style="overflow-x:auto;">
      <table style="width:100%;border-collapse:collapse;font-size:0.81rem;">
        <thead>
          <tr style="border-bottom:1px solid #334155;color:#94a3b8;">
            ${th("antal", "Antal", "left")}
            ${th("namn", "Byggnad", "left")}
            ${th("total_yta", "Yta")}
            ${th("eff_per_ruta", "Eff/r")}
            ${th("er_isf_tot", "ISF E/R")}
            ${th("isf_rod", "🔴 ISF Röd", "left")}
            ${th("isf_bla", "🔵 ISF Blå", "left")}
            ${th("kv_rod", "🔴 QI Röd", "left")}
            ${th("kv_bla", "🔵 QI Blå", "left")}
            ${th("fp_per_ruta", "FP (FP/r)")}
            ${th("skattis", "Skattis")}
            <th style="padding:6px 4px;text-align:right;">Åtgärd</th>
          </tr>
        </thead>
        <tbody>${raderHtml}</tbody>
      </table>
    </div>`;

  if (typeof fyllStadByggnadDropdown === "function") fyllStadByggnadDropdown("");
}
