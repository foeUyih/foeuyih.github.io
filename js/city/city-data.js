/**
 * MODUL: js/city/city-data.js
 * ANSVAR: Tillstånd, 23-erors skalning, nyckeltal, datahämtning & delad stad.
 * SUPABASE / DATA: Läser vy_user_stad_analys, vy_byggnader & vy_delad_stad.
 * BEROENDEN: supabaseGet() (api.js), ritaMinStad() (city-ui.js).
 * ANVÄNDS AV: Samtliga moduler under js/city/*.js.
 */

let deladStadInfo = null;

function kopieraStadDelningsLank() {
  if (!aktivAnvandare) return;
  const url = `${location.origin}${location.pathname}?stad=${encodeURIComponent(aktivAnvandare.id)}`;
  navigator.clipboard.writeText(url).then(() => {
    visaStadKvitto("🔗 Delningslänk kopierad! Klistra in i chatten eller på Discord.");
  });
}

async function laddaDeladStad(deladUserId) {
  const utEl = document.getElementById("minStadUtloggad");
  const inEl = document.getElementById("minStadInloggad");
  const listaEl = document.getElementById("stadLista");
  if (utEl) utEl.style.display = "none";
  if (inEl) inEl.style.display = "block";
  if (!listaEl) return;

  try {
    const rader = await supabaseGet(`vy_delad_stad?user_id=eq.${encodeURIComponent(deladUserId)}&order=eff_per_ruta.desc`);
    if (!rader || rader.length === 0) {
      listaEl.innerHTML = "<p style='color:#f59e0b;'>Den delade staden är tom eller kunde inte hittas.</p>";
      return;
    }
    const forsta = rader[0];
    deladStadInfo = {
      userId: deladUserId,
      namn: forsta.visningsnamn || "Spelare",
      era: forsta.vald_era || "Rymdhubben",
      supporterNiva: Number(forsta.supporter_niva) || 0
    };
    stadValdEra = normaliseraEraNyckel(deladStadInfo.era);
    stadByggnadLista = rader.map(r => ({ ...r, id: r.byggnad_id, verifierad: true }));
    stadRader = rader.map(r => ({
      ...r,
      id: r.byggnad_id,
      total_yta: (Number(r.effektiv_yta) || 0) * (Number(r.antal) || 1),
      total_fp: (Number(r.fp) || 0) * (Number(r.antal) || 1)
    }));
    ritaMinStad();
  } catch (fel) {
    listaEl.innerHTML = `<p style="color:#ef4444;">Kunde inte ladda delad stad: ${escapeHtml(fel.message)}</p>`;
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(location.search);
  const deladId = params.get("stad");
  if (deladId) {
    setTimeout(() => {
      const tabBtn = document.getElementById("tabMinStadBtn");
      if (typeof bytHuvudFlik === "function") bytHuvudFlik("minstad", tabBtn);
      laddaDeladStad(deladId);
    }, 250);
  }
});
const STAD_ERA_FAKTORER = {
  "Stjärnupptäckt": 1.12,
  "Rymdhubben": 1.00,
  "Titan": 0.88,
  "Jupiters måne": 0.78,
  "Venus": 0.69,
  "Asteroidbältet": 0.61,
  "Mars": 0.54,
  "Virtuell framtid": 0.48,
  "Oceanisk framtid": 0.43,
  "Arktisk framtid": 0.39,
  "Framtiden": 0.35,
  "Morgondagen": 0.32,
  "Nutid": 0.29,
  "Postmodern": 0.27,
  "Modern": 0.25,
  "Progressiv": 0.23,
  "Industriåldern": 0.21,
  "Kolonialåldern": 0.19,
  "Senmedeltiden": 0.18,
  "Högmedeltiden": 0.17,
  "Tidig medeltid": 0.16,
  "Järnåldern": 0.15,
  "Bronsåldern": 0.14
};
const ERA_ALIAS = {
  "postmodern tid": "Postmodern",
  "modern tid": "Modern",
  "progressiva eran": "Progressiv",
  "space age space hub": "Rymdhubben",
  "space age titan": "Titan",
  "space age jupiter moon": "Jupiters måne",
  "space age venus": "Venus",
  "space age asteroid belt": "Asteroidbältet",
  "space age mars": "Mars",
  "virtual future": "Virtuell framtid",
  "oceanic future": "Oceanisk framtid",
  "arctic future": "Arktisk framtid",
  "the future": "Framtiden",
  "tomorrow": "Morgondagen",
  "contemporary era": "Nutid",
  "postmodern era": "Postmodern",
  "modern era": "Modern",
  "progressive era": "Progressiv",
  "industrial age": "Industriåldern",
  "colonial age": "Kolonialåldern",
  "late middle ages": "Senmedeltiden",
  "high middle ages": "Högmedeltiden",
  "early middle ages": "Tidig medeltid",
  "iron age": "Järnåldern",
  "bronze age": "Bronsåldern"
};

function normaliseraEraNyckel(era) {
  const raw = String(era || "").trim();
  if (!raw) return "Rymdhubben";
  if (STAD_ERA_FAKTORER[raw] !== undefined) return raw;
  const low = raw.toLowerCase();
  if (ERA_ALIAS[low]) return ERA_ALIAS[low];
  const träff = Object.keys(STAD_ERA_FAKTORER).find(k => low.includes(k.toLowerCase()));
  return träff || "Rymdhubben";
}

