# ⚔️ FoE Stridsstatistik & Stadsanalys SE (v3.7.0)

Svensk statistik-, Kvantum- och stadsoptimeringsportal för **Forge of Empires (SE1–SE5)**. Byggd i ren **HTML5**, **CSS3** och **Vanilla JavaScript (ES6+)** med **Supabase** (PostgreSQL + REST API + Row Level Security) som backend – **100 % reklamfri och 0 kr/mån i driftkostnad**.

* 🌐 **Live-portal:** [https://github.io](https://github.io)
* 🛡️ **Adminpanel:** [https://github.io](https://github.io)
* 📜 **Utvecklingshistorik:** `pages/historik.html`
* 📝 **Publik test- & förbättringslogg:** `ANTECKNINGAR.md`

---

## 🚀 Funktioner i v3.7.0

### 1. Stridsstatistik, Kvantum & Trendanalys (ISF & QI)
* **Samtliga 5 svenska världar (SE1–SE5) + 🌍 Världskampen:** Jämför imperier och spelare både per server och sammanslaget över hela Sverige, med automatisk säsongsspärr för kommande/tomma säsonger.
* **Chattvänliga rapporter med 1-klickskopiering:**
  * **🏆 Imperier & Lag-snitt:** Daglig och total stridsstatistik, snitt per aktiv krigare samt **🎯 Jämbördiga rivaler (±3)** med valfri delkopiering (`Kopiera allt` | `Topplista` | `Rivaler`).
  * **🌀 Kvantum (QI Topplista & QI per spelare):** Hela Sveriges QI-rankning, omvandling (`10 QI = 1 strid`), ±3 rivaler och Topp 5-chattkvitto.
  * **⚔️ Spelare, Stridsindex, Höjdpunkter, Duellen & Formkurvan:** Viktat stridsindex relativt stadspoäng, rullande 3-dagars formkurva samt periodens höjdpunkter.
* **📈 Interaktiva Kurvor & 💓 Serverpuls (`chart-engine.js`, `charts.js`, `trends-charts.js`):**
  * Underflikar för **🏆 Imperier**, **🌀 Kvantum**, **⚔️ Spelare** och **💓 Serverpuls** (glidande 14-dagarssnitt, nya aktiva krigare ur `import_logg`, månadsöversikt och serverjämförelse).

### 2. Komplett Stadsanalys & Min stad (FoE Helper JSON)
* **📂 FoE Helper JSON-import & Smart Diff (`city-import.js`, `city-diff.js`):**
  * Importerar hela staden med ett klick, läser personliga nivåer på Mäktiga Byggnader, detekterar saknade byggnader med 22-erors skalning och visar en **Smart Diff** före uppdatering.
* **🔍 Stadsinsikter & 100 % Spårbarhet (`city-insights.js`):**
  * Räknar exakt antal **tomma rutor** och **vägrutor** i stadsrutnätet, varnar för byggnader utan vägkontakt och listar de **5 närmast utgående upphöjda byggnaderna**.
  * Beräknar fullt motiverad skörd (**Massjälvhjälp**) per dygn för **📦 Egna varor** och **🏛️ Varor till Skattkammaren** uppdelat på exakta tidsåldrar (*Stjärnåldern*, *Rymdhubben*, *Titan* m.fl.) samt **🪖 Trupper / dygn** – komplett med en **6-kolumners klickbart sorteringsbar spårbarhetstabell** byggnad för byggnad.
* **🪄 Automatisk Rivningsrådgivare, 🎯 Optimeringsmål & 🔄 Byt-simulator (`city-coach.js`, `city-simulator.js`):**
  * Byt optimeringsmål direkt i Coachen (`Eff/r`, `ISF Röd`, `ISF Blå`, `QI Röd`, `QI Blå`, `QI-åtg/h`, `FP/r`, `Skattis`) eller testa valfri ny byggnad för att se de 3 smartaste rivningsalternativen.
* **📸 Stadens Tidskapsel & 🔗 Publik delningslänk (`?stad=<user_id>`):**
  * Sparar månadsvisa ögonblicksbilder vid JSON-import med tillväxtkurva.

### 3. Levande Community, Visitkort & LIVE PULS
* **🕵️ Anonymt 1-klickskonto, Flyttkod & `✅ Verifierad` (`auth.js`):**
  * Skapa konto på 1 sekund utan e-post/lösenord (med personlig 8-teckens flyttkod mellan mobil och dator) eller koppla e-post/lösenord för en separat `✅ Verifierad`-badge.
* **🪪 Visitkortet som pokalskåp (`profile-card.js`):**
  * Topplistorna visar en enda enhetlig, klickbar `🪪`-ikon per registrerad spelare (som rensas automatiskt vid chattkopiering). Vid klick öppnas spelarens **Visitkort** med imperiebricka, valfri skyltsymbol, **💎 Kronjuvel**, supporter-kopp och automatiska prestations-badges (`👑 Tungviktare`, `🔥 Eldsjäl`, `🚀 Säsongsraket`, `⚡ Kvantum-motor`).
* **📰 14-nyheters LIVE PULS med FoE-dagsblandning (`highlights-ticker.js` & `admin-ticker.js`):**
  * Deterministisk FoE-slumpgenerator som blandar nyhetspoolen unikt varje dag och fördelar samtliga aktiva nyheter över dagens 5 pass (kl. 07–23) samt visar alla nattetid (kl. 23–07). Fullt redigerbar av admin i `admin.html` med klickbar **Statistik-palett**.
* **☕ Ko-fi Supporter-system & Kontextuell inline-hjälp (`ui-help.js` & `pages/`):**
  * Tre supporter-nivåer (`Brons`, `Silver`, `Guld`) med 90-dagars nedräkning samt utfällbara `❓ Förklaring`-rutor på varje flik.


