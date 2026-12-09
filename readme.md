# ⚔️ FoE Stridsstatistik & Analysportal (SE1–SE5)

En modulär fullstack-plattform byggd i ren **HTML5, CSS3 och modern JavaScript (ES6+)** med **Supabase (PostgreSQL)** som backend för att analysera dagliga stridsinsatser, imperieutveckling, serverpuls och byggnadseffektivitet i **Forge of Empires** – konstruerad för att skala till flera spel och länder i en och samma kodbas.

🌐 **Live-portal:** [https://github.io](https://github.io)

---

## 📜 Utvecklingshistorik (Från kalkylblad till skalbar analysmotor)

* **v1.0 – Grundportalen & Google Sheets:** Startade som ett verktyg för SE5 (*East-Nagach*) kopplat mot Google Kalkylark och Google Apps Script, med kopieringsklara stridsrapporter för spelets meddelandecenter och ett 1-klicks bokmärke mot ForgeDB.
* **v1.2 – Modularisering & Visuell Analys:** Koden delades upp i rena moduler med ett ansvar per fil (`js/reports/`, `pages/`). Utökades med 8 olika stridsrapporter, SVG-baserade linjediagram (*Stridskurvor* och *Serverpuls* med medelvärde och median), 2-timmars lokal cache samt en 7-delad *Spelhandbok*.
* **v1.5 – Migrering till Supabase & Multi-World:** Hela databasen flyttades från Google Sheets till **PostgreSQL i Supabase** med stöd för samtliga 5 svenska världar (**SE1–SE5**), sammanslagen **🌍 Världskampen**, säker **Adminpanel (`admin.html`)** med Supabase Auth, realtidschatt, automatisk namnstädning (`renaNamn`) samt **Global Byggnadsanalys & Byggnadsduell**.
* **v2.0 – Normaliserad Byggnadsdatabas, Servervyer & 1-klicks Sverige-synk *(Nuvarande version – Live)*:** Normaliserad byggnadstabell med tidsålder (`era`), uppdelad Kvantum-bonus i 4 kolumner, serverberäknade PostgreSQL-vyer (`vy_byggnader`, `vy_serverpuls_dag`, `vy_imperie_dag`, `vy_spelare_sasong`), spam-skyddad chatt-trigger, massimport av samtliga 103+ byggnader samt 1-klicks synk för hela Sverige (`SE1`–`SE5`) samtidigt från ForgeDB.
* **v3.0 – Normaliserad Multi-Game-kärna, Min Stadsprofil & Community-databas *(Nästa steg)*:** 3NF-normalisering med `spel` → `lander` → `varldar` → `spelar_varldar` (flera världar per spelare, max 1 imperium per värld), personliga gratiskonton (Magic Link / Discord), interaktiv stadsoptimering med "Byt ut först"-coach, community-inmatning med moderatorroller samt engelska + Beta-värden.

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

### Arkitekturprinciper
* **En enda skalbar kodbas (Inga kodkloner):** Fler spel (*Rise of Cultures*, *Elvenar*) och länder (*EN*, *DE*, *Beta*) läggs in som data i tabellerna `spel` och `lander` i stället för att klona kodbasen.
* **Strikt 3NF-normalisering av spelare & världar:** Mellantabellen `spelar_varldar` med `PRIMARY KEY (spelare_id, varld_id)` gör att en spelare kan finnas i flera världar samtidigt, men tillhöra **max ett imperium per värld**.
* **Spelspecifika byggnadstabeller:** Plattformens kärna är gemensam, medan varje spels unika strids-/kulturmatematik bor i spelspecifika tabeller (`foe_byggnader`, `roc_byggnader`).
* **Sverige-fokus på råstrider, globalt fokus på Byggnadsanalys & Min Stadsprofil:** Stridsstatistiken hålls fokuserad på `SE1`–`SE5` för maximal snabbhet, medan byggnadsverktygen översätts till engelska och kompletteras med Beta-värden.

```text

## Nuläge (december 2026)

### På plats
- Stridsstatistik för SE1–SE5 samt Världskampen.
- Stridsindex låst till `((totStrider / aktivaDagar) / 100) * median((strider / points) * 100000)` + rullande 3-dagarsläge.
- Kvantum (`kvantum_logg`, 10 QI = 1 strid) inbakat i Imperier, Duellen, Höjdpunkter och Serverpuls.
- 3NF-grund (`spel`, `lander`, `spelar_varldar`, `user_profiler`, `user_stad`) och `vy_spelare_sasong` kopplad mot `spelar_varldar`.
- Magic Link-inloggning (`js/api.js`, `js/auth.js`) och enkel stadslista (`js/city.js`, `vy_user_stad_analys`).

### Medvetet parkerat
- `refresh_token`, startvärld från `vald_varld` och att `vaxlaToppPanel()` stänger `#panelAuth`.
- Ombyggnad av `byggnader` (era-tabell, MB-nivåer, mallar) tills målbilden är tydligare.
- Community-inmatning, moderering, gästspärr, engelska och fler spel.

### Beslut att inte riva upp i onödan
- Rör inte formeln i `js/reports/stridsindex.js`.
- `qi_points` är ackumulerad omgångsställning (läs senaste datum `<= tillDatum`); `points_change` är dagsökning.
- `byggnader.namn` hålls rent från parenteser; `era` bor i egen kolumn.

  ┌─────────────────────────┐       ┌─────────────────────────┐
  │        🎮 spel          │       │       🌍 lander         │
  │ 🔑 id ('foe','roc',...) │       │ 🔑 id ('se','en','beta')│
  │    namn, aktiv          │       │    namn, sprak_kod      │
  └────────────┬────────────┘       └────────────┬────────────┘
               └────────────────┬────────────────┘
                                ▼
               ┌─────────────────────────────────┐
               │           🗺️ varldar            │
               │ 🔑 id ('se1'..'se5','en1','zz1')│
               │ 🔗 spel_id, 🔗 land_id          │
               │    namn, aktiv                  │
               └────────────────┬────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
┌───────────────┐   ┌───────────────────────┐   ┌───────────────┐
│ 🛡️ imperier   │   │  🔗 spelar_varldar    │   │ 🏆 sasonger   │
│ 🔑 varld_id   │◄──┤ 🔑 spelare_id (FK)    │   │ 🔑 varld_id   │
│ 🔑 id         │   │ 🔑 varld_id (FK)      │   │ 🔑 id         │
│    namn       │   │ 🔗 imp_id (Max 1/vld!)│   │    namn, start│
└───────────────┘   │    tidsalder, poang   │   └───────┬───────┘
                    └───────────▲───────────┘           │
                                │                       ▼
                    ┌───────────┴───────────┐   ┌───────────────┐
                    │      👤 spelare       │   │ ⚔️ stridslogg │
                    │ 🔑 id (Global per     │◄──┤ 🔑 varld_id   │
                    │       spel & land)    │   │ 🔑 datum      │
                    │ 🔗 spel_id, land_id   │   │ 🔑 spelare_id │
                    │    namn               │   │ 🔗 sasong_id  │
                    └───────────────────────┘   │ 🔗 imp_id     │
                                                │    strider    │
                                                └───────────────┘

  ═══════════════════ ANVÄNDARE, ROLLER & MIN STADSPROFIL ═══════════════════

  ┌─────────────────────────────────┐       ┌─────────────────────────────────┐
  │       🪪 user_profiler          │       │         🏙️ user_stad            │
  │ 🔑 user_id (FK -> auth.users)   │◄──────┤ 🔑 id (serial)                  │
  │    visningsnamn                 │       │ 🔗 user_id (FK -> user_profiler)│
  │ 🔗 spel_id, land_id, varld_id   │       │ 🔗 byggnad_id (FK -> foe_byggn.)│
  │    vald_era ('Rymdhubben')      │       │    antal (t.ex. 6 st)           │
  │    roll ('user'|'mod'|'admin')  │       │    egen_anteckning              │
  │    ar_supporter (boolean)       │       └────────────────┬────────────────┘
  └─────────────────────────────────┘                        │
                                                             ▼
  ┌─────────────────────────────────┐       ┌─────────────────────────────────┐
  │      🏰 foe_byggnader           │──────►│     📊 vy_user_stad_analys      │
  │ 🔑 id, UNIQUE (namn, era)       │       │ ⚡ Total yta, snitt-Eff/ruta,   │
  │    verifierad (bool), skapad_av │       │    ISF/Kvantum & svagaste       │
  │    12x strids-%, 4x kvantum, fp │       │    byggnader att byta ut först  │
  └─────────────────────────────────┘       └─────────────────────────────────┘
```

### Etapp- och Tidsplan inför v3.0 (Uppskattad byggtid: ~16–22 timmar)
- [ ] **Pass 1 – Databasnormalisering & Migrering (~3–4 tim):** Skapa `spel`, `lander`, `spelar_varldar`, `user_profiler` och `user_stad`. Migrera nuvarande `spelare` utan driftstopp, uppdatera `vy_spelare_sasong`, `js/data.js` och 1-klicks bokmärket.
- [ ] **Pass 2 – Användarkonton & Inloggning (`js/auth.js`, ~3–4 tim):** Supabase Auth (Magic Link / Discord), profilmeny (spel, land, värld, tidsålder, favoritimperier) samt gästspärr (5 fria sökningar/dueller).
- [ ] **Pass 3 – 🏙️ Min Stadsprofil & Optimerings-coach (`js/city.js`, ~4–5 tim):** Interaktiv stadsinventering per tidsålder och SQL-vyn `vy_user_stad_analys` som beräknar stadens snitt-*Eff/ruta* och listar de 3 svagaste byggnaderna att byta ut först.
- [ ] **Pass 4 – Community-byggnader & Moderator-flöde (~2,5–3 tim):** Användarinmatning av nya byggnader per era (`verifierad = false`) + godkännande-kö i `admin.html` för admins och moderatorer (`mod`).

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

foeuyih.github.io/
│
├── index.html                 # Huvudportal (utökad med Spel/Land-väljare, Profilmeny & Min Stadsprofil)
├── admin.html                 # Admin- & Moderatorpanel (godkänna community-byggnader & supporter-status)
├── README.md                  # Projektdokumentation & databasritning
│
├── css/
│   └── style.css              # Mörkt tema, stadsprofil-kort & supporter-badges
│
├── js/
│   ├── config.js              # Supabase URL & publik nyckel
│   ├── lang.js                # [NY v3.0] Språkstöd & översättningar (Svenska / Engelska)
│   ├── auth.js                # [NY v3.0] Magic Link / Discord-inloggning, användarprofil & gästspärr
│   ├── data.js                # Uppdaterad för 3NF (spel -> lander -> varldar -> spelar_varldar)
│   ├── app.js                 # Applikationsmotor & navigering
│   ├── utils.js               # Gemensamma formaterings-, median-, namn- och fotnotsfunktioner
│   ├── charts.js              # SVG-linjediagram (Stridskurvor & Serverpuls)
│   ├── buildings.js           # Byggnadsanalys, era-filter, duell & community-inmatning
│   ├── city.js                # [NY v3.0] Min Stadsprofil & "Byt ut först"-optimerings-coach
│   ├── chat.js                # Lagchatt med Supporter-badge & spam-skydd
│   ├── admin.js               # Rollhantering (admin/mod), säsonger & chattmoderering
│   ├── admin-buildings.js     # Byggnadskalkylator, massimport & verifieringskö
│   └── reports/               # 9 enskilda rapportmoduler (med i18n-stöd)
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
├── pages/
│   ├── sv/                    # Svenska handbokssidor (imperium, isf, ie, kvantum, hjalp, om...)
│   └── en/                    # [NY v3.0] Engelska handboks- & infosidor för internationell publik
│
└── assets/
    └── uyih.jpg
