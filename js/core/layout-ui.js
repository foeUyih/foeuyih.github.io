/**
 * ============================================================================
 * MODUL: js/core/layout-ui.js
 * ANSVAR: Renderar de dolda toppanelerna (Hjälp, Feedback, Om & Kontopanelen)
 *         dynamiskt i #toppPanelerAnkare så att index.html hålls slimmad.
 * BEROENDEN: Anropas synkront vid sidstart före auth.js och navigation.js.
 * ANVÄNDS AV: index.html.
 * ============================================================================
 */

function initToppPanelerHtml() {
  const ankare = document.getElementById("toppPanelerAnkare");
  if (!ankare || ankare.dataset.laddad === "1") return;
  ankare.innerHTML = `
    <div id="panelHjalp" class="panel sektion-avstand" style="display:none; border-color:var(--accent-primary);">
      <div class="imp-header"><h2 class="info-rubrik" style="margin:0; color:var(--accent-primary);">📖 Guide &amp; Spelhandbok</h2><button type="button" class="btn-mini" onclick="vaxlaToppPanel('panelHjalp')">✖ Stäng</button></div>
      <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid var(--border-subtle);">
  <button type="button" class="btn-mini guide-filter active" onclick="visaGuideSida('hjalp', this, document.getElementById('panelHjalpInnehall'))">💻 Så funkar portalen</button>
  <button type="button" class="btn-mini guide-filter" onclick="visaGuideSida('imperium', this, document.getElementById('panelHjalpInnehall'))">🏰 Imperium</button>
  <button type="button" class="btn-mini guide-filter" onclick="visaGuideSida('isf', this, document.getElementById('panelHjalpInnehall'))">🛡️ ISF</button>
  <button type="button" class="btn-mini guide-filter" onclick="visaGuideSida('ie', this, document.getElementById('panelHjalpInnehall'))">🗿 IE</button>
  <button type="button" class="btn-mini guide-filter" onclick="visaGuideSida('kvantum', this, document.getElementById('panelHjalpInnehall'))">🌀 Kvantum</button>
  <button type="button" class="btn-mini guide-filter" onclick="visaGuideSida('bosattningar', this, document.getElementById('panelHjalpInnehall'))">⛵ Bosättningar</button>
  <button type="button" class="btn-mini guide-filter" onclick="visaGuideSida('pvp', this, document.getElementById('panelHjalpInnehall'))">🏟️ PvP-arena</button>
  <button type="button" class="btn-mini guide-filter" onclick="visaGuideSida('event', this, document.getElementById('panelHjalpInnehall'))">🎉 Event</button>
</div>
<div id="panelHjalpInnehall">Laddar...</div>
    </div>

        <div id="panelFeedback" class="panel sektion-avstand" style="display:none; border-color:#38bdf8;">
      <div class="imp-header"><h2 class="info-rubrik" style="margin:0; color:#38bdf8;">💡 Skicka buggrapport eller förbättringsförslag</h2><button type="button" class="btn-mini" onclick="document.getElementById('panelFeedback').style.display='none'">✖ Stäng</button></div>
      <p style="font-size:0.8rem;color:#cbd5e1;margin:6px 0 8px 0;">Hittat ett fel på mobilen eller har du en idé som gör portalen enklare? Skriv en rad här så hamnar den direkt i utvecklingsloggen!</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
        <select id="fbTypVal" style="padding:4px 8px;"><option value="🐛 Bugg">🐛 Bugg / Något är trasigt</option><option value="✨ Förbättring">✨ Förbättra / Gör enklare</option><option value="📱 Mobil">📱 Mobilproblem</option><option value="🔢 Räknefel">🔢 Räknefel / Fel siffra</option><option value="💡 Ny idé">💡 Ny idé / Önskemål</option><option value="❓ Fråga">❓ Fråga / Förstår inte</option></select>
        <select id="fbFlikVal" style="padding:4px 8px;"><option value="Min stad">🏙️ Min stad</option><option value="Byggnader">🏰 Byggnader</option><option value="Kurvor">📈 Kurvor</option><option value="Imperier & Kvantum">🏆 Imperier &amp; Kvantum</option><option value="Spelare & Höjdpunkter">⚔️ Spelare &amp; Höjdpunkter</option><option value="Allmänt / Mobil">📱 Allmänt / Mobil</option></select>
        <input type="text" id="fbNamnInput" placeholder="Ditt namn (valfritt)" maxlength="30" style="width:150px;">
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <input type="text" id="fbTextInput" placeholder="Beskriv kort vad som hände eller vad du önskar..." maxlength="600" style="flex:1;min-width:220px;">
        <button type="button" id="fbSkickaBtn" class="btn-mini" onclick="skickaPortalFeedback()">📨 Skicka</button>
      </div>
      <div id="fbStatusMsg" style="font-size:0.78rem;margin-top:6px;"></div><div id="fbPublikLista" style="margin-top:10px;padding-top:8px;border-top:1px solid #334155;font-size:0.79rem;"></div>
    </div>
    <div id="panelOm" class="panel sektion-avstand" style="display:none; border-color:var(--accent-secondary);">
      <div class="imp-header"><h2 class="info-rubrik" style="margin:0; color:var(--accent-secondary);">ℹ️ Om FoE Stridsstatistik &amp; Stadsanalys SE</h2><button type="button" class="btn-mini" onclick="vaxlaToppPanel('panelOm')">✖ Stäng</button></div>
      <div id="panelOmInnehall" style="margin-top:10px;">Laddar...</div>
    </div>

    <div id="panelAuth" class="panel sektion-avstand" style="display:none; border-color:var(--accent-primary);">
      <div class="imp-header">
        <h2 class="info-rubrik" style="margin:0; color:var(--accent-primary);">👤 Spelarkonto &amp; Profil</h2>
        <button type="button" class="btn-mini" onclick="vaxlaAuthPanel()">✖ Stäng</button>
      </div>

      <div id="authUtloggadGrid" style="display:flex;flex-direction:column;gap:10px;margin-top:8px;">
        <div id="authNyBesokareBox" style="padding:12px;background:rgba(45,212,191,0.08);border:1px solid rgba(45,212,191,0.35);border-radius:8px;display:flex;flex-direction:column;gap:8px;">
          <div style="font-weight:700;color:#2dd4bf;font-size:0.9rem;">🕵️ Ny här? Kom igång direkt utan e-post</div>
          <div style="font-size:0.8rem;color:#cbd5e1;">Välj ett spelarnamn så skapas ditt anonyma konto direkt på 1 sekund.</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <input type="text" id="authNyttNamnInput" placeholder="Ditt spelarnamn..." maxlength="30" style="flex:1;min-width:170px;">
            <button type="button" class="btn-mini" style="border-color:#2dd4bf;color:#2dd4bf;font-weight:700;" onclick="hanteraSkapaAnonymtKonto()">🚀 Starta anonymt</button>
          </div>
        </div>
        <div id="authVisaLoggaInLank" style="font-size:0.78rem;">
          <button type="button" class="btn-mini" style="color:#94a3b8;" onclick="document.getElementById('authAterkommandeBox').style.display='flex';this.parentElement.style.display='none';">🔑 Redan konto (flyttkod eller e-post + lösenord)? Logga in här ▾</button>
        </div>

        <div id="authAterkommandeBox" style="display:none;flex-direction:column;gap:10px;padding:12px;background:rgba(15,23,42,0.75);border:1px solid #334155;border-radius:8px;">
          <div style="font-weight:700;color:#e2e8f0;font-size:0.9rem;">🔑 Logga in på ditt konto</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <input type="text" id="authFlyttkodInput" placeholder="Anonym flyttkod (FOE-XXXX-XX)" maxlength="14" style="flex:1;min-width:170px;text-transform:uppercase;">
            <button type="button" class="btn-mini" onclick="hanteraAterstallFlyttkod()">📲 Hämta anonymt konto</button>
          </div>
          <form id="authUtloggad" onsubmit="event.preventDefault(); hanteraLosenordsInloggning();" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding-top:8px;border-top:1px solid rgba(51,65,85,0.6);">
            <input type="email" id="authEpostInput" autocomplete="username" placeholder="E-postadress" style="flex:1;min-width:160px;">
            <input type="password" id="authLosenInput" autocomplete="current-password" placeholder="Lösenord" style="width:140px;">
            <button type="submit" class="btn-mini">🔑 Logga in</button>
          </form>
        </div>
      </div>

      <div id="authInloggad" style="margin-top:10px; display:none;">
        <div class="row" style="display:flex; gap:10px; flex-wrap:wrap;">
          <div style="flex:1.2; min-width:160px;">
            <label for="profilNamnInput">Spelarnamn (visningsnamn):</label>
            <input type="text" id="profilNamnInput" maxlength="30" style="width:100%;">
          </div>
          <div style="flex:1; min-width:130px;">
            <label for="profilVarldVal">Standardvärld:</label>
            <select id="profilVarldVal" style="width:100%;">
              <option value="se1">SE1</option>
              <option value="se2">SE2</option>
              <option value="se3">SE3</option>
              <option value="se4">SE4</option>
              <option value="se5">SE5</option>
            </select>
          </div>
          <div style="flex:1.2; min-width:160px;">
            <label for="profilEraInput">Tidsålder (era):</label>
            <select id="profilEraInput" style="width:100%;">
              <option value="Rymdhubben" selected>Rymdhubben</option>
              <option value="Titan">Rymdålder Titan</option>
              <option value="Jupiters måne">Rymdålder Jupiters måne</option>
              <option value="Venus">Rymdålder Venus</option>
              <option value="Asteroidbältet">Rymdålder Asteroidbältet</option>
              <option value="Mars">Rymdålder Mars</option>
              <option value="Virtuell framtid">Virtuell framtid</option>
              <option value="Oceanisk framtid">Oceanisk framtid</option>
              <option value="Arktisk framtid">Arktisk framtid</option>
              <option value="Framtiden">Framtiden</option>
              <option value="Morgondagen">Morgondagen</option>
              <option value="Nutid">Nutid</option>
              <option value="Postmodern tid">Postmodern tid</option>
              <option value="Modern tid">Modern tid</option>
              <option value="Progressiva eran">Progressiva eran</option>
              <option value="Industriåldern">Industriåldern</option>
              <option value="Kolonialåldern">Kolonialåldern</option>
              <option value="Senmedeltiden">Senmedeltiden</option>
              <option value="Högmedeltiden">Högmedeltiden</option>
              <option value="Tidig medeltid">Tidig medeltid</option>
              <option value="Järnåldern">Järnåldern</option>
            </select>
          </div>
        </div>
<div style="margin-top:10px;padding:10px;background:rgba(56,189,248,0.06);border:1px solid rgba(56,189,248,0.28);border-radius:8px;display:flex;flex-direction:column;gap:8px;">
          <!-- Visitkort & Globalt Skyltfönster (imperium, ikon i topplistor, Kronjuvel & publik synlighet) -->
          <div style="font-weight:700;color:#38bdf8;font-size:0.84rem;">🪪 Mitt Visitkort &amp; Globalt Skyltfönster</div>
          <div class="row" style="display:flex;gap:8px;flex-wrap:wrap;">
            <div style="flex:1;min-width:150px;">
              <label for="profilImpVal">Mitt imperium:</label>
              <input type="text" id="profilImpInput" list="profilImpDatalist" placeholder="Skriv för att söka imperium..." autocomplete="off" style="width:100%;"><datalist id="profilImpDatalist"></datalist>
            </div>
            <div style="flex:1;min-width:140px;">
              <label for="profilSkyltVal">Ikon i topplistor:</label>
              <select id="profilSkyltVal" style="width:100%;">
                <option value="">— Ingen ikon —</option>
                <option value="⚔️">⚔️ Krigare</option>
                <option value="🏛️">🏛️ Stadsarkitekt</option>
                <option value="⚡">⚡ Kvantum-motor</option>
                <option value="🔥">🔥 Eldsjäl</option>
                <option value="💎">💎 Samlare</option>
              </select>
            </div>
            <div style="flex:1.4;min-width:180px;">
              <label for="profilKronjuvelInput">💎 Min Kronjuvel (favoritbyggnad):</label>
              <input type="text" id="profilKronjuvelInput" placeholder="T.ex. Neo Koloss nivå 10!" maxlength="60" style="width:100%;">
            </div>
          </div>
          <label style="display:flex;align-items:center;gap:6px;font-size:0.8rem;color:#cbd5e1;cursor:pointer;">
            <input type="checkbox" id="profilPublikCheck">
            <span>Visa mitt Visitkort publikt och visa min ikon i topplistorna</span>
          </label>
        </div>
        <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn-mini" onclick="sparaAnvandarProfil()">💾 Spara profil</button>
          <button type="button" class="btn-mini" onclick="loggaUtAnvandare()">🚪 Logga ut</button>
        </div>

        <div id="authAnonymInfoBox" style="margin-top:12px;padding:10px;background:rgba(15,23,42,0.75);border:1px solid #334155;border-radius:8px;font-size:0.8rem;display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span>🔑 <b>Din hemliga flyttkod (för mobil/dator):</b> <code id="profilFlyttkodText" style="color:#38bdf8;font-weight:700;">—</code></span>
            <button type="button" class="btn-mini" onclick="navigator.clipboard.writeText(document.getElementById('profilFlyttkodText').textContent);this.textContent='✅ Kopierad!';">📋 Kopiera kod</button>
          </div>
          <div id="profilVerifieraBox" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding-top:8px;border-top:1px solid rgba(51,65,85,0.6);">
            <input type="email" id="profilKopplaEpostInput" placeholder="Valfri e-post (ger ✅ Verifierad)" style="flex:1;min-width:165px;">
            <form onsubmit="event.preventDefault();if(typeof kopplaEpostTillKonto==='function')kopplaEpostTillKonto();" style="display:inline-flex;gap:6px;align-items:center;margin:0;"><input type="password" id="profilKopplaLosenInput" autocomplete="new-password" placeholder="Välj lösenord (minst 6 tecken)" style="width:175px;"></form>
            <button type="button" class="btn-mini" style="border-color:#34d399;color:#34d399;" onclick="hanteraSakraMedLosenord()">🔒 Säkra konto</button>
          </div>
        </div>
      </div>

      <div id="authStatusMsg" style="margin-top:8px; font-size:0.85rem; color:#94a3b8;"></div>
    </div>
`;
  ankare.dataset.laddad = "1";
}

