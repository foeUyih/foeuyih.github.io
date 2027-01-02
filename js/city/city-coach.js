/**
 * ============================================================================
 * MODUL: js/city/city-coach.js
 * ANSVAR: Tomtillstånd (3 startkort), Optimeringsanalys & Coach samt
 *         Automatisk Rivningsrådgivare ("Jag vann byggnad X – vad ska ut?").
 * SUPABASE / DATA: Läser från globala `stadRader`, `stadByggnadLista` och `stadValdEra`.
 * BEROENDEN: hamtaStadEraFaktor(), arMaktigByggnad(), taBortStadByggnad(),
 *            andraStadAntal(), laggTillStadByggnad(), escapeHtml().
 * ANVÄNDS AV: ritaMinStad() i js/city/city-ui.js.
 * VIKTIGA REGLER: Exkluderar alltid Mäktiga Byggnader (MB) ur rivningsförslagen.
 * ============================================================================
 */

// Ritar ut de 3 tydliga startkorten när spelarens stad ännu är helt tom
function byggStadStartKortHtml() {
  return [
    '<div class="stad-start-grid">',
      '<div class="stad-kort stad-box-cyan">',
        '<div style="font-weight:700;color:#38bdf8;margin-bottom:4px;">1. 💻 PC med FoE Helper</div>',
        '<p style="font-size:0.8rem;color:#cbd5e1;margin:0 0 10px 0;">Ladda ner JSON-filen i FoE Helper så läses hela din stad och dina MB in på några sekunder.</p>',
        '<button type="button" class="btn-mini" onclick="vaxlaJsonImport()">📂 Importera JSON</button>',
      '</div>',
      '<div class="stad-kort stad-box-teal">',
        '<div style="font-weight:700;color:#2dd4bf;margin-bottom:4px;">2. 📱 Mobil: Rivningsbänken</div>',
        '<p style="font-size:0.8rem;color:#cbd5e1;margin:0 0 10px 0;">Lägg bara in de 10–15 svagaste byggnaderna du funderar på att riva — inte hela staden.</p>',
        '<button type="button" class="btn-mini" onclick="vaxlaSnabbByggare()">⚡ Öppna Snabbbyggare</button>',
      '</div>',
      '<div class="stad-kort stad-box-purple">',
        '<div style="font-weight:700;color:#c084fc;margin-bottom:4px;">3. 🏗️ Snabbstart med färdig mall</div>',
        '<p style="font-size:0.8rem;color:#cbd5e1;margin:0 0 8px 0;">Välj den stadstyp som liknar din egen mest (10–12 MB + ~20 eventbyggnader) och finjustera antal med +/−:</p>',
        '<div class="stad-flex-rad">',
          '<button type="button" class="btn-mini" onclick="laddaStadStartMall(\'endgame\')">⚔️ Slagfält &amp; Strid</button>',
          '<button type="button" class="btn-mini" onclick="laddaStadStartMall(\'allround\')">⚖️ Allround</button>',
          '<button type="button" class="btn-mini" onclick="laddaStadStartMall(\'utveckling\')">🌱 Utveckling</button>',
        '</div>',
      '</div>',
    '</div>'
  ].join("");
}

