let stadRader = [];
let stadByggnadLista = [];
let stadSortering = "eff_per_ruta";
let stadSortRiktning = "asc";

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

async function hamtaByggnaderForStad() {
  if (stadByggnadLista.length > 0) return stadByggnadLista;
  const rader = await supabaseGet("vy_byggnader?select=*&order=namn.asc");
  stadByggnadLista = Array.isArray(rader) ? rader : [];
  return stadByggnadLista;
}

function sorteraMinStad(kolumn) {
  if (stadSortering === kolumn) {
    stadSortRiktning = stadSortRiktning === "asc" ? "desc" : "asc";
  } else {
    stadSortering = kolumn;
    stadSortRiktning = (kolumn === "namn" || kolumn === "antal" || kolumn === "total_yta") ? "desc" : "asc";
    if (kolumn === "namn") stadSortRiktning = "asc";
  }
  ritaMinStad();
}

function hamtaStadSortVarde(rad, kat, kol) {
  if (kol === "namn") return rad.namn || "";
  if (kol === "antal") return Number(rad.antal) || 0;
  if (kol === "total_yta") return Number(rad.total_yta) || 0;
  if (kol === "eff_per_ruta") return Number(rad.eff_per_ruta) || 0;
  if (kol === "er_isf_tot") return Number(rad.er_isf_tot) || 0;
  if (kol === "fp_per_ruta") {
    if (kat && kat.fp_per_ruta != null) return Number(kat.fp_per_ruta) || 0;
    const yta = Number(rad.effektiv_yta) || 0;
    return yta > 0 ? (Number(rad.fp) || 0) / yta : 0;
  }
  if (!kat) return 0;
  if (kol === "skattis") return Number(kat.skattis) || 0;
  const m = beraknaStadNyckeltal(kat);
  if (kol === "isf_rod") return m.isfRodSum;
  if (kol === "isf_bla") return m.isfBlaSum;
  if (kol === "kv_rod") return m.kvRodSum;
  if (kol === "kv_bla") return m.kvBlaSum;
  return 0;
}

async function laddaMinStad() {
  const listaEl = document.getElementById("stadLista");
  const valEl = document.getElementById("stadByggnadVal");
  if (!listaEl || !valEl) return;

  if (!aktivAnvandare) {
    listaEl.innerHTML = "<p style='color:#94a3b8; margin:0;'>Logga in för att spara din stad.</p>";
    return;
  }

  listaEl.textContent = "Laddar...";
  try {
    const [byggnader, stad] = await Promise.all([
      hamtaByggnaderForStad(),
      supabaseGet(`vy_user_stad_analys?user_id=eq.${aktivAnvandare.id}&select=*`)
    ]);

    valEl.innerHTML = byggnader.map(b => {
      const eraTag = b.era ? ` (${b.era})` : "";
      return `<option value="${b.id}">${escapeHtml(b.namn + eraTag)}</option>`;
    }).join("");

    stadRader = Array.isArray(stad) ? stad : [];
    ritaMinStad();
  } catch (fel) {
    listaEl.textContent = `Fel: ${fel.message}`;
  }
}

async function andraStadAntal(radId, delta) {
  if (!aktivAnvandare) return;
  const rad = stadRader.find(r => r.id === radId);
  if (!rad) return;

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
  await laddaMinStad();
}

async function laggTillStadByggnad() {
  if (!aktivAnvandare) return;
  const byggnadId = Number(document.getElementById("stadByggnadVal")?.value);
  const antal = Math.max(1, parseInt(document.getElementById("stadAntalInput")?.value, 10) || 1);
  if (!byggnadId) return;

  await supabaseUpsert("user_stad", "user_id,byggnad_id", [{
    user_id: aktivAnvandare.id,
    byggnad_id: byggnadId,
    antal
  }]);
  await laddaMinStad();
}

