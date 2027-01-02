/**
 * MODUL: js/city/buildings-katalog.js
 * ANSVAR: Global byggnadskatalog (fliken Byggnader) med sortering, filter & duell.
 * SUPABASE / DATA: Hämtar från vy_byggnader.
 * BEROENDEN: supabaseGet() (api.js), escapeHtml() (utils.js).
 * ANVÄNDS AV: index.html (fliken Byggnader).
 */

let byggnadKompaktLage = window.innerWidth < 820;
function vaxlaByggnadKompakt() { byggnadKompaktLage = !byggnadKompaktLage; if (typeof ritaByggnadTabell === 'function') ritaByggnadTabell(); }

function visaByggnadInfo(btn) {
  const bef = document.getElementById("foeInfoBubbla");
  const samma = bef && bef.dataset.kalla === btn.dataset.info;
  if (bef) bef.remove();
  if (samma) return;

  const box = document.createElement("div");
  box.id = "foeInfoBubbla";
  box.dataset.kalla = btn.dataset.info || "";
  box.style.cssText = "position:fixed;z-index:9999;max-width:300px;background:#0f172a;border:1px solid #38bdf8;color:#e2e8f0;padding:10px 12px;border-radius:8px;font-size:0.82rem;line-height:1.45;box-shadow:0 10px 25px rgba(0,0,0,0.65);";
  box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;"><strong style="color:#38bdf8;">ℹ️ Specialbonus / Info</strong><button type="button" class="btn-mini" style="padding:0 5px;font-size:0.72rem;" onclick="this.closest('#foeInfoBubbla').remove()">✖</button></div><div>${btn.dataset.info || ""}</div>`;
  document.body.appendChild(box);

  const r = btn.getBoundingClientRect();
  const top = Math.min(window.innerHeight - box.offsetHeight - 12, r.bottom + 6);
  const left = Math.min(window.innerWidth - box.offsetWidth - 12, Math.max(12, r.left - 40));
  box.style.top = `${Math.max(12, top)}px`;
  box.style.left = `${left}px`;
}
let allaByggnader = [];
let byggnadSortering = "eff_per_ruta";
let byggnadSortRiktning = "desc";
let valdaByggnadIds = [];
let byggnadTypFilter = "alla";
let byggnadMbNiva = Number(localStorage.getItem("foe_byg_mb_niva") || 80);

function andraByggnadMbNiva(nyNiva) {
  byggnadMbNiva = Math.max(1, Math.min(250, Number(nyNiva) || 80));
  localStorage.setItem("foe_byg_mb_niva", String(byggnadMbNiva));
  ritaByggnadTabell();
}

function skalaMbTillValdNiva(b) {
  const era = String(b?.era || "").toLowerCase();
  if (!era.includes("mäktig") && era !== "mb") return b;
  const mNiv = String(b?.namn || "").match(/nivå\s*(\d+)/i);
  const katNiv = mNiv ? Math.max(1, Number(mNiv[1])) : 80;
  if (katNiv === byggnadMbNiva) return { ...b, _visadMbNiva: byggnadMbNiva };
  const faktor = byggnadMbNiva / katNiv;
  const sk = v => Math.round((Number(v) || 0) * faktor);
  const sk1 = v => Math.round((Number(v) || 0) * faktor * 10) / 10;
  return {
    ...b,
    _visadMbNiva: byggnadMbNiva,
    fp: sk(b.fp),
    skattis: sk(b.skattis),
    rod_att_stad: sk(b.rod_att_stad),
    rod_forsv_stad: sk(b.rod_forsv_stad),
    bla_att_stad: sk(b.bla_att_stad),
    bla_forsv_stad: sk(b.bla_forsv_stad),
    rod_att_isf: sk(b.rod_att_isf),
    rod_forsv_isf: sk(b.rod_forsv_isf),
    bla_att_isf: sk(b.bla_att_isf),
    bla_forsv_isf: sk(b.bla_forsv_isf),
    eff_per_ruta: sk1(b.eff_per_ruta),
    er_isf_tot: sk1(b.er_isf_tot),
    fp_per_ruta: Math.round(((sk(b.fp)) / Math.max(1, Number(b.effektiv_yta) || 1)) * 100) / 100
  };
}

let byggnadMbNiva = Number(localStorage.getItem("foe_byg_mb_niva") || 80);

