# ⚔️ FoE Stridsstatistik & Analysportal (SE1–SE5)

En modulär webbportal byggd i ren **HTML5, CSS3 och modern JavaScript (ES6+)** för att analysera dagliga stridsinsatser, imperieutveckling, serverpuls och byggnadseffektivitet i **Forge of Empires**.

🌐 **Live-portal:** [https://github.io](https://github.io)

---

## ✅ Nuvarande status (v1.0 – Klar i drift på Google Sheets)

### 📊 8 Kopieringsklara Rapporter (anpassade för spelets chatt)
* **Imperier (`js/reports/imperier.js`):** Dagens strider och periodens totaler med aktiva spelare, stjärnmarkering (`⭐`) och valfria parenteser `( )`.
* **Lag-snitt (`js/reports/lagsnitt.js`):** Snitt strider per aktiv krigare och dag samt imperiets procentuella andel av serverns totala strider.
* **Spelare (`js/reports/spelare.js`):** Individuell topplista med dagsstrider, totalstrider och antal aktiva dagar.
* **Stridsindex (`js/reports/stridsindex.js`):** Viktat effektivitetsindex baserat på strider i förhållande till rankingpoäng (mediankvot).
* **Höjdpunkter (`js/reports/hojdpunkter.js`):** Automatisk sammanfattning av periodens dominant, bredaste trupp, högsta lagsnitt, stridskung, dagens raket och serverns totala strider.
* **Laguppställning (`js/reports/medlemmar.js`):** Total rankingpoäng per imperium, antal medlemmar, aktiva krigare samt fullständig spelarlista vid val av 1–2 lag.
* **Rivalduellen (`js/reports/duell.js`):** Direkt jämförelse mellan två imperier (dagsstrider, totaler, aktiva krigare, dagssnitt och vunna dagar).
* **Formkurvan (`js/reports/formkurva.js`):** Identifierar spelare som överträffar sitt eget tidigare säsongssnitt mest under valt datum.

### 📈 Interaktiva SVG-grafer (`js/charts.js`)
* **Stridskurvor:** Imperier per dag, ackumulerad total och toppspelare över tid med klickbara legend-brickor och automatisk utglesning av X-axeln.
* **💓 Serverpuls:** Mäter hela serverns totala stridsaktivitet, antal aktiva krigare (`≥ 1` strid/dag) samt både **medelvärde och median** per krigare.

### ⚔️ Spelhandbok, Prestanda & Lagchatt
* **Spelhandbok (`pages/`):** Standardmallar för *Imperium*, *ISF*, *IE*, *Kvantum*, *Bosättningar*, *PvP-arena* och *Event* (uppdaterade efter senaste spelmekaniken).
* **Prestanda (`js/data.js`):** 2-timmars lokal cachespärr i `localStorage` (~0,05 sek laddtid) + manuell **`🔄 Synka`**-knapp.
* **Admin-skal (`admin.html` & `js/admin.js`):** Färdigbyggt gränssnitt för Supabase Auth, säsonger, global byggnadsdatabas, chattmoderering och CSV-import.

---

## 📋 Att göra-lista (Inför v2.0 – Supabase & Multi-world)

### Etapp 1: Databas & SQL-motor i Supabase
- [ ] Skapa gratisprojekt på [Supabase](https://supabase.com) och klistra in URL + `anon`-nyckel i `js/config.js`.
- [ ] Köra det kompletta PostgreSQL-schemat med multi-world-stöd (`SE1`–`SE5` + internationellt) för `varldar`, `imperier`, `spelare`, `sasonger`, `stridslogg`, `byggnader`, `handbok` och `chatt`.
- [ ] Skapa SQL-vyer (`vy_byggnader` för *Eff/ruta* och *ISF E/R*) samt **serverbaserade SQL-summeringsfunktioner (RPC)** så att databasen gör grovjobbet i stället för användarens mobil.
- [ ] Konfigurera säkerhetsregler (**Row Level Security**): publik läsning av statistik, öppen chattpostning, samt skriv-/raderingsbehörighet låst till inloggad admin.

### Etapp 2: Migrering av befintlig historik & API
- [ ] Exportera befintliga flikar från Google Sheets till CSV och importera historiken till Supabase.
- [ ] Följa upp svar från **ForgeDB (`foestats.com`)** angående eventuell API-nyckel för automatisk nattlig datasynk (annars uppdatera 1-klicks bokmärket till att posta direkt mot Supabase).

### Etapp 3: Koppla på Multi-world & Byggnadsanalys i Frontend
- [ ] Lägga till världsväljare (`SE1`–`SE5`) längst upp i kontrollpanelen i `index.html`.
- [ ] Byta ut `js/data.js` och `js/chat.js` till att anropa Supabase RPC/REST i stället för Google Apps Script.
- [ ] Skapa publik byggnadsvy (`js/buildings.js`) med sortering på *Eff/ruta*, *ISF E/R* och *FP*.
- [ ] Aktivera imperiespecifik redigering av **Spelhandboken** i `admin.html` (med fall-back till `pages/*.html`).

---

## 📁 Nuvarande filstruktur

```text
foeuyih.github.io/
│
├── index.html              # Huvudportal (kontrollpanel, rapporter, kurvor, handbok & chatt)
├── admin.html              # Admingränssnitt (förberett för Supabase Auth)
├── README.md               # Projektdokumentation & Att göra-lista
│
├── css/
│   └── style.css           # Mörkt tema & responsiv layout
│
├── js/
│   ├── config.js           # Supabase URL & publik anon-nyckel
│   ├── data.js             # Datahämtning, normalisering & 2h cachespärr
│   ├── app.js              # Applikationsmotor (säsonger, datum, filter & fliknavigering)
│   ├── utils.js            # Gemensamma formaterings-, median- och fotnotsfunktioner
│   ├── charts.js           # SVG-linjediagram (Stridskurvor & Serverpuls med median)
│   ├── chat.js             # Lagchatt
│   ├── admin.js            # Logik för admin.html
│   └── reports/            # 8 enskilda rapportmoduler (1 ansvar per fil)
│       ├── imperier.js
│       ├── lagsnitt.js
│       ├── spelare.js
│       ├── stridsindex.js
│       ├── hojdpunkter.js
│       ├── medlemmar.js
│       ├── duell.js
│       └── formkurva.js
│
├── pages/                  # Statiska HTML-mallar för Spelhandbok & Om
│   ├── om.html
│   ├── imperium.html
│   ├── isf.html
│   ├── ie.html
│   ├── kvantum.html
│   ├── bosattningar.html
│   ├── pvp.html
│   └── event.html
│
└── assets/                 # Bilder & grafik
    └── uyih.jpg
```
