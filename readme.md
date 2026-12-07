# ⚔️ FoE Stridsstatistik & Analysportal (SE1–SE5)

En modulär fullstack-portal byggd i ren **HTML5, CSS3 och modern JavaScript (ES6+)** med **Supabase (PostgreSQL)** som backend för att analysera dagliga stridsinsatser, imperieutveckling, serverpuls och byggnadseffektivitet i **Forge of Empires**.

🌐 **Live-portal:** [https://github.io](https://github.io)

---

## 📜 Utvecklingshistorik (Från kalkylblad till skalbar analysmotor)

* **v1.0 – Grundportalen & Google Sheets:** Startade som ett verktyg för SE5 (*East-Nagach*) kopplat mot Google Kalkylark och Google Apps Script, med kopieringsklara stridsrapporter för spelets meddelandecenter och ett 1-klicks bokmärke mot ForgeDB.
* **v1.2 – Modularisering & Visuell Analys:** Koden delades upp i rena moduler med ett ansvar per fil (`js/reports/`, `pages/`). Utökades med 8 olika stridsrapporter, SVG-baserade linjediagram (*Stridskurvor* och *Serverpuls* med medelvärde och median), 2-timmars lokal cache samt en 7-delad *Spelhandbok*.
* **v1.5 – Migrering till Supabase & Multi-World:** Hela databasen flyttades från Google Sheets till **PostgreSQL i Supabase** med stöd för samtliga 5 svenska världar (**SE1–SE5**), sammanslagen **🌍 Världskampen**, säker **Adminpanel (`admin.html`)** med Supabase Auth, realtidschatt, automatisk namnstädning (`renaNamn`) samt **Global Byggnadsanalys & Byggnadsduell**.
* **v2.0 – Normaliserad Byggnadsdatabas, Servervyer & 1-klicks Sverige-synk *(Nuvarande version – Live)*:** Normaliserad byggnadstabell med tidsålder (`era`), uppdelad Kvantum-bonus i 4 kolumner, serverberäknade PostgreSQL-vyer (`vy_byggnader`, `vy_serverpuls_dag`, `vy_imperie_dag`, `vy_spelare_sasong`), spam-skyddad chatt-trigger, massimport av samtliga 103+ byggnader samt 1-klicks synk för hela Sverige (`SE1`–`SE5`) samtidigt från ForgeDB.
* **v3.0 – Min Stadsprofil, Global Byggnadsmotor & Klonbar Arkitektur *(Nästa steg)*:** Personliga gratiskonton (Magic Link / Discord), interaktiv stadsoptimering med "Byt ut först"-coach, community-inmatning med moderatorroller, engelska + Beta-värden för global trafik samt en återanvändbar grundmotor för andra strategispel (t.ex. *Rise of Cultures* och *Elvenar*).

---

## ✅ Funktioner i drift (v2.0)

### 📊 8 Kopieringsklara Rapporter + Världskampen
* **Imperier (`js/reports/imperier.js`):** Dagens strider och periodens totaler med aktiva spelare, stjärnmarkering (`⭐`) och valfria parenteser `( )`.
* **Lag-snitt (`js/reports/lagsnitt.js`):** Snitt strider per aktiv krigare och dag samt imperiets procentuella andel av serverns totala strider.
* **Spelare (`js/reports/spelare.js`):** Individuell topplista med dagsstrider, totalstrider och antal aktiva dagar.
* **Stridsindex (`js/reports/stridsindex.js`):** Viktat effektivitetsindex baserat på strider i förhållande till rankingpoäng (mediankvot).
* **Höjdpunkter (`js/reports/hojdpunkter.js`):** Automatisk sammanfattning av periodens dominant, bredaste trupp, högsta lagsnitt, stridskung, dagens raket och serverns totala strider.
* **Laguppställning (`js/reports/medlemmar.js`):** Total rankingpoäng per imperium, antal medlemmar, aktiva krigare samt fullständig spelarlista vid val av 1–2 lag.
* **Rivalduellen (`js/reports/duell.js`):** Direkt jämförelse mellan två imperier (dagsstrider, totaler, aktiva krigare, dagssnitt och vunna dagar).
* **Formkurvan (`js/reports/formkurva.js`):** Identifierar spelare som överträffar sitt eget tidigare säsongssnitt mest under valt datum.
* **🌍 Världskampen (`SE1`–`SE5`):** Välj *Världskampen* i världsrullistan för att slå samman samtliga fem svenska servrar och jämföra imperier, spelare och servrar sida vid sida.

### 📈 Grafer, Byggnadsanalys & Spelhandbok
* **Stridskurvor & 💓 Serverpuls (`js/charts.js` & `js/reports/varldskamp.js`):** Interaktiva SVG-grafer över imperier per dag, ackumulerad total, serveraktivitet (medel & median) samt daglig serverjämförelse direkt via `vy_serverpuls_dag`.
* **🏰 Global Byggnadsanalys & ⚔️ Byggnadsduell (`js/buildings.js`):** Topplista och direktduell baserad på `vy_byggnader` (*Eff/ruta*, *ISF E/R*, *Kvantum E/R* och *FP*).
* **⚔️ Spelhandbok & Info (`pages/`):** 9 fristående HTML-mallar (*Imperium*, *ISF*, *IE*, *Kvantum*, *Bosättningar*, *PvP-arena*, *Event*, *Hjälp* och *Om*).
* **🛡️ Adminpanel & 1-klicks Sverige-bokmärke (`admin.html`, `js/admin.js` & `js/admin-buildings.js`):** Supabase Auth, säsongshantering, byggnadskalkylator, kalkylblads-massimport, chattmoderering samt 1-klicks synk för samtliga 5 världar samtidigt från `foestats.com`.

---

## 🚀 Roadmap & Arkitektur för Version 3.0

### Strategisk inriktning
* **Sverige-fokus på stridsstatistik (`SE1`–`SE5`):** Råstridsloggen hålls fokuserad på den svenska marknaden för maximal snabbhet och låg databaskostnad.
* **Global expansion på Byggnadsanalys & Min Stadsprofil:** Engelska (`i18n`) och **Beta-värden** gör byggnadsverktygen attraktiva internationellt utan tung daglig dataskrapning.
* **Delegerad moderation & Frivilligt stöd:** Roller för betrodda community-moderatorer (`moderator`) samt reklamfri drift finansierad via frivilliga mikrodonationer (Ko-fi / Buy Me a Coffee) och kosmetiska Supporter-badges.
* **Klonbar "City-Builder Analytics Engine":** ~80 % av arkitekturen (Auth, stadsinventering, duellmotor, moderatorer och cache) är speloberoende och kan på 6–10 timmar anpassas till systersajter för andra strategispel (t.ex. *Rise of Cultures* och *Elvenar*).

```text
  [ Befintlig v2.0-databas: varldar, stridslogg, byggnader, vy_byggnader ]
                                     │
         ┌───────────────────────────┴───────────────────────────┐
         ▼                                                       ▼
┌─────────────────────────────────────┐         ┌─────────────────────────────────────┐
│        👤 user_profiler             │         │          🏙️ user_stad               │
│ 🔑 user_id (FK -> auth.users)       │         │ 🔑 id (serial)                      │
│    visningsnamn, vald_varld         │◄───────►│ 🔗 user_id (FK -> user_profiler)    │
│    vald_era (t.ex. 'Rymdhubben')    │         │ 🔗 byggnad_id (FK -> byggnader)     │
│    roll ('user'|'moderator'|'admin')│         │    antal, egen_anteckning           │
│    ar_supporter (boolean)           │         └──────────────────┬──────────────────┘
│    favorit_imp_ids (text)           │                            │
└─────────────────────────────────────┘                            ▼
                                                ┌─────────────────────────────────────┐
                                                │      📊 vy_user_stad_analys         │
                                                │ ⚡ Total yta, snitt-Eff/ruta,        │
                                                │    ISF/Kvantum-summor & svagaste    │
                                                │    byggnader att byta ut först      │
                                                └─────────────────────────────────────┘
```

### Etappindelning inför v3.0
- [ ] **Etapp 1 – Databas & Inloggning (`js/auth.js`):** Tabellerna `user_profiler` och `user_stad`, RLS-policyer, `moderator`- och `supporter`-flaggor, Magic Link / Discord-inloggning samt 5-klicksspärr för gäster i Byggnadsanalysen.
- [ ] **Etapp 2 – 🏙️ Min Stadsprofil (`js/city.js`):** Interaktiv stadsinventering per tidsålder och SQL-vyn `vy_user_stad_analys` med "Byt ut först"-coach.
- [ ] **Etapp 3 – Community-byggnader & Språkstöd (`js/lang.js`):** Användarinmatning av byggnader per era (`verifierad = false` tills moderator godkänner) samt Svenska/Engelska.
- [ ] **Etapp 4 – Drift, Egen Domän & Automatisering:** Koppla `.se`-domän till GitHub Pages, lägga in Ko-fi/Supporter-stöd och testa schemalagd Playwright-synk.

---

## 📁 Filstruktur (v2.0)

```text
foeuyih.github.io/
│
├── index.html                 # Huvudportal (kontrollpanel, rapporter, kurvor, byggnader, handbok & chatt)
├── admin.html                 # Admingränssnitt (Supabase Auth, säsonger, byggnader & moderering)
├── README.md                  # Projektdokumentation, utvecklingshistorik & v3.0-arkitektur
│
├── css/
│   └── style.css              # Mörkt tema & responsiv layout
│
├── js/
│   ├── config.js              # Supabase URL & publik nyckel
│   ├── data.js                # Datahämtning, namnstädning, multi-world & 2h cachespärr
│   ├── app.js                 # Applikationsmotor (säsonger, datum, filter & fliknavigering)
│   ├── utils.js               # Gemensamma formaterings-, median-, namn- och fotnotsfunktioner
│   ├── charts.js              # SVG-linjediagram (Stridskurvor & Serverpuls med median)
│   ├── buildings.js           # Global Byggnadsanalys & Byggnadsduell
│   ├── chat.js                # Lagchatt (Supabase REST + PostgreSQL spam-skydd)
│   ├── admin.js               # Inloggning, säsonger & chattmoderering för admin.html
│   ├── admin-buildings.js     # Byggnadskalkylator & kalkylblads-massimport för admin.html
│   └── reports/               # 9 enskilda rapportmoduler (1 ansvar per fil)
│       ├── imperier.js
│       ├── lagsnitt.js
│       ├── spelare.js
│       ├── stridsindex.js
│       ├── hojdpunkter.js
│       ├── medlemmar.js
│       ├── duell.js
│       ├── formkurva.js
│       └── varldskamp.js
│
├── pages/                     # Statiska HTML-mallar för Spelhandbok, Hjälp & Om
│   ├── hjalp.html
│   ├── om.html
│   ├── imperium.html
│   ├── isf.html
│   ├── ie.html
│   ├── kvantum.html
│   ├── bosattningar.html
│   ├── pvp.html
│   └── event.html
│
└── assets/                    # Bilder & grafik
    └── uyih.jpg
```