// Beräknar och ritar ut Optimeringsanalys & Coach + Automatisk Rivningsrådgivare
function vaxlaFlerSvaga(btn) { const el = document.getElementById('flerSvagaBox'); if (!el) return; const oppna = el.style.display === 'none'; el.style.display = oppna ? 'block' : 'none'; if (btn) btn.textContent = oppna ? 'Dölj ▴' : (btn.dataset.lbl || 'Visa fler ▾'); }
function byggStadCoachHtml(sorterade, katKarta, skalatSortVarde, arTidsbegransad) {
  const coachKol = ["namn", "antal", "total_yta", "effektiv_yta"].includes(stadSortering) ? "eff_per_ruta" : stadSortering;
  const coachEtiketter = {
    eff_per_ruta: "Eff/r", er_isf_tot: "ISF E/R", isf_rod: "ISF Röd",
    isf_bla: "ISF Blå", kv_rod: "QI Röd", kv_bla: "QI Blå",
    qi_atgarder: "QI-åtg/h", fp_per_ruta: "FP/r", skattis: "Skattis"
  };

  const bytbaraRader = sorterade.filter(r =>
    !arMaktigByggnad(r.era) &&
    !String(katKarta.get(r.byggnad_id)?.foe_entity_id || "").startsWith("X_")
  );

  const arSkyddadSpecial = (r, kat) => {
    const n = String(r?.namn || kat?.namn || "").toLowerCase();
    const qAtg = Number(r?.qi_atgarder ?? kat?.qi_atgarder ?? 0);
    const yta = Math.max(1, Number(r?.effektiv_yta ?? kat?.effektiv_yta) || 1);
    const fpPerR = (Number(r?.fp ?? kat?.fp ?? 0)) / yta;
    if (qAtg > 0) return true;
    if (coachKol !== "fp_per_ruta" && fpPerR >= 2.5) return true;
    if (/ekohelgedom|ekoutopi|galen vetenskapsman|platinaorm|fågelskrämma|yggdrasil|shinto|kungligt bad|kungliga bad|soltemplet|mogul|heliga instrument|tidslösa dojo|polynes/i.test(n)) return true;
    return false;
  };

  const allaKandidater = bytbaraRader.slice()
    .filter(r => katKarta.get(r.byggnad_id)?.verifierad !== false || Number(r.eff_per_ruta) > 0)
    .sort((a, b) => skalatSortVarde(a, katKarta.get(a.byggnad_id), coachKol) - skalatSortVarde(b, katKarta.get(b.byggnad_id), coachKol));

  const renaKandidater = allaKandidater.filter(r => !arSkyddadSpecial(r, katKarta.get(r.byggnad_id)));
  const svagPool = renaKandidater.length >= 5 ? renaKandidater : allaKandidater;
  const svagaste = svagPool.slice(0, 5);
  const flerSvaga = svagPool.slice(5, 15);
  let coachLedigInit = 0;
  try {
    const ins = JSON.parse(localStorage.getItem("foe_json_insikter") || "{}");
    if (ins.ledigaRutor !== null && ins.ledigaRutor !== undefined && Number(ins.totUpplastaRutor) > 0) {
      coachLedigInit = Math.max(0, Number(ins.ledigaRutor) || 0);
    }
  } catch {}

  const agdaIds = new Set(stadRader.map(r => r.byggnad_id));
  const agdaEntityIds = new Set(stadRader.map(r => katKarta.get(r.byggnad_id)?.foe_entity_id).filter(Boolean));
  const normaliseraNamn = s => String(s || "").replace(/[-–,]?\s*nivå\s*\d+.*$/i, "").replace(/\([^)]*\)/g, "").trim().toLowerCase();
  const agdaBasnamn = new Set(stadRader.map(r => normaliseraNamn(r.namn)).filter(Boolean));

  const toppKatalog = stadByggnadLista
    .filter(b => {
      if (agdaIds.has(b.id)) return false;
      if (b.foe_entity_id && agdaEntityIds.has(b.foe_entity_id)) return false;
      if (arMaktigByggnad(b.era)) return false;
      if (String(b.foe_entity_id || "").startsWith("X_")) return false;
      if (agdaBasnamn.has(normaliseraNamn(b.namn))) return false;
      return true;
    })
    .sort((a, b) => skalatSortVarde(b, b, coachKol) - skalatSortVarde(a, a, coachKol))
    .slice(0, 5);

  const formateraCoachVarde = v => coachKol === "fp_per_ruta" ? v.toFixed(2).replace(".", ",") : v.toFixed(1).replace(".", ",");
  const malEtikett = coachEtiketter[coachKol] || "Eff/r";

  const radgivareOptions = stadByggnadLista
    .filter(b => !arMaktigByggnad(b.era))
    .slice()
    .sort((a, b) => a.namn.localeCompare(b.namn, "sv"))
    .map(b => '<option value="' + b.id + '">' + escapeHtml(b.namn) + ' (' + (Number(b.storlek) + (b.kraver_vag ? 1 : 0)) + ' rutor)</option>')
    .join("");

  return [
    '<details ' + (typeof stadProffsLage !== "undefined" && stadProffsLage ? "" : "open ") + 'style="background:rgba(45,212,191,0.08);border:1px solid var(--accent-primary);border-radius:8px;padding:8px 12px;margin-bottom:10px;font-size:0.81rem;">',
      '<summary style="cursor:pointer;font-weight:700;color:var(--accent-primary);user-select:none;display:flex;justify-content:space-between;align-items:center;"><span>💡 Optimeringsanalys &amp; Coach (Mål: ' + malEtikett + ' • ' + escapeHtml(stadValdEra) + ')</span><button type="button" class="btn-mini" style="padding:1px 6px;" onclick="event.preventDefault();this.closest(\'details\').open=false">✖</button></summary>',
      '<div style="margin-top:8px;">',
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;padding:6px 8px;background:rgba(15,23,42,0.6);border-radius:6px;"><label style="font-size:0.78rem;color:#cbd5e1;font-weight:600;">🎯 Optimeringsmål:</label><select onchange="bytCoachMal(this.value)" style="padding:3px 8px;font-size:0.8rem;">' + Object.entries(coachEtiketter).map(([k, v]) => '<option value="' + k + '"' + (coachKol === k ? ' selected' : '') + '>' + v + '</option>').join("") + '</select><span style="font-size:0.74rem;color:#94a3b8;">(Styr rivningslistan &amp; rådgivaren nedan)</span></div>',
        '<div style="margin-bottom:4px;"><strong style="color:var(--accent-primary);">5 svagaste att överväga riva:</strong> ' +
          (svagaste.length ? svagaste.map(s => {
            const kat = katKarta.get(s.byggnad_id);
            const qAtg = Number(s.qi_atgarder ?? kat?.qi_atgarder ?? 0);
            const qTxt = qAtg > 0 ? ' ⚡+' + qAtg + '/h' : '';
            const tempTxt = arTidsbegransad(kat || s) ? ' ⏳' : '';
            return escapeHtml(s.namn) + tempTxt + ' (' + formateraCoachVarde(skalatSortVarde(s, kat, coachKol)) + qTxt + ')';
          }).join(" • ") : "Alla byggnader är Mäktiga Byggnader") +
          (flerSvaga.length ? '<details style="margin-top:4px;"><summary style="cursor:pointer;color:#38bdf8;font-size:0.76rem;font-weight:600;user-select:none;">Visa ' + flerSvaga.length + ' till ▾</summary><div style="margin-top:4px;padding:6px 8px;background:rgba(15,23,42,0.7);border:1px solid #334155;border-radius:6px;color:#cbd5e1;">' + flerSvaga.map(s => { const kat = katKarta.get(s.byggnad_id); return escapeHtml(s.namn) + ' (' + formateraCoachVarde(skalatSortVarde(s, kat, coachKol)) + ')'; }).join(" • ") + '</div></details>' : '') +
        '</div>',
        toppKatalog.length
          ? '<div style="margin-bottom:8px;"><strong style="color:var(--accent-secondary);">🚀 Topp 5 i katalogen du saknar:</strong> ' + toppKatalog.map(b => escapeHtml(b.namn) + (arTidsbegransad(b) ? ' ⏳' : '') + ' (' + formateraCoachVarde(skalatSortVarde(b, b, coachKol)) + ')').join(" • ") + '</div>'
          : "",
        '<div style="background:rgba(15,23,42,0.7);border:1px solid rgba(56,189,248,0.4);border-radius:6px;padding:8px;margin-bottom:6px;">',
          '<div style="font-weight:600;color:#7dd3fc;margin-bottom:5px;">🪄 Automatisk rivningsrådgivare: <i>"Jag vann en ny byggnad – vad ska jag riva?"</i></div>',
          '<div class="stad-flex-rad">',
            '<input type="text" id="autoRivSokInput" placeholder="🔍 Sök ny byggnad..." oninput="filtreraAutoRivDropdown(this.value)" style="width:155px;"><select id="autoRivInVal" onchange="korAutoRivningsRadgivare()" style="flex:1;min-width:180px;"><option value="">-- Välj din nya byggnad --</option>' + radgivareOptions + '</select>',
            '<label style="font-size:0.76rem;color:#94a3b8;">Lediga rutor: <input type="number" id="autoRivLedigt" value="' + coachLedigInit + '" min="0" max="200" oninput="korAutoRivningsRadgivare()" style="width:50px;"></label>',
          '</div>',
          '<div id="autoRivResultat" style="margin-top:6px;"></div>',
        '</div>',
        '<div style="font-size:0.75rem;color:#fbbf24;">⚠️ <i>OBS: Rankningen utgår enbart från valt mål (' + malEtikett + '). En byggnad på rivningslistan kan ge andra värdefulla bonusar (t.ex. ⚡ QI-åtgärder/h, specialenheter, fragment eller varor) – och ⏳ markerar tidsbegränsade byggnader.</i></div>',
      '</div>',
    '</details>'
  ].join("");
}
// Räknar ut de 3 smartaste rivningsförslagen med tie-breaker på Eff/r, QI-åtg/h & Upphöjd
function korAutoRivningsRadgivare() {
  const resEl = document.getElementById("autoRivResultat");
  const nyId = Number(document.getElementById("autoRivInVal")?.value);
  const ledigt = Math.max(0, Number(document.getElementById("autoRivLedigt")?.value) || 0);
  if (!resEl) return;
  if (!nyId) { resEl.innerHTML = ""; return; }

  const nyBygg = stadByggnadLista.find(b => b.id === nyId);
  if (!nyBygg) return;

  const malKol = ["namn", "antal", "total_yta", "effektiv_yta"].includes(stadSortering) ? "eff_per_ruta" : stadSortering;
  const enheter = {
    eff_per_ruta: "tot Eff", er_isf_tot: "ISF E/R", isf_rod: "% ISF Röd",
    isf_bla: "% ISF Blå", kv_rod: "% QI Röd", kv_bla: "% QI Blå",
    qi_atgarder: "QI-åtg/h", fp_per_ruta: "FP/dygn", skattis: "Skattis"
  };

  const hamtaByggnadTotalVarde = (obj, eraStr, kol) => {
    const ef = hamtaStadEraFaktor(eraStr);
    const yta = Number(obj.effektiv_yta ?? (Number(obj.storlek || 0) + (obj.kraver_vag ? 1 : 0))) || 1;
    const m = typeof beraknaStadNyckeltal === "function" ? beraknaStadNyckeltal(obj) : {};
    if (kol === "isf_rod") return Math.round((m.isfRodSum || 0) * ef);
    if (kol === "isf_bla") return Math.round((m.isfBlaSum || 0) * ef);
    if (kol === "kv_rod") return Math.round((m.kvRodSum || 0) * ef);
    if (kol === "kv_bla") return Math.round((m.kvBlaSum || 0) * ef);
    if (kol === "qi_atgarder") return Number(obj.qi_atgarder) || 0;
    if (kol === "fp_per_ruta") return Number(obj.fp) || 0;
    if (kol === "skattis") return Number(obj.skattis) || 0;
    if (kol === "er_isf_tot") return (Number(obj.er_isf_tot) || 0) * ef * yta;
    return (Number(obj.eff_per_ruta) || 0) * ef * yta;
  };

  const nyYta = Number(nyBygg.storlek || 0) + (nyBygg.kraver_vag ? 1 : 0);
  const behoeverYta = Math.max(0, nyYta - ledigt);
  const nyVardeTot = hamtaByggnadTotalVarde(nyBygg, stadValdEra, malKol);
  const nyEffTot = hamtaByggnadTotalVarde(nyBygg, stadValdEra, "eff_per_ruta");

  if (behoeverYta === 0) {
    resEl.innerHTML = `<div style="color:#10b981;font-size:0.8rem;">✅ <b>Du har redan ${ledigt} lediga rutor!</b> Du behöver inte riva någonting för att ställa ut <b>${escapeHtml(nyBygg.namn)}</b> (${nyYta} rutor).</div>`;
    return;
  }

  const katKarta = new Map(stadByggnadLista.map(b => [b.id, b]));
  const arTemp = b => /upphöjd|aktiv|ascended|active|limited|temp/i.test(String(b?.namn || "")) || /temp/i.test(String(b?.foe_entity_id || ""));

  const kandidater = stadRader
    .filter(r => !arMaktigByggnad(r.era) && Number(r.antal) > 0 && Number(r.effektiv_yta) > 0)
    .map(r => {
      const basKat = katKarta.get(r.byggnad_id);
      const kat = (basKat && r.egen_bonus) ? { ...basKat, ...r.egen_bonus } : (basKat || r);
      const ytaPerSt = Number(r.effektiv_yta) || 1;
      const vardePerSt = hamtaByggnadTotalVarde(kat, r.era, malKol);
      const effPerSt = hamtaByggnadTotalVarde(kat, r.era, "eff_per_ruta");
      const qiPerSt = Number(r.qi_atgarder ?? kat?.qi_atgarder ?? 0);
      const tempSkydd = arTemp(kat || r) ? 1 : 0;
      return { r, ytaPerSt, vardePerSt, vardePerRuta: vardePerSt / ytaPerSt, effPerSt, effPerRuta: effPerSt / ytaPerSt, qiPerSt, tempSkydd };
    })
    .sort((a, b) =>
      (a.vardePerRuta - b.vardePerRuta) ||
      (a.tempSkydd - b.tempSkydd) ||
      ((a.qiPerSt > 0 ? 1 : 0) - (b.qiPerSt > 0 ? 1 : 0)) ||
      (a.effPerRuta - b.effPerRuta)
    );

  const forslag = [];
  for (const k of kandidater) {
    const antalUt = Math.min(Number(k.r.antal), Math.ceil(behoeverYta / k.ytaPerSt));
    const frigjordYta = antalUt * k.ytaPerSt;
    if (frigjordYta >= behoeverYta) {
      const netto = nyVardeTot - (k.vardePerSt * antalUt);
      const nettoEff = nyEffTot - (k.effPerSt * antalUt);
      const tappadQi = k.qiPerSt * antalUt;
      const ytaOver = frigjordYta - behoeverYta;
      forslag.push({
        text: `Riv <b>${antalUt}× ${escapeHtml(k.r.namn)}</b> (${frigjordYta.toFixed(1).replace(".", ",")} rutor${ytaOver > 0 ? `, +${ytaOver.toFixed(1).replace(".", ",")} rutor över` : ""})`,
        netto,
        nettoEff,
        tappadQi,
        radId: k.r.id,
        antalUt
      });
    }
    if (forslag.length >= 3) break;
  }

  if (!forslag.length) {
    resEl.innerHTML = `<div style="color:#fbbf24;font-size:0.79rem;">Hittade ingen enskild byggnadstyp som frigör ${behoeverYta} rutor ensam – testa att kombinera flera små byggnader i <b>🔄 Byt-simulatorn</b>.</div>`;
    return;
  }

  const enhet = enheter[malKol] || "tot Eff";
  const arHeltal = ["isf_rod", "isf_bla", "kv_rod", "kv_bla", "qi_atgarder", "fp_per_ruta", "skattis"].includes(malKol);
  const malFarger = { isf_rod: "#f87171", kv_rod: "#f87171", isf_bla: "#38bdf8", kv_bla: "#38bdf8", qi_atgarder: "#fbbf24" };

  resEl.innerHTML = forslag.map((f, idx) => {
    const farg = f.netto < 0 ? "#f87171" : (malFarger[malKol] || "#10b981");
    const tecken = f.netto >= 0 ? "+" : "";
    const fmtNetto = arHeltal ? Math.round(f.netto).toLocaleString("sv-SE") : f.netto.toFixed(1).replace(".", ",");
    const effHint = malKol !== "eff_per_ruta"
      ? ` <span style="font-size:0.74rem;color:${f.nettoEff >= 0 ? "#94a3b8" : "#fbbf24"};">(${f.nettoEff >= 0 ? "+" : ""}${f.nettoEff.toFixed(0)} tot Eff${f.tappadQi > 0 ? `, ⚡-${f.tappadQi}/h` : ""})</span>`
      : "";
    const kanByta = typeof deladStadInfo === "undefined" || !deladStadInfo;
    const btn = kanByta
      ? ` <button type="button" class="btn-mini" style="padding:1px 6px;margin-left:6px;" onclick="utforAutoRivByte(${nyId}, ${f.radId}, ${f.antalUt})">✅ Genomför</button>`
      : "";
    return `<div style="padding:3px 0;font-size:0.79rem;border-top:1px solid rgba(51,65,85,0.5);">💡 <b>Alt ${idx + 1}:</b> ${f.text} → <span style="color:${farg};font-weight:700;">${tecken}${fmtNetto} ${enhet}</span>${effHint}${btn}</div>`;
  }).join("");
}

