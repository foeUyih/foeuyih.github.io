<!DOCTYPE html>
<html lang="sv">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin – FoE Stridsstatistik</title>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://w3.org viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🛡️</text></svg>">
  <link rel="stylesheet" href="css/style.css?v=10">
  <script src="https://cloudflare.com"></script>
</head>
<body>
  <div class="container">
    <!-- SIDHUVUD -->
    <header class="top-header">
      <div class="header-left">
        <img src="assets/uyih.jpg" alt="Profilbild" class="avatar" onerror="this.style.display='none'">
        <div>
          <h1>🛡️ FoE Adminpanel</h1>
          <p id="adminStatus" style="margin:0; color:#94a3b8;">Kontrollerar inloggning...</p>
        </div>
      </div>
      <div class="header-actions">
        <a href="index.html" class="btn-mini" style="text-decoration:none;">← Tillbaka till portalen</a>
        <button type="button" id="logoutBtn" class="btn-mini" style="display:none; border-color:#ef4444; color:#fca5a5;" onclick="loggaUtAdmin()">🚪 Logga ut</button>
      </div>
    </header>

    <!-- INLOGGNINGSRUTA -->
    <div id="loginPanel" class="panel sektion-avstand" style="max-width:420px; margin:40px auto;">
      <h2 class="info-rubrik" style="margin-top:0;">🔐 Logga in som administratör</h2>
      <p style="font-size:0.84rem; color:#94a3b8; margin-bottom:14px;">
        Logga in med ditt adminkonto från Supabase för att hantera säsonger, byggnader och chatt.
      </p>
      <form onsubmit="loggaInAdmin(event)" style="display:flex; flex-direction:column; gap:12px;">
        <div>
          <label for="adminEmail">E-postadress:</label>
          <input type="email" id="adminEmail" required placeholder="namn@exempel.se" style="width:100%;">
        </div>
        <div>
          <label for="adminPass">Lösenord:</label>
          <input type="password" id="adminPass" required placeholder="••••••••" style="width:100%;">
        </div>
        <button type="submit" id="loginBtn" style="margin-top:6px;">Logga in</button>
      </form>
      <p id="loginFel" style="color:#ef4444; font-size:0.84rem; margin-top:10px; display:none;"></p>
    </div>

    <!-- HUVUDINNEHÅLL -->
    <div id="adminContent" style="display:none;">
      <div class="tabs sektion-avstand">
        <button class="tab-btn active" onclick="bytAdminFlik('sasonger', this)">🏆 Säsonger</button>
        <button class="tab-btn" onclick="bytAdminFlik('byggnader', this)">🏰 Byggnader</button>
        <button class="tab-btn" onclick="bytAdminFlik('chatt', this)">💬 Chattmoderering</button>
        <button class="tab-btn" onclick="bytAdminFlik('import', this)">📥 CSV-import</button>
      </div>

      <!-- FLIK 1: SÄSONGER -->
      <div id="adm-sasonger" class="panel flik-innehall">
        <h2 class="info-rubrik" style="margin-top:0;">🏆 Skapa ny säsong</h2>
        <form onsubmit="sparaSasong(event)" class="row" style="align-items:flex-end;">
          <div>
            <label for="nySasongVarld">Värld:</label>
            <select id="nySasongVarld">
              <option value="se5" selected>SE5 – East-Nagach</option>
              <option value="se1">SE1 – Arvahall</option>
              <option value="se2">SE2 – Brisgard</option>
              <option value="se3">SE3 – Cirgard</option>
              <option value="se4">SE4 – Dinegu</option>
            </select>
          </div>
          <div>
            <label for="nySasongId">Säsongs-ID:</label>
            <input type="text" id="nySasongId" required placeholder="T.ex. S_03">
          </div>
          <div>
            <label for="nySasongNamn">Visningsnamn:</label>
            <input type="text" id="nySasongNamn" required placeholder="T.ex. ISF Säsong 3 (Dec)">
          </div>
          <div>
            <label for="nySasongStart">Startdatum:</label>
            <input type="date" id="nySasongStart" required>
          </div>
          <div>
            <button type="submit">➕ Spara säsong</button>
          </div>
        </form>
        <div id="sasongListaAdmin" style="margin-top:18px; font-size:0.86rem; color:#cbd5e1;">Laddar säsonger...</div>
      </div>

      <!-- FLIK 2: BYGGNADER -->
      <div id="adm-byggnader" class="panel flik-innehall" style="display:none;">
        <h2 class="info-rubrik" style="margin-top:0;">🏰 Lägg till / uppdatera global byggnad</h2>
        <form onsubmit="sparaByggnad(event)">
          <div class="row">
            <div>
              <label for="bygNamn">Byggnadsnamn & Nivå:</label>
              <input type="text" id="bygNamn" required placeholder="T.ex. CdM nivå 103">
            </div>
            <div>
              <label for="bygEra">Era:</label>
              <input type="text" id="bygEra" placeholder="T.ex. Rymdålder Titan">
            </div>
            <div>
              <label for="bygStorlek">Yta (rutor):</label>
              <input type="number" id="bygStorlek" step="0.5" required value="25" oninput="raknaByggnadPreview()">
            </div>
            <div>
              <label for="bygVag">Kräver väg:</label>
              <select id="bygVag" onchange="raknaByggnadPreview()">
                <option value="1" selected>Ja (1)</option>
                <option value="0">Nej / Väglös (0)</option>
              </select>
            </div>
            <div>
              <label for="bygFp">FP / dygn:</label>
              <input type="number" id="bygFp" value="0">
            </div>
          </div>

          <div class="row" style="margin-top:10px;">
            <div><label>🔴 Att Stad %</label><input type="number" id="rAttStad" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔴 Att ISF %</label><input type="number" id="rAttIsf" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔴 Att IE %</label><input type="number" id="rAttIe" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔴 Försv Stad %</label><input type="number" id="rForStad" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔴 Försv ISF %</label><input type="number" id="rForIsf" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔴 Försv IE %</label><input type="number" id="rForIe" value="0" oninput="raknaByggnadPreview()"></div>
          </div>

          <div class="row" style="margin-top:10px;">
            <div><label>🔵 Att Stad %</label><input type="number" id="bAttStad" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔵 Att ISF %</label><input type="number" id="bAttIsf" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔵 Att IE %</label><input type="number" id="bAttIe" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔵 Försv Stad %</label><input type="number" id="bForStad" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔵 Försv ISF %</label><input type="number" id="bForIsf" value="0" oninput="raknaByggnadPreview()"></div>
            <div><label>🔵 Försv IE %</label><input type="number" id="bForIe" value="0" oninput="raknaByggnadPreview()"></div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:14px; flex-wrap:wrap; gap:10px;">
            <span id="bygPreview" style="font-size:0.86rem; color:#2dd4bf; font-weight:600;">Eff/ruta: 0,0 • Ren ISF E/R: 0,0</span>
            <button type="submit">💾 Spara byggnad i databasen</button>
          </div>
        </form>
        <div id="byggnadListaAdmin" style="margin-top:18px; font-size:0.85rem; color:#cbd5e1;"></div>
      </div>

      <!-- FLIK 3: CHATTMODERERING -->
      <div id="adm-chatt" class="panel flik-innehall" style="display:none;">
        <div class="imp-header">
          <h2 class="info-rubrik" style="margin:0;">💬 Moderera lagchatt</h2>
          <button type="button" class="btn-mini" onclick="laddaAdminChatt()">🔄 Uppdatera</button>
        </div>
        <div id="chattListaAdmin" style="margin-top:12px;">Laddar meddelanden...</div>
      </div>

      <!-- FLIK 4: CSV-IMPORT -->
      <div id="adm-import" class="panel flik-innehall" style="display:none;">
        <h2 class="info-rubrik" style="margin-top:0;">📥 Snabbimport från CSV (Google Sheets)</h2>
        <p style="font-size:0.84rem; color:#94a3b8;">
          Klistra in rader med formatet: <code>varld_id;sasong_id;datum;spelare_id;imp_id;points;strider</code> (semikolon- eller kommaseparerat).
        </p>
        <textarea id="csvInput" rows="8" style="width:100%; background:var(--bg-input); color:var(--text-main); border:1px solid var(--border-subtle); border-radius:6px; padding:10px; font-family:monospace; font-size:0.82rem;" placeholder="se5;S_02;2026-12-02;SP_001;IMP_01;45000000;320"></textarea>
        <div style="margin-top:10px; display:flex; justify-content:space-between; align-items:center;">
          <span id="importStatus" style="font-size:0.84rem; color:#94a3b8;"></span>
          <button type="button" onclick="importeraCsvData()">🚀 Importera rader till Supabase</button>
        </div>
      </div>
    </div>
  </div>

  <script src="js/config.js?v=6"></script>
  <script src="js/admin.js?v=6"></script>
</body>
</html>
