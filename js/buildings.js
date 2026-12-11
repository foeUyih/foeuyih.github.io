let allaByggnader = [];
let byggnadSortering = "er_isf_tot";
let byggnadSortRiktning = "desc";
let valdaByggnadIds = [];

const BYGG_REF_ETIKETT =
  `<p style="margin:0 0 10px;font-size:0.82rem;color:#94a3b8;">Referensvärden: <b>Rymdhubben</b> (uppdaterad 2026-12-10). Klicka på en rubrik för att sortera och visa just det värdet. I andra eror stämmer rangordningen oftast bättre än exakta tal.</p>`;

const BYGG_KOLUMNER = [
  { key: "er_isf_tot", etikett: "ISF E/R" },
  { key: "er_kvantum_tot", etikett: "Kv E/R" },
  { key: "isf_att", etikett: "ISF Att" },
  { key: "isf_forsv", etikett: "ISF Försv" },
  { key: "kv_att", etikett: "Kv Att" },
  { key: "kv_forsv", etikett: "Kv Försv" },
  { key: "fp_per_ruta", etikett: "FP (FP/r)" },
  { key: "skattis", etikett: "Skattis" }
];

function beraknaByggnadNyckeltal(b) {
  const isfAttRod = (Number(b.rod_att_stad) || 0) + (Number(b.rod_att_isf) || 0);
  const isfAttBla = (Number(b.bla_att_stad) || 0) + (Number(b.bla_att_isf) || 0);
  const isfForsvRod = (Number(b.rod_forsv_stad) || 0) + (Number(b.rod_forsv_isf) || 0);
  const isfForsvBla = (Number(b.bla_forsv_stad) || 0) + (Number(b.bla_forsv_isf) || 0);
  const kvAttRod = Number(b.kvantum_rod_att) || 0;
  const kvAttBla = Number(b.kvantum_bla_att) || 0;
  const kvForsvRod = Number(b.kvantum_rod_forsv) || 0;
  const kvForsvBla = Number(b.kvantum_bla_forsv) || 0;

  return {
    isfAttRod, isfAttBla, isfAttSum: isfAttRod + isfAttBla,
    isfForsvRod, isfForsvBla, isfForsvSum: isfForsvRod + isfForsvBla,
    kvAttRod, kvAttBla, kvAttSum: kvAttRod + kvAttBla,
    kvForsvRod, kvForsvBla, kvForsvSum: kvForsvRod + kvForsvBla
  };
}

function hamtaByggnadSortVarde(b, kol) {
  if (kol === "namn") return b.namn || "";
  const m = beraknaByggnadNyckeltal(b);
  if (kol === "isf_att") return m.isfAttSum;
  if (kol === "isf_forsv") return m.isfForsvSum;
  if (kol === "kv_att") return m.kvAttSum;
  if (kol === "kv_forsv") return m.kvForsvSum;
  return Number(b[kol]) || 0;
}

function formateraAktivByggnadCell(b, kol) {
  const m = beraknaByggnadNyckeltal(b);
  if (kol === "er_kvantum_tot") return `<span style="color:#c084fc;font-weight:700;">${Number(b.er_kvantum_tot || 0).toFixed(1).replace(".", ",")}</span>`;
  if (kol === "isf_att") return `🔴 ${m.isfAttRod}% / 🔵 ${m.isfAttBla}%`;
  if (kol === "isf_forsv") return `🔴 ${m.isfForsvRod}% / 🔵 ${m.isfForsvBla}%`;
  if (kol === "kv_att") return `🔴 ${m.kvAttRod}% / 🔵 ${m.kvAttBla}%`;
  if (kol === "kv_forsv") return `🔴 ${m.kvForsvRod}% / 🔵 ${m.kvForsvBla}%`;
  if (kol === "fp_per_ruta") {
    const fpr = Number(b.fp_per_ruta || 0).toFixed(2).replace(".", ",");
    return `${b.fp || 0} <span style="font-size:0.75rem;color:#94a3b8;">(${fpr}/r)</span>`;
  }
  if (kol === "skattis") return `<b>${b.skattis || 0}</b>`;
  return `<span style="color:#38bdf8;font-weight:700;">${Number(b.er_isf_tot || 0).toFixed(1).replace(".", ",")}</span>`;
}

