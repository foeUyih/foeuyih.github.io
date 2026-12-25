# ⚔️ FoE Stridsstatistik & Stadsanalys SE (v3.3)

Svensk statistik-, Kvantum- och stadsoptimeringsportal för **Forge of Empires (SE1–SE5)**. Byggd i ren **HTML5, CSS3 och Vanilla JavaScript (ES6+)** med **Supabase (PostgreSQL + REST API + Row Level Security)** som backend – 100 % reklamfri och 0 kr/mån i driftkostnad.

🌐 **Live-portal:** [https://github.io](https://github.io)  
🛡️ **Adminpanel:** [https://github.io](https://github.io)  
📜 **Utvecklingshistorik (19 nov – 25 dec 2026):** [`pages/historik.html`](pages/historik.html)

---

## 🚀 Funktioner i v3.3

### 1. Stridsstatistik & Kvantum (ISF & QI)
* **Samtliga 5 svenska världar (`SE1`–`SE5`) + `🌍 Världskampen`:** Jämför imperier och spelare både per server och sammanslaget över hela Sverige.
* **Automatisk säsongsspärr:** Kommande/tomma säsonger döljs automatiskt i menyn tills första stridsraden importerats.
* **Chattvänliga rapporter med 1-klickskopiering:**
  * **🏆 Imperier & Lag-snitt:** Daglig och total stridsstatistik, snitt per aktiv krigare samt **🎯 Jämbördiga rivaler (±3 runt `⭐ Eget lag`)** med valfri delkopiering (*Kopiera allt* | *Topplista* | *Rivaler*).
  * **🌀 Kvantum (SE1–SE5 & Server):** Hela Sveriges QI-rankning, omvandling (`10 QI = 1 strid`), ±3 rivaler och Topp 5-chattkvitto.
  * **⚔️ Spelare, Stridsindex, Höjdpunkter, Duellen & Formkurvan:** Viktat stridsindex relativt stadspoäng, rullande 3-dagars formkurva samt periodens höjdpunkter.
* **📈 Interaktiva Kurvor (`chart-engine.js` + `charts.js`):**
  * Underflikar för **🏆 Imperier**, **🌀 Kvantum**, **⚔️ Spelare** och **💓 Serverpuls** (totalstrider, aktiva krigare, medel/median per krigare, serverjämförelse och Kvantum/dag).
  * Växla mellan **Topp-lista** och **Mina rivaler (±3)**, **Dag för dag**, **Ackumulerat** eller **Långtidstrend över säsonger** med klickbara legend-brickor och snabba hovringsrutor.

### 2. Byggnadsanalys & Min stad
* **3 sätt att komma igång:**
  * **💻 PC (`FoE Helper`):** Direktimport av hela staden och personliga MB-nivåer (`egen_niva` / `egen_bonus`) via JSON-fil.
  * **📱 Mobil (`⚡ Snabbbyggare`):** Enkel `+ / −`-lista för att snabbt lägga in dina svagaste byggnader.
  * **🏗️ 3 färdiga startmallar:** *Slagfält & Strid*, *Allround* och *Utvecklingsstad*.
* **Full bonusberäkning & Kompakt vy:**
  * Automatisk tidsåldersmultiplikator över 23 eror (med **Rymdhubben = 100 %** som referens).
  * ISF (Röd/Blå Attack & Försvar), IE, Kvantum (QI Röd/Blå + `⚡ QI-åtg/h`), FP, FP/ruta, Skattis samt `⏳`-markering för tidsbegränsade byggnader och klickbara `ℹ️`-bubblor för specialbonusar.
  * **📱 Kompakt tabell / 🖥️ Alla kolumner:** Döljer detaljkolumner och slår ihop Röd/Blå totaler på smal skärm.
* **🔄 Byt-simulator & 🔗 Delningslänk:**
  * Räkna ut exakt yta- och bonusförändring vid byte av byggnader med 1-klicks **`✅ Genomför bytet`**.
  * **🔗 Dela min stad (`?stad=<user_id>`):** Kopiera en skrivskyddad publik länk till din stad (`vy_delad_stad`).
* **Kvalitetssäkrad katalog:** Tvådelad byggnadsinmatning (*Grundnamn + Nivå/Variant*) med automatisk förifyllning av befintliga byggnadsvärden.

### 3. Community, Hjälptexter & Ko-fi Supporter-system
* **Kontextuella `❓ Förklaring`-rutor:** Inbyggda hjälptexter (inkl. guide för *Säsong* + *Från/Till datum* + *🌐 Alla säsonger*) direkt på varje flik, plus 10 fristående handbokssidor under `pages/`.
* **☕ Ko-fi Supporter-kaffekoppar:** Tre nivåer (**Brons 1–2**, **Silver 3–4**, **Guld 5+**) som lyser i **90 dagar** med nedräkning och namnskydd.

---

## 🛠️ Drift & Admin-rutiner (~25–35 min/månad)

All administration sköts i webbläsaren via **`admin.html`** (kräver `roll = 'admin'` i `user_profiler`):

1. **Löpande import (1–2 ggr/vecka, ~3 min):**
   * Använd **1-klicksbokmärkena** direkt på *foestats.com* för Strider och Kvantum (`SE1`–`SE5`). Båda bokmärkena har **automatisk dubblettspärr** mot `import_logg` och skapar säsonger automatiskt enligt 11+3-dagarsregeln.
2. **Nya eventbyggnader (~10 min efter eventstart):**
   * Granska spelarnas `⚠️`-förslag under *Admin → Byggnader*, använd **🔄 Skala till Rymdhubben (100%)** eller **🔗 Koppla ID** (`foe_entity_id`) vid JSON-dubbletter och klicka **✅ Godkänn**.
3. **Ko-fi Supporters:**
   * Klicka på **`➕ +1 ☕`** under *Admin → Chattmoderering → Ladda profiler* för att räkna upp kaffekoppar och förlänga med 90 dagar.

---

## 💻 Filstruktur & Arkitektur (v3.3)

```text
foeuyih.github.io/
├── index.html                  # Huvudportal (7-flikars navigation, rapporter, kurvor, stad & chatt)
├── admin.html                  # Administrationspanel (säsonger, byggnader, supporters, loggar)
├── README.md                   # Projektdokumentation & färdplan
├── css/
│   └── style.css               # Responsiv mörk design
├── js/
│   ├── core/                   # config, api, auth, data (2h cache), utils, formatters, stats-engine, rivals-engine, app
│   ├── reports/                # imperier, lagsnitt, spelare, stridsindex, hojdpunkter, medlemmar, duell, formkurva, varldskamp, chart-engine, charts, chat
│   ├── city/                   # city-data, city-import, city-tools, city-simulator, city-ui, buildings-katalog
│   └── admin/                  # admin-core, admin-katalog
├── pages/                      # historik.html, byggnader-info.html, hjalp.html, om.html + 7 handboksavsnitt
└── assets/                     # uyih.jpg
```

---

## 🗺️ Nästa etapp: Färdplan v3.4+ (Fokus: UX & Kodkapning)

Grunden i databasen är färdig och skalbar (inkl. 3NF-stöd för framtida flerspel/flerspråk). Nästa utvecklingspass fokuserar på **enkelhet för vanliga spelare** och **slankare JS-filer**:

### Etapp 1 – v3.4: UX-lyft, Automatisk Rivningsrådgivare & Filkapning (~3–4 tim)
- [ ] **Pass A – Kapa de 3 tunga filerna (~45 min):** Dela upp `city-ui.js` (`+ city-coach.js`), `app.js` (`+ help-popups.js`) och `admin-core.js` (`+ admin-supporters.js`) så att varje modul har ett enda tydligt ansvar.
- [ ] **Pass B – Nybörjarvänligt `🏙️ Min stad` (~1,5 tim):**
  - [ ] **`🌱 Enkel vy` / `🔬 Proffsvy`:** Göm avancerade verktygsknappar och detaljkolumner som standard så att en ny spelare bara ser **Coachen** och den kompakta tabellen.
  - [ ] **3 tydliga startkort** när staden är tom (*💻 FoE Helper JSON* | *📱 Mobil Snabbbyggare* | *🏗️ Färdig startmall*).
  - [ ] **🪄 Automatisk rivningsrådgivare:** *"Jag har vunnit byggnad X – vad ska jag riva?"* (skannar staden och föreslår de 3 bästa rivningskombinationerna med 1-klicks byte).
  - [ ] **Separat ytbokföring** för vägar och tomma rutor i summeringskortet.
- [ ] **Pass C – Nybörjarvänliga `📈 Kurvor` (~45 min):**
  - [ ] **3 tydliga 1-klicks snabbfrågor** ovanför grafen (*"Hur ligger mitt lag till mot rivalerna?"*, *"Vilket lag är starkast över säsonger?"*, *"Hur aktiv är servern just nu?"*).

### Etapp 2 – v3.5+: Finsmakarfunktioner & Internationell expansion
- [ ] **🏛️ Avancerad Stadsanalys 2.0:** Multiplikativa Prestige-MB-bonusar (*Blå galax*, *Arken* m.fl.) samt egen varuproduktion/dygn i *Min stad*.
- [ ] **🏛️ Mäktiga Byggnader (MB):** Separat jämförelsevy per nyckelnivå.
- [ ] **🌀 Kvantum Mästerskapsvy:** Visa `championships` från `kvantum_logg`.
- [ ] **🇸🇪 SV / 🇬🇧 EN-språkväxlare (`js/core/i18n.js`):** Engelsk språkväxlare på *Byggnader*, *Min stad* och *Byt-simulatorn* (0 min extra databasdrift tack vare `foe_entity_id`).
- [ ] **🎨 CSS-refaktorering:** Flytta kvarvarande inline-stilar i `js/city/*.js` till `css/style.css`.
