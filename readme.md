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

---

## 🛠️ Drift & Admin-rutiner (admin.html)

All administration sköts säkert i webbläsaren via **admin.html** (med personlig JWT Bearer-token och automatisk 401-förnyelse i api.js):
* **📥 CSV-import & Historik:** 1-klicksbokmärken från *foestats.com* för Strider och Kvantum (SE1–SE5) med dubblettspärr och besöksstatistik.
* **🏰 Byggnader (med automatisk sifferbricka vid nya önskemål):** Granska nya byggnadsförslag direkt vid inloggning, skala till Rymdhubben (100 %) eller koppla `foe_entity_id`.
* **📰 LIVE PULS-editor:** Aktivera/inaktivera nyhetsmallar eller lägg till egna nyheter med klickbara statistik-taggar (`app_settings`).
* **💬 Chattmoderering, Feedback & Ko-fi Supporters:** Moderera lagchatten, bocka av spelarfeedback och tilldela supporter-badges.

---

## 💻 Filstruktur & Arkitektur (v3.7.0 – 60 moduler)

    foeuyih.github.io/
    ├── index.html                  # Slimmat HTML-skelett (372 rader – huvudportal & skriptorkestrering)
    ├── admin.html                  # Administrationspanel (säsonger, byggnader, chatt, import, LIVE PULS)
    ├── README.md                   # Projektdokumentation, filträd, databaskarta & färdplan (v3.7.0)
    ├── ANTECKNINGAR.md             # Publik test-, städ- och förbättringslogg
    ├── css/
    │   ├── style.css               # Grundlayout, färgvariabler, paneler, flikar, grafer & chatt
    │   ├── city.css                # Styling för Min stad & Byggnadskatalogen
    │   ├── mobile.css              # All responsiv mobilanpassning (360px – 768px)
    │   └── ui-calm.css             # Lugn kontrast & finjustering av typografi
    ├── js/
    │   ├── core/
    │   │   ├── config.js           # Supabase URL & publik anon-nyckel
    │   │   ├── utils.js            # Gemensamma kärnhjälpare (escapeHtml, median, spelare/imperie-uppslag)
    │   │   ├── formatters.js       # Talformatering, stjärntaggar, supporter-badges & chattfotnoter
    │   │   ├── stats-engine.js     # Aggregering av ISF-strider och Kvantum-rankning
    │   │   ├── rivals-engine.js    # Beräkning av ±3 jämbördiga rivaler
    │   │   ├── api.js              # REST-klient med personlig Bearer-token & 401-förnyelse
    │   │   ├── layout-ui.js        # Dynamisk rendering av topp-paneler (Hjälp/Om/Konto) & dolda vyer
    │   │   ├── auth.js             # Anonymt 1-klickskonto, flyttkod, lösenord & profilsynk
    │   │   ├── highlights-ticker.js# 14-nyheters LIVE PULS med FoE-dagsblandning & prestations-badges
    │   │   ├── profile-card.js     # Publika spelarbrickor & Visitkorts-modal (pokalskåp)
    │   │   ├── data.js             # IndexedDB-cache (2h) & Supabase-hämtning
    │   │   ├── ui-help.js          # Kontextuella inline-förklaringar per flik
    │   │   ├── ui-polish.js        # Modal-backdrop & mobil-filterhantering
    │   │   ├── navigation.js       # Flikstyrning & guide-inläsning
    │   │   └── app.js              # Huvudstyrning, rapportrendering & chattkopiering
    │   ├── reports/
    │   │   ├── imperier.js         # Imperietopplista & Kvantum-rapporter
    │   │   ├── lagsnitt.js         # Lag-effektivitet (snitt per aktiv spelare)
    │   │   ├── spelare.js          # Spelartopplista
    │   │   ├── stridsindex.js      # Stridsindex (strider relativt stadspoäng)
    │   │   ├── hojdpunkter.js      # Periodens höjdpunkter
    │   │   ├── medlemmar.js        # Laguppställning (1–2 imperier)
    │   │   ├── duell.js            # Imperieduellen (VS-jämförelse)
    │   │   ├── formkurva.js        # Rullande 3-dagars formkurva
    │   │   ├── varldskamp.js       # Världskampen (SE1–SE5)
    │   │   ├── chart-engine.js     # SVG-diagrammotor med interaktiva tooltips
    │   │   ├── serverpuls-trends.js# KPI-kort, glidande 14-dagarssnitt & nyckeltal
    │   │   ├── trends-charts.js    # Trendkurvor för nya spelare & månadsöversikt
    │   │   ├── charts.js           # Strids- och Kvantumkurvor med snabbfrågor
    │   │   └── chat.js             # Lagchatt & publik feedback-modul
    │   ├── city/
    │   │   ├── buildings-katalog.js# Publik byggnadskatalog & fristående byggnadsduell
    │   │   ├── city-data.js        # Stadsdata, era-skalning, delningslänk & nyckeltal
    │   │   ├── city-diff.js        # Smart Diff & månadsvis stadshistorik
    │   │   ├── city-insights.js    # Rutnätsanalys (tomma/väg), varor/Skattis per era & spårbarhet
    │   │   ├── city-import.js      # FoE Helper JSON-parser, MB-extrahering & katalogsynk
    │   │   ├── city-tools.js       # Verktygspaneler, snabbbyggare & startmallar
    │   │   ├── city-simulator.js   # Byt-simulator ("In vs Ut")
    │   │   ├── city-forms.js       # HTML-formulär för Min stad
    │   │   ├── city-coach.js       # Optimeringsanalys & automatisk rivningsrådgivare
    │   │   └── city-ui.js          # Huvudrendering av Min stad & summeringskort
    │   └── admin/
    │       ├── admin-core.js       # Admin-inloggning, säsonger, chatt, CSV-import & bevakning
    │       ├── admin-katalog.js    # Granskning, redigering & era-skalning av byggnader
    │       ├── admin-supporters.js # Ko-fi supporter-hantering & feedbackmoderering
    │       └── admin-ticker.js     # Admin-editor för LIVE PULS & Statistik-palett
    ├── pages/
    │   ├── historik.html           # Komplett utvecklingshistorik
    │   ├── byggnader-info.html     # Guide: Byggnadseffektivitet & Stridsanalys
    │   ├── hjalp.html              # Användarguide & FAQ
    │   ├── om.html                 # Om portalen & kontakt
    │   └── ... (7 handboksavsnitt: bosattningar, event, ie, imperium, isf, kvantum, pvp)
    └── assets/
        └── uyih.jpg                # Profilavatar

