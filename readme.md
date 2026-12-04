# ⚔️ FoE Stridsstatistik & Analysportal (SE1–SE5)

En modulär webbportal byggd i ren **HTML5, CSS3 och modern JavaScript (ES6+)** för att analysera dagliga stridsinsatser, imperieutveckling, serverpuls och byggnadseffektivitet i **Forge of Empires**.

🌐 **Live-portal:** [https://github.io](https://github.io)

---

## ✅ Nuvarande status (v1.5 – Databas migrerad till Supabase)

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

### ⚔️ Spelhandbok, Admin & Databas
* **Spelhandbok (`pages/`):** 7 uppdaterade avsnitt (*Imperium*, *ISF*, *IE*, *Kvantum*, *Bosättningar*, *PvP-arena* och *Event*).
* **Supabase PostgreSQL:** Multi-world-databas (`SE1`–`SE5`), global byggnadsdatabas (`vy_byggnader`), säkerhetsregler (RLS) och all historik från Google Sheets färdigmigrerad.
* **Adminpanel (`admin.html` & `js/admin.js`):** Inloggning via Supabase Auth, säsongshantering, byggnadskalkylator, chattmoderering och 1-klicks migrering.

---

## 📋 Att göra-lista (Inför v2.0 – Full Supabase-drift)

- [x] Skapa Supabase-projekt och köra PostgreSQL-schemat (`varldar`, `imperier`, `spelare`, `sasonger`, `stridslogg`, `byggnader`, `handbok`, `chatt`).
- [x] Konfigurera Row Level Security (RLS) och `GRANT`-behörigheter samt skapa adminkonto.
- [x] Bygga `admin.html` och migrera all befintlig historik från Google Sheets till Supabase.
- [ ] Lägga till världsväljare (`SE1`–`SE5`) längst upp i kontrollpanelen i `index.html`.
- [ ] Koppla om `js/data.js` och `js/chat.js` från Google Apps Script till Supabase REST API (med bibehållen 2h cachespärr).
- [ ] Skapa publik byggnadsanalys (`js/buildings.js`) med sortering på *Eff/ruta*, *ISF E/R* och *FP*.
- [ ] Uppdatera 1-klicks bokmärket på `foestats.com` till att posta direkt mot Supabase (eller koppla in ForgeDB API).
- [ ] *(Framtid)* Lägga till serverbaserade SQL-summeringsfunktioner (RPC) när historiken växer över flera världar.

---

## 📁 Filstruktur

```text
foeuyih.github.io/
│
├── index.html              # Huvudportal (kontrollpanel, rapporter, kurvor, handbok & chatt)
├── admin.html              # Admingränssnitt (Supabase Auth, säsonger, byggnader & moderering)
├── README.md               # Projektdokumentation & Att göra-lista
│
├── css/
│   └── style.css           # Mörkt tema & responsiv layout
│
├── js/
│   ├── config.js           # Supabase URL & publik nyckel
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
