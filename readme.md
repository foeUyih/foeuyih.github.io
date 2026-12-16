# ⚔️ FoE Stridsstatistik & Analysportal (SE1–SE5)

En modulär fullstack-plattform byggd i ren **HTML5, CSS3 och modern JavaScript (ES6+)** med **Supabase (PostgreSQL)** som backend för att analysera dagliga stridsinsatser, imperieutveckling, serverpuls och byggnadseffektivitet i **Forge of Empires** – konstruerad för att skala till flera spel och länder i en och samma kodbas.

🌐 **Live-portal:** [https://github.io](https://github.io)

---

## 📜 Utvecklingshistorik (Från kalkylblad till skalbar analysmotor)

* **v1.0 – Grundportalen & Google Sheets:** Startade som ett verktyg för SE5 (*East-Nagach*) kopplat mot Google Kalkylark och Google Apps Script, med kopieringsklara stridsrapporter för spelets meddelandecenter och ett 1-klicks bokmärke mot ForgeDB.
* **v1.2 – Modularisering & Visuell Analys:** Koden delades upp i rena moduler med ett ansvar per fil (`js/reports/`, `pages/`). Utökades med 8 olika stridsrapporter, SVG-baserade linjediagram (*Stridskurvor* och *Serverpuls* med medelvärde och median), 2-timmars lokal cache samt en 7-delad *Spelhandbok*.
* **v1.5 – Migrering till Supabase & Multi-World:** Hela databasen flyttades från Google Sheets till **PostgreSQL i Supabase** med stöd för samtliga 5 svenska världar (**SE1–SE5**), sammanslagen **🌍 Världskampen**, säker **Adminpanel (`admin.html`)** med Supabase Auth, realtidschatt, automatisk namnstädning (`renaNamn`) samt **Global Byggnadsanalys & Byggnadsduell**.
* **v2.0 – Normaliserad Byggnadsdatabas, Servervyer & 1-klicks Sverige-synk:** Normaliserad byggnadstabell med tidsålder (`era`), uppdelad Kvantum-bonus i 4 kolumner, serverberäknade PostgreSQL-vyer (`vy_byggnader`, `vy_serverpuls_dag`, `vy_imperie_dag`, `vy_spelare_sasong`), spam-skyddad chatt-trigger, massimport av byggnader samt 1-klicks synk för hela Sverige (`SE1`–`SE5`) samtidigt från ForgeDB.
* **v3.0 – Normaliserad Multi-Game-kärna, Min Stadsprofil & Community-databas *(Pågående – ~85 % klart)*:** 3NF-normalisering med `spel` → `lander` → `varldar` → `spelar_varldar` (flera världar per spelare, max 1 imperium per värld), personliga gratiskonton (Magic Link + lösenord), 1-klicks **FoE Helper JSON-import** med personliga MB-nivåer, interaktiv stadsoptimering med **⚡ Snabbbyggare** och coach, community-inmatning med granskningsflöde (`⚠️` → `✅`), Kvantum-integration samt förberedd skalning till fler språk.

---

## ✅ Funktioner i drift

### 📊 8 Kopieringsklara Rapporter + Världskampen & Kvantum
* **Imperier (`js/reports/imperier.js`):** Dagens strider och periodens totaler med aktiva spelare, stjärnmarkering (`⭐`), valfria parenteser `( )` samt Kvantum-topplista (`🌀 Kvantum`).
* **Lag-snitt (`js/reports/lagsnitt.js`):** Snitt strider per aktiv krigare och dag samt imperiets procentuella andel av serverns totala strider.
* **Spelare (`js/reports/spelare.js`):** Individuell topplista med dagsstrider, totalstrider och antal aktiva dagar.
* **Stridsindex (`js/reports/stridsindex.js`):** Viktat effektivitetsindex baserat på strider i förhållande till rankingpoäng (mediankvot) + rullande 3-dagarsläge.
* **Höjdpunkter (`js/reports/hojdpter.js`):** Automatisk sammanfattning av periodens dominant, bredaste trupp, högsta lagsnitt, stridskung, dagens raket, serverns totala strider samt Kvantum-dominant och dagens Kvantum-raket.
* **Laguppställning (`js/reports/medlemmar.js`):** Total rankingpoäng per imperium, antal medlemmar, aktiva krigare samt fullständig spelarlista vid val av 1–2 lag.
* **Rivalduellen (`js/reports/duell.js`):** Direkt jämförelse mellan två imperier (dagsstrider, totaler, aktiva krigare, dagssnitt, vunna dagar samt Kvantum).
* **Formkurvan (`js/reports/formkurva.js`):** Identifierar spelare som överträffar sitt eget tidigare säsongssnitt mest under valt datum.
* **🌍 Världskampen (`SE1`–`SE5`):** Slår samman samtliga fem svenska servrar och jämför imperier, spelare och servrar sida vid sida.

### 📈 Grafer, Byggnadsanalys, Min stad & Spelhandbok
* **Stridskurvor & 💓 Serverpuls (`js/charts.js` & `js/reports/varldskamp.js`):** Interaktiva SVG-grafer över imperier per dag, ackumulerad total, serveraktivitet (medel, median & *🌀 Kvantum / dag*) som följer vald säsong och datumintervall.
* **🏰 Global Byggnadsanalys & ⚔️ Byggnadsduell (`js/buildings.js`):** Klickbar kolumnsortering (`Eff/r`, `ISF E/R`, `🔴 ISF Röd`, `🔵 ISF Blå`, `🔴 QI Röd`, `🔵 QI Blå`, `FP (FP/r)`, `Skattis`), direktduell, **📋-mallknapp** direkt i katalogen och utfällbar guide (`pages/byggnader-info.html`).
* **🏙️ Min stad & FoE Helper JSON-import (`js/city.js`):** Personlig stadsinventering med **📂 1-klicks FoE Helper JSON-import** (läser verklig MB-nivå och exakta bonusar personligt i `user_stad` + listar saknade byggnader med 1-klicks `➕ Lägg till`), `+1/−1`, **⚡ Snabbbyggare**, spärr för `antal > 1` på Mäktiga Byggnader (`MB`), svävande toast-kvitto + tvåstegs-radering, smart coach, egna byggnadsförslag (`⚠️`) och mallkopiering (`📋`).
* **⚔️ Spelhandbok & Info (`pages/`):** 10 fristående HTML-mallar (*Imperium*, *ISF*, *IE*, *Kvantum*, *Bosättningar*, *PvP-arena*, *Event*, *Hjälp*, *Om* och *Byggnadsguide*).
* **🛡️ Adminpanel & 1-klicks Sverige-bokmärken (`admin.html`, `js/admin.js`):** Supabase Auth, säsongshantering, byggnadsgranskning (`⚠️` → `✅`), chattmoderering samt 1-klicks synk för strider och Kvantum över hela Sverige (`SE1`–`SE5`) med automatisk spårbarhet i `import_logg`.
---

## 🚀 Roadmap & Arkitektur för Version 3.0

### Arkitekturprinciper
* **En enda skalbar kodbas (Inga kodkloner):** Fler språk (`EN`, `DE`) och ev. spel läggs in via språklexikon (`js/lang.js`) och databasrader i stället för att klona kodbasen.
* **Strikt 3NF-normalisering av spelare & världar:** Mellantabellen `spelar_varldar` med `PRIMARY KEY (spelare_id, varld_id)` gör att en spelare kan finnas i flera världar samtidigt, men tillhöra **max ett imperium per värld**.
* **Ren katalog med personliga MB-värden:** `byggnader` hålls ren från nivå-spam (~100 rader med `Rymdhubben` som måttstock och `foe_entity_id`-koppling), medan spelarens exakta MB-nivå (`egen_niva`) och personliga bonusar (`egen_bonus`) lagras på individraden i `user_stad`.
* **Sverige-fokus på råstrider, globalt fokus på Byggnadsanalys & Min Stadsprofil:** Stridsstatistiken hålls fokuserad på `SE1`–`SE5` för maximal snabbhet, medan byggnadsverktygen kan översättas till engelska i ett senare skede.

```text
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
               │    namn, aktiv, senaste_import  │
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
  │ 🔗 spel_id, land_id, varld_id   │       │ 🔗 byggnad_id (FK -> byggnader) │
  │    vald_era ('Rymdhubben')      │       │    antal (max 1 för MB)         │
  │    roll ('user'|'mod'|'admin')  │       │    egen_niva, egen_bonus (jsonb)│
  │    ar_supporter (boolean)       │       └────────────────┬────────────────┘
  └─────────────────────────────────┘                        │
                                                             ▼
  ┌─────────────────────────────────┐       ┌─────────────────────────────────┐
  │      🏰 byggnader               │──────►│     📊 vy_user_stad_analys      │
  │ 🔑 id, UNIQUE (namn, era)       │       │ ⚡ Total yta, snitt-Eff/ruta,   │
  │    foe_entity_id, verifierad    │       │    ISF/Kvantum, personliga MB & │
  │    12x strids-%, 4x kvantum, fp │       │    svagaste att byta ut först   │
  └─────────────────────────────────┘       └─────────────────────────────────┘
```

### Etapp- och Tidsplan inför v3.0

- [x] **Pass 1 (Del A) – Databasnormalisering & Migrering:** Skapat `spel`, `lander`, `spelar_varldar`, `user_profiler` och `user_stad`. Migrerat `spelare` utan driftstopp och uppdaterat `vy_spelare_sasong`, `js/data.js` och 1-klicks bokmärket.
- [x] **Pass 2 (Del A) – Användarkonton & Inloggning (`js/api.js`, `js/auth.js`):** Supabase Auth (Magic Link + e-post/lösenord), tyst `refresh_token`-förnyelse, profilmeny och automatisk startvärld (`foe_vald_varld`). *(Gästspärr medvetet parkerad).*
- [x] **Pass 3 (Del A) – 🏙️ Min Stadsprofil, Optimerings-coach & FoE Helper JSON-import (`js/city.js`):** Stadsinventering mot `vy_user_stad_analys` med klickbar kolumnsortering, **📂 1-klicks FoE Helper JSON-import** (med personliga MB-nivåer & bonusar + 1-klicksförslag för saknade byggnader), `+1/−1`-knappar, **⚡ Snabbbyggare**, MB-spärr (`max 1×`), svävande toast-kvitto + tvåstegs-radering samt smart coach.
- [x] **Pass 4 (Del A) – Community-byggnader & Granskningsflöde (`js/buildings.js`, `js/city.js`, `admin.js`):** Användarinmatning (`➕ Ny byggnad`), mall-kopiering (`📋` i både *Byggnader* och *Min stad*), redigering av egna förslag (`⚠️`) samt godkännande- och raderingsflöde i `admin.html`.
- [ ] **Slutförande till komplett svensk v3.0 (~10–14 tim, jan–feb 2027):** Se Pass 1–5 i färdplanen nedan.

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
│   ├── data.js                # Datahämtning, multi-world, admin-importtid & 2h cachespärr
│   ├── app.js                 # Applikationsmotor (säsonger, datumfilter, påminnelse & fliknavigering)
│   ├── utils.js               # Gemensamma formaterings-, median-, namn- och fotnotsfunktioner
│   ├── charts.js              # SVG-linjediagram (Stridskurvor, Serverpuls & Kvantum/dag)
│   ├── buildings.js           # Publik Byggnadsanalys (klickbar sortering, duell, 📋-mall & utfällbar guide)
│   ├── city.js                # Min stad (FoE Helper JSON, personliga MB, Snabbbyggare, coach & toast-kvitto)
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

## ✅ Nuläge (16 december 2026 — ~85 % av slutmålet)

### På plats och verifierat i drift
* **Strider & Rapporter (100 %):** SE1–SE5 samt Världskampen (med `localStorage`-kvotskydd), låst Stridsindex (`((totStrider / aktivaDagar) / 100) * median((strider / points) * 100000)` + rullande 3-dagarsläge), dueller, kurvor och Serverpuls (följer vald säsong och datumintervall).
* **Importspårbarhet & Statusrad (100 %):** Ny tabell `import_logg` + PostgreSQL-trigger som synkar `varldar.senaste_import` vid varje körning av strids- och Kvantum-bokmärket. Statusraden visar relativ tid (`✅ [SE1–SE5] Uppdaterad i dag 14:32 • 4 844 spelare, 1 545 lag`).
* **Säsongsschema & Automatik (95 %):** Jul- och nyårsschemat (`M02_1`, `S02_1`, `M02_2`, `S02_2`) förinlagt för `se1`–`se5` enligt exakt 11+3-dagarsregel. Framtida säsonger döljs automatiskt tills startdatumet inträffar, import-bokmärket väljer rätt säsong via `start_datum=lte.${datum}`, och admin-påminnelse tänds 3 dagar före sista säsongens slut.
* **Kvantum / QI (95 %):** `kvantum_logg` (10 QI = 1 strid) inbakat i Imperier, Duellen, Höjdpunkter och Serverpuls (`🌀 Kvantum / dag` rensad från `Tier X` i alla utskrifter).
* **Databas & Konto (100 %):** 3NF-struktur (`spelar_varldar`, `user_profiler`, `user_stad`), Magic Link + lösenordsinloggning, tyst `refresh_token`-förnyelse, startvärld (`foe_vald_varld`) och RLS.
* **Byggnadsanalys & Min stad (v1.5 — i skarp testning):**
  * **📂 1-klicks FoE Helper JSON-import:** Läser `CityMapData` + filens svenska byggnadslexikon, slår ihop dubbletter, ersätter nuvarande stad säkert, hämtar spelarens verkliga MB-nivåer & bonusar (`egen_niva`, `egen_bonus`) och listar saknade byggnader med 1-klicks `➕ Lägg till` (förifyllt namn, yta & vägkrav).
  * **Katalog & Mallar:** Referensera `Rymdhubben`, klickbar kolumnsortering i både *Byggnader* och *Min stad*, **📋-mallknapp** på varje rad i *Byggnader* (öppnar inloggning med tydligt meddelande om utloggad), **⚡ Snabbbyggare**, spärr för `antal > 1` på *MB*, svävande toast-kvitto + tvåstegs-radering samt smart coach.

---

## 🗺️ Färdplan till slutmål v3.0 (~10–14 timmar kvar, jan–feb 2027)

| Pass | Fokus | Estimat | Planerad tid |
| :--- | :--- | :--- | :--- |
| **Pass 0: Skarp testperiod** | Daglig strids- och QI-import; fyll på saknade byggnader som dyker upp via JSON-importen | 0 tim | **14 dec – 5 jan** |
| **Pass 1: Svensk liga, Jämbördiga rivaler & Auto-säsonger** | **🎯 Jämbördiga rivaler (±3 runt `⭐ Eget lag`)** i **både ISF och QI** med server-tagg `(SE5)` över hela Sverige, utfällbar **QI-omgångsväljare** kopplad till befintliga Från/Till-datum, QI-sortering/rank-pilar/duell/5-raders chattkvitto, mästerskapsvy (`championships`), import-historik i `admin.html` samt auto-skapande av ISF/mellansäsonger vid import | ~3,5–5 tim | **Vecka 2 (jan)** |
| **Pass 2: Rivningsbänken, Era-faktor & Byt-simulator** | **3-stegs snabbstart** för mobilspelare (*Startmall* + *"Rivningsbänken" med 10–15 svagaste byggnader* + `+1`-knappar i Snabbbyggaren), **Era-multiplikator (`ERA_FAKTOR`)** så spelare i alla 25 tidsåldrar får skalade siffror från `Rymdhubben`, **Byt-simulator** (*"Jag vann X – vad ska ut?"*), flagga tidsbegränsade byggnader (`⏳`) + SQL-auto-rensning av gamla `⚠️`-förslag (>14 dgr) | ~3–4 tim | **Vecka 3 (jan)** |
| **Pass 3: Egen flik för *Min stad*, Skattis-summa & Kodstädning** | Lyft ut *Min stad* till egen huvudflik med full bredd, multiplicera **Skattis med `antal`** + visa total Skattis i summeringsraden, samt dela upp `js/city.js` i tre moduler | ~2–3 tim | **Vecka 4 (jan)** |
| **Pass 4: Mäktiga Byggnader (MB) – Finputs** | Separat MB-jämförelsevy per nyckelnivå + möjlighet att redigera sin personliga MB-nivå manuellt i *Min stad* utan att skräpa ner katalogen | ~1–1,5 tim | **Vecka 5 (feb)** |
| **Pass 5: Slutputs, Räknare & Kaffeknapp** | Kakfri besöksräknare + 1 rad i `om.html`, diskret `☕ Bjud på en kaffe` (`PayPal.me` Business / Ko-fi) + sista puts i Spelhandboken (inkl. tipset *"Alla säsonger + valfritt datumintervall"*) | ~1–1,5 tim | **Vecka 6 (feb)** |

---

## 📅 Säsongsschema & Automatiseringsregel (ISF + QI)

* **ISF-mästerskap:** 6 säsonger per mästerskap (`S01_1`–`S01_6`, därefter `S02_1`–`S02_6`). Aktiv säsong: torsdag–söndag (**11 stridsdagar** i ForgeDB).
* **Mellansäsong:** Måndag–onsdag (**3 stridsdagar**), döps efter *kommande* ISF-säsong (`M02_1` före `S02_1`).
* **Kvantum (QI):** Styr *inte* säsongsmenyn – väljs i en utfällbar **Omgångsväljare** (`basStart = 2026-12-10` = `QI_01`, **+14 dagar** per omgång, to–sö 11 stridsdagar aktiv, må–on 3 dagar vila) som sätter befintliga **Från/Till-datum**.

| Typ | ID | Visningsnamn | Start | Slut (sista stridsdag) | Kvantum i bakgrunden |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ISF** | `S01_6` | Säsong 1-6 | 2026-12-03 | 2026-12-13 (11 dgr) | `QI_01` startar 2026-12-10 |
| **Mellan** | `M02_1` | Mellansäsong 2-1 | 2026-12-14 | 2026-12-16 (3 dgr) | `QI_01` pågår |
| **ISF** | `S02_1` | Säsong 2-1 | 2026-12-17 | 2026-12-27 (11 dgr) | `QI_01` slut 20 dec • `QI_02` start 24 dec |
| **Mellan** | `M02_2` | Mellansäsong 2-2 | 2026-12-28 | 2026-12-30 (3 dgr) | `QI_02` pågår |
| **ISF** | `S02_2` | Säsong 2-2 | 2026-12-31 | 2027-01-10 (11 dgr) | `QI_02` slut 3 jan • `QI_03` start 7 jan |
| **Mellan** | `M02_3` | Mellansäsong 2-3 | 2027-01-11 | 2027-01-13 (3 dgr) | `QI_03` pågår |
| **ISF** | `S02_3` | Säsong 2-3 | 2027-01-14 | 2027-01-24 (11 dgr) | `QI_03` slut 17 jan • `QI_04` start 21 jan |

---

## 🔒 Beslut & Principer att hålla fast vid
* **Rör inte stridsindexformeln** i `js/reports/stridsindex.js`.
* **Rymdhubben som referensera + Era-faktor:** Lagra aldrig `100 byggnader × 25 eror` i databasen; skala värdena per era i webbläsaren.
* **Ren MB-katalog + personliga `user_stad`-värden:** Lagra bara referensnivåer i `byggnader` och spara spelarens exakta nivå/bonusar i `user_stad`.
* **Behåll 1-klicks bokmärket:** ForgeDB har bot-skydd, så schemalagd serverhämtning är bortvald.
* **Kvantum-klockan:** `qi_points` ackumuleras över omgångar; `points_change` är den exakta dagsökningen (`10 QI = 1 strid`).

---

## 📓 Datadagbok (Historik & Testperiod)

| Datum | Område | Vad hände / skavde | Åtgärd / Status |
| :--- | :--- | :--- | :--- |
| 2026-12-10 | Drift & Katalog | `SAS` sammanslaget med `Rymdhubben` (82 rader), referensetikett tillagd i `js/buildings.js`, testperiod för `QI_01` startad | Klart |
| 2026-12-11 | Kvantum | `QI_01` dag 1 importerad; `qi_points` ackumuleras över omgångar medan `points_change` visar exakt dagstakt | Behåll som nu |
| 2026-12-11 | Cache | `foe_sb_cache_kamp` slog i 5 MB `localStorage`-tak; åtgärdat med `try/catch`-rensning i `js/data.js` | Klart |
| 2026-12-11 | Byggnader & Stad | Hela kedjan (`⚠️` förslag, `📋` mall, `✏️` redigering, `✅` godkännande, `⚡` Snabbbyggare, `pages/byggnader-info.html`) verifierad | Klart |
| 2026-12-14 | Säsonger & Stad | Förinlagt `M02_1`–`S02_2`, dolt framtida säsonger i menyn + admin-påminnelse, spärrat MB till max `1×` samt lagt in svävande toast & tvåstegs-radering i *Min stad* | Klart |
| 2026-12-15 | Serverpuls & QI | Kopplat *Serverpuls* till vald säsong/datum, rensat `Tier X` ur alla Kvantum-utskrifter, låst 11+3-dagarsregel och fixat `start_datum=lte.${datum}` i import-bokmärket | Klart |
| 2026-12-16 | Statusrad, Mallar & JSON-import | Byggt `import_logg` + trigger för riktig admin-importtid (`Uppdaterad i dag HH:MM`), lagt `📋`-mallknapp i *Byggnader* (med utloggad-spärr), byggt **1-klicks FoE Helper JSON-import** med personliga MB-nivåer (`egen_niva`/`egen_bonus`) samt fixat väganslutning på *Stjärnkrigsskepp* | Klart |
| | | | |