function andraByggnadMbNiva(nyNiva) {
  byggnadMbNiva = Math.max(1, Math.min(250, Number(nyNiva) || 80));
  localStorage.setItem("foe_byg_mb_niva", String(byggnadMbNiva));
  ritaByggnadTabell();
}

function skalaMbTillValdNiva(b) {
  const era = String(b?.era || "").toLowerCase();
  if (!era.includes("mäktig") && era !== "mb") return b;
  const mNiv = String(b?.namn || "").match(/nivå\s*(\d+)/i);
  const katNiv = mNiv ? Math.max(1, Number(mNiv[1])) : 80;
  if (katNiv === byggnadMbNiva) return { ...b, _visadMbNiva: byggnadMbNiva };
  const faktor = byggnadMbNiva / katNiv;
  const sk = v => Math.round((Number(v) || 0) * faktor);
  const sk1 = v => Math.round((Number(v) || 0) * faktor * 10) / 10;
  return {
    ...b,
    _visadMbNiva: byggnadMbNiva,
    fp: sk(b.fp),
    skattis: sk(b.skattis),
    rod_att_stad: sk(b.rod_att_stad),
    rod_forsv_stad: sk(b.rod_forsv_stad),
    bla_att_stad: sk(b.bla_att_stad),
    bla_forsv_stad: sk(b.bla_forsv_stad),
    rod_att_isf: sk(b.rod_att_isf),
    rod_forsv_isf: sk(b.rod_forsv_isf),
    bla_att_isf: sk(b.bla_att_isf),
    bla_forsv_isf: sk(b.bla_forsv_isf),
    eff_per_ruta: sk1(b.eff_per_ruta),
    er_isf_tot: sk1(b.er_isf_tot),
    fp_per_ruta: Math.round(((sk(b.fp)) / Math.max(1, Number(b.effektiv_yta) || 1)) * 100) / 100
  };
}


function matcharByggnadTyp(b, typ) {
    if (!typ || typ === "alla") return true;
    const era = String(b?.era || "").toLowerCase();
    const namn = String(b?.namn || "").toLowerCase();
    const arMb = era.includes("mäktig") || era === "mb";
    const eid = String(b?.foe_entity_id || '').toLowerCase(); const arBosatt = era.includes('bosätt') || /bosätt|settlement|cultural|yggdrasil|shinto|kungligt bad|kungliga bad|soltemplet|mogul|heliga instrument|runsten|tidslösa dojo|tidlös dojo|polynes|viking|egypt|aztek|obelisk|jade|piratens gömställe/i.test(namn) || /bosätt|settlement|cultural|yggdrasil|shinto|kungligt bad|kungliga bad|soltemplet|mogul|heliga instrument|runsten|tidslösa dojo|tidlös dojo|polynes|viking|egypt|aztek|obelisk|jade|piratens gömställe/i.test(eid);
    const arKvantum = !arMb && (namn.startsWith("neo") || /\bneo|kvantum|quantum/i.test(namn) || era.includes("kvantum"));
    if (typ === "mb") return arMb;
    if (typ === "bosattning") return !arMb && arBosatt;
    if (typ === "kvantum") return arKvantum;
    if (typ === "event") return !arMb && !arBosatt && !arKvantum;
    return true;
  }

