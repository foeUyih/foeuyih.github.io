/**
 * ============================================================================
 * MODUL: js/city/city-coach.js
 * ANSVAR: Tomtillstånd (3 startkort) samt Optimeringsanalys & Coach i Min stad
 *         (beräknar de 5 svagaste bytbara byggnaderna och topp 5 saknade).
 * SUPABASE / DATA: Läser från globala `stadRader`, `stadByggnadLista` och `stadValdEra`.
 * BEROENDEN: hamtaStadEraFaktor(), arMaktigByggnad(), escapeHtml() (city-data.js / utils.js).
 * ANVÄNDS AV: ritaMinStad() i js/city/city-ui.js.
 * VIKTIGA REGLER: Exkluderar alltid Mäktiga Byggnader (MB) ur rivningsförslagen
 *                 och dubblettfiltrerar saknade byggnader på basnamn.
 * ============================================================================
 */

// Ritar ut de 3 tydliga startkorten när spelarens stad ännu är helt tom
function byggStadStartKortHtml() {
  return [
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin-bottom:12px;">',
      '<div style="background:rgba(15,23,42,0.8);border:1px solid #38bdf8;border-radius:10px;padding:12px;">',
        '<div style="font-weight:700;color:#38bdf8;margin-bottom:4px;">1. 💻 PC med FoE Helper</div>',
        '<p style="font-size:0.8rem;color:#cbd5e1;margin:0 0 10px 0;">Ladda ner JSON-filen i FoE Helper så läses hela din stad och dina MB in på några sekunder.</p>',
        '<button type="button" class="btn-mini" onclick="vaxlaJsonImport()">📂 Importera JSON</button>',
      '</div>',
      '<div style="background:rgba(15,23,42,0.8);border:1px solid #2dd4bf;border-radius:10px;padding:12px;">',
        '<div style="font-weight:700;color:#2dd4bf;margin-bottom:4px;">2. 📱 Mobil: Rivningsbänken</div>',
        '<p style="font-size:0.8rem;color:#cbd5e1;margin:0 0 10px 0;">Lägg bara in de 10–15 svagaste byggnaderna du funderar på att riva — inte hela staden.</p>',
        '<button type="button" class="btn-mini" onclick="vaxlaSnabbByggare()">⚡ Öppna Snabbbyggare</button>',
      '</div>',
      '<div style="background:rgba(15,23,42,0.8);border:1px solid #a855f7;border-radius:10px;padding:12px;">',
        '<div style="font-weight:700;color:#c084fc;margin-bottom:4px;">3. 🏗️ Snabbstart med färdig mall</div>',
        '<p style="font-size:0.8rem;color:#cbd5e1;margin:0 0 8px 0;">Välj den stadstyp som liknar din egen mest (10–12 MB + ~20 eventbyggnader) och finjustera antal med +/−:</p>',
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">',
          '<button type="button" class="btn-mini" onclick="laddaStadStartMall(\'endgame\')">⚔️ Slagfält &amp; Strid</button>',
          '<button type="button" class="btn-mini" onclick="laddaStadStartMall(\'allround\')">⚖️ Allround</button>',
          '<button type="button" class="btn-mini" onclick="laddaStadStartMall(\'utveckling\')">🌱 Utveckling</button>',
        '</div>',
      '</div>',
    '</div>'
  ].join("");
}

// Beräknar och ritar ut den utfällbara Optimeringsanalys- & Coach-panelen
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

  const svagaste = bytbaraRader.slice()
    .filter(r => katKarta.get(r.byggnad_id)?.verifierad !== false || Number(r.eff_per_ruta) > 0)
    .sort((a, b) => skalatSortVarde(a, katKarta.get(a.byggnad_id), coachKol) - skalatSortVarde(b, katKarta.get(b.byggnad_id), coachKol))
    .slice(0, 5);

  const agdaIds = new Set(stadRader.map(r => r.byggnad_id));
  const agdaEntityIds = new Set(
    stadRader.map(r => katKarta.get(r.byggnad_id)?.foe_entity_id).filter(Boolean)
  );
  const normaliseraNamn = s => String(s || "")
    .replace(/[-–,]?\s*nivå\s*\d+.*$/i, "")
    .replace(/\([^)]*\)/g, "")
    .trim()
    .toLowerCase();

  const agdaBasnamn = new Set(
    stadRader.map(r => normaliseraNamn(r.namn)).filter(Boolean)
  );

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

  return [
    '<details style="background:rgba(45,212,191,0.08);border:1px solid var(--accent-primary);border-radius:8px;padding:8px 12px;margin-bottom:10px;font-size:0.81rem;">',
      '<summary style="cursor:pointer;font-weight:700;color:var(--accent-primary);user-select:none;display:flex;justify-content:space-between;align-items:center;"><span>💡 Optimeringsanalys &amp; Coach (Mål: ' + malEtikett + ' • ' + escapeHtml(stadValdEra) + ')</span><button type="button" class="btn-mini" style="padding:1px 6px;" onclick="event.preventDefault();this.closest(\'details\').open=false">✖</button></summary>',
      '<div style="margin-top:8px;">',
        '<div style="margin-bottom:4px;"><strong style="color:var(--accent-primary);">5 svagaste att överväga riva:</strong> ' +
          (svagaste.length ? svagaste.map(s => {
            const kat = katKarta.get(s.byggnad_id);
            const qAtg = Number(s.qi_atgarder ?? kat?.qi_atgarder ?? 0);
            const qTxt = qAtg > 0 ? ' ⚡+' + qAtg + '/h' : '';
            const tempTxt = arTidsbegransad(kat || s) ? ' ⏳' : '';
            return escapeHtml(s.namn) + tempTxt + ' (' + formateraCoachVarde(skalatSortVarde(s, kat, coachKol)) + qTxt + ')';
          }).join(" • ") : "Alla byggnader är Mäktiga Byggnader") +
        '</div>',
        toppKatalog.length
          ? '<div style="margin-bottom:5px;"><strong style="color:var(--accent-secondary);">🚀 Topp 5 i katalogen du saknar:</strong> ' + toppKatalog.map(b => escapeHtml(b.namn) + (arTidsbegransad(b) ? ' ⏳' : '') + ' (' + formateraCoachVarde(skalatSortVarde(b, b, coachKol)) + ')').join(" • ") + '</div>'
          : "",
        '<div style="font-size:0.75rem;color:#fbbf24;">⚠️ <i>OBS: Rankningen utgår enbart från valt mål (' + malEtikett + '). En byggnad på rivningslistan kan ge andra värdefulla bonusar (t.ex. ⚡ QI-åtgärder/h, specialenheter, fragment eller varor) – och ⏳ markerar tidsbegränsade byggnader som återgår efter utgångstid.</i></div>',
      '</div>',
    '</details>'
  ].join("");
}

