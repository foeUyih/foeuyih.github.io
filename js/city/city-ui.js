/**
 * ============================================================================
 * MODUL: js/city/city-ui.js
 * ANSVAR: Ritar ut Min stad – verktygsrad, Byt-simulatorpanel, formulär,
 *         summeringskort och den sorterbara byggnadstabellen (Kompakt/Alla).
 * SUPABASE / DATA: Läser från globala `stadRader`, `stadByggnadLista` och `deladStadInfo`.
 * BEROENDEN: city-data.js, city-coach.js, city-tools.js, city-simulator.js.
 * ANVÄNDS AV: laddaMinStad() i city-data.js samt användarklick i Min stad.
 * VIKTIGA REGLER: Antal <th> i <thead> måste alltid matcha <td> i <tbody>
 *                 (9 kolumner i Kompakt läge, 13 kolumner i Alla kolumner).
 * ============================================================================
 */
let stadSubFlik = "";

function bytStadSubFlik(flik) {
  window._simFokusLage = false;
  stadSubFlik = (stadSubFlik === flik) ? "" : flik;
  ritaMinStad();
  if (stadSubFlik === "uppdatera") {
    const vp = document.getElementById("stadVerktygPanel");
    if (vp) vp.style.display = "block";
  }
}
let stadVisaLista = false;

function vaxlaStadVisaLista() {
  stadVisaLista = !stadVisaLista;
  ritaMinStad();
}
let stadProffsLage = false;

function vaxlaStadProffsLage() {
  stadProffsLage = !stadProffsLage;
  stadKompaktLage = !stadProffsLage;
  ritaMinStad();
}
let stadKompaktLage = true;

function vaxlaStadKompakt() {
  stadKompaktLage = !stadKompaktLage;
  ritaMinStad();
}
let stadTypFilter = "alla";
let stadSokFilter = "";

function bytStadTypFilter(typ) {
  stadTypFilter = typ;
  ritaMinStad();
}

function andraStadSokFilter(val) {
  stadSokFilter = val;
  ritaMinStad();
  const el = document.getElementById("minStadSokInput");
  if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
}