async function taBortStadByggnad(radId) {
  if (!aktivAnvandare || !radId) return;
  await supabaseDelete(`user_stad?id=eq.${radId}&user_id=eq.${aktivAnvandare.id}`);
  await laddaMinStad();
}
function ritaMinStad() {
  const listaEl = document.getElementById("stadLista");
  if (!listaEl) return;

  if (stadRader.length === 0) {
    listaEl.innerHTML = "<p style='color:#94a3b8; margin:0;'>Inga byggnader tillagda ännu.</p>";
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
  const viktadEff = sorterade.reduce((s, r) => s + (Number(r.eff_per_ruta) || 0) * (Number(r.total_yta) || 0), 0);
  const snittEff = totYta > 0 ? (viktadEff / totYta) : 0;
  const totIsf = sorterade.reduce((s, r) => s + (Number(r.isf_bidrag) || 0), 0);
  const totKv = sorterade.reduce((s, r) => s + (Number(r.kvantum_bidrag) || 0), 0);

  // Coach-kolumn för "Byt ut först" & bytförslag
  const coachKol = ["namn", "antal", "total_yta"].includes(stadSortering) ? "eff_per_ruta" : stadSortering;
  const coachEtiketter = {
    eff_per_ruta: "Eff/r", er_isf_tot: "ISF E/R", isf_rod: "ISF Röd",
    isf_bla: "ISF Blå", kv_rod: "QI Röd", kv_bla: "QI Blå",
    fp_per_ruta: "FP/r", skattis: "Skattis"
  };
  const coachEtikett = coachEtiketter[coachKol] || "Eff/r";

  const coachSorterade = [...sorterade].sort((a, b) =>
    hamtaStadSortVarde(a, katKarta.get(a.byggnad_id), coachKol) -
    hamtaStadSortVarde(b, katKarta.get(b.byggnad_id), coachKol)
  );

  const svagaste = coachSorterade.slice(0, 3).map(r => {
    const v = hamtaStadSortVarde(r, katKarta.get(r.byggnad_id), coachKol);
    return `${escapeHtml(r.namn)} (${Number(v).toFixed(1).replace(".", ",")})`;
  }).join(", ");

  const minVarde = hamtaStadSortVarde(coachSorterade[0], katKarta.get(coachSorterade[0].byggnad_id), coachKol);
  const agdaIds = new Set(sorterade.map(r => r.byggnad_id));
  const forslag = stadByggnadLista
    .filter(b => b.era === "Rymdhubben" && !agdaIds.has(b.id) && hamtaStadSortVarde(b, b, coachKol) > minVarde)
    .sort((a, b) => hamtaStadSortVarde(b, b, coachKol) - hamtaStadSortVarde(a, b, coachKol))
    .slice(0, 3);

  const forslagText = forslag.length > 0
    ? forslag.map(b => `${escapeHtml(b.namn)} (${Number(hamtaStadSortVarde(b, b, coachKol)).toFixed(1).replace(".", ",")})`).join(", ")
    : "Inga starkare i Rymdhubben";

  const th = (kol, etikett, align = "right") => {
    const aktiv = stadSortering === kol;
    const pil = aktiv ? (stadSortRiktning === "asc" ? " ▲" : " ▼") : "";
    const farg = aktiv ? "color:var(--accent-primary);" : "";
    return `<th style="padding:6px 4px;text-align:${align};cursor:pointer;user-select:none;white-space:nowrap;${farg}" onclick="sorteraMinStad('${kol}')">${etikett}${pil}</th>`;
  };

  const summering = `
    <div style="font-size:0.81rem; color:#cbd5e1; background:rgba(15,23,42,0.6); padding:8px 10px; border-radius:6px; border:1px solid #1e293b; margin-bottom:8px;">
      Yta: <b>${totYta.toFixed(1).replace(".", ",")}</b> • Snitt Eff/r: <b>${snittEff.toFixed(1).replace(".", ",")}</b> • FP: <b>${Math.round(totFp)}</b> • ISF-summa: <b>${Math.round(totIsf)}</b> • QI-summa: <b>${Math.round(totKv)}</b><br>
      Byt ut först (${coachEtikett}): ${svagaste}<br>
      Slår svagaste (Rymdhubben): ${forslagText}
    </div>`;

  const raderHtml = sorterade.map(r => {
    const kat = katKarta.get(r.byggnad_id);
    const m = kat ? beraknaStadNyckeltal(kat) : { isfAttRod: 0, isfForsvRod: 0, isfAttBla: 0, isfForsvBla: 0, kvAttRod: 0, kvForsvRod: 0, kvAttBla: 0, kvForsvBla: 0 };
    const eraTag = r.era && r.era !== "Rymdhubben" ? ` (${escapeHtml(r.era)})` : "";
    const fpPerRuta = Number(kat?.fp_per_ruta || 0).toFixed(2).replace(".", ",");
    const skattis = kat?.skattis || 0;

    return `<tr style="border-bottom:1px solid var(--border-subtle);">
      <td style="padding:6px 4px;white-space:nowrap;">
        <div style="display:inline-flex;align-items:center;gap:4px;">
          <button type="button" class="btn-mini" style="padding:1px 6px;" onclick="andraStadAntal(${r.id}, -1)">−</button>
          <b style="min-width:1.6em;text-align:center;font-variant-numeric:tabular-nums;">${r.antal}×</b>
          <button type="button" class="btn-mini" style="padding:1px 6px;" onclick="andraStadAntal(${r.id}, 1)">+</button>
        </div>
      </td>
      <td style="padding:6px 4px;"><b>${escapeHtml(r.namn)}</b><span style="font-size:0.74rem;color:#94a3b8;">${eraTag}</span></td>
      <td style="padding:6px 4px;text-align:right;color:#94a3b8;font-variant-numeric:tabular-nums;">${Number(r.total_yta || 0).toFixed(1).replace(".", ",")}</td>
      <td style="padding:6px 4px;text-align:right;color:#2dd4bf;font-weight:700;font-variant-numeric:tabular-nums;">${Number(r.eff_per_ruta || 0).toFixed(1).replace(".", ",")}</td>
      <td style="padding:6px 4px;text-align:right;color:#38bdf8;font-weight:600;font-variant-numeric:tabular-nums;">${Number(r.er_isf_tot || 0).toFixed(1).replace(".", ",")}</td>
      <td style="padding:6px 4px;text-align:left;font-size:0.78rem;white-space:nowrap;">${formateraStadFargPar("🔴", m.isfAttRod, m.isfForsvRod)}</td>
      <td style="padding:6px 4px;text-align:left;font-size:0.78rem;white-space:nowrap;">${formateraStadFargPar("🔵", m.isfAttBla, m.isfForsvBla)}</td>
      <td style="padding:6px 4px;text-align:left;font-size:0.78rem;white-space:nowrap;">${formateraStadFargPar("🔴", m.kvAttRod, m.kvForsvRod)}</td>
      <td style="padding:6px 4px;text-align:left;font-size:0.78rem;white-space:nowrap;">${formateraStadFargPar("🔵", m.kvAttBla, m.kvForsvBla)}</td>
      <td style="padding:6px 4px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;">${r.total_fp || 0} <span style="font-size:0.73rem;color:#94a3b8;">(${fpPerRuta}/r)</span></td>
      <td style="padding:6px 4px;text-align:right;font-variant-numeric:tabular-nums;">${skattis}</td>
      <td style="padding:6px 4px;text-align:right;"><button type="button" class="btn-mini" style="padding:1px 6px;" onclick="taBortStadByggnad(${r.id})">✖</button></td>
    </tr>`;
  }).join("");

  listaEl.innerHTML = `${summering}<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:0.8rem;color:var(--text-main);">
    <thead><tr style="border-bottom:2px solid var(--border-subtle);color:#94a3b8;">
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
      <th style="padding:6px 4px;"></th>
    </tr></thead>
    <tbody>${raderHtml}</tbody>
  </table></div>`;
}

