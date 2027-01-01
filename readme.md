# ⚔️ FoE Stridsstatistik & Stadsanalys SE (v3.4.1)

Svensk statistik-, Kvantum- och stadsoptimeringsportal för **Forge of Empires (SE1–SE5)**. Byggd i ren **HTML5, CSS3 och Vanilla JavaScript (ES6+)** med **Supabase (PostgreSQL + REST API + Row Level Security)** som backend – 100 % reklamfri och 0 kr/mån i driftkostnad.

🌐 **Live-portal:** [https://github.io](https://github.io)  
🛡️ **Adminpanel:** [https://github.io](https://github.io)  
📜 **Utvecklingshistorik (19 nov – 26 dec 2026):** [`pages/historik.html`](pages/historik.html)

---

## 🚀 Funktioner i v3.4

### 1. Stridsstatistik & Kvantum (ISF & QI)
* **Samtliga 5 svenska världar (`SE1`–`SE5`) + `🌍 Världskampen`:** Jämför imperier och spelare både per server och sammanslaget över hela Sverige.
* **Automatisk säsongsspärr:** Kommande/tomma säsonger döljs automatiskt i menyn tills första stridsraden importerats.
* **Chattvänliga rapporter med 1-klickskopiering:**
  * **🏆 Imperier & Lag-snitt:** Daglig och total stridsstatistik, snitt per aktiv krigare samt **🎯 Jämbördiga rivaler (±3 runt `⭐ Eget lag`)** med valfri delkopiering (*Kopiera allt* | *Topplista* | *Rivaler*).
  * **🌀 Kvantum (SE1–SE5 & Server):** Hela Sveriges QI-rankning, omvandling (`10 QI = 1 strid`), ±3 rivaler och Topp 5-chattkvitto.
  * **⚔️ Spelare, Stridsindex, Höjdpunkter, Duellen & Formkurvan:** Viktat stridsindex relativt stadspoäng, rullande 3-dagars formkurva samt periodens höjdpunkter.
* **📈 Interaktiva Kurvor (`chart-engine.js` + `charts.js`) & 💡 1-klicks snabbfrågor:**
  * Underflikar för **🏆 Imperier**, **🌀 Kvantum**, **⚔️ Spelare** och **💓 Serverpuls** (totalstrider, aktiva krigare, medel/median per krigare, serverjämförelse och Kvantum/dag).
  * **3 nybörjarvänliga snabbfrågor** direkt ovanför grafen (*Hur ligger mitt lag till mot rivalerna?*, *Vilket lag är starkast över säsonger?*, *Är servern piggare eller lugnare än vanligt?*).

### 2. Nybörjarvänlig Stadsanalys & Min stad
* **`🌱 Enkel vy` vs `🔬 Proffsvy` & Ihopfälld byggnadslista:**
  * Startar avskalat med **Summeringskort** (inkl. separat vägyte-uppdelning) och **Optimeringsanalys & Coach**, medan hela tabellen ligger hopfälld bakom **`📋 Visa hela min stad (X byggnader)`**.
  * **`🔬 Proffsvy`** låser upp *🔄 Byt-simulator*, *🖥️ Alla 13 kolumner* och *🔗 Dela min stad (`?stad=<user_id>`)*.
* **🪄 Automatisk rivningsrådgivare & `🎯 Optimeringsmål`:**
  * Byt optimeringsmål direkt i Coachen (*Eff/r*, *ISF Röd*, *ISF Blå*, *QI Röd*, *QI Blå*, *QI-åtg/h*, *FP/r*, *Skattis*).
  * Välj valfri ny byggnad (*"Jag vann byggnad X – vad ska jag riva?"*) så föreslår rådgivaren de **3 smartaste rivningsalternativen** med färgkodad nettovinst, tie-breaker-skydd för `Eff/r`, `QI-åtg/h` och `⏳ Upphöjd` samt 1-klicks **`✅ Genomför`**.
* **Säkra stadshantering-verktyg (`⚙️ Hantera byggnader`):**
  * **💻 FoE Helper JSON-import**, **📱 ⚡ Snabbbyggare**, **➕ Ny byggnad** (tvådelad inmatning med förifyllning), **🏗️ 3 startmallar** (med tvåstegs-bekräftelse) samt **🗑️ Rensa hela staden** (med tvåstegs-bekräftelse).

### 3. Community, Inline-hjälp & Ko-fi Supporter-system
* **Kontextuella `❓ Förklaring`-rutor (`ui-help.js`):** Inbäddade utfällbara förklaringar direkt på varje flik, plus 10 fristående handbokssidor under `pages/`.
* **☕ Ko-fi Supporter-kaffekoppar:** Tre nivåer (**Brons 1–2**, **Silver 3–4**, **Guld 5+**) som lyser i **90 dagar** med nedräkning och namnskydd.

---

## 🛠️ Drift & Admin-rutiner (~25–35 min/månad)

All administration sköts i webbläsaren via **`admin.html`** (kräver `roll = 'admin'` i `user_profiler`):

1. **Löpande import (1–2 ggr/vecka, ~3 min):** Använd **1-klicksbokmärkena** på *foestats.com* för Strider och Kvantum (`SE1`–`SE5`) med automatisk dubblettspärr mot `import_logg`.
2. **Nya eventbyggnader (~10 min efter eventstart):** Granska `⚠️`-förslag under *Admin → Byggnader*, använd **🔄 Skala till Rymdhubben (100%)** eller **🔗 Koppla ID** (`foe_entity_id`) och klicka **✅ Godkänn**.
3. **Spelarfeedback (portal_feedback & dmin-supporters.js):** Granska inskickade buggar/idéer i dmin.html (✅ Klar, 🗑️ eller 📋 MD-kopiering till ANTECKNINGAR.md).
4. **Ko-fi Supporters (dmin-supporters.js):** Klicka på **`➕ +1 ☕`** under *Admin → Chattmoderering → Ladda profiler*.

---

## 💻 Filstruktur & Arkitektur (v3.4.1)

```text
foeuyih.github.io/
├── index.html                  # Huvudportal (7-flikars navigation, rapporter, kurvor, stad & chatt)
├── admin.html                  # Administrationspanel (säsonger, byggnader, supporters, loggar)
├── README.md                   # Projektdokumentation & färdplan
├── ANTECKNINGAR.md             # Publik test- & förbättringslogg (5-kolumnstabell)
├── css/
│   └── style.css               # Responsiv mörk design
├── js/
│   ├── core/                   # config, api, auth, data (2h cache), utils, formatters, stats-engine, rivals-engine, ui-help, app
│   ├── reports/                # imperier, lagsnitt, spelare, stridsindex, hojdpunkter, medlemmar, duell, formkurva, varldskamp, chart-engine, charts, chat
│   ├── city/                   # city-data, city-import, city-tools, city-simulator, city-forms, city-coach, city-ui, buildings-katalog
│   └── admin/                  # admin-core, admin-supporters, admin-katalog
├── pages/                      # historik.html, byggnader-info.html, hjalp.html, om.html + 7 handboksavsnitt
└── assets/                     # uyih.jpg
```

---

## 🗺️ Att göra – Puts, Kodstädning & Framtida v3.5+

Portalen går nu in i en **skarp test- och förvaltningsfas** där riktiga användare testar flödena i vardagen medan vi städar koden och putsar på skavanker:

### Etapp 1 – Puts & Kodstädning (v3.4.1)
- [ ] **💬 Publik statuslista i 💡 Feedback:** Visa de senaste inskickade förslagen och deras status (⏳ Kvar / ✅ Klar) direkt i feedback-rutan på portalen så att spelare ser vad som redan rapporterats.
- [x] **💡 Snabbfrågeraden kvar på `💓 Serverpuls`:** Se till att de 3 snabbfrågorna inte försvinner när man klickar på *"Är servern piggare eller lugnare än vanligt?"* (speglas även överst i `#serverpulsVy`).
- [x] **🔍 Fritextsökning i Rivningsrådgivaren:** Lägg till ett litet sökfält ovanför `-- Välj din nya byggnad --` så man slipper skrolla i en lång lista när katalogen växer.
- [x] **📝 Enhetliga 5-punkts kommentarshuvuden:** Lägg till `MODUL:`-kommentarshuvuden i de kvarvarande 11 JS-filerna (`auth.js`, `data.js`, `formatters.js`, `api.js`, `config.js`, `chat.js`, `varldskamp.js`, `duell.js`, `medlemmar.js`, `formkurva.js`, `admin-katalog.js`) samt kapa `app.js` (454 rader).
- [x] **🎨 CSS-refaktorering:** Flytta inline-stilar ur `js/city/*.js` till `css/style.css` för smidigare mobiljustering och renare JS-kod.

### Etapp 2 – Framtida finsmakarfunktioner (v3.5+)
- [ ] **🏛️ Avancerad Stadsanalys 2.0:** Multiplikativa Prestige-MB-bonusar (*Blå galax*, *Arken* m.fl.) samt egen varuproduktion/dygn i *Min stad*.
- [ ] **🏛️ Mäktiga Byggnader (MB):** Separat jämförelsevy per nyckelnivå.
- [ ] **🌀 Kvantum Mästerskapsvy:** Visa `championships` från `kvantum_logg`.
- [ ] **🇸🇪 SV / 🇬🇧 EN-språkväxlare (`js/core/i18n.js`):** Engelsk språkväxlare på *Byggnader*, *Min stad* och *Byt-simulatorn* (0 min extra databasdrift tack vare `foe_entity_id`).

### Etapp 3 – Levande Community, Spelarprofil & Anonymt Konto (v3.5 • Prioriterad ordning)
Huvudarena är **🇸🇪 Global SE (`SE1`–`SE5` sammanslaget)** med smarta filter för **Server** och **Imperium (`user_profiler.imp_id`)**:
- [x] **🥇 Prio 1 – 🕵️ Anonymt 1-klickskonto, Flyttkod & FoE-modell (`✅ Verifierad` vid e-post+lösenord):** *(Klar i drift – finputsas vid behov)* Skapa konto med 1 klick helt utan e-post/lösenord (med personlig 8-teckens flyttkod mellan mobil och dator). Valfri e-postkoppling ger en separat **✅ Verifierad-badge** (kaffekopparna förblir exklusiva för Ko-fi-supportrar).
- [ ] **🥈 Prio 2 (~2 tim) – 🪪 Levande Spelarprofil & Globalt Skyltfönster:** Spelaren styr själv i sin profil vad som visas publikt vid sitt namn i tabellerna (*Skyltfönster-badge*, *Imperiebricka*, *Kronjuvel-byggnad*, *Stadstopplista*), plus klickbart Visitkort i hela portalen.
- [ ] **🥉 Prio 3 (~2 tim) – 📰 Global SE-ticker, 🏅 Automatiska Badges & Smart JSON-berikning:** Rullande nyhetsrubriker vid varje import (inkl. **totalt antal nya spelare i Global SE** från importstatistiken), automatiska prestations-badges (🔥 Eldsjäl, 🚀 Säsongsraket, ⚡ Kvantum-motor, 👑 Tungviktare, 🏛️ Stadsarkitekt) samt smart JSON-berikning (`city-import.js`, `city-diff.js``) av `⚡ QI-åtg/h` och saknade katalogdetaljer.
- [ ] **4:a (~2 tim) – 📸 Stadens Tidskapsel, 🎉 Personbästa & 🏙️ Stadsarena:** Månadsvisa ögonblicksbilder vid JSON-import (`stad_historik`) med tillväxtkurva, *🎉 Nytt Personbästa!*, publik Stadstopplista (Opt-in) samt interaktiv VS-duell med chattkvitto.











- [ ] **📰 14-nyheters LIVE PULS-pool (Dagsrotation & Nattsvep):** Utöka LIVE PULS med 14 datadrivna nyhetstyper (Dagens raket, Hetaste duellen, Skarpaste lag-snittet, Poängklättraren, Skyltfönster-spotlight m.fl.) där 3–4 rubriker roterar var 3:e timme kl. 07–23 och samtliga visas kl. 23–07.

- [ ] **⚡ Säsongsbaserad laddning (Framtid – hösten 2027):** Hämta som standard de senaste 2–6 ISF-säsongerna (~90–180 dagar) för konstant sub-sekundladdning även vid 1+ miljon rader, och ladda äldre historik först när användaren väljer en äldre säsong eller äldre startdatum.

- [x] **🌀 Nya Kvantum-underflikar (QI Topplista & QI per spelare):** Ersatt gamla serverunderflikar med `🌀 QI Topplista` och `⚡ QI per spelare` (styrt direkt av huvudfiltret Värld).
- [x] **🔍 Samlad UI-polering av de 5 analysflikarna (enligt UI-genomgång 2026-12-31):** Rätta KPI-korten för Kvantum (db.kvantum), #1 Spelare (spelareId) och Nya krigare (import_logg), dynamisk etikett på kopieringsknappen, luftigare *Laguppställning*, tydligare instruktioner i *❓ Förklaring* (*Laguppställning* & *Duellen*) samt flytta *📅 ISF-omgångar & Månader* sist i *Serverpuls*.