initToppPanelerHtml();

function initDoldaVyerHtml() {
  const ankare = document.getElementById("doldaVyerAnkare");
  if (!ankare || ankare.dataset.laddad === "1") return;
  ankare.innerHTML = `
    <div id="kurvorVy" class="panel flik-innehall" style="display:none;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px;padding:7px 10px;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.35);border-radius:8px;">
          <span style="font-size:0.78rem;color:#7dd3fc;font-weight:700;">💡 Snabbfrågor:</span>
          <button type="button" class="btn-mini" onclick="snabbKurvFraga('rivaler')">🎯 Hur ligger mitt lag till mot rivalerna?</button>
          <button type="button" class="btn-mini" onclick="snabbKurvFraga('sasonger')">📊 Vilket lag är starkast över säsonger?</button>
          <button type="button" class="btn-mini" onclick="snabbKurvFraga('serverpuls')">💓 Är servern piggare eller lugnare än vanligt?</button>
        </div>
      <div class="imp-header" style="margin-bottom:12px; flex-wrap:wrap; gap:8px;">
        <h2 id="kurvRubrik" class="info-rubrik" style="margin:0;">📈 Stridskurvor – Imperier</h2>
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <div style="display:inline-flex; gap:4px; background:rgba(15,23,42,0.7); padding:3px; border-radius:8px; border:1px solid var(--border-subtle);">
            <button type="button" class="btn-mini chart-urval active" onclick="bytKurvUrval('topp', this)">📋 Topp-lista</button>
            <button type="button" class="btn-mini chart-urval" onclick="bytKurvUrval('rivaler', this)">🎯 Mina rivaler (±3)</button>
          </div>
          <div style="display:inline-flex; gap:4px; background:rgba(15,23,42,0.7); padding:3px; border-radius:8px; border:1px solid var(--border-subtle);">
            <button type="button" class="btn-mini chart-skala active" onclick="bytKurvSkala('dag', this)">📅 Dag för dag</button>
            <button type="button" class="btn-mini chart-skala" onclick="bytKurvSkala('ack', this)">📈 Ackumulerat</button>
            <button type="button" class="btn-mini chart-skala" onclick="bytKurvSkala('sasong', this)">📊 Långtidstrend (Säsonger)</button>
          </div>
        </div>
      </div>
      <div style="margin-bottom:8px;"><button type="button" class="btn-mini" onclick="vaxlaRapportForklaring('kurvorKontextHjalp', document.getElementById('chartInfoBar'))">❓ Hur läser jag kurvorna?</button></div><div id="kurvorKontextHjalp" style="display:none;background:rgba(56,189,248,0.08);border:1px solid #38bdf8;border-radius:8px;padding:10px 12px;margin-bottom:10px;font-size:0.82rem;color:#e2e8f0;line-height:1.45;"></div><div id="chartInfoBar" style="margin-bottom:8px;"></div>
      <div id="chartContainer" class="chart-container"></div>
    </div>
    <div id="serverpulsVy" class="panel flik-innehall" style="display:none;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px;padding:7px 10px;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.35);border-radius:8px;">
          <span style="font-size:0.78rem;color:#7dd3fc;font-weight:700;">💡 Snabbfrågor:</span>
          <button type="button" class="btn-mini" onclick="snabbKurvFraga('rivaler')">🎯 Hur ligger mitt lag till mot rivalerna?</button>
          <button type="button" class="btn-mini" onclick="snabbKurvFraga('sasonger')">📊 Vilket lag är starkast över säsonger?</button>
          <button type="button" class="btn-mini active" onclick="snabbKurvFraga('serverpuls')">💓 Är servern piggare eller lugnare än vanligt?</button>
        </div>
      <div class="imp-header" style="margin-bottom:12px;">
        <h2 class="info-rubrik" style="margin:0;">💓 Serverpuls – Total aktivitet över tid</h2>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn-mini puls-mode active" onclick="bytPulsKurva('total_strider', this)">⚔️ Totalstrider / dag</button>
            <button type="button" class="btn-mini puls-mode" onclick="bytPulsKurva('nya_spelare', this)">🌱 Nya spelare / dag</button>
          <button type="button" class="btn-mini puls-mode" onclick="bytPulsKurva('aktiva_spelare', this)">👥 Aktiva krigare / dag</button>
          <button type="button" class="btn-mini puls-mode" onclick="bytPulsKurva('snitt_krigare', this)">🎯 Snitt &amp; Median</button>
          <button type="button" class="btn-mini puls-mode" onclick="bytPulsKurva('varldskamp', this)">🌍 Jämför servrar</button>
          <button type="button" class="btn-mini puls-mode" onclick="bytPulsKurva('kvantum_dag', this)">🌀 Kvantum / dag</button>
            <button type="button" class="btn-mini puls-mode" onclick="bytPulsKurva('period_tabeller', this)">📅 ISF-omgångar &amp; Månader</button>
        </div>
      </div>
      <div style="margin-bottom:8px;"><button type="button" class="btn-mini" onclick="vaxlaRapportForklaring('pulsKontextHjalp', document.getElementById('pulsLegend'))">❓ Vad visar Serverpuls?</button></div><div id="pulsKontextHjalp" style="display:none;background:rgba(56,189,248,0.08);border:1px solid #38bdf8;border-radius:8px;padding:10px 12px;margin-bottom:10px;font-size:0.82rem;color:#e2e8f0;line-height:1.45;"></div><div id="pulsLegend"></div>
      <div id="pulsContainer"></div>
    </div>

    <div id="byggnaderVy" style="display:none;">
      <div class="panel" style="padding:12px 16px;">
        <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center; justify-content:space-between;">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn-mini byg-tab-btn active" onclick="bytByggnadUnderflik('lista', this)">📋 Topplista</button>
            <button type="button" class="btn-mini byg-tab-btn" onclick="bytByggnadUnderflik('duell', this)">⚔️ Byggnadsduell</button>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
            <span id="bygTypGrupp" style="display:inline-flex; gap:4px; flex-wrap:wrap;">
              <button type="button" class="btn-mini byg-typ-btn active" onclick="bytByggnadTypFilter('alla', this)">Alla</button>
              <button type="button" class="btn-mini byg-typ-btn" onclick="bytByggnadTypFilter('mb', this)">🏛️ MB</button>
              <button type="button" class="btn-mini byg-typ-btn" onclick="bytByggnadTypFilter('bosattning', this)">⛵ Bosättningar</button>
              <button type="button" class="btn-mini byg-typ-btn" onclick="bytByggnadTypFilter('event', this)">🏰 Event</button> <button type="button" class="btn-mini byg-typ-btn" onclick="bytByggnadTypFilter('kvantum', this)">🌀 Kvantum (Neo)</button>
            </span>
            <input type="text" id="bygSokInput" placeholder="🔍 Sök byggnad..." oninput="ritaByggnadTabell()" style="padding:4px 8px; font-size:0.82rem; width:160px;">
          </div>
        </div>
      </div>
      <div id="bygUnderLista" class="panel"><div id="byggnaderListaPublik">Laddar byggnader...</div></div>
      <div id="bygUnderDuell" class="panel" style="display:none;">
        <div class="row" style="margin-bottom:14px;">
          <div><label for="byggDuellVal1">Byggnad 1:</label><select id="byggDuellVal1" onchange="ritaFristaendeByggDuell()"></select></div>
          <div><label for="byggDuellVal2">Byggnad 2:</label><select id="byggDuellVal2" onchange="ritaFristaendeByggDuell()"></select></div>
        </div>
        <div id="byggDuellResultat"></div>
      </div>
    </div>

    <div id="minStadVy" style="display:none;">
      <div class="panel">
        <div class="imp-header" style="margin-bottom:10px;">
          <h2 class="info-rubrik" style="margin:0; color:var(--accent-primary);">🏙️ Min stad</h2>
        </div>

        <div id="minStadUtloggad" style="padding:14px; background:rgba(15,23,42,0.75); border:1px solid #334155; border-radius:8px; text-align:center;">
          <p style="margin:0 0 10px 0; color:#cbd5e1;">🔒 Logga in eller skapa ett gratiskonto för att spara din stad, importera från FoE Helper och se vilka byggnader som bör bytas ut först.</p>
          <button type="button" class="btn-mini" onclick="vaxlaAuthPanel()">👤 Logga in / Skapa konto</button>
        </div>

        <div id="minStadInloggad" style="display:none;">
          <div id="stadLista" style="margin-top:8px;"></div>
        </div>
      </div>
    </div>


    <div class="panel">
      <div class="imp-header" style="margin-bottom:10px;">
        <h2 class="info-rubrik" style="margin:0;">💬 Lagchatt</h2>
        <button type="button" class="btn-mini" onclick="laddaMeddelanden()">🔄 Uppdatera</button>
      </div>
      <div id="chatLista" class="chat-box">Laddar meddelanden...</div>
      <div class="chat-form">
        <input type="text" id="chatNamn" placeholder="Ditt namn..." maxlength="30">
        <input type="text" id="chatText" placeholder="Skriv ett meddelande till laget..." maxlength="300" onkeydown="if(event.key==='Enter') skickaMeddelande()">
        <button type="button" id="chatBtn" onclick="skickaMeddelande()">📨 Skicka</button>
      </div>
    </div>
  </div>

`;
  ankare.dataset.laddad = "1";
}

initDoldaVyerHtml();
