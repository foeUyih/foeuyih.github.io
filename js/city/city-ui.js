let stadKompaktLage = window.innerWidth < 820;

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
  const arBos = /bosättning|settlement|cultural|yggdrasil|kungligt badhus|shintotempel|soltemplet|mogulernas|heliga instrument|polynesi|viking|egypt|aztek/i.test(era) || /bosättning|settlement|cultural|yggdrasil|kungligt badhus|shintotempel|soltemplet|mogulernas|heliga instrument|polynesi|viking|egypt|aztek/i.test(eid) || /bosättning|settlement|cultural|yggdrasil|kungligt badhus|shintotempel|soltemplet|mogulernas|heliga instrument|polynesi|viking|egypt|aztek/i.test(String(kat?.namn || r?.namn || ''));
  if (typ === "mb") return arMb;
  if (typ === "bosattning") return arBos;
  return !arMb && !arBos;
}
function ritaMinStad() {
  const listaEl = document.getElementById("stadLista");
  if (!listaEl) return;

  const tomStad = stadRader.length === 0;

  const startKortHtml = [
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

  const eraOptions = Object.entries(STAD_ERA_FAKTORER).map(([namn, fak]) =>
    '<option value="' + escapeHtml(namn) + '"' + (stadValdEra === namn ? ' selected' : '') + '>' +
    '🏛️ ' + escapeHtml(namn) + ' (' + Math.round(fak * 100) + '%)</option>'
  ).join("");

    const verktygHtml = [
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:10px;width:100%;">',
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">',
        tomStad ? "" : '<button type="button" class="btn-mini" onclick="vaxlaStadVerktyg()">⚙️ Hantera byggnader</button>',
        tomStad ? "" : '<button type="button" class="btn-mini" onclick="vaxlaBytSimulator()">🔄 Byt-simulator</button>',
        '<select onchange="andraStadValdEra(this.value)" title="Välj din tidsålder (skalar stridsvärden utifrån Rymdhubben 100%)" style="padding:3px 6px;font-size:0.78rem;border-radius:6px;background:var(--bg-input);color:var(--text-main);border:1px solid var(--border-subtle);">' + eraOptions + '</select>',
        '<button type="button" class="btn-mini" onclick="vaxlaStadKompakt()">' + (stadKompaktLage ? '🖥️ Alla kolumner' : '📱 Kompakt tabell') + '</button>',
        '<button type="button" class="btn-mini" onclick="vaxlaStadHjalp()">❓ Hjälp &amp; Mål</button>',
        (typeof deladStadInfo !== "undefined" && deladStadInfo ? '' : '<button type="button" class="btn-mini" onclick="kopieraStadDelningsLank()" title="Kopiera skrivskyddad länk till din stad">🔗 Dela min stad</button>'),
      '</div>',
    '</div>',
    tomStad ? startKortHtml : "",
    '<div id="stadBytSimBox" style="display:none;width:100%;box-sizing:border-box;background:rgba(15,23,42,0.85);border:1px solid #38bdf8;border-radius:8px;padding:10px;margin-bottom:10px;font-size:0.8rem;">',
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">',
        '<strong style="color:#38bdf8;">🔄 Byt-simulator ("Jag vann ny byggnad – vad ska ut?")</strong>',
        '<button type="button" class="btn-mini" onclick="document.getElementById(\'stadBytSimBox\').style.display=\'none\'">✖</button>',
      '</div>',
      '<div style="display:grid;grid-template-columns:minmax(150px,1fr) minmax(200px,2fr) minmax(210px,1.2fr);gap:6px;align-items:center;margin-bottom:6px;">',
        '<input type="text" id="stadBytSokInput" placeholder="🔍 Sök ny byggnad..." oninput="fyllBytSimDropdown(this.value)" style="width:100%;box-sizing:border-box;">',
        '<select id="stadBytVal" onchange="korBytSimulator()" style="width:100%;box-sizing:border-box;"></select>',
        '<div style="display:flex;gap:8px;align-items:center;justify-content:flex-end;white-space:nowrap;">',
          '<label style="font-size:0.76rem;color:#94a3b8;">In: <input type="number" id="stadBytAntal" value="1" min="1" max="50" oninput="korBytSimulator()" style="width:46px;"></label>',
          '<label style="font-size:0.76rem;color:#94a3b8;">Ledigt: <input type="number" id="stadBytLedigt" value="0" min="0" max="500" oninput="korBytSimulator()" style="width:52px;"></label>',
        '</div>',
      '</div>',
      '<div style="display:grid;grid-template-columns:minmax(150px,1fr) minmax(200px,2fr) minmax(210px,1.2fr);gap:6px;align-items:center;margin-bottom:8px;">',
        '<input type="text" id="stadBytUtSokInput" placeholder="🔍 Sök mina byggnader..." oninput="fyllBytSimUtDropdown(this.value)" style="width:100%;box-sizing:border-box;">',
        '<select id="stadBytUtVal" onchange="uppdateraBytUtMaxAntal()" style="width:100%;box-sizing:border-box;"></select>',
        '<div style="display:flex;gap:8px;align-items:center;justify-content:flex-end;white-space:nowrap;">',
          '<label style="font-size:0.76rem;color:#94a3b8;">Ut antal: <input type="number" id="stadBytUtAntal" value="1" min="1" max="50" oninput="korBytSimulator()" style="width:46px;"></label>',
        '</div>',
      '</div>',
      '<div style="font-size:0.75rem;color:#94a3b8;margin-bottom:6px;">💡 <i>Välj den nya byggnaden du vunnit (rad 1) och vilken befintlig byggnad du funderar på att riva (rad 2) för att se nettovinsten per ruta.</i></div><div style="font-size:0.75rem;color:#94a3b8;margin-bottom:6px;">💡 <i>Välj den nya byggnaden du vunnit (rad 1) och vilken befintlig byggnad du funderar på att riva (rad 2) för att se nettovinsten per ruta.</i></div><div id="stadBytResultat"></div>',
    '</div>',
    '<div id="stadVerktygPanel" style="display:none;width:100%;box-sizing:border-box;background:rgba(15,23,42,0.65);border:1px solid #334155;border-radius:8px;padding:10px;margin-bottom:10px;">',
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">',
        '<input type="text" id="stadSokByggnadInput" placeholder="🔍 Sök mina byggnader..." oninput="fyllStadByggnadDropdown(this.value)" style="flex:1;min-width:160px;">',
        '<select id="stadByggnadVal" style="flex:2;min-width:180px;"></select>',
        '<input type="number" id="stadAntalInput" value="1" min="1" max="200" style="width:65px;">',
        '<button type="button" class="btn-mini" onclick="laggTillStadByggnad()">➕ Spara</button>',
      '</div>',
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">',
        '<button type="button" class="btn-mini" onclick="vaxlaJsonImport()">📂 Importera JSON</button>',
        '<button type="button" class="btn-mini" onclick="vaxlaSnabbByggare()">⚡ Snabbbyggare</button>',
        '<button type="button" class="btn-mini" onclick="oppnaStadByggnadForm()">➕ Ny byggnad</button>',
        '<button type="button" class="btn-mini" onclick="laddaStadStartMall(\'endgame\')">⚔️ Mall: Slagfält &amp; Strid</button>',
        '<button type="button" class="btn-mini" onclick="laddaStadStartMall(\'allround\')">⚖️ Mall: Allround</button>',
        '<button type="button" class="btn-mini" onclick="laddaStadStartMall(\'utveckling\')">🌱 Mall: Utveckling</button>',
      '</div>',
    '</div>',
    '<div id="stadJsonImportBox" style="display:none;width:100%;box-sizing:border-box;background:rgba(15,23,42,0.85);border:1px solid #38bdf8;border-radius:8px;padding:10px;margin-bottom:10px;font-size:0.8rem;">',
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">',
        '<strong style="color:#38bdf8;">📂 Importera hel stad från FoE Helper (.json)</strong>',
        '<button type="button" class="btn-mini" onclick="document.getElementById(\'stadJsonImportBox\').style.display=\'none\'">✖</button>',
      '</div>',
      '<p style="color:#cbd5e1;margin:0 0 8px 0;">Exportera din stad som JSON i FoE Helper och välj filen nedan. Nuvarande lista ersätts automatiskt (dubbletter slås ihop).</p>',
      '<input type="file" accept=".json,application/json" onchange="hanteraFoeHelperJson(this)" style="font-size:0.8rem;color:#cbd5e1;">',
      '<div id="stadJsonResultat"></div>',
    '</div>',
    '<div id="stadSnabbByggBox" style="display:none;width:100%;box-sizing:border-box;background:rgba(15,23,42,0.85);border:1px solid var(--accent-secondary);border-radius:8px;padding:10px;margin-bottom:10px;font-size:0.8rem;">',
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">',
        '<strong style="color:var(--accent-secondary);">⚡ Snabbbyggare (sätt antal för flera byggnader samtidigt)</strong>',
        '<button type="button" class="btn-mini" onclick="document.getElementById(\'stadSnabbByggBox\').style.display=\'none\'">✖</button>',
      '</div>',
      '<input type="text" placeholder="🔍 Filtrera listan..." oninput="ritaSnabbByggLista(this.value)" style="width:100%;box-sizing:border-box;margin-bottom:8px;">',
      '<div id="stadSnabbByggLista" style="max-height:260px;overflow-y:auto;padding-right:4px;"></div>',
      '<div style="margin-top:8px;text-align:right;">',
        '<button type="button" class="btn-mini" onclick="sparaSnabbByggare()">💾 Spara ändringar i staden</button>',
      '</div>',
    '</div>',
    '<div id="stadHjalpBox" style="display:none;width:100%;box-sizing:border-box;margin-bottom:10px;"></div>',
    '<div id="stadNyByggnadBox" style="display:none;width:100%;box-sizing:border-box;background:rgba(15,23,42,0.85);border:1px solid var(--accent-primary);border-radius:8px;padding:10px;margin-bottom:10px;font-size:0.8rem;">',
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">',
        '<strong id="sbFormRubrik" style="color:var(--accent-primary);">➕ Föreslå ny byggnad</strong>',
        '<button type="button" class="btn-mini" onclick="document.getElementById(\'stadNyByggnadBox\').style.display=\'none\'">✖</button>',
      '</div>',
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px;">',
        '<div style="grid-column:span 2;"><label>Grundnamn</label><input type="text" id="sbNamn" list="sbGrundNamnLista" oninput="forifyllFranGrundNamn()" onchange="forifyllFranGrundNamn()" oninput="forifyllFranGrundNamn()" placeholder="T.ex. Neo Koloss" style="width:100%;box-sizing:border-box;"><datalist id="sbGrundNamnLista"></datalist></div>',
        '<div><label>Nivå / Variant</label><select id="sbNivaVal" onchange="forifyllFranGrundNamn()" onchange="forifyllFranGrundNamn()" style="width:100%;box-sizing:border-box;"><option value="">Standard</option><option value="Nivå 1">Nivå 1</option><option value="Nivå 2">Nivå 2</option><option value="Nivå 3">Nivå 3</option><option value="Nivå 4">Nivå 4</option><option value="Nivå 5">Nivå 5</option><option value="Nivå 6">Nivå 6</option><option value="Nivå 7">Nivå 7</option><option value="Nivå 8">Nivå 8</option><option value="Nivå 9">Nivå 9</option><option value="Nivå 10">Nivå 10</option><option value="Nivå 11">Nivå 11</option><option value="Nivå 12">Nivå 12</option><option value="Nivå 15">Nivå 15</option><option value="Silver">Silver</option><option value="Guld">Guld</option><option value="Upphöjd">Upphöjd</option></select></div>',
        '<div><label>Era</label><select id="sbEra" onchange="forifyllFranGrundNamn()" style="width:100%;box-sizing:border-box;"><option value="Rymdhubben">Rymdhubben</option><option value="MB">🏛️ MB (Mäktig byggnad)</option><option value="Stjärnupptäckt">Stjärnupptäckt</option><option value="Titan">Titan</option><option value="Jupiters måne">Jupiters måne</option><option value="Venus">Venus</option><option value="Asteroidbältet">Asteroidbältet</option><option value="Mars">Mars</option><option value="Virtuell framtid">Virtuell framtid</option><option value="Oceanisk framtid">Oceanisk framtid</option><option value="Arktisk framtid">Arktisk framtid</option><option value="Framtiden">Framtiden</option><option value="Morgondagen">Morgondagen</option><option value="Nutid">Nutid</option><option value="Postmodern">Postmodern</option><option value="Modern">Modern</option><option value="Progressiv">Progressiv</option><option value="Industriåldern">Industriåldern</option><option value="Kolonialåldern">Kolonialåldern</option><option value="Senmedeltiden">Senmedeltiden</option><option value="Högmedeltiden">Högmedeltiden</option><option value="Tidig medeltid">Tidig medeltid</option><option value="Järnåldern">Järnåldern</option></select></div>',
        '<div><label>Yta</label><input type="number" id="sbStorlek" step="0.5" value="16" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>Väg (1/0)</label><input type="number" id="sbVag" min="0" max="1" value="1" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>FP</label><input type="number" id="sbFp" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>Skattis</label><input type="number" id="sbSkattis" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>⚡ QI-åtg/h</label><input type="number" id="sbQiAtgarder" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔴 Att Stad</label><input type="number" id="sbRAttStad" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔴 Att ISF</label><input type="number" id="sbRAttIsf" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔴 Att IE</label><input type="number" id="sbRAttIe" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔴 Försv Stad</label><input type="number" id="sbRForStad" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔴 Försv ISF</label><input type="number" id="sbRForIsf" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔴 Försv IE</label><input type="number" id="sbRForIe" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔵 Att Stad</label><input type="number" id="sbBAttStad" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔵 Att ISF</label><input type="number" id="sbBAttIsf" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔵 Att IE</label><input type="number" id="sbBAttIe" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔵 Försv Stad</label><input type="number" id="sbBForStad" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔵 Försv ISF</label><input type="number" id="sbBForIsf" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔵 Försv IE</label><input type="number" id="sbBForIe" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔴 QI Att</label><input type="number" id="sbKvRAtt" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔴 QI Försv</label><input type="number" id="sbKvRFor" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔵 QI Att</label><input type="number" id="sbKvBAtt" value="0" style="width:100%;box-sizing:border-box;"></div>',
        '<div><label>🔵 QI Försv</label><input type="number" id="sbKvBFor" value="0" style="width:100%;box-sizing:border-box;"></div>',
      '</div>',
      '<div style="margin-top:8px;text-align:right;">',
        '<button type="button" class="btn-mini" onclick="sparaStadEgenByggnad()">💾 Spara byggnad</button>',
      '</div>',
    '</div>'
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

  const totYta = sorterade.reduce((s, r) => s + (Number(r.total_yta) || 0), 0);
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

    const coachHtml = [
    '<details style="background:rgba(45,212,191,0.08);border:1px solid var(--accent-primary);border-radius:8px;padding:8px 12px;margin-bottom:10px;font-size:0.81rem;">',
      '<summary style="cursor:pointer;font-weight:700;color:var(--accent-primary);user-select:none;">💡 Optimeringsanalys &amp; Coach (Mål: ' + malEtikett + ' • ' + escapeHtml(stadValdEra) + ')</summary>',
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
    const m = kat ? beraknaStadNyckeltal(kat) : { isfAttRod: 0, isfForsvRod: 0, isfAttBla: 0, isfForsvBla: 0, kvAttRod: 0, kvForsvRod: 0, kvAttBla: 0, kvForsvBla: 0 };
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
      : '<button type="button" class="btn-mini" style="padding:1px 6px;" title="Använd som mall för ny variant" onclick="oppnaStadByggnadForm(' + r.byggnad_id + ', true)">📋</button> ';

        return [
      '<tr style="border-bottom:1px solid var(--border-subtle);">',
        '<td style="padding:6px 4px;white-space:nowrap;">',
          '<div style="display:inline-flex;align-items:center;gap:4px;">',
            '<button type="button" class="btn-mini" style="padding:1px 6px;" onclick="andraStadAntal(' + r.id + ', -1)">−</button>',
            '<b style="min-width:1.6em;text-align:center;font-variant-numeric:tabular-nums;">' + r.antal + '×</b>',
            plusBtn,
          '</div>',
        '</td>',
        '<td style="padding:6px 4px;">' + varningTag + '<b>' + escapeHtml(r.namn) + '</b>' + (kat?.kommentar ? ' <button type="button" class="btn-mini" style="padding:0 5px;margin-left:3px;font-size:0.72rem;" data-info="' + escapeHtml(kat.kommentar) + '" title="' + escapeHtml(kat.kommentar) + '" onclick="visaByggnadInfo(this)">ℹ️</button>' : '') + tempTag + '<span style="font-size:0.74rem;color:#94a3b8;">' + eraTag + '</span></td>',
        '<td style="padding:6px 4px;text-align:right;color:#94a3b8;font-variant-numeric:tabular-nums;">' + Number(r.effektiv_yta || 0).toFixed(1).replace(".", ",") + '</td>',
        '<td style="padding:6px 4px;text-align:right;color:#2dd4bf;font-weight:700;font-variant-numeric:tabular-nums;">' + (Number(r.eff_per_ruta || 0) * ef).toFixed(1).replace(".", ",") + '</td>',
        '<td style="padding:6px 4px;text-align:right;color:#38bdf8;font-weight:600;font-variant-numeric:tabular-nums;">' + (Number(r.er_isf_tot || 0) * ef).toFixed(1).replace(".", ",") + '</td>',
        '<td style="padding:6px 4px;text-align:left;font-size:0.78rem;white-space:nowrap;">' + formateraStadFargPar("🔴", Math.round(m.isfAttRod * ef), Math.round(m.isfForsvRod * ef)) + '</td>',
        '<td style="padding:6px 4px;text-align:left;font-size:0.78rem;white-space:nowrap;">' + formateraStadFargPar("🔵", Math.round(m.isfAttBla * ef), Math.round(m.isfForsvBla * ef)) + '</td>',
        '<td style="padding:6px 4px;text-align:left;font-size:0.78rem;white-space:nowrap;width:1%;">' + formateraStadFargPar("🔴", Math.round(m.kvAttRod * ef), Math.round(m.kvForsvRod * ef)) + '</td>',
        '<td style="padding:6px 4px;text-align:left;font-size:0.78rem;white-space:nowrap;width:1%;">' + formateraStadFargPar("🔵", Math.round(m.kvAttBla * ef), Math.round(m.kvForsvBla * ef)) + '</td>',
        (stadKompaktLage ? '' : '<td style="padding:6px 6px 6px 4px;text-align:left;white-space:nowrap;font-variant-numeric:tabular-nums;">' + (qAtg > 0 ? '+' + qAtg + '/h' : '0') + '</td>'),
        '<td style="padding:6px 4px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;">' + (r.fp || 0) + ' <span style="font-size:0.73rem;color:#94a3b8;">(' + fpPerRuta + '/r)</span></td>',
        (stadKompaktLage ? '' : '<td style="padding:6px 4px;text-align:right;font-variant-numeric:tabular-nums;">' + (r.skattis ?? kat?.skattis ?? 0) + '</td>'),
        '<td style="padding:6px 4px;text-align:right;white-space:nowrap;">',
          editBtn,
          '<button type="button" class="btn-mini" data-del-id="' + r.id + '" style="padding:1px 6px;" onclick="taBortStadByggnad(' + r.id + ')">✖</button>',
        '</td>',
      '</tr>'
    ].join("");
  }).join("");

  const summeringHtml = [
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px;margin-bottom:10px;font-size:0.82rem;">',
      '<div style="background:rgba(15,23,42,0.65);border:1px solid #334155;border-radius:8px;padding:8px 10px;">',
        '<div style="color:#94a3b8;font-size:0.74rem;">📐 Yta &amp; Snitt (' + escapeHtml(stadValdEra) + ')</div>',
        '<div><b>' + totYta.toFixed(1).replace(".", ",") + '</b> rutor • <b style="color:#2dd4bf;">' + snittEff.toFixed(1).replace(".", ",") + ' Eff/r</b></div>',
      '</div>',
      '<div style="background:rgba(15,23,42,0.65);border:1px solid #334155;border-radius:8px;padding:8px 10px;">',
        '<div style="color:#94a3b8;font-size:0.74rem;">🛡️ ISF (Attack + Försv)</div>',
        '<div><b style="color:#f87171;">🔴 ' + Math.round(totIsfRod).toLocaleString("sv-SE") + '%</b> &nbsp;|&nbsp; <b style="color:#38bdf8;">🔵 ' + Math.round(totIsfBla).toLocaleString("sv-SE") + '%</b></div>',
      '</div>',
      '<div style="background:rgba(15,23,42,0.65);border:1px solid #334155;border-radius:8px;padding:8px 10px;">',
        '<div style="color:#94a3b8;font-size:0.74rem;">🌀 Kvantum (QI)</div>',
        '<div><b style="color:#f87171;">🔴 ' + Math.round(totKvRod).toLocaleString("sv-SE") + '%</b> | <b style="color:#38bdf8;">🔵 ' + Math.round(totKvBla).toLocaleString("sv-SE") + '%</b> • <b style="color:#fbbf24;">⚡ +' + totQiAtgarder.toLocaleString("sv-SE") + '/h</b></div>',
      '</div>',
      '<div style="background:rgba(15,23,42,0.65);border:1px solid #334155;border-radius:8px;padding:8px 10px;">',
        '<div style="color:#94a3b8;font-size:0.74rem;">🗺️ Imperieexpedition (IE)</div>',
        '<div><b style="color:#f87171;">🔴 ' + Math.round(totIeRod).toLocaleString("sv-SE") + '%</b> &nbsp;|&nbsp; <b style="color:#38bdf8;">🔵 ' + Math.round(totIeBla).toLocaleString("sv-SE") + '%</b></div>',
      '</div>',
      '<div style="background:rgba(15,23,42,0.65);border:1px solid #334155;border-radius:8px;padding:8px 10px;">',
        '<div style="color:#94a3b8;font-size:0.74rem;">📚 Produktion / dygn</div>',
        '<div><b>' + totFp.toLocaleString("sv-SE") + ' FP</b> &nbsp;|&nbsp; <b>' + Math.round(totSkattis).toLocaleString("sv-SE") + ' Skattis</b></div>',
      '</div>',
    '</div>'
  ].join("");

  const typKnapp = (id, etikett) => '<button type="button" class="btn-mini' + (stadTypFilter === id ? ' active' : '') + '" onclick="bytStadTypFilter(\'' + id + '\')">' + etikett + '</button>';
  const stadFilterHtml = [
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">',
      '<div style="display:flex;gap:4px;flex-wrap:wrap;">',
        typKnapp("alla", "Alla (" + sorterade.length + ")"),
        typKnapp("mb", "🏛️ MB"),
        typKnapp("bosattning", "⛵ Bosättningar"),
        typKnapp("event", "🏰 Event"),
      '</div>',
      '<input type="text" id="minStadSokInput" value="' + escapeHtml(stadSokFilter) + '" placeholder="🔍 Filtrera i min stad..." oninput="andraStadSokFilter(this.value)" style="padding:4px 8px;font-size:0.8rem;width:190px;">',
    '</div>'
  ].join("");

  const tabellHtml = stadFilterHtml + [
    '<div style="overflow-x:auto;">',
      '<table style="width:100%;border-collapse:collapse;font-size:0.81rem;">',
        '<thead>',
          '<tr style="border-bottom:1px solid #334155;color:#94a3b8;">',
            th("antal", "Antal", "left"),
            th("namn", "Byggnad", "left"),
            th("effektiv_yta", "Yta"),
            th("eff_per_ruta", "Eff/r"),
            th("er_isf_tot", "ISF E/R"),
            th("isf_rod", "🔴 ISF Röd", "left"),
            th("isf_bla", "🔵 ISF Blå", "left"),
            '<th style="padding:6px 4px;text-align:left;cursor:pointer;user-select:none;white-space:nowrap;width:1%;' + (stadSortering === "kv_rod" ? "color:var(--accent-primary);" : "") + '" onclick="sorteraMinStad(\'kv_rod\')">🔴 QI Röd' + (stadSortering === "kv_rod" ? (stadSortRiktning === "asc" ? " ▲" : " ▼") : "") + '</th>',
            '<th style="padding:6px 4px;text-align:left;cursor:pointer;user-select:none;white-space:nowrap;width:1%;' + (stadSortering === "kv_bla" ? "color:var(--accent-primary);" : "") + '" onclick="sorteraMinStad(\'kv_bla\')">🔵 QI Blå' + (stadSortering === "kv_bla" ? (stadSortRiktning === "asc" ? " ▲" : " ▼") : "") + '</th>',
            '<th style="padding:6px 6px 6px 4px;text-align:left;cursor:pointer;user-select:none;white-space:nowrap;' + (stadSortering === "qi_atgarder" ? "color:var(--accent-primary);" : "") + '" onclick="sorteraMinStad(\'qi_atgarder\')">⚡ QI-åtg/h' + (stadSortering === "qi_atgarder" ? (stadSortRiktning === "asc" ? " ▲" : " ▼") : "") + '</th>',
            th("fp_per_ruta", "FP (FP/r)"),
            (stadKompaktLage ? "" : th("skattis", "Skattis")),
            '<th style="padding:6px 4px;text-align:right;">Åtgärd</th>',
          '</tr>',
        '</thead>',
        '<tbody>' + raderHtml + '</tbody>',
      '</table>',
    '</div>'
  ].join("");

    const deladBanner = (typeof deladStadInfo !== "undefined" && deladStadInfo) ? `<div style="background:rgba(56,189,248,0.12);border:1px solid #38bdf8;border-radius:8px;padding:8px 12px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-size:0.84rem;"><span>👁️ <b>Visar delad stad: ${escapeHtml(deladStadInfo.namn)}${typeof hamtaSupporterBadge === "function" ? hamtaSupporterBadge(deladStadInfo.supporterNiva) : ""}</b> (${escapeHtml(deladStadInfo.era)} • skrivskyddat läge)</span><a href="${location.pathname}" class="btn-mini" style="text-decoration:none;">← Till min egen portal</a></div>` : ""; listaEl.innerHTML = deladBanner + coachHtml + verktygHtml + summeringHtml + tabellHtml;
  if (typeof fyllStadByggnadDropdown === "function") fyllStadByggnadDropdown("");
  if (typeof fyllBytSimDropdown === "function") fyllBytSimDropdown("");
  if (typeof fyllBytSimUtDropdown === "function") fyllBytSimUtDropdown("");
}
  

















