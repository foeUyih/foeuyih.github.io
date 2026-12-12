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

### Etapp- och Tidsplan inför v3.0

- [x] **Pass 1 – Databasnormalisering & Migrering:** Skapat `spel`, `lander`, `spelar_varldar`, `user_profiler` och `user_stad`. Migrerat `spelare` utan driftstopp och uppdaterat `vy_spelare_sasong`, `js/data.js` och 1-klicks bokmärket.
- [x] **Pass 2 – Användarkonton & Inloggning (`js/api.js`, `js/auth.js`):** Supabase Auth (Magic Link + e-post/lösenord), tyst `refresh_token`-förnyelse, profilmeny och automatisk startvärld (`foe_vald_varld`). *(Gästspärr medvetet parkerad).*
- [x] **Pass 3 – 🏙️ Min Stadsprofil & Optimerings-coach (`js/city.js`):** Stadsinventering mot `vy_user_stad_analys` med klickbar kolumnsortering, `+1/−1`-knappar, **⚡ Snabbbyggare** samt smart coach för svagaste byggnader och bästa saknade i `Rymdhubben`.
- [x] **Pass 4 – Community-byggnader & Granskningsflöde (`js/buildings.js`, `js/city.js`, `admin.js`):** Användarinmatning (`➕ Ny byggnad`), mall-kopiering (`📋`), redigering av egna förslag (`⚠️`) samt godkännande- och raderingsflöde i `admin.html`.
- [ ] **Pass 5 – Färdigställande av Byggnadsanalys & Kvantum-kvitton (~10–15 tim, jan–feb 2027):** Se detaljerad färdplan nedan.

---

## 📁 Nuvarande Filstruktur (`foeuyih.github.io`)