---

## 🗄️ Databas & Driftreferens (Supabase & GitHub Pages)

* **Tabeller & vyer i Supabase:** `strider`, `imperier`, `spelare`, `sasonger`, `kvantum_logg`, `byggnader`, `user_profiler`, `vy_publika_profiler`, `stad_historik`, `app_settings` (`live_puls_cfg`), `lagchatt`, `portal_feedback`, `import_logg`, `besoks_logg`.
* **Cache-busting vid uppladdning:** Samtliga CSS- och JS-länkar i `index.html` och `admin.html` använder `?v=NNN` (aktuellt `?v=448`) så att webbläsaren direkt hämtar nya filer efter uppladdning till GitHub.

---

## 🗺️ Färdplan inför v3.8+

* **📊 Spårbarhet v2 i Min stad (`city-insights.js`):** Visa enskilt värde per byggnad med totalsumman inom parentes i spårbarhetstabellen för ännu snabbare jämförelse, samt räkna in väntevärde för slumpmässiga trupper (t.ex. *Mån-* och *Solmarknader*).
* **🏛️ Avancerad Stadsanalys 2.0:** Multiplikativa bonusar från Mäktiga Byggnader (*Blå Galaxen* m.fl.) i stadssimuleringen.
* **🌀 Kvantum Mästerskapsvy:** Samlad tabell över avslutade och pågående QI-mästerskap ur `kvantum_logg`.
* **🇸🇪 SV / 🇬🇧 EN-språkväxlare (`js/core/i18n.js`):** Valbar engelsk språkväxlare för Byggnadskatalogen och Min stad.
* **⚡ Säsongsbaserad laddning (vid 1+ miljon rader):** Standardladdning av de senaste 2–6 säsongerna med automatisk bakgrundshämtning av äldre historik vid behov.