// Utför det valda rivningsförslaget direkt i Min stad
async function utforAutoRivByte(nyByggnadId, utRadId, utAntal) {
  const utRad = stadRader.find(r => r.id === utRadId);
  if (!utRad) return;
  if (Number(utRad.antal) <= utAntal) {
    await taBortStadByggnad(utRadId, true);
  } else {
    await andraStadAntal(utRadId, -utAntal);
  }
  const elVal = document.getElementById("stadByggnadVal");
  const elAnt = document.getElementById("stadAntalInput");
  if (elVal) elVal.value = String(nyByggnadId);
  if (elAnt) elAnt.value = "1";
  if (typeof laggTillStadByggnad === "function") await laggTillStadByggnad();
}

// Byter optimeringsmål direkt från Coachen och ritar om analysen
function bytCoachMal(nyttMal) {
  stadSortering = nyttMal;
  stadSortRiktning = "desc";
  ritaMinStad();
}


// Filtrerar rullistan med nya byggnader i Automatiska rivningsrådgivaren
function filtreraAutoRivDropdown(sokTerm) {
  const sel = document.getElementById("autoRivInVal");
  if (!sel) return;
  const q = String(sokTerm || "").trim().toLowerCase();
  const matchade = stadByggnadLista
    .filter(b => !arMaktigByggnad(b.era) && (!q || (b.namn || "").toLowerCase().includes(q)))
    .slice()
    .sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
  sel.innerHTML = '<option value="">-- Välj ny byggnad (' + matchade.length + ' st) --</option>' +
    matchade.map(b => '<option value="' + b.id + '">' + escapeHtml(b.namn) + ' (' + (Number(b.storlek) + (b.kraver_vag ? 1 : 0)) + ' rutor)</option>').join("");
  if (q && matchade.length === 1) {
    sel.value = String(matchade[0].id);
    korAutoRivningsRadgivare();
  }
}