async function laddaByggnaderVy() {
  const container = document.getElementById("byggnaderListaPublik");
  if (allaByggnader.length === 0) {
    if (container) container.innerHTML = "<p style='color:#94a3b8;'>⏳ Hämtar global byggnadsdatabas...</p>";
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/vy_byggnader?select=*&order=er_isf_tot.desc`, {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      allaByggnader = await res.json();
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
  const kol = byggnadSortering === "namn" ? "er_isf_tot" : byggnadSortering;
  const vinnare = hamtaByggnadSortVarde(b1, kol) >= hamtaByggnadSortVarde(b2, kol) ? b1.namn : b2.namn;
  return `<div style="background:rgba(56,189,248,0.08);border:1px solid var(--accent-secondary);border-radius:8px;padding:10px 14px;margin-bottom:12px;font-size:0.84rem;"><div style="display:flex;justify-content:space-between;margin-bottom:6px;"><strong style="color:var(--accent-secondary);">⚔️ ${b1.namn} vs ${b2.namn}</strong><button type="button" class="btn-mini" onclick="valdaByggnadIds=[];ritaByggnadTabell();">✖ Stäng</button></div><div>📐 Yta: <b>${b1.effektiv_yta}</b> vs <b>${b2.effektiv_yta}</b> • 🛡️ ISF E/R: <b>${b1.er_isf_tot}</b> vs <b>${b2.er_isf_tot}</b> • 🌀 Kv E/R: <b>${b1.er_kvantum_tot||0}</b> vs <b>${b2.er_kvantum_tot||0}</b> • 📚 FP: <b>${b1.fp||0}</b> vs <b>${b2.fp||0}</b> → 🏆 <b>${vinnare}</b></div></div>`;
}

function ritaByggnadTabell() {
  const container = document.getElementById("byggnaderListaPublik");
  if (!container) return;
  const sok = (document.getElementById("bygSokInput")?.value || "").trim().toLowerCase();
  const faktor = byggnadSortRiktning === "asc" ? 1 : -1;
  const visningsKol = byggnadSortering === "namn" ? "er_isf_tot" : byggnadSortering;

  const filtrerade = allaByggnader
    .filter(b => !sok || b.namn.toLowerCase().includes(sok) || (b.era || "").toLowerCase().includes(sok))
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
    return `<th style="padding:7px 6px;text-align:${align};cursor:pointer;user-select:none;white-space:nowrap;${farg}" onclick="sorteraByggnader('${kol}')">${etikett}${pil}</th>`;
  };

  const valbarRad = BYGG_KOLUMNER.map(k => th(k.key, k.etikett)).join("");

  const rader = filtrerade.map((b, idx) => {
    const arVald = valdaByggnadIds.includes(b.id);
    return `<tr style="border-bottom:1px solid var(--border-subtle);background:${arVald ? "rgba(56,189,248,0.12)" : "transparent"};">
      <td style="padding:7px 6px;"><input type="checkbox" ${arVald ? "checked" : ""} onchange="vaxlaByggnadDuell(${b.id})"></td>
      <td style="padding:7px 6px;color:#94a3b8;">${idx + 1}.</td>
      <td style="padding:7px 6px;"><b>${b.namn}</b><br><span style="font-size:0.75rem;color:#94a3b8;">${b.era || "Rymdhubben"} • ${b.storlek} rutor ${b.vag ? "(Väg)" : "(Väglös)"}${b.skattis ? ` • 🏛️ ${b.skattis}` : ""}</span></td>
      <td style="padding:7px 6px;text-align:right;white-space:nowrap;">${formateraAktivByggnadCell(b, visningsKol)}</td>
    </tr>`;
  }).join("");

  container.innerHTML = `${BYGG_REF_ETIKETT}${duellHtml}<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:0.84rem;color:var(--text-main);">
    <thead>
      <tr style="border-bottom:1px solid var(--border-subtle);color:#94a3b8;">
        <th colspan="3" style="padding:5px 6px;text-align:left;font-size:0.76rem;">Välj mätvärde:</th>
        <th style="padding:5px 6px;text-align:right;"><div style="display:inline-flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">${valbarRad}</div></th>
      </tr>
      <tr style="border-bottom:2px solid var(--border-subtle);color:#94a3b8;">
        <th style="padding:7px 6px;width:28px;">⚔️</th>
        <th style="padding:7px 6px;text-align:left;">#</th>
        ${th("namn", "Byggnad", "left")}
        <th style="padding:7px 6px;text-align:right;color:var(--accent-primary);">${(BYGG_KOLUMNER.find(k => k.key === visningsKol)?.etikett) || "ISF E/R"}</th>
      </tr>
    </thead>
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
  const opts = sorterade.map(b => `<option value="${b.id}">${b.namn} (${b.era} • ISF ${b.er_isf_tot}/r)</option>`).join("");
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
  const vinnare = Number(b1.er_isf_tot) >= Number(b2.er_isf_tot) ? b1.namn : b2.namn;

  const rader = [
    ["📐 Effektiv yta", `<b>${b1.effektiv_yta}</b> rutor (${b1.vag ? "Väg" : "Väglös"})`, `<b>${b2.effektiv_yta}</b> rutor (${b2.vag ? "Väg" : "Väglös"})`],
    ["🛡️ ISF Eff/ruta", `<span style="color:#38bdf8;font-weight:700;">${b1.er_isf_tot}</span>`, `<span style="color:#38bdf8;font-weight:700;">${b2.er_isf_tot}</span>`],
    ["🌀 Kvantum Eff/ruta", `<span style="color:#c084fc;font-weight:700;">${b1.er_kvantum_tot || 0}</span>`, `<span style="color:#c084fc;font-weight:700;">${b2.er_kvantum_tot || 0}</span>`],
    ["🔴/🔵 ISF Attack", `🔴 ${m1.isfAttRod}% / 🔵 ${m1.isfAttBla}%`, `🔴 ${m2.isfAttRod}% / 🔵 ${m2.isfAttBla}%`],
    ["🔴/🔵 ISF Försvar", `🔴 ${m1.isfForsvRod}% / 🔵 ${m1.isfForsvBla}%`, `🔴 ${m2.isfForsvRod}% / 🔵 ${m2.isfForsvBla}%`],
    ["🌀 Kvantum Attack", `🔴 ${m1.kvAttRod}% / 🔵 ${m1.kvAttBla}%`, `🔴 ${m2.kvAttRod}% / 🔵 ${m2.kvAttBla}%`],
    ["🌀 Kvantum Försvar", `🔴 ${m1.kvForsvRod}% / 🔵 ${m1.kvForsvBla}%`, `🔴 ${m2.kvForsvRod}% / 🔵 ${m2.kvForsvBla}%`],
    ["📚 FP / dygn", `<b>${b1.fp || 0}</b> (${b1.fp_per_ruta || 0}/r)`, `<b>${b2.fp || 0}</b> (${b2.fp_per_ruta || 0}/r)`],
    ["🏛️ Skattisvaror", `${b1.skattis || 0}`, `${b2.skattis || 0}`]
  ].map(([e, v1, v2]) => `<tr style="border-bottom:1px solid var(--border-subtle);"><td style="padding:8px;">${e}</td><td style="padding:8px;text-align:right;">${v1}</td><td style="padding:8px;text-align:right;">${v2}</td></tr>`).join("");

  resEl.innerHTML = `${BYGG_REF_ETIKETT}<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:0.88rem;color:var(--text-main);"><thead><tr style="border-bottom:2px solid var(--border-subtle);color:#94a3b8;"><th style="padding:8px;text-align:left;">Egenskap</th><th style="padding:8px;text-align:right;color:#2dd4bf;">${b1.namn}</th><th style="padding:8px;text-align:right;color:#38bdf8;">${b2.namn}</th></tr></thead><tbody>${rader}</tbody></table></div><p style="margin:12px 0 0 0;color:#2dd4bf;font-weight:700;">🏆 Högst ISF Eff/ruta: ${vinnare}</p>`;
}