function hamtaEraFaktorFranNamn(era) {
  return STAD_ERA_FAKTORER[normaliseraEraNyckel(era)] ?? 1.0;
}

let stadValdEra = normaliseraEraNyckel(localStorage.getItem("foe_stad_vald_era") || "Rymdhubben");

function hamtaStadEraFaktor(byggnadEra) {
  if (arMaktigByggnad(byggnadEra)) return 1.0;
  return hamtaEraFaktorFranNamn(stadValdEra);
}

function andraStadValdEra(nyEra) {
  stadValdEra = normaliseraEraNyckel(nyEra);
  localStorage.setItem("foe_stad_vald_era", stadValdEra);
  ritaMinStad();
}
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
  const e = String(era || "").trim().toLowerCase(); return e === "mb" || e.includes("mäktig") || e.includes("great building");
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

function hamtaStadSortVarde(r, kat, kol) {
  if (kol === "namn") return r.namn || "";
  if (kol === "antal") return Number(r.antal) || 0;
  if (kol === "total_yta") return Number(r.total_yta) || 0;
  if (kol === "effektiv_yta") return Number(r.effektiv_yta) || 0;
  if (kol === "er_isf_tot") return Number(r.er_isf_tot) || 0;
  if (kol === "fp_per_ruta") {
    const yta = Number(r.effektiv_yta) || 0;
    return yta > 0 ? (Number(r.fp) || 0) / yta : 0;
  }
  if (kol === "skattis") return Number(r.skattis ?? kat?.skattis ?? 0);
  if (kol === "qi_atgarder") return Number(r.qi_atgarder ?? kat?.qi_atgarder ?? 0);

  const b = (kat && r.egen_bonus) ? { ...kat, ...r.egen_bonus } : kat;
  if (!b) return Number(r.eff_per_ruta) || 0;
  const m = beraknaStadNyckeltal(b);
  if (kol === "isf_rod") return m.isfRodSum;
  if (kol === "isf_bla") return m.isfBlaSum;
  if (kol === "kv_rod") return m.kvRodSum;
  if (kol === "kv_bla") return m.kvBlaSum;
  return Number(r.eff_per_ruta) || 0;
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

function uppdateraStadByggnadValInput() {
  const id = Number(document.getElementById("stadByggnadVal")?.value);
  const kat = stadByggnadLista.find(b => b.id === id);
  const arMb = arMaktigByggnad(kat?.era);
  const antW = document.getElementById("stadAntalWrap");
  const mbW = document.getElementById("stadMbNivaWrap");
  if (antW) antW.style.display = arMb ? "none" : "inline-flex";
  if (mbW) mbW.style.display = arMb ? "inline-flex" : "none";
}
async function laggTillStadByggnad() {
  if (!aktivAnvandare) return;
  const byggnadId = Number(document.getElementById("stadByggnadVal")?.value);
  if (!byggnadId) return;

  const kat = stadByggnadLista.find(b => b.id === byggnadId);
  const arMb = arMaktigByggnad(kat?.era);
  let antal = Math.max(1, parseInt(document.getElementById("stadAntalInput")?.value, 10) || 1);
  if (arMb) antal = 1;

  let egenNiva = null, egenBonus = null;
  if (arMb && kat) {
    const valdNiv = Math.max(1, Math.min(250, parseInt(document.getElementById("stadMbNivaInput")?.value, 10) || 100));
    const f = valdNiv / 100;
    const sk = v => Math.round((Number(v) || 0) * f);
    const sk1 = v => Math.round((Number(v) || 0) * f * 10) / 10;
    egenNiva = valdNiv;
    egenBonus = {
      fp: sk(kat.fp),
      skattis: sk(kat.skattis),
      rod_att_stad: sk1(kat.rod_att_stad),
      rod_forsv_stad: sk1(kat.rod_forsv_stad),
      bla_att_stad: sk1(kat.bla_att_stad),
      bla_forsv_stad: sk1(kat.bla_forsv_stad),
      rod_att_isf: sk1(kat.rod_att_isf),
      rod_forsv_isf: sk1(kat.rod_forsv_isf),
      bla_att_isf: sk1(kat.bla_att_isf),
      bla_forsv_isf: sk1(kat.bla_forsv_isf)
    };
  }
  await supabaseUpsert("user_stad", "user_id,byggnad_id", [{
    user_id: aktivAnvandare.id,
    byggnad_id: byggnadId,
    antal,
    egen_niva: egenNiva,
    egen_bonus: egenBonus
  }]);
  visaStadKvitto(arMb ? `✅ Sparat: ${kat?.namn || "MB"} (Nivå ${egenNiva})` : `✅ Sparat: ${antal}× ${kat?.namn || "byggnad"}`);
  await laddaMinStad();
  if (typeof sparaStadHistorikSnapshot === "function") sparaStadHistorikSnapshot(null, `Manuellt tillagd: ${antal}× ${kat?.namn || "byggnad"}`, true);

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
  if (typeof sparaStadHistorikSnapshot === "function") sparaStadHistorikSnapshot(null, `Manuellt borttagen: ${namn}`, true);
}







