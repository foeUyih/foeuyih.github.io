# ⚔️ FoE Stridsstatistik & Analysportal (SE1–SE5)

En modulär och kostnadsfri webbportal byggd i ren **HTML5, CSS3 och modern JavaScript (ES6+)** för att analysera dagliga stridsinsatser, imperieutveckling, serverpuls och byggnadseffektivitet i **Forge of Empires**.

🌐 **Live-portal:** [https://github.io](https://github.io)  
🛡️ **Adminpanel:** [https://github.io/admin.html](https://github.io/admin.html)

---

## ✨ Funktioner

### 📊 7 Kopieringsklara Rapporter (anpassade för spelets chatt)
* **Imperier:** Dagens strider och periodens totaler med aktiva spelare, stjärnmarkering (`⭐`) för eget imperium och valfria parenteser `( )`.
* **Lag-snitt:** Snitt strider per aktiv krigare och dag samt imperiets procentuella andel av hela serverns strider.
* **Spelare:** Individuell topplista med dagsstrider, totalstrider och antal aktiva dagar.
* **Stridsindex:** Viktat effektivitetsindex baserat på strider i förhållande till spelarens rankingpoäng (mediankvot).
* **Höjdpunkter:** Automatisk sammanfattning av periodens dominant, bredaste trupp, högsta lagsnitt, stridskung, dagens raket och serverns totala strider.
* **Rivalduellen:** Direkt jämförelse mellan två valda imperier (dagsstrider, totaler, aktiva krigare, dagssnitt och vunna dagar).
* **Formkurvan:** Identifierar vilka spelare som överträffar sitt eget tidigare säsongssnitt mest under valt datum.

### 📈 Interaktiva SVG-grafer
* **Stridskurvor:** Följ imperier per dag, ackumulerad total eller toppspelare över tid med klickbara legend-brickor.
* **💓 Serverpuls:** Mäter hela serverns totala stridsaktivitet, antal aktiva krigare (`≥ 1` strid/dag) samt både **medelvärde och median** per krigare för att fånga serverns verkliga hälsa.

### ⚡ Prestanda, Guider & Admin
* **2-timmars lokal cachespärr:** Sidan laddar på ~0,05 sekunder från `localStorage` med manuell **`🔄 Synka`**-knapp för färsk data.
* **Guider & Lagchatt:** Inbyggda flikar för imperieguide, ISF, IE och Kvantum samt delad lagchatt.
* **Admingränssnitt (`admin.html`):** Skyddad inloggning via Supabase Auth för hantering av säsonger (`SE1`–`SE5`), global byggnadsdatabas (*Eff/ruta* och *ISF E/R*), chattmoderering och CSV-import.

---

## 📁 Filstruktur

```text
foeuyih.github.io/
│
├── index.html              # Huvudportal (kontrollpanel, rapporter, kurvor, guider & chatt)
├── admin.html              # Admingränssnitt (Supabase Auth, säsonger, byggnader, moderering)
├── README.md               # Projektdokumentation
│
├── css/
│   └── style.css           # Mörkt tema & responsiv layout
│
├── js/
│   ├── config.js           # Supabase URL & publik anon-nyckel
│   ├── data.js             # Datahämtning, normalisering & 2h cachespärr
│   ├── app.js              # Applikationsmotor (säsonger, datum, filter & fliknavigering)
│   ├── utils.js            # Gemensamma formaterings- och medianfunktioner
│   ├── charts.js           # SVG-linjediagram (Stridskurvor & Serverpuls med median)
│   ├── chat.js             # Lagchatt
│   ├── admin.js            # Logik för admin.html
│   └── reports/            # Enskilda rapportmoduler (1 ansvar per fil)
│       ├── imperier.js
│       ├── lagsnitt.js
│       ├── spelare.js
│       ├── stridsindex.js
│       ├── hojdpunkter.js
│       ├── duell.js
│       └── formkurva.js
│
├── pages/                  # Statiska HTML-fragment för guider & info
│   ├── om.html
│   ├── imperium.html
│   ├── isf.html
│   ├── ie.html
│   └── kvantum.html
│
└── assets/                 # Bilder & grafik
    └── uyih.jpg
```

---

## 🗄️ Datakälla & Arkitektur
* **Statistikunderlag:** [ForgeDB (`foestats.com`)](https://foestats.com) – alla aktiva krigare (`≥ 1` strid/dygn).
* **Hosting:** GitHub Pages (100 % statisk frontend, 0 kr/mån).
* **Databas & Auth:** Google Sheets / Apps Script (nuvarande drift) med pågående migrering till **PostgreSQL / Supabase** för fullt multi-world-stöd (`SE1`–`SE5`) och global byggnadsanalys.
