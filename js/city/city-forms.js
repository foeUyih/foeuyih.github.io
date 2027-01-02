/**
 * ============================================================================
 * MODUL: js/city/city-forms.js
 * ANSVAR: Bygger HTML för utfällbara paneler och formulär i Min stad.
 * SUPABASE / DATA: Inga egna databas-anrop (ren UI-HTML).
 * BEROENDEN: Anropas av ritaMinStad() i js/city/city-ui.js.
 * ANVÄNDS AV: js/city/city-ui.js (verktygHtml).
 * VIKTIGA REGLER: Behåll exakta element-ID:n för alla formulär och rutor.
 * ============================================================================
 */

function byggStadFormularHtml() {
  return [
    '<div id="stadBytSimBox" class="stad-box stad-box-cyan" style="display:none;">',
      '<div class="stad-box-header">',
        '<strong style="color:#38bdf8;">🔄 Byt-simulator ("Jag vann ny byggnad – vad ska ut?")</strong>',
        '<button type="button" class="btn-mini" onclick="document.getElementById(\'stadBytSimBox\').style.display=\'none\'">✖</button>',
      '</div>',
      '<div style="display:grid;grid-template-columns:minmax(150px,1fr) minmax(200px,2fr) minmax(210px,1.2fr);gap:6px;align-items:center;margin-bottom:6px;">',
        '<input type="text" id="stadBytSokInput" placeholder="🔍 Sök ny byggnad..." oninput="fyllBytSimDropdown(this.value)" class="w-full">',
        '<select id="stadBytVal" onchange="korBytSimulator()" class="w-full"></select>',
        '<div style="display:flex;gap:8px;align-items:center;justify-content:flex-end;white-space:nowrap;">',
          '<label style="font-size:0.76rem;color:#94a3b8;">In: <input type="number" id="stadBytAntal" value="1" min="1" max="50" oninput="korBytSimulator()" style="width:46px;"></label>',
          '<label style="font-size:0.76rem;color:#94a3b8;">Ledigt: <input type="number" id="stadBytLedigt" value="0" min="0" max="500" oninput="this.dataset.anvandarAndrad=\'1\';korBytSimulator()" style="width:52px;"></label>',
        '</div>',
      '</div>',
      '<div style="display:grid;grid-template-columns:minmax(150px,1fr) minmax(200px,2fr) minmax(210px,1.2fr);gap:6px;align-items:center;margin-bottom:8px;">',
        '<input type="text" id="stadBytUtSokInput" placeholder="🔍 Sök mina byggnader..." oninput="fyllBytSimUtDropdown(this.value)" class="w-full">',
        '<select id="stadBytUtVal" onchange="uppdateraBytUtMaxAntal()" class="w-full"></select>',
        '<div style="display:flex;gap:8px;align-items:center;justify-content:flex-end;white-space:nowrap;">',
          '<label style="font-size:0.76rem;color:#94a3b8;">Ut antal: <input type="number" id="stadBytUtAntal" value="1" min="1" max="50" oninput="korBytSimulator()" style="width:46px;"></label>',
        '</div>',
      '</div>',
      '<div class="stad-hint">💡 <i>Välj den nya byggnaden du vunnit (rad 1) och vilken befintlig byggnad du funderar på att riva (rad 2) för att se nettovinsten per ruta.</i></div>',
      '<div id="stadBytResultat"></div>',
    '</div>',
    '<div id="stadVerktygPanel" class="stad-box" style="display:none;">',
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">',
        '<input type="text" id="stadSokByggnadInput" placeholder="🔍 Sök mina byggnader..." oninput="fyllStadByggnadDropdown(this.value)" style="flex:1;min-width:160px;">',
        '<select id="stadByggnadVal" style="flex:2;min-width:180px;"></select>',
        '<input type="number" id="stadAntalInput" value="1" min="1" max="200" style="width:65px;">',
        '<button type="button" class="btn-mini" onclick="laggTillStadByggnad()">➕ Spara</button>',
      '</div>',
      '<div class="stad-flex-rad">',
        '<button type="button" class="btn-mini" onclick="vaxlaJsonImport()">📂 Importera / 🔄 Uppdatera JSON</button>',
        '<button type="button" class="btn-mini" onclick="vaxlaSnabbByggare()">⚡ Snabbbyggare</button>',
        '<button type="button" class="btn-mini" onclick="oppnaStadByggnadForm()">➕ Ny byggnad</button>',
        '</div><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px;padding-top:6px;border-top:1px solid #334155;"><span style="font-size:0.74rem;color:#94a3b8;">Startmallar (ersätter staden):</span><button type="button" class="btn-mini" onclick="laddaStadStartMall(\'endgame\')">⚔️ Slagfält &amp; Strid</button>',
        '<button type="button" class="btn-mini" onclick="laddaStadStartMall(\'allround\')">⚖️ Mall: Allround</button>',
        '<button type="button" class="btn-mini" onclick="laddaStadStartMall(\'utveckling\')">🌱 Mall: Utveckling</button>',
    '<button type="button" id="rensaStadBtn" class="btn-mini" style="border-color:#ef4444;color:#fca5a5;" onclick="rensaHelaMinStad()">🗑️ Rensa hela staden</button>',
      '</div>',
    '</div>',
    '<div id="stadJsonImportBox" class="stad-box stad-box-cyan" style="display:none;"><div style="background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.35);border-radius:6px;padding:6px 8px;margin-bottom:8px;font-size:0.76rem;color:#cbd5e1;"><b>💡 Så hämtar du JSON-filen i FoE Helper (PC):</b> 1) Öppna spelet &amp; klicka på <i>Byggmenyn</i> en sekund → 2) Öppna <i>Stadsöversikt (City Map)</i> i FoE Helper → 3) Klicka på <i>Export / Download JSON</i> → 4) Välj filen nedan.</div>',
      '<div class="stad-box-header">',
        '<strong style="color:#38bdf8;">📂 Importera / 🔄 Uppdatera stad från FoE Helper (.json)</strong>',
        '<button type="button" class="btn-mini" onclick="document.getElementById(\'stadJsonImportBox\').style.display=\'none\'">✖</button>',
      '</div>',
      '<p style="color:#cbd5e1;margin:0 0 8px 0;">Exportera din stad som JSON i FoE Helper och välj filen nedan. Har du redan en stad visas en Smart Diff över alla ändringar innan staden uppdateras.</p>',
      '<input type="file" accept=".json,application/json" onchange="hanteraFoeHelperJson(this)" style="font-size:0.8rem;color:#cbd5e1;">',
      '<div id="stadJsonResultat"></div>',
    '</div>',
    '<div id="stadSnabbByggBox" class="stad-box stad-box-purple" style="display:none;">',
      '<div class="stad-box-header">',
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
    '<div id="stadNyByggnadBox" class="stad-box stad-box-teal" style="display:none;">',
      '<div class="stad-box-header">',
        '<strong id="sbFormRubrik" style="color:var(--accent-primary);">➕ Föreslå ny byggnad</strong>',
        '<button type="button" class="btn-mini" onclick="document.getElementById(\'stadNyByggnadBox\').style.display=\'none\'">✖</button>',
      '</div>',
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px;">',
        '<div style="grid-column:span 2;"><label>Grundnamn</label><input type="text" id="sbNamn" list="sbGrundNamnLista" oninput="forifyllFranGrundNamn()" onchange="forifyllFranGrundNamn()" placeholder="T.ex. Neo Koloss" class="w-full"><datalist id="sbGrundNamnLista"></datalist></div>',
        '<div><label>Nivå / Variant</label><select id="sbNivaVal" onchange="forifyllFranGrundNamn()" class="w-full"><option value="">Standard</option><option value="Nivå 1">Nivå 1</option><option value="Nivå 2">Nivå 2</option><option value="Nivå 3">Nivå 3</option><option value="Nivå 4">Nivå 4</option><option value="Nivå 5">Nivå 5</option><option value="Nivå 6">Nivå 6</option><option value="Nivå 7">Nivå 7</option><option value="Nivå 8">Nivå 8</option><option value="Nivå 9">Nivå 9</option><option value="Nivå 10">Nivå 10</option><option value="Nivå 11">Nivå 11</option><option value="Nivå 12">Nivå 12</option><option value="Nivå 15">Nivå 15</option><option value="Silver">Silver</option><option value="Guld">Guld</option><option value="Upphöjd">Upphöjd</option></select></div>',
        '<div><label>Era</label><select id="sbEra" onchange="forifyllFranGrundNamn()" class="w-full"><option value="Rymdhubben">Rymdhubben</option><option value="MB">🏛️ MB (Mäktig byggnad)</option><option value="Stjärnupptäckt">Stjärnupptäckt</option><option value="Titan">Titan</option><option value="Jupiters måne">Jupiters måne</option><option value="Venus">Venus</option><option value="Asteroidbältet">Asteroidbältet</option><option value="Mars">Mars</option><option value="Virtuell framtid">Virtuell framtid</option><option value="Oceanisk framtid">Oceanisk framtid</option><option value="Arktisk framtid">Arktisk framtid</option><option value="Framtiden">Framtiden</option><option value="Morgondagen">Morgondagen</option><option value="Nutid">Nutid</option><option value="Postmodern">Postmodern</option><option value="Modern">Modern</option><option value="Progressiv">Progressiv</option><option value="Industriåldern">Industriåldern</option><option value="Kolonialåldern">Kolonialåldern</option><option value="Senmedeltiden">Senmedeltiden</option><option value="Högmedeltiden">Högmedeltiden</option><option value="Tidig medeltid">Tidig medeltid</option><option value="Järnåldern">Järnåldern</option></select></div>',
        '<div><label>Yta</label><input type="number" id="sbStorlek" step="0.5" value="16" oninput="forifyllFranGrundNamn()" onchange="forifyllFranGrundNamn()" class="w-full"></div>',
        '<div><label>Väg (1/0)</label><input type="number" id="sbVag" min="0" max="1" value="1" class="w-full"></div>',
      '</div>',
      '<details style="margin-top:8px;border-top:1px solid rgba(51,65,85,0.65);padding-top:6px;"><summary style="cursor:pointer;color:#94a3b8;font-size:0.78rem;user-select:none;">⚙️ Avancerat: justera förifyllda riktvärden manuellt (beräknas automatiskt från katalogsnitt)</summary>',
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:6px;margin-top:6px;">',
        '<div><label>FP</label><input type="number" id="sbFp" value="0" class="w-full"></div>',
        '<div><label>Skattis</label><input type="number" id="sbSkattis" value="0" class="w-full"></div>',
        '<div><label>⚡ QI-åtg/h</label><input type="number" id="sbQiAtgarder" value="0" class="w-full"></div>',
        '<div><label>🔴 Att Stad</label><input type="number" id="sbRAttStad" value="0" class="w-full"></div>',
        '<div><label>🔴 Att ISF</label><input type="number" id="sbRAttIsf" value="0" class="w-full"></div>',
        '<div><label>🔴 Att IE</label><input type="number" id="sbRAttIe" value="0" class="w-full"></div>',
        '<div><label>🔴 Försv Stad</label><input type="number" id="sbRForStad" value="0" class="w-full"></div>',
        '<div><label>🔴 Försv ISF</label><input type="number" id="sbRForIsf" value="0" class="w-full"></div>',
        '<div><label>🔴 Försv IE</label><input type="number" id="sbRForIe" value="0" class="w-full"></div>',
        '<div><label>🔵 Att Stad</label><input type="number" id="sbBAttStad" value="0" class="w-full"></div>',
        '<div><label>🔵 Att ISF</label><input type="number" id="sbBAttIsf" value="0" class="w-full"></div>',
        '<div><label>🔵 Att IE</label><input type="number" id="sbBAttIe" value="0" class="w-full"></div>',
        '<div><label>🔵 Försv Stad</label><input type="number" id="sbBForStad" value="0" class="w-full"></div>',
        '<div><label>🔵 Försv ISF</label><input type="number" id="sbBForIsf" value="0" class="w-full"></div>',
        '<div><label>🔵 Försv IE</label><input type="number" id="sbBForIe" value="0" class="w-full"></div>',
        '<div><label>🔴 QI Att</label><input type="number" id="sbKvRAtt" value="0" class="w-full"></div>',
        '<div><label>🔴 QI Försv</label><input type="number" id="sbKvRFor" value="0" class="w-full"></div>',
        '<div><label>🔵 QI Att</label><input type="number" id="sbKvBAtt" value="0" class="w-full"></div>',
        '<div><label>🔵 QI Försv</label><input type="number" id="sbKvBFor" value="0" class="w-full"></div>',
      '</div></details>',
      '<div style="margin-top:8px;text-align:right;">',
        '<button type="button" class="btn-mini" onclick="sparaStadEgenByggnad()">💾 Spara byggnad</button>',
      '</div>',
    '</div>'
  ].join("");
}


















