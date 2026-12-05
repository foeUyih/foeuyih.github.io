# ⚔️ FoE Stridsstatistik & Analysportal (SE1–SE5)

En modulär fullstack-portal byggd i ren **HTML5, CSS3 och modern JavaScript (ES6+)** med **Supabase (PostgreSQL)** som backend för att analysera dagliga stridsinsatser, imperieutveckling, serverpuls och byggnadseffektivitet i **Forge of Empires**.

🌐 **Live-portal:** [https://github.io](https://github.io)

---

## 📜 Utvecklingshistorik (Från kalkylblad till fullstack-portal)

* **v1.0 – Grundportalen & Google Sheets:** Startade som ett verktyg för SE5 (*East-Nagach*) kopplat mot Google Kalkylark och Google Apps Script, med kopieringsklara stridsrapporter för spelets meddelandecenter och ett 1-klicks bokmärke mot ForgeDB.
* **v1.2 – Modularisering & Visuell Analys:** Koden delades upp i rena moduler med ett ansvar per fil (`js/reports/`, `pages/`). Utökades med 8 olika stridsrapporter, SVG-baserade linjediagram (*Stridskurvor* och *Serverpuls* med medelvärde och median), 2-timmars lokal cache samt en 7-delad *Spelhandbok*.
* **v1.5 – Migrering till Supabase & Multi-World:** Hela databasen flyttades från Google Sheets till **PostgreSQL i Supabase** med stöd för samtliga 5 svenska världar (**SE1–SE5**), sammanslagen **🌍 Världskampen**, säker **Adminpanel (`admin.html`)** med Supabase Auth, realtidschatt, automatisk namnstädning (`renaNamn`) samt **Global Byggnadsanalys & Byggnadsduell**.
* **v2.0 – Normaliserad Byggnadsdatabas, Servervyer & 1-klicks Sverige-synk *(Nuvarande version – Live)*:** Normaliserad byggnadstabell med tidsålder (`era`), uppdelad Kvantum-bonus i 4 kolumner, serverberäknade PostgreSQL-vyer (`vy_byggnader`, `vy_serverpuls_dag`, `vy_imperie_dag`, `vy_spelare_sasong`), massimport av samtliga byggnader samt 1-klicks synk för hela Sverige (`SE1`–`SE5`) samtidigt från ForgeDB.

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
* **🛡️ Adminpanel & 1-klicks Sverige-bokmärke (`admin.html`, `js/admin.js` & `js/admin-buildings.js`):** Supabase Auth, säsongshantering, byggnadskalkylator, massimport, chattmoderering samt 1-klicks synk för samtliga 5 världar samtidigt från `foestats.com`.

---

## 📋 Status & Framtidsplaner

### Slutfört i v2.0 ✅
- [x] Migrerat historik och chatt till Supabase PostgreSQL (`SE1`–`SE5`) och rensat dubbletter.
- [x] Kopplat `index.html`, `js/data.js`, `js/chat.js` och 1-klicks multi-world-bokmärket till Supabase REST & Auth.
- [x] Normaliserat `byggnader` (`era` + 4x Kvantum), skapat servervyerna (`vy_byggnader`, `vy_serverpuls_dag`, `vy_imperie_dag`, `vy_spelare_sasong`) och importerat samtliga byggnader.

### Framtida idéer (v3.0)
- [ ] **Min Stadsprofil & Användarkonton:** Frivillig inloggning (Supabase Auth) där spelare kan plocka ihop sina egna byggnader efter tidsålder, beräkna sin stads snitt-*Eff/ruta* och dela nya byggnadsrader med communityn.
- [ ] **Egen domän:** Koppla t.ex. `foestats.se` till GitHub Pages.
- [ ] **Nattlig automatisering:** Schemalagd inhämtning av dagsdata via GitHub Actions eller Supabase Edge Function.

---

## 📁 Filstruktur

```text
foeuyih.github.io/
│
├── index.html                 # Huvudportal (kontrollpanel, rapporter, kurvor, byggnader, handbok & chatt)
├── admin.html                 # Admingränssnitt (Supabase Auth, säsonger, byggnader & moderering)
├── README.md                  # Projektdokumentation, utvecklingshistorik & databasöversikt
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
│   ├── chat.js                # Lagchatt (Supabase REST)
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