```text
foeuyih.github.io/
│
├── index.html                 # Huvudportal (kontrollpanel, konto, rapporter, kurvor, byggnader, handbok & chatt)
├── admin.html                 # Admingränssnitt (Supabase Auth, säsonger, byggnadsgranskning & moderering)
├── README.md                  # Projektdokumentation, arkitekturritning, färdplan & datadagbok
│
├── css/
│   └── style.css              # Mörkt tema & responsiv layout
│
├── js/
│   ├── config.js              # Supabase URL & publik nyckel
│   ├── api.js                 # Supabase REST-klient (GET, UPSERT, DELETE med auth-token)
│   ├── auth.js                # Magic Link + lösenordsinloggning, refresh_token & profilsynk
│   ├── data.js                # Datahämtning, multi-world & 2h cachespärr med 5 MB-kvotskydd
│   ├── app.js                 # Applikationsmotor (säsonger, datum, filter & fliknavigering)
│   ├── utils.js               # Gemensamma formaterings-, median-, namn- och fotnotsfunktioner
│   ├── charts.js              # SVG-linjediagram (Stridskurvor, Serverpuls & Kvantum/dag)
│   ├── buildings.js           # Publik Byggnadsanalys (klickbar sortering, duell & utfällbar guide)
│   ├── city.js                # Min stad (+1/−1, Snabbbyggare, coach, egna förslag & mallar)
│   ├── chat.js                # Lagchatt (Supabase REST + PostgreSQL spam-skydd)
│   ├── admin.js               # Inloggning, säsonger, byggnadshantering (⚠️ -> ✅) & chattmoderering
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
├── pages/                     # Statiska HTML-mallar för Spelhandbok, Hjälp, Om & Byggnadsguide
│   ├── hjalp.html
│   ├── om.html
│   ├── byggnader-info.html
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

---

## ✅ Nuläge (11 december 2026 — ~75 % av slutmålet)

### På plats och verifierat i drift
* **Strider & Rapporter (100 %):** SE1–SE5 samt Världskampen (med `localStorage`-kvotskydd), låst Stridsindex (`((totStrider / aktivaDagar) / 100) * median((strider / points) * 100000)` + rullande 3-dagarsläge), dueller, kurvor och Serverpuls.
* **Kvantum / QI (95 %):** `kvantum_logg` (10 QI = 1 strid) inbakat i Imperier, Duellen, Höjdpunkter och Serverpuls (`🌀 Kvantum / dag` verifierad mot Omgång 2 med `points_change`).
* **Databas & Konto (100 %):** 3NF-struktur (`spelar_varldar`, `user_profiler`, `user_stad`), Magic Link + lösenordsinloggning, tyst `refresh_token`-förnyelse, startvärld (`foe_vald_varld`), toppaneler som stänger varandra och RLS.
* **Admin- & Granskningsflöde (100 %):** Lägga till, redigera utan dubbletter, godkänna användarförslag (`⚠️` → `✅`) och radera byggnader.
* **Byggnadsanalys & Min stad (v1 — i skarp testning):**
  * Referensera `Rymdhubben` (`SAS` sammanslaget), klickbar kolumnsortering i både *Byggnader* och *Min stad* (`Eff/r`, `ISF E/R`, `🔴 ISF Röd`, `🔵 ISF Blå`, `🔴 QI Röd`, `🔵 QI Blå`, `FP (FP/r)`, `Skattis`) med färgpunkter i rak linje (`Att / Försv`).
  * **⚡ Snabbbyggare** för att lägga in/uppdatera många byggnader i ett enda anrop, plus snabba **`+` / `−`**-knappar på varje rad.
  * **Smart coach:** Visar de 3 svagaste byggnaderna i staden för vald kolumn (exkluderar *Mäktiga Byggnader*, inkluderar *Bosättningar*) samt de 3 starkaste saknade byggnaderna i `Rymdhubben`.
  * **Community-förslag & Mallar:** Inloggade kan föreslå saknade byggnader (`➕ Ny byggnad`) eller klona en godkänd byggnad som mall (`📋`) för ny nivå/uppgradering. Förslag märks med `⚠️` och kan redigeras av skaparen tills admin godkänner dem.
  * **Hjälp & Dokumentation:** Uppdaterade `pages/hjalp.html`, `pages/om.html` och ny detaljerad guide i `pages/byggnader-info.html` (utfällbar direkt i både *Byggnader* och *Min stad*).

### Medvetet parkerat (till januari–februari 2027)
* Tidsbegränsade byggnader, Byt-simulator och utbrytning av *Min stad* till egen huvudflik.
* Mäktiga Byggnader (MB) per nivå samt spärr för `antal > 1` på MB.
* Gästspärr, engelska (`pages/en/`, `js/lang.js`) och fler spel.

---

## 🗺️ Färdplan till slutmål (~10–15 timmar kvar, jan–feb 2027)

| Steg | Fokus | Estimat | Planerad tid |
| :--- | :--- | :--- | :--- |
| **0. Skarp testperiod** | Daglig strids- och Kvantum-import; samla observationer i datadagboken nedan | 0 tim | **11 dec – 5 jan** |
| **1. Kvantum-omgångar & Kvitton** | 5-raders sammanfattningskort (ISF & QI) för meddelandecentret + ev. omgångsfilter för QI | ~2–3 tim | **Vecka 2 (jan)** |
| **2. Byt-simulator & Specialbyggnader** | *"Jag vann byggnad X – vad ska ut för att ge plats?"*, flagga tidsbegränsade byggnader + sortera Snabbbyggaren efter vanligaste byggnader | ~3–4 tim | **Vecka 3 (jan)** |
| **3. Flytta ut *Min stad* & Kodstädning** | Egen huvudflik med full bredd utanför kontopanelen + dela upp `js/city.js` i mindre moduler | ~2–3 tim | **Vecka 4 (jan)** |
| **4. Mäktiga Byggnader (MB)** | Separat jämförelsevy per nivå (nyckelnivåer/kurva — aldrig 25 eror × 200 nivåer) + spärra `antal > 1` på MB | ~3–4 tim | **Vecka 5 (feb)** |
| **5. Slutputs & Handbok** | Fältanteckningar i Spelhandboken + sista UI-puts från datadagboken | ~1–2 tim | **Vecka 6 (feb)** |

---

## 🔒 Beslut & Principer att hålla fast vid
* **Rör inte stridsindexformeln** i `js/reports/stridsindex.js`.
* **Rymdhubben som referensera:** Håll katalogen samlad runt `Rymdhubben` i stället för att underhålla 25 separata eror. Skriv nivå/variant utan parenteser i `byggnader.namn`.
* **MB skalar med nivå, aldrig med era:** Lagra aldrig `eror × nivåer` för Mäktiga Byggnader.
* **Väg-regeln:** `vag` är `0` eller `1` (`storlek + vag::numeric` i `vy_byggnader`).
* **Kvantum-klockan:** `qi_points` ackumuleras över omgångar; `points_change` är den exakta dagsökningen (`10 QI = 1 strid`).
## 📅 Säsongsschema & Automatiseringsregel (ISF + QI)

### Namngivningsregel
* **ISF-mästerskap:** Varje mästerskap består av **6 säsonger** (`S01_1`–`S01_6`, därefter `S02_1`–`S02_6`, `S03_1`–`S03_6`...).
* **Aktiv ISF-säsong:** Torsdag–måndag (**12 kalenderdagar**, 11 aktiva dagar i spelet).
* **Mellansäsong:** Tisdag–onsdag (**2 kalenderdagar**) mellan två ISF-omgångar. Döps efter *kommande* ISF-säsong (`M02_1` / *Mellansäsong 2-1* före `S02_1`, `M03_1` före `S03_1` osv.).
* **Kvantum (QI):** Styra *inte* säsongsmenyn – räkna ut QI-omgång i bakgrunden från `tillDatum` med `basStart = 2026-12-10` (`QI_01`) och **+14 dagar** per omgång (to–må aktiv, ti–on vila).

### Spikat schema (Dec 2026 – Mar 2027)

| Typ | ID | Visningsnamn | Start | Slut | Kvantum i bakgrunden |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ISF** | `S01_6` | Säsong 1-6 | 2026-12-03 | 2026-12-14 | `QI_01` startar 2026-12-10 |
| **Mellan** | `M02_1` | Mellansäsong 2-1 | 2026-12-15 | 2026-12-16 | `QI_01` pågår |
| **ISF** | `S02_1` | Säsong 2-1 | 2026-12-17 | 2026-12-28 | `QI_01` slut 21 dec • `QI_02` start 24 dec |
| **Mellan** | `M02_2` | Mellansäsong 2-2 | 2026-12-29 | 2026-12-30 | `QI_02` pågår |
| **ISF** | `S02_2` | Säsong 2-2 | 2026-12-31 | 2027-01-11 | `QI_02` slut 4 jan • `QI_03` start 7 jan |
| **Mellan** | `M02_3` | Mellansäsong 2-3 | 2027-01-12 | 2027-01-13 | `QI_03` pågår |
| **ISF** | `S02_3` | Säsong 2-3 | 2027-01-14 | 2027-01-25 | `QI_03` slut 18 jan • `QI_04` start 21 jan |
| **Mellan** | `M02_4` | Mellansäsong 2-4 | 2027-01-26 | 2027-01-27 | `QI_04` pågår |
| **ISF** | `S02_4` | Säsong 2-4 | 2027-01-28 | 2027-02-08 | `QI_04` slut 1 feb • `QI_05` start 4 feb |
| **Mellan** | `M02_5` | Mellansäsong 2-5 | 2027-02-09 | 2027-02-10 | `QI_05` pågår |
| **ISF** | `S02_5` | Säsong 2-5 | 2027-02-11 | 2027-02-22 | `QI_05` slut 15 feb • `QI_06` start 18 feb |
| **Mellan** | `M02_6` | Mellansäsong 2-6 | 2027-02-23 | 2027-02-24 | `QI_06` pågår |
| **ISF** | `S02_6` | Säsong 2-6 | 2027-02-25 | 2027-03-08 | `QI_06` slut 1 mar • `QI_07` start 4 mar |
| **Mellan** | `M03_1` | Mellansäsong 3-1 | 2027-03-09 | 2027-03-10 | `QI_07` pågår |

---

## 📓 Datadagbok (Historik & Testperiod)

| Datum | Område | Vad hände / skavde | Åtgärd / Status |
| :--- | :--- | :--- | :--- |
| 2026-12-10 | Drift & Katalog | `SAS` sammanslaget med `Rymdhubben` (82 rader), referensetikett tillagd i `js/buildings.js`, testperiod för Kvantum Omgång 2 startad | Klart |
| 2026-12-11 | Kvantum | Omgång 2 dag 1 importerad; `qi_points` ackumuleras över omgångar medan `points_change` visar exakt dagstakt | Behåll som nu; utvärdera omgångsfilter i jan |
| 2026-12-11 | Cache | `foe_sb_cache_kamp` slog i 5 MB `localStorage`-tak; åtgärdat med `try/catch`-rensning i `js/data.js` | Klart |
| 2026-12-11 | Byggnader & Stad | Hela kedjan (`⚠️` förslag, `📋` mall, `✏️` redigering, `✅` godkännande, `⚡` Snabbbyggare, `pages/byggnader-info.html`) verifierad i drift | Klart |
| 2026-12-11 | Min stad | Upptäckt att man kan sätta `antal > 1` på Mäktiga Byggnader (MB) i staden | Spärra till max 1 i **jan (Steg 4)** |
| | | | |
| | | | |

## 🤖 Att göra: Automatisering & Minskat Admin (Januari 2027)

* **Behåll 1-klicks bokmärket för import:** ForgeDB kräver webbläsarverifiering (bot-skydd), så schemalagd serverhämtning (Cron/GitHub Actions) är medvetet bortvald.
- [ ] **Auto-skapa säsonger & mellansäsonger (Steg 1):** Låt importen automatiskt räkna ut och skapa saknade säsonger (`S02_1`–`S02_6`) och mellansäsonger (`M02_1`–`M02_6`) direkt från 14-dagarscykeln (`basStart = 2026-12-03` för ISF, `2026-12-10` för QI).
- [ ] **Synk-kvitto direkt i bokmärket (Steg 1):** Visa en tydlig sammanfattning efter körning (`SE1–SE5: X spelare • QI: Y imperier • 0 fel`) så man slipper dubbelkolla i Supabase SQL Editor.
- [ ] **Auto-rensning av övergivna byggnadsförslag (`⚠️`) (Steg 2):** SQL-funktion eller trigger som automatiskt rensar bort `verifierad = false`-byggnader äldre än 14 dagar som inte används i någon stad (`user_stad`).
- [ ] **Moderatorroll (`mod`) för betrodda spelare (Vid behov i vår):** Aktivera behörighet för `roll = 'mod'` i `user_profiler` så utvalda spelare kan klicka **✅ Godkänn** på nya eventbyggnader.

| **5. Slutputs, Handbok & Kaffeknapp** | Fältanteckningar i Spelhandboken, diskret `☕ Bjud på en kaffe` (`PayPal.me`-länk under kopierings-/analysvyerna) + ev. ☕-badge via `ar_supporter` | ~1–2 tim | **Vecka 6 (feb)** |
- [ ] **Stödlänk (`☕ Bjud på en kaffe` via PayPal.me) (Steg 5):** Lägg in en diskret frivillig kaffelänk utan motprestation (hobbynivå) under färdiga rapporter och i *Min stad*.
- [ ] **Kakfri besöksräknare + 1 rad i `pages/om.html` (Steg 5):** Lägg in Cloudflare Web Analytics eller GoatCounter (0 kr, inga cookies, ingen cookie-banner krävs) och nämn den kort under *Integritet* i `pages/om.html`.
- [ ] - [ ] **Bekräftelse & Toast-kvitto i Min stad (Pass 3):** Lägg till bekräftelsedialog vid borttagning (`✖` eller `−` ner till `0`) samt en kort grön statusrad ("✅ Sparat: 2× ...") när man lägger till eller uppdaterar antal.