function bytByggnadTypFilter(typ, btn) {
  byggnadTypFilter = typ;
  document.querySelectorAll(".byg-typ-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  ritaByggnadTabell();
}

const BYGG_REF_ETIKETT = `
  <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; background:rgba(45,212,191,0.07); border:1px solid rgba(45,212,191,0.25); border-radius:8px; padding:8px 12px; margin-bottom:10px; font-size:0.82rem; color:#cbd5e1;">
    <span>🚀 <b>Byggnadsanalys &amp; Min stad:</b> Jämför effektivitet per ruta (referens: <b>Rymdhubben</b>, uppdaterad 2026-12-10). Logga in för att bygga <b>Min stad</b> och se vad som bör bytas ut först!</span>
    <button type="button" class="btn-mini" style="white-space:nowrap;" onclick="vaxlaByggnadHjalp()">❓ Hjälp &amp; Mål</button>
  </div>
  <div id="byggnadHjalpBox" style="display:none; margin-bottom:12px;"></div>`;

async function vaxlaByggnadHjalp() {
  const box = document.getElementById("byggnadHjalpBox");
  if (!box) return;
  const skaVisas = box.style.display === "none";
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

function beraknaByggnadNyckeltal(b) {
  const isfAttRod = (Number(b.rod_att_stad) || 0) + (Number(b.rod_att_isf) || 0);
  const isfForsvRod = (Number(b.rod_forsv_stad) || 0) + (Number(b.rod_forsv_isf) || 0);
  const isfAttBla = (Number(b.bla_att_stad) || 0) + (Number(b.bla_att_isf) || 0);
  const isfForsvBla = (Number(b.bla_forsv_stad) || 0) + (Number(b.bla_forsv_isf) || 0);

  const kvAttRod = Number(b.kvantum_rod_att) || 0;
  const kvForsvRod = Number(b.kvantum_rod_forsv) || 0;
  const kvAttBla = Number(b.kvantum_bla_att) || 0;
  const kvForsvBla = Number(b.kvantum_bla_forsv) || 0;

  return {
    isfAttRod,
    isfForsvRod,
    isfRodSum: isfAttRod + isfForsvRod,
    isfAttBla,
    isfForsvBla,
    isfBlaSum: isfAttBla + isfForsvBla,
    kvAttRod,
    kvForsvRod,
    kvRodSum: kvAttRod + kvForsvRod,
    kvAttBla,
    kvForsvBla,
    kvBlaSum: kvAttBla + kvForsvBla
  };
}

function hamtaByggnadSortVarde(b, kol) {
  if (kol === "namn") return b.namn || "";
  const m = beraknaByggnadNyckeltal(b);
  if (kol === "isf_rod") return m.isfRodSum;
  if (kol === "isf_bla") return m.isfBlaSum;
  if (kol === "kv_rod") return m.kvRodSum;
  if (kol === "kv_bla") return m.kvBlaSum;
  return Number(b[kol]) || 0;
}

function formateraFargPar(prick, att, forsv) {
  return `<span style="display:inline-flex;align-items:center;justify-content:flex-start;min-width:74px;font-variant-numeric:tabular-nums;"><span style="display:inline-block;width:1.35em;text-align:center;">${prick}</span><span>${att}% / ${forsv}%</span></span>`;
}

async function laddaByggnaderVy() {
  const container = document.getElementById("byggnaderListaPublik");
  if (allaByggnader.length === 0) {
    if (container) container.innerHTML = "<p style='color:#94a3b8;'>⏳ Hämtar global byggnadsdatabas...</p>";
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/vy_byggnader?select=*&order=eff_per_ruta.desc`, {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const vyRader = await res.json(); try { const rKom = await fetch(`${SUPABASE_URL}/rest/v1/byggnader?select=id,kommentar&kommentar=not.is.null`, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } }); if (rKom.ok) { const kMap = new Map((await rKom.json()).map(x => [x.id, x.kommentar])); vyRader.forEach(b => { if (kMap.has(b.id)) b.kommentar = kMap.get(b.id); }); } } catch {} allaByggnader = vyRader;
    } catch (err) {
      if (container) container.innerHTML = `<p style='color:#ef4444;'>❌ Kunde inte ladda byggnader: ${err.message}</p>`;
      return;
    }
  }
  ritaByggnadTabell();
  fyllByggDuellMenyer();
}

function bytByggnadUnderflik(vy, btn) {
  document.querySelectorAll(".byg-tab-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  const arLista = vy === "lista";
  document.getElementById("bygUnderLista").style.display = arLista ? "block" : "none";
  document.getElementById("bygUnderDuell").style.display = arLista ? "none" : "block";
  const sortEl = document.getElementById("bygSortGrupp");
  if (sortEl) sortEl.style.display = arLista ? "inline-flex" : "none";
  const sokEl = document.getElementById("bygSokInput");
  if (sokEl) sokEl.style.display = arLista ? "inline-block" : "none";
  if (!arLista) fyllByggDuellMenyer();
}

function sorteraByggnader(kolumn, btn) {
  if (byggnadSortering === kolumn) {
    byggnadSortRiktning = byggnadSortRiktning === "desc" ? "asc" : "desc";
  } else {
    byggnadSortering = kolumn;
    byggnadSortRiktning = kolumn === "namn" ? "asc" : "desc";
  }
  document.querySelectorAll(".byg-sort-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  ritaByggnadTabell();
}

function vaxlaByggnadDuell(id) {
  if (valdaByggnadIds.includes(id)) valdaByggnadIds = valdaByggnadIds.filter(x => x !== id);
  else {
    if (valdaByggnadIds.length >= 2) valdaByggnadIds.shift();
    valdaByggnadIds.push(id);
  }
  ritaByggnadTabell();
}

function ritaByggnadDuellBox() {
  if (valdaByggnadIds.length === 0) return "";
  const b1 = allaByggnader.find(b => b.id === valdaByggnadIds[0]);
  if (valdaByggnadIds.length === 1) {
    return `<div style="background:rgba(45,212,191,0.08);border:1px solid var(--accent-primary);border-radius:8px;padding:8px 12px;margin-bottom:10px;font-size:0.84rem;display:flex;justify-content:space-between;align-items:center;"><span>⚔️ Vald: <b>${b1?.namn}</b> — kryssa i en till för snabbduell!</span><button type="button" class="btn-mini" onclick="valdaByggnadIds=[];ritaByggnadTabell();">Rensa</button></div>`;
  }
  const b2 = allaByggnader.find(b => b.id === valdaByggnadIds[1]);
  if (!b1 || !b2) return "";
  const kol = byggnadSortering === "namn" ? "eff_per_ruta" : byggnadSortering;
  const vinnare = hamtaByggnadSortVarde(b1, kol) >= hamtaByggnadSortVarde(b2, kol) ? b1.namn : b2.namn;
  return `<div style="background:rgba(56,189,248,0.08);border:1px solid var(--accent-secondary);border-radius:8px;padding:10px 14px;margin-bottom:12px;font-size:0.84rem;"><div style="display:flex;justify-content:space-between;margin-bottom:6px;"><strong style="color:var(--accent-secondary);">⚔️ ${b1.namn} vs ${b2.namn}</strong><button type="button" class="btn-mini" onclick="valdaByggnadIds=[];ritaByggnadTabell();">✖ Stäng</button></div><div>📐 Yta: <b>${b1.effektiv_yta}</b> vs <b>${b2.effektiv_yta}</b> • ⚡ Eff/r: <b>${b1.eff_per_ruta}</b> vs <b>${b2.eff_per_ruta}</b> • 🛡️ ISF E/R: <b>${b1.er_isf_tot}</b> vs <b>${b2.er_isf_tot}</b> • 📚 FP: <b>${b1.fp||0}</b> vs <b>${b2.fp||0}</b> → 🏆 <b>${vinnare}</b></div></div>`;
}
async function testaByggnadIMinStad(byggnadId) {
  if (typeof aktivAnvandare === "undefined" || !aktivAnvandare) {
    const panel = document.getElementById("panelAuth");
    if (panel && panel.style.display === "none") {
      if (typeof vaxlaToppPanel === "function") vaxlaToppPanel("panelAuth");
      else panel.style.display = "block";
    }
    const msgEl = document.getElementById("authStatusMsg");
    if (msgEl) {
      msgEl.style.color = "#f59e0b";
      msgEl.textContent = "🔒 Logga in eller skapa gratiskonto för att testa byggnaden i din stad.";
    }
    panel?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  if (typeof stadSubFlik !== "undefined") stadSubFlik = "uppdatera";
  window._simFokusLage = true; window._franTrollspo = true;
  if (typeof bytHuvudFlik === "function") {
    bytHuvudFlik("minstad", document.getElementById("tabMinStadBtn"));
  }
  if (typeof laddaMinStad === "function") {
    await laddaMinStad();
  }
  const simBox = document.getElementById("stadBytSimBox");
  if (simBox) simBox.style.display = "block";
  if (typeof forifyllBytLedigaRutor === "function") forifyllBytLedigaRutor(true);
  if (typeof fyllBytSimDropdown === "function") fyllBytSimDropdown("");
  if (typeof fyllBytSimUtDropdown === "function") fyllBytSimUtDropdown("");
  const valEl = document.getElementById("stadBytVal");
  if (valEl) valEl.value = String(byggnadId);
  if (typeof korBytSimulator === "function") korBytSimulator();
  simBox?.scrollIntoView({ behavior: "smooth", block: "center" });
}
async function klonaByggnadFranKatalog(byggnadId) {
  if (typeof aktivAnvandare === "undefined" || !aktivAnvandare) {
    const panel = document.getElementById("panelAuth");
    if (panel && panel.style.display === "none") {
      if (typeof vaxlaToppPanel === "function") vaxlaToppPanel("panelAuth");
      else panel.style.display = "block";
    }
    const msgEl = document.getElementById("authStatusMsg");
    if (msgEl) {
      msgEl.style.color = "#f59e0b";
      msgEl.textContent = "🔒 Logga in eller skapa gratiskonto för att använda byggnaden som mall.";
    }
    panel?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const tabBtn = document.getElementById("tabMinStadBtn");
  aktivFlik = "minstad";
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  if (tabBtn) tabBtn.classList.add("active");

  ["utskriftPanel", "kurvorVy", "serverpulsVy", "reglerVy", "byggnaderVy"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });
  const minStadEl = document.getElementById("minStadVy");
  if (minStadEl) minStadEl.style.display = "block";

  if (typeof laddaMinStad === "function") {
    await laddaMinStad();
  }
  if (typeof oppnaStadByggnadForm === "function") {
    oppnaStadByggnadForm(byggnadId, true);
    document.getElementById("stadNyByggnadBox")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function ritaByggnadTabell() {
  const container = document.getElementById("byggnaderListaPublik");
  if (!container) return;
  const sok = (document.getElementById("bygSokInput")?.value || "").trim().toLowerCase();
  const faktor = byggnadSortRiktning === "asc" ? 1 : -1;

  const filtrerade = allaByggnader
    .filter(b => matcharByggnadTyp(b, byggnadTypFilter) && (!sok || b.namn.toLowerCase().includes(sok) || (b.era || "").toLowerCase().includes(sok) || (b.kommentar || "").toLowerCase().includes(sok)))
    .map(skalaMbTillValdNiva)
    .map(skalaMbTillValdNiva)
    .sort((a, b) => {
      const va = hamtaByggnadSortVarde(a, byggnadSortering);
      const vb = hamtaByggnadSortVarde(b, byggnadSortering);
      if (typeof va === "string") return faktor * va.localeCompare(vb, "sv");
      return faktor * (va - vb) || a.namn.localeCompare(b.namn, "sv");
    });

  const duellHtml = ritaByggnadDuellBox();
  if (filtrerade.length === 0) {
    container.innerHTML = BYGG_REF_ETIKETT + duellHtml + "<p style='color:#94a3b8;'>Inga byggnader matchar sökningen.</p>";
    return;
  }

  const th = (kol, etikett, align = "right") => {
    const aktiv = byggnadSortering === kol;
    const pil = aktiv ? (byggnadSortRiktning === "asc" ? " ▲" : " ▼") : "";
    const farg = aktiv ? "color:var(--accent-primary);" : "";
    return `<th style="padding:6px 4px;text-align:${align};cursor:pointer;user-select:none;white-space:nowrap;${farg}" onclick="sorteraByggnader('${kol}')">${etikett}${pil}</th>`;
  };

  const rader = filtrerade.map((b, idx) => {

    const m = beraknaByggnadNyckeltal(b);
    const arVald = valdaByggnadIds.includes(b.id);
    const fpPerRuta = Number(b.fp_per_ruta || 0).toFixed(2).replace(".", ",");
    return `<tr style="border-bottom:1px solid var(--border-subtle);background:${arVald ? "rgba(56,189,248,0.12)" : "transparent"};">
      <td class="stad-td"><input type="checkbox" ${arVald ? "checked" : ""} onchange="vaxlaByggnadDuell(${b.id})"></td>
      <td style="padding:6px 4px;color:#94a3b8;">${idx + 1}.</td>
      <td class="stad-td">
        <b>${b.namn}</b>${b.kommentar ? ` <button type="button" class="btn-mini" style="padding:0 5px;margin-left:3px;font-size:0.72rem;" data-info="${b.kommentar.replace(/"/g, "&quot;")}" title="${b.kommentar.replace(/"/g, "&quot;")}" onclick="visaByggnadInfo(this)">ℹ️</button>` : ""}
        <button type="button" class="btn-mini" style="padding:0 5px;margin-left:4px;font-size:0.72rem;" title="Testa byggnaden i Byt-simulatorn i Min stad" onclick="testaByggnadIMinStad(${b.id})">🪄</button>
        <br><span style="font-size:0.74rem;color:#94a3b8;">${b._visadMbNiva ? `🏛️ MB (Nivå ${b._visadMbNiva})` : (b.era || "Rymdhubben")} • ${b.storlek} rutor ${b.vag ? "(Väg)" : "(Väglös)"}${b.skattis ? ` • 🏛️ ${b.skattis}` : ""}</span>
      </td>
      <td style="padding:6px 4px;text-align:right;color:#2dd4bf;font-weight:700;font-variant-numeric:tabular-nums;">${Number(b.eff_per_ruta || 0).toFixed(1).replace(".", ",")}</td>
      <td style="padding:6px 4px;text-align:right;color:#38bdf8;font-weight:600;font-variant-numeric:tabular-nums;">${Number(b.er_isf_tot || 0).toFixed(1).replace(".", ",")}</td>
      <td style="padding:6px 4px;text-align:left;font-size:0.79rem;white-space:nowrap;">${byggnadKompaktLage ? `🔴 ${m.isfRodSum}%` : formateraFargPar("🔴", m.isfAttRod, m.isfForsvRod)}</td>
      <td style="padding:6px 4px;text-align:left;font-size:0.79rem;white-space:nowrap;">${byggnadKompaktLage ? `🔵 ${m.isfBlaSum}%` : formateraFargPar("🔵", m.isfAttBla, m.isfForsvBla)}</td>
      <td style="padding:6px 4px;text-align:left;font-size:0.79rem;white-space:nowrap;">${formateraFargPar("🔴", m.kvAttRod, m.kvForsvRod)}</td>
      <td style="padding:6px 4px;text-align:left;font-size:0.79rem;white-space:nowrap;">${formateraFargPar("🔵", m.kvAttBla, m.kvForsvBla)}</td>
      <td class="stad-td-r">${b.fp || 0} <span style="font-size:0.74rem;color:#94a3b8;">(${fpPerRuta}/r)</span></td>
      <td style="padding:6px 4px;text-align:right;font-variant-numeric:tabular-nums;">${b.skattis || 0}</td>
    </tr>`;
  }).join("");


  const mbKontrollHtml = (byggnadTypFilter === "mb" || byggnadTypFilter === "alla")
    ? `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;font-size:0.8rem;color:#cbd5e1;"><span>🏛️ <b>Enhetlig MB-nivå:</b></span><select onchange="andraByggnadMbNiva(this.value)" style="padding:3px 8px;font-size:0.8rem;">${[10, 40, 60, 80, 100, 120, 150].map(n => `<option value="${n}"${byggnadMbNiva === n ? " selected" : ""}>Nivå ${n}</option>`).join("")}</select><span style="color:#94a3b8;font-size:0.75rem;">(Jämför alla Mäktiga Byggnader på samma nivå)</span></div>`
    : "";
  container.innerHTML = `${BYGG_REF_ETIKETT}${mbKontrollHtml}${duellHtml}<div class="stad-tabell-wrap"><table style="width:100%;border-collapse:collapse;font-size:0.81rem;color:var(--text-main);">
    <thead><tr style="border-bottom:2px solid var(--border-subtle);color:#94a3b8;">
      <th style="padding:6px 4px;width:26px;">⚔️</th>
      <th style="padding:6px 4px;text-align:left;">#</th>
      ${th("namn", "Byggnad", "left")}
      ${th("eff_per_ruta", "Eff/r")}
      ${th("er_isf_tot", "ISF E/R")}
      ${th("isf_rod", "🔴 ISF Röd", "left")}
      ${th("isf_bla", "🔵 ISF Blå", "left")}
      ${th("kv_rod", "🔴 QI Röd", "left")}
      ${th("kv_bla", "🔵 QI Blå", "left")}
      ${th("fp_per_ruta", "FP (FP/r)")}
      ${th("skattis", "Skattis")}
    </tr></thead>
    <tbody>${rader}</tbody>
  </table></div>`;
}

function fyllByggDuellMenyer() {
  const sel1 = document.getElementById("byggDuellVal1");
  const sel2 = document.getElementById("byggDuellVal2");
  const resEl = document.getElementById("byggDuellResultat");
  if (!sel1 || !sel2) return;
  if (allaByggnader.length === 0) {
    resEl.innerHTML = "<p style='color:#94a3b8;'>Inga byggnader inlagda i databasen ännu (lägg till via Adminpanelen).</p>";
    return;
  }
  const sorterade = [...allaByggnader].sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
  const opts = sorterade.map(b => `<option value="${b.id}">${b.namn} (${b.era} • ${b.eff_per_ruta} Eff/r)</option>`).join("");
  sel1.innerHTML = opts;
  sel2.innerHTML = opts;
  if (sorterade.length > 1) sel2.selectedIndex = 1;
  ritaFristaendeByggDuell();
}

function ritaFristaendeByggDuell() {
  const resEl = document.getElementById("byggDuellResultat");
  const b1 = allaByggnader.find(b => b.id === Number(document.getElementById("byggDuellVal1")?.value));
  const b2 = allaByggnader.find(b => b.id === Number(document.getElementById("byggDuellVal2")?.value));
  if (!b1 || !b2 || !resEl) return;

  const m1 = beraknaByggnadNyckeltal(b1);
  const m2 = beraknaByggnadNyckeltal(b2);
  const vinnare = Number(b1.eff_per_ruta) >= Number(b2.eff_per_ruta) ? b1.namn : b2.namn;

  const rader = [
    ["📐 Effektiv yta", `<b>${b1.effektiv_yta}</b> rutor (${b1.vag ? "Väg" : "Väglös"})`, `<b>${b2.effektiv_yta}</b> rutor (${b2.vag ? "Väg" : "Väglös"})`],
    ["⚡ Total Eff/ruta", `<span style="color:#2dd4bf;font-weight:700;">${b1.eff_per_ruta}</span>`, `<span style="color:#38bdf8;font-weight:700;">${b2.eff_per_ruta}</span>`],
    ["🛡️ ISF Eff/ruta", `<b>${b1.er_isf_tot}</b>`, `<b>${b2.er_isf_tot}</b>`],
    ["🔴 ISF Röd (Att/Försv)", formateraFargPar("🔴", m1.isfAttRod, m1.isfForsvRod), formateraFargPar("🔴", m2.isfAttRod, m2.isfForsvRod)],
    ["🔵 ISF Blå (Att/Försv)", formateraFargPar("🔵", m1.isfAttBla, m1.isfForsvBla), formateraFargPar("🔵", m2.isfAttBla, m2.isfForsvBla)],
    ["🔴 QI Röd (Att/Försv)", formateraFargPar("🔴", m1.kvAttRod, m1.kvForsvRod), formateraFargPar("🔴", m2.kvAttRod, m2.kvForsvRod)],
    ["🔵 QI Blå (Att/Försv)", formateraFargPar("🔵", m1.kvAttBla, m1.kvForsvBla), formateraFargPar("🔵", m2.kvAttBla, m2.kvForsvBla)],
    ["📚 FP / dygn", `<b>${b1.fp || 0}</b> (${b1.fp_per_ruta || 0}/r)`, `<b>${b2.fp || 0}</b> (${b2.fp_per_ruta || 0}/r)`],
    ["🏛️ Skattisvaror", `${b1.skattis || 0}`, `${b2.skattis || 0}`]
  ].map(([e, v1, v2]) => `<tr ><td style="padding:8px;">${e}</td><td style="padding:8px;text-align:right;">${v1}</td><td style="padding:8px;text-align:right;">${v2}</td></tr>`).join("");

  resEl.innerHTML = `${BYGG_REF_ETIKETT}<div class="stad-tabell-wrap"><table style="width:100%;border-collapse:collapse;font-size:0.88rem;color:var(--text-main);"><thead><tr style="border-bottom:2px solid var(--border-subtle);color:#94a3b8;"><th style="padding:8px;text-align:left;">Egenskap</th><th style="padding:8px;text-align:right;color:#2dd4bf;">${b1.namn}</th><th style="padding:8px;text-align:right;color:#38bdf8;">${b2.namn}</th></tr></thead><tbody>${rader}</tbody></table></div><p style="margin:12px 0 0 0;color:#2dd4bf;font-weight:700;">🏆 Yteffektivast totalt: ${vinnare}</p>`;
}




