function matcharStadTyp(r, kat, typ) {
  if (!typ || typ === "alla") return true;
  const era = String(r?.era || kat?.era || "").toLowerCase();
  const eid = String(kat?.foe_entity_id || "").toLowerCase();
  const arMb = era.includes("mäktig") || eid.startsWith("x_");
  const arBos = /bosätt|settlement|cultural|yggdrasil|shinto|kungligt bad|kungliga bad|soltemplet|mogul|heliga instrument|runsten|tidslösa dojo|tidlös dojo|polynes|viking|egypt|aztek|obelisk|jade|piratens gömställe/i.test(era) || /bosätt|settlement|cultural|yggdrasil|shinto|kungligt bad|kungliga bad|soltemplet|mogul|heliga instrument|runsten|tidslösa dojo|tidlös dojo|polynes|viking|egypt|aztek|obelisk|jade|piratens gömställe/i.test(eid) || /bosätt|settlement|cultural|yggdrasil|shinto|kungligt bad|kungliga bad|soltemplet|mogul|heliga instrument|runsten|tidslösa dojo|tidlös dojo|polynes|viking|egypt|aztek|obelisk|jade|piratens gömställe/i.test(String(kat?.namn || r?.namn || ''));
  if (typ === "mb") return arMb;
  if (typ === "bosattning") return arBos;
  return !arMb && !arBos;
}
function ritaMinStad() {
  const listaEl = document.getElementById("stadLista");
  if (!listaEl) return;

  const tomStad = stadRader.length === 0;

  const startKortHtml = typeof byggStadStartKortHtml === "function" ? byggStadStartKortHtml() : "";

  const eraOptions = Object.entries(STAD_ERA_FAKTORER).map(([namn, fak]) =>
    '<option value="' + escapeHtml(namn) + '"' + (stadValdEra === namn ? ' selected' : '') + '>' +
    '🏛️ ' + escapeHtml(namn) + ' (' + Math.round(fak * 100) + '%)</option>'
  ).join("");

    const verktygHtml = [
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:10px;width:100%;">',
      '<div class="stad-flex-rad">',
        (stadProffsLage && !tomStad ? '<button type="button" class="btn-mini" onclick="vaxlaBytSimulator()">🔄 Byt-simulator</button>' : ''),
        '<select onchange="andraStadValdEra(this.value)" title="Välj din tidsålder (skalar stridsvärden utifrån Rymdhubben 100%)" style="padding:3px 6px;font-size:0.78rem;border-radius:6px;background:var(--bg-input);color:var(--text-main);border:1px solid var(--border-subtle);">' + eraOptions + '</select>',
        tomStad ? "" : '<button type="button" class="btn-mini" onclick="vaxlaStadProffsLage()">' + (stadProffsLage ? '🌱 Enkel vy' : '🔬 Proffsvy') + '</button>',
        '<button type="button" class="btn-mini" onclick="vaxlaStadHjalp()">❓ Hjälp &amp; Mål</button>',
        (tomStad ? "" : '<button type="button" class="btn-mini" onclick="oppnaStadHistorikModal()" title="Visa din stads utveckling över tid">📈 Stadshistorik</button>'),
        (tomStad ? '' : '<button type="button" class="btn-mini" onclick="vaxlaStadVerktyg()">⚙️ Hantera byggnader</button>'),
        (stadProffsLage ? '<button type="button" class="btn-mini" onclick="vaxlaStadKompakt()">' + (stadKompaktLage ? '🖥️ Alla kolumner' : '📱 Kompakt tabell') + '</button>' : ''),
        (stadProffsLage && (typeof deladStadInfo === "undefined" || !deladStadInfo) ? '<button type="button" class="btn-mini" onclick="kopieraStadDelningsLank()" title="Kopiera skrivskyddad länk till din stad">🔗 Dela min stad</button>' : ''),
      '</div>',
    '</div>',
    tomStad ? startKortHtml : "",
    (typeof byggStadFormularHtml === "function" ? byggStadFormularHtml() : "")
  ].join("");

  if (tomStad) {
    listaEl.innerHTML = verktygHtml;
    if (typeof fyllStadByggnadDropdown === "function") fyllStadByggnadDropdown("");
    return;
  }

    const katKarta = new Map(stadByggnadLista.map(b => [b.id, b]));
  const faktor = stadSortRiktning === "asc" ? 1 : -1;

  const arTidsbegransad = b =>
    /upphöjd|aktiv|ascended|active|limited|temp/i.test(String(b?.namn || "")) ||
    /temp/i.test(String(b?.foe_entity_id || ""));

  const skalatSortVarde = (r, kat, kol) => {
    const bas = hamtaStadSortVarde(r, kat, kol);
    if (typeof bas !== "number") return bas;
    if (["antal", "total_yta", "effektiv_yta", "fp_per_ruta", "skattis", "qi_atgarder"].includes(kol)) return bas;
    return bas * hamtaStadEraFaktor(r.era);
  };

  const sorterade = stadRader.slice().sort((a, b) => {
    const ka = katKarta.get(a.byggnad_id);
    const kb = katKarta.get(b.byggnad_id);
    const va = skalatSortVarde(a, ka, stadSortering);
    const vb = skalatSortVarde(b, kb, stadSortering);
    if (typeof va === "string") return faktor * va.localeCompare(vb, "sv");
    return faktor * (va - vb) || a.namn.localeCompare(b.namn, "sv");
  });

  const totYta = sorterade.reduce((s, r) => s + (Number(r.total_yta) || 0), 0); const totVagYta = sorterade.reduce((s, r) => { const kat = katKarta.get(r.byggnad_id); const perSt = Number(r.effektiv_yta) || 0; const basSt = Number(kat?.storlek) || perSt; return s + Math.max(0, perSt - basSt) * (Number(r.antal) || 0); }, 0);
  const totFp = sorterade.reduce((s, r) => s + (Number(r.total_fp) || 0), 0);
  const totSkattis = sorterade.reduce((s, r) => {
    const kat = katKarta.get(r.byggnad_id);
    return s + Number(r.skattis ?? kat?.skattis ?? 0) * (Number(r.antal) || 0);
  }, 0);
  const totQiAtgarder = sorterade.reduce((s, r) => {
    const kat = katKarta.get(r.byggnad_id);
    return s + Number(r.qi_atgarder ?? kat?.qi_atgarder ?? 0) * (Number(r.antal) || 0);
  }, 0);
  const viktadEff = sorterade.reduce((s, r) => s + (Number(r.eff_per_ruta) || 0) * hamtaStadEraFaktor(r.era) * (Number(r.total_yta) || 0), 0);
  const snittEff = totYta > 0 ? (viktadEff / totYta) : 0;

  let totIsfRod = 0, totIsfBla = 0, totKvRod = 0, totKvBla = 0, totIeRod = 0, totIeBla = 0;
  for (const r of sorterade) {
    const ant = Number(r.antal) || 0;
    const ef = hamtaStadEraFaktor(r.era);
    const basKat = katKarta.get(r.byggnad_id);
    const kat = (basKat && r.egen_bonus) ? { ...basKat, ...r.egen_bonus } : basKat;
    if (!kat) continue;
    const m = beraknaStadNyckeltal(kat);
    totIsfRod += m.isfRodSum * ef * ant;
    totIsfBla += m.isfBlaSum * ef * ant;
    totKvRod += m.kvRodSum * ef * ant;
    totKvBla += m.kvBlaSum * ef * ant;
    const ieRod = (Number(kat.rod_att_stad) || 0) + (Number(kat.rod_att_ie) || 0) +
                  (Number(kat.rod_forsv_stad) || 0) + (Number(kat.rod_forsv_ie) || 0);
    const ieBla = (Number(kat.bla_att_stad) || 0) + (Number(kat.bla_att_ie) || 0) +
                  (Number(kat.bla_forsv_stad) || 0) + (Number(kat.bla_forsv_ie) || 0);
    totIeRod += ieRod * ef * ant;
    totIeBla += ieBla * ef * ant;
  }

  const coachHtml = typeof byggStadCoachHtml === "function" ? byggStadCoachHtml(sorterade, katKarta, skalatSortVarde, arTidsbegransad) : "";

  const th = (kol, etikett, align = "right") => {
    const aktiv = stadSortering === kol;
    const pil = aktiv ? (stadSortRiktning === "asc" ? " ▲" : " ▼") : "";
    const farg = aktiv ? "color:var(--accent-primary);" : "";
    return '<th style="padding:6px 4px;text-align:' + align + ';cursor:pointer;user-select:none;white-space:nowrap;' + farg + '" onclick="sorteraMinStad(\'' + kol + '\')">' + etikett + pil + '</th>';
  };
  const qStad = stadSokFilter.trim().toLowerCase(); const visadeRader = sorterade.filter(r => { const kat = katKarta.get(r.byggnad_id); return matcharStadTyp(r, kat, stadTypFilter) && (!qStad || (r.namn || "").toLowerCase().includes(qStad) || (r.era || "").toLowerCase().includes(qStad) || (kat?.kommentar || "").toLowerCase().includes(qStad)); }); const raderHtml = visadeRader.map(r => {
    const basKat = katKarta.get(r.byggnad_id);
    const kat = (basKat && r.egen_bonus) ? { ...basKat, ...r.egen_bonus } : basKat;
    const ef = hamtaStadEraFaktor(r.era);
    const m = beraknaStadNyckeltal(kat || r);
    const overifierad = kat?.verifierad === false;
    const kanRedigera = overifierad && kat?.skapad_av === aktivAnvandare?.id;
    const varningTag = overifierad ? '<span title="Ej granskad av admin ännu">⚠️ </span>' : "";
    const tempTag = arTidsbegransad(kat || r) ? ' <span title="Tidsbegränsad byggnad (återgår efter utgångstid)" style="color:#fbbf24;">⏳</span>' : "";
    const eraTag = r.era && r.era !== "Rymdhubben" ? ' (' + escapeHtml(r.era) + ')' : "";
    const qAtg = Number(r.qi_atgarder ?? kat?.qi_atgarder ?? 0);
    const qiAtgTag = qAtg > 0 ? ' <span style="color:#fbbf24;font-size:0.74rem;font-weight:600;">⚡+' + qAtg + '/h</span>' : "";
    const fpPerRuta = Number(r.effektiv_yta) > 0 ? (Number(r.fp || 0) / Number(r.effektiv_yta)).toFixed(2).replace(".", ",") : "0,00";
    const arMb = arMaktigByggnad(r.era);

    const plusBtn = arMb
      ? '<span style="display:inline-block;width:22px;"></span>'
      : '<button type="button" class="btn-mini" style="padding:1px 6px;" onclick="andraStadAntal(' + r.id + ', 1)">+</button>';

    const editBtn = kanRedigera
      ? '<button type="button" class="btn-mini" style="padding:1px 6px;" title="Redigera eget förslag" onclick="oppnaStadByggnadForm(' + r.byggnad_id + ', false)">✏️</button> '
      : '';

        return [
      '<tr >',
        '<td style="padding:6px 4px;white-space:nowrap;">',
          '<div style="display:inline-flex;align-items:center;gap:4px;">',
            '<button type="button" class="btn-mini" style="padding:1px 6px;" onclick="andraStadAntal(' + r.id + ', -1)">−</button>',
            '<b style="min-width:1.6em;text-align:center;font-variant-numeric:tabular-nums;">' + r.antal + '×</b>',
            plusBtn,
          '</div>',
        '</td>',
        '<td class="stad-td">' + varningTag + '<b>' + escapeHtml(r.namn) + '</b>' + (kat?.kommentar ? ' <button type="button" class="btn-mini" style="padding:0 5px;margin-left:3px;font-size:0.72rem;" data-info="' + escapeHtml(kat.kommentar) + '" title="' + escapeHtml(kat.kommentar) + '" onclick="visaByggnadInfo(this)">ℹ️</button>' : '') + tempTag + '<span style="font-size:0.74rem;color:#94a3b8;">' + eraTag + '</span></td>',
        '<td style="padding:6px 4px;text-align:right;color:#94a3b8;font-variant-numeric:tabular-nums;">' + Number(r.effektiv_yta || 0).toFixed(1).replace(".", ",") + '</td>',
        '<td style="padding:6px 4px;text-align:right;color:#2dd4bf;font-weight:700;font-variant-numeric:tabular-nums;">' + (Number(r.eff_per_ruta || 0) * ef).toFixed(1).replace(".", ",") + '</td>',
        '<td style="padding:6px 4px;text-align:right;color:#38bdf8;font-weight:600;font-variant-numeric:tabular-nums;">' + (Number(r.er_isf_tot || 0) * ef).toFixed(1).replace(".", ",") + '</td>',
        '<td class="stad-td-l">' + (stadKompaktLage ? `🔴 ${Math.round((m.isfAttRod + m.isfForsvRod) * ef)}%` : formateraStadFargPar("🔴", Math.round(m.isfAttRod * ef), Math.round(m.isfForsvRod * ef))) + '</td>',
        '<td class="stad-td-l">' + (stadKompaktLage ? `🔵 ${Math.round((m.isfAttBla + m.isfForsvBla) * ef)}%` : formateraStadFargPar("🔵", Math.round(m.isfAttBla * ef), Math.round(m.isfForsvBla * ef))) + '</td>',
        (stadKompaktLage ? '' : '<td style="padding:6px 4px;text-align:left;font-size:0.78rem;white-space:nowrap;width:1%;">' + formateraStadFargPar("🔴", Math.round(m.kvAttRod * ef), Math.round(m.kvForsvRod * ef)) + '</td>'),
        (stadKompaktLage ? '' : '<td style="padding:6px 4px;text-align:left;font-size:0.78rem;white-space:nowrap;width:1%;">' + formateraStadFargPar("🔵", Math.round(m.kvAttBla * ef), Math.round(m.kvForsvBla * ef)) + '</td>'),
        (stadKompaktLage ? '' : '<td style="padding:6px 6px 6px 4px;text-align:left;white-space:nowrap;font-variant-numeric:tabular-nums;">' + (qAtg > 0 ? '+' + qAtg + '/h' : '0') + '</td>'),
        '<td class="stad-td-r">' + (r.fp || 0) + ' <span style="font-size:0.73rem;color:#94a3b8;">(' + fpPerRuta + '/r)</span></td>',
        (stadKompaktLage ? '' : '<td style="padding:6px 4px;text-align:right;font-variant-numeric:tabular-nums;">' + (r.skattis ?? kat?.skattis ?? 0) + '</td>'),
        '<td style="padding:6px 4px;text-align:right;white-space:nowrap;">',
          editBtn,
          '<button type="button" class="btn-mini" data-del-id="' + r.id + '" style="padding:1px 6px;" onclick="taBortStadByggnad(' + r.id + ')">✖</button>',
        '</td>',
      '</tr>'
    ].join("");
  }).join("");

  let jsonInsiktObj = null;
  try { const rawIns = localStorage.getItem("foe_json_insikter"); if (rawIns) jsonInsiktObj = JSON.parse(rawIns); } catch {}
  const tommaRutorBadge = (jsonInsiktObj && jsonInsiktObj.ledigaRutor !== null && jsonInsiktObj.ledigaRutor !== undefined && Number(jsonInsiktObj.totUpplastaRutor) > 0)
    ? ' • <b style="color:#34d399;">' + Number(jsonInsiktObj.ledigaRutor).toLocaleString("sv-SE") + ' tomma</b>'
    : '';
  const trupperBadge = (jsonInsiktObj && Number(jsonInsiktObj.trupperPerDygn) > 0)
    ? ' &nbsp;|&nbsp; <b style="color:#38bdf8;">🪖 ' + Number(jsonInsiktObj.trupperPerDygn).toLocaleString("sv-SE") + ' trupper</b>'
    : '';
  const varorBadge = (jsonInsiktObj && Number(jsonInsiktObj.varorPerDygn) > 0)
    ? ' &nbsp;|&nbsp; <b style="color:#fbbf24;">📦 ' + Number(jsonInsiktObj.varorPerDygn).toLocaleString("sv-SE") + ' varor</b>'
    : '';
  const effVagYta = (jsonInsiktObj && Number(jsonInsiktObj.vagRutorJson) > 0) ? Number(jsonInsiktObj.vagRutorJson) : Math.round(totVagYta);

  const summeringHtml = [
    '<div class="stad-kort-grid">',
      '<div class="stad-kort">',
        '<div style="color:#94a3b8;font-size:0.74rem;">📐 Yta &amp; Snitt (' + escapeHtml(stadValdEra) + ')</div>',
        '<div><b>' + totYta.toFixed(1).replace(".", ",") + '</b> rutor' + (effVagYta > 0 ? ' <span style="font-size:0.74rem;color:#94a3b8;">(varav ' + effVagYta + ' väg)</span>' : '') + ' • <b style="color:#2dd4bf;">' + snittEff.toFixed(1).replace(".", ",") + ' Eff/r</b>' + tommaRutorBadge + '</div>',
      '</div>',
      '<div class="stad-kort">',
        '<div style="color:#94a3b8;font-size:0.74rem;">🛡️ ISF (Attack + Försv)</div>',
        '<div><b style="color:#f87171;">🔴 ' + Math.round(totIsfRod).toLocaleString("sv-SE") + '%</b> &nbsp;|&nbsp; <b style="color:#38bdf8;">🔵 ' + Math.round(totIsfBla).toLocaleString("sv-SE") + '%</b></div>',
      '</div>',
      '<div class="stad-kort">',
        '<div style="color:#94a3b8;font-size:0.74rem;">🌀 Kvantum (QI)</div>',
        '<div><b style="color:#f87171;">🔴 ' + Math.round(totKvRod).toLocaleString("sv-SE") + '%</b> | <b style="color:#38bdf8;">🔵 ' + Math.round(totKvBla).toLocaleString("sv-SE") + '%</b> • <b style="color:#fbbf24;">⚡ +' + totQiAtgarder.toLocaleString("sv-SE") + '/h</b></div>',
      '</div>',
      '<div class="stad-kort">',
        '<div style="color:#94a3b8;font-size:0.74rem;">🗺️ Imperieexpedition (IE)</div>',
        '<div><b style="color:#f87171;">🔴 ' + Math.round(totIeRod).toLocaleString("sv-SE") + '%</b> &nbsp;|&nbsp; <b style="color:#38bdf8;">🔵 ' + Math.round(totIeBla).toLocaleString("sv-SE") + '%</b></div>',
      '</div>',
      '<div class="stad-kort">',
        '<div style="color:#94a3b8;font-size:0.74rem;">📚 Produktion / dygn</div>',
        '<div><b>' + totFp.toLocaleString("sv-SE") + ' FP</b> &nbsp;|&nbsp; <b>' + Math.round(totSkattis).toLocaleString("sv-SE") + ' Skattis</b>' + varorBadge + trupperBadge + '</div>',
      '</div>',
    '</div>'
  ].join("") + (typeof hamtaSenasteJsonInsikterHtml === "function" ? '<div style="margin-top:8px;">' + hamtaSenasteJsonInsikterHtml() + '</div>' : '');

  const jsonStatusRad = (typeof hamtaSenasteJsonInsikterHtml === "function") ? hamtaSenasteJsonInsikterHtml() : "";
  const typKnapp = (id, etikett) => '<button type="button" class="btn-mini' + (stadTypFilter === id ? ' active' : '') + '" onclick="bytStadTypFilter(\'' + id + '\')">' + etikett + '</button>';
  const stadFilterHtml = [
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">',
      '<div style="display:flex;gap:4px;flex-wrap:wrap;">',
        typKnapp("alla", "Alla (" + sorterade.length + ")"),
        typKnapp("mb", "🏛️ MB"),
        typKnapp("bosattning", "⛵ Bosättningar"),
        typKnapp("event", "🏰 Event"),
      '</div>',
      '<div style="display:inline-flex;align-items:center;gap:4px;"><input type="text" id="minStadSokInput" value="' + escapeHtml(stadSokFilter) + '" placeholder="🔍 Filtrera i min stad..." oninput="andraStadSokFilter(this.value)" style="padding:4px 8px;font-size:0.8rem;width:180px;">' + (stadSokFilter ? '<button type="button" class="btn-mini" style="padding:3px 6px;" title="Rensa sökning" onclick="andraStadSokFilter(\'\')">✖</button>' : '') + '</div>',
    '</div>'
  ].join("") + (typeof hamtaSenasteJsonInsikterHtml === "function" ? '<div style="margin-top:8px;">' + hamtaSenasteJsonInsikterHtml() + '</div>' : '');

  const tabellHtml = stadFilterHtml + [
    '<div class="stad-tabell-wrap">',
      '<table class="stad-tabell">',
        '<thead>',
          '<tr >',
            th("antal", "Antal", "left"),
            th("namn", "Byggnad", "left"),
            th("effektiv_yta", "Yta"),
            th("eff_per_ruta", "Eff/r"),
            th("er_isf_tot", "ISF E/R"),
            th("isf_rod", "🔴 ISF Röd", "left"),
            th("isf_bla", "🔵 ISF Blå", "left"),
            (stadKompaktLage ? "" : th("kv_rod", "🔴 QI Röd", "left")),
            (stadKompaktLage ? "" : th("kv_bla", "🔵 QI Blå", "left")),
            (stadKompaktLage ? "" : th("qi_atgarder", "⚡ QI-åtg/h", "left")),
            th("fp_per_ruta", "FP (FP/r)"),
            (stadKompaktLage ? "" : th("skattis", "Skattis")),
            '<th style="padding:6px 4px;text-align:right;">Åtgärd</th>',
          '</tr>',
        '</thead>',
        '<tbody>' + raderHtml + '</tbody>',
      '</table>',
    '</div>'
  ].join("") + (typeof hamtaSenasteJsonInsikterHtml === "function" ? '<div style="margin-top:8px;">' + hamtaSenasteJsonInsikterHtml() + '</div>' : '');
  const deladBanner = (typeof deladStadInfo !== "undefined" && deladStadInfo) ? `<div style="background:rgba(56,189,248,0.12);border:1px solid #38bdf8;border-radius:8px;padding:8px 12px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-size:0.84rem;"><span>👁️ <b>Visar delad stad: ${escapeHtml(deladStadInfo.namn)}${typeof hamtaSupporterBadge === "function" ? hamtaSupporterBadge(deladStadInfo.supporterNiva) : ""}</b> (${escapeHtml(deladStadInfo.era)} • skrivskyddat läge)</span><a href="${location.pathname}" class="btn-mini" style="text-decoration:none;">← Till min egen portal</a></div>` : "";

  const subTabBtn = (id, label) => {
    const aktiv = stadSubFlik === id;
    const stil = aktiv
      ? "background:rgba(56,189,248,0.22);border-color:#38bdf8;color:#f8fafc;font-weight:700;"
      : "opacity:0.85;";
    return `<button type="button" class="btn-mini" style="padding:6px 12px;${stil}" onclick="bytStadSubFlik('${id}')">${label}</button>`;
  };

  const toppRadHtml = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
        <select onchange="andraStadValdEra(this.value)" title="Välj din tidsålder (skalar stridsvärden utifrån Rymdhubben 100%)" style="padding:4px 8px;font-size:0.8rem;border-radius:6px;background:var(--bg-input);color:var(--text-main);border:1px solid var(--border-subtle);">${eraOptions}</select>
        <button type="button" class="btn-mini" onclick="oppnaStadHistorikModal()" title="Visa din stads utveckling över tid">📈 Stadshistorik</button>
        ${(typeof deladStadInfo === "undefined" || !deladStadInfo) ? '<button type="button" class="btn-mini" onclick="kopieraStadDelningsLank()" title="Kopiera skrivskyddad länk till din stad">🔗 Dela min stad</button>' : ''}
      </div>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
        <button type="button" class="btn-mini" onclick="vaxlaStadHjalp()">❓ Hjälp &amp; Mål</button>
      </div>
    </div>
    <div id="stadHjalpBox" style="display:none;width:100%;box-sizing:border-box;margin-bottom:10px;"></div>`;

  const subNavHtml = `
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 10px 0;padding:8px;background:rgba(8,13,26,0.5);border:1px solid rgba(51,65,85,0.65);border-radius:8px;">
      ${subTabBtn("oversikt", "💡 Optimeringsanalys")}
      ${subTabBtn("uppdatera", "🔄 Uppdatera &amp; Verktyg")}
      ${subTabBtn("lista", `📋 Alla byggnader (${sorterade.length} st)`)}
    </div>`;

  let subInnehallHtml = "";
  if (stadSubFlik === "oversikt") {
    subInnehallHtml = (coachHtml || '<p style="color:#94a3b8;font-size:0.84rem;">Din stad ser välbalanserad ut! Klicka på <b>🔄 Uppdatera &amp; Verktyg</b> för att importera ändringar eller <b>📋 Alla byggnader</b> för hela listan.</p>');
  } else if (stadSubFlik === "uppdatera") {
    const arFokus = Boolean(window._simFokusLage);
    const basForm = typeof byggStadFormularHtml === "function" ? byggStadFormularHtml() : "";
    const formHtml = arFokus
      ? basForm
      : basForm.replace('id="stadVerktygPanel" class="stad-box" style="display:none;"', 'id="stadVerktygPanel" class="stad-box" style="display:block;"');
    subInnehallHtml = arFokus
      ? `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;background:rgba(56,189,248,0.1);border:1px solid rgba(56,189,248,0.4);border-radius:8px;padding:7px 10px;margin-bottom:8px;font-size:0.82rem;"><span>🪄 <b>Simuleringsläge</b> — se direkt hur byggnaden påverkar din stad</span><div style="display:flex;gap:6px;"><button type="button" class="btn-mini" onclick="bytHuvudFlik('byggnader', document.getElementById('tabByggnaderBtn'))">← Tillbaka till Byggnader</button><button type="button" class="btn-mini" onclick="window._simFokusLage=false;stadSubFlik='';ritaMinStad()">🏙️ Visa hela Min stad</button></div></div>${formHtml}`
      : `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;"><button type="button" class="btn-mini" onclick="vaxlaBytSimulator()">🔄 Byt-simulator</button></div>${formHtml}`;
  } else if (stadSubFlik === "lista") {
    subInnehallHtml = `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
        <button type="button" class="btn-mini" onclick="vaxlaStadProffsLage()">${stadProffsLage ? '🌱 Enkel vy' : '🔬 Proffsvy'}</button>
        ${stadProffsLage ? `<button type="button" class="btn-mini" onclick="vaxlaStadKompakt()">${stadKompaktLage ? '🖥️ Alla kolumner' : '📱 Kompakt tabell'}</button>` : ''}
      </div>
      ${tabellHtml}`;
  }

  const tomStadValkommenHtml = (sorterade.length === 0 && (typeof deladStadInfo === "undefined" || !deladStadInfo))
    ? `<div style="background:rgba(45,212,191,0.08);border:1px solid rgba(45,212,191,0.4);border-radius:8px;padding:12px 14px;margin-bottom:12px;font-size:0.84rem;">
        <div style="font-weight:700;color:#2dd4bf;margin-bottom:4px;">👋 Välkommen till Min stad! Din stad är tom ännu.</div>
        <div style="color:#cbd5e1;margin-bottom:8px;">Kom igång på 5 sekunder — ladda in din riktiga stad via FoE Helper eller prova direkt med en färdig startmall för din spelstil:</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn-mini" style="background:rgba(56,189,248,0.2);border-color:#38bdf8;" onclick="stadSubFlik='uppdatera';window._simFokusLage=false;stadSubFlik='';ritaMinStad();vaxlaJsonImport()">📂 Importera FoE Helper JSON (PC)</button>
          <button type="button" class="btn-mini" onclick="laddaStadStartMall('endgame')">⚔️ Startmall: Slagfält &amp; Strid</button>
          <button type="button" class="btn-mini" onclick="laddaStadStartMall('allround')">⚖️ Startmall: Allround</button>
          <button type="button" class="btn-mini" onclick="laddaStadStartMall('utveckling')">🌱 Startmall: Utveckling</button>
          <button type="button" class="btn-mini" onclick="stadSubFlik='uppdatera';window._simFokusLage=false;stadSubFlik='';ritaMinStad();vaxlaSnabbByggare()">⚡ Snabbbyggare (Mobil)</button>
        </div>
      </div>`
    : "";

  listaEl.innerHTML = window._simFokusLage ? (deladBanner + subInnehallHtml) : (deladBanner + toppRadHtml + tomStadValkommenHtml + summeringHtml + subNavHtml + subInnehallHtml);
  if (typeof fyllStadByggnadDropdown === "function") fyllStadByggnadDropdown("");
  if (typeof fyllBytSimDropdown === "function") fyllBytSimDropdown("");
  if (typeof fyllBytSimUtDropdown === "function") fyllBytSimUtDropdown("");
}

























