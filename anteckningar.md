# 📝 Testanteckningar & Förbättringslogg (v3.4 → v3.5)

Fyll bara på nya rader i tabellen under testningen. Nästa gång vi kör klistrar du in tabellen i chatten så betar vi av allt i ett samlat svep!

| Datum | Flik / Vy | Typ | Beskrivning / Kommentar | Status |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-26 | Min stad | 💡 Idé | *(Exempel: Visa även varuproduktion per dygn i summeringskortet)* | ✅ Klar |

| 2026-12-26 | Min stad | ✨ UX-puts | Lägg till tydlig 4-stegshjälp i JSON-importrutan för hur man exporterar .json i FoE Helper (Öppna Byggmenyn -> City Map -> Export / Download JSON) | ✅ Klar |
| 2026-12-26 | Min stad / Import | 🐛 Bugg | Se till att ⚡ QI-åtgärder/h (qi_atgarder) även läses in från FoE Helper JSON när nya okända byggnader föreslås i city-import.js | ✅ Klar |
| 2026-12-26 | Min stad | ✨ UX-puts | Lägg till tydlig 4-stegshjälp i JSON-importrutan för hur man exporterar .json i FoE Helper (Öppna Byggmenyn -> City Map -> Export / Download JSON) | ✅ Klar |
| 2026-12-26 | Min stad / Import | 🐛 Bugg | Se till att ⚡ QI-åtgärder/h (qi_atgarder) även läses in från FoE Helper JSON när nya okända byggnader föreslås i city-import.js | ✅ Klar |
| 2026-12-26 | Min stad | ✨ UX-puts | Lägg till tydlig 4-stegshjälp i JSON-importrutan för hur man exporterar .json i FoE Helper (Öppna Byggmenyn -> City Map -> Export / Download JSON) | ✅ Klar |
| 2026-12-26 | Min stad / Import | 🐛 Bugg | Se till att ⚡ QI-åtgärder/h (qi_atgarder) även läses in från FoE Helper JSON när nya okända byggnader föreslås i city-import.js | ✅ Klar |

| 2026-12-28 | Min stad / Handbok | 💡 Idé | Lägg till i Kvantumtipset (pages/kvantum.html) att hoppa över trebuchet och gå direkt på kanonläger. Avvakta så länge som möjligt att slå upp (mål tisdag). (Uyih) | ✅ Klar |
| 2026-12-27 | Allmänt / Säsong | 🐛 Bugg | Portalen gick in i mellansäsong 2-2 en dag för tidigt (2026-12-27 i stället för 2026-12-28). Kontrollera startdatum/tidszon i sasonger / pp.js. (Uyih) | ✅ Klar |
| 2026-12-27 | Admin | ✨ UX-puts | dmin.html visar rutan *Inskickad spelarfeedback* under alla flikar – flytta in den enbart under fliken **💬 Chattmoderering**. (Uyih) | ✅ Klar |
| 2026-12-27 | Byggnader | 💡 Idé | Lägg till filter/sortering även för Kvantumbyggnader (Neo-byggnader) under *Byggnader*. (Uyih) | ✅ Klar |
| 2026-12-27 | Byggnader | 🐛 Bugg | Filtret **🏰 Event** i *Byggnader* visar även Mäktiga Byggnader (MB) – exkludera MB ur Event-filtret. (Uyih) | ✅ Klar |






| 2026-12-29 | Konto / Auth | 💡 Idé (v3.5) | **🥇 Prio 1 – 🕵️ Anonymt 1-klickskonto, Flyttkod & FoE-modell:** Skapa konto utan e-post, flyttkod samt valfri e-post+lösenord (✅ Verifierad). *(Finputsa vid behov)* | ✅ Klar |
| 2026-12-29 | Profil / Tabeller | 💡 Idé (v3.5) | **🥈 Prio 2 (~2 tim) – 🪪 Levande Spelarprofil & Globalt Skyltfönster:** Styr själv vad som visas publikt vid ditt namn i tabellerna + klickbart Visitkort. | ⏳ Kvar |
| 2026-12-29 | Startsida / Import | 💡 Idé (v3.5) | **🥉 Prio 3 (~2 tim) – 📰 Global SE-ticker, 🏅 Badges & Smart JSON-berikning:** Nyhetsrubriker vid import (inkl. totalt antal nya spelare i Global SE), prestations-badges samt automatisk JSON-påfyllning av ⚡ QI-åtg/h. | ⏳ Kvar |
| 2026-12-29 | Historik / Arena | 💡 Idé (v3.5) | **4:a (~2 tim) – 📸 Tidskapsel (stad_historik), 🎉 Personbästa & 🏙️ Stadsarena** (publik Stadstopplista + VS-duell). | ⏳ Kvar |

**Typer att välja på:** `🐛 Bugg` • `✨ UX-puts` • `📱 Mobil` • `💡 Idé (v3.5)` • `💬 Spelarfeedback`


























- **📰 14-nyheters LIVE PULS-pool:** 14 automatiska nyhetstyper med 3-timmarsrotation dagtid (07–23) och fullständigt nyhetssvep nattetid (23–07). | ⏳ Kvar |

- **⚡ Säsongsbaserad laddning (hösten 2027):** Standardladdning av senaste 90–180 dagarna (2–6 ISF-omgångar) + on-demand-hämtning för äldre säsonger när databasen passerar 500 000+ rader. | ⏳ Framtid |


### 🔍 Pågående UI-genomgång av de 5 analysflikarna (2026-12-31)
- **🏆 Imperier:**
  - ✅ KPI-siffror, Topplista, Lag-snitt och luftig utskrift fungerar bra.
  - 🐛 Undersortering (*Period* / *Dagsnitt*) fungerar för *Topplista* men inte för *Lag-snitt* (ta ställning till om den ska döljas på *Lag-snitt* eller styra total/dagssnitt även där).
  - 🐛 Kopieringsknappen (📋 Topplista) byter inte etikett till 📋 Lag-snitt när man står på underfliken *Lag-snitt*.
- **🌀 Kvantum:**
  - 🐛 De 4 KPI-korten överst visar ISF-siffror (db.logg) i stället för Kvantum-siffror (db.kvantum).
  - 💡 Underflikarna *Vald server* / *Alla servrar* känns överflödiga eftersom *Världskampen* redan finns i huvudfiltret — ersätt med t.ex. *QI Topplista* vs *QI Snitt per spelare* (eller ren en-fliksvy).
  - ✅ Luftig utskrift och ren vy utan onödig undersortering fungerar fint.
- **⚔️ Spelare:**
  - 🐛 KPI-kortet *Periodens #1* visar fel namn/siffra (måste beräknas exakt per spelareId precis som topplistan).
  - ✅ Underflikarna *Topplista*, *Laguppställning* och *Stridsindex* samt undersorteringarna fungerar bra.
  - 💡 Lägg till i **❓ Förklaring** på *Laguppställning* att man markerar ett imperium i filterlistan ovan för att visa hela laguppställningen, samt ge utskriften för *Laguppställning* mer luft.
  - 🐛 Kopieringsknappen (📋 Topplista) byter inte etikett efter vald underflik.
- **⚔️ Spelare:**
  - 🐛 KPI-kortet *Periodens #1* visar fel namn/siffra (måste beräknas exakt per spelareId precis som topplistan).
  - ✅ Underflikarna *Topplista*, *Laguppställning* och *Stridsindex* samt undersorteringarna fungerar bra.
  - 💡 Lägg till i **❓ Förklaring** på *Laguppställning* att man markerar ett imperium i filterlistan ovan för att visa hela laguppställningen, samt ge utskriften för *Laguppställning* mer luft.
  - 🐛 Kopieringsknappen (📋 Topplista) byter inte etikett efter vald underflik.
- **🔥 Höjdpunkter:**
  - 🐛 Samma bugg i KPI-kortet *Periodens #1* (måste beräknas exakt per spelareId och impId som topplistan).
  - ✅ Bra flikar och luftiga utskrifter (ingen onödig undersortering på *Formkurva* fungerar fint).
  - 💡 Lägg till tydlig instruktion i **❓ Förklaring** på *Duellen* om hur man väljer två lag att jämföra.
- **📈 Kurvor (inkl. 💓 Serverpuls):**
  - 🐛 Underfliken **🌀 Kvantum** under *Kurvor* visar ISF-siffror i KPI-korten i stället för Kvantum-siffror (db.kvantum).
  - 🐛 Under **💓 Serverpuls** visar KPI-kortet 🌱 Nya krigare +0 nya (måste hämta och sortera import_logg korrekt per arld_id & strids_datum).
  - 💡 Flytta knappen **📅 ISF-omgångar & Månader** till sista plats i knappraden under *Serverpuls* så att alla graf-vyer ligger först och tabellvyn sist.
- **📈 Kurvor (inkl. 💓 Serverpuls):**
  - 🐛 Underfliken **🌀 Kvantum** under *Kurvor* visar ISF-siffror i KPI-korten i stället för Kvantum-siffror (db.kvantum).
  - 🐛 Under **💓 Serverpuls** visar KPI-kortet 🌱 Nya krigare +0 nya (måste hämta och sortera import_logg korrekt per arld_id & strids_datum).
  - 💡 Flytta knappen **📅 ISF-omgångar & Månader** till sista plats i knappraden under *Serverpuls* så att alla graf-vyer ligger först och tabellvyn sist.

- ✅ **Samtliga punkter från UI-genomgången av de 5 analysflikarna är nu åtgärdade i ?v=407!**


### 🏁 Dagsavslut 2026-12-31 (v3.6.3 / ?v=408)
- ✅ **Kvantum-underflikar på plats:** 🌀 QI Topplista och ⚡ QI per spelare inlagda under **🌀 Kvantum** (följer huvudfiltret Värld).
- ✅ **Hela dagens etapp (v3.6 – v3.6.3) i mål:** Fast toppnavigation, svävande modaler med fast storlek, 3-stegsstruktur i *Min stad*, enhetlig 4-korts instrumentpanel på alla 5 analysflikar, 14-dagars ISF-cykeltrend & Nya spelare-kurva i *Serverpuls* samt 5× snabbare IndexedDB-cache.
- 🔜 **Kvar till morgondagens puts (2027-01-01):** Kontrollera 🌀 QI Topplista / ⚡ QI per spelare i ?v=408, renodla spelar-ikoner i topplistorna (🪪 som pokalskåp) och bygg 14-nyheters rotation i LIVE PULS.


### 🔍 Kontrollpunkt till senare pass: Verifiera JSON-stadsinsikter (?v=423)
- [ ] **Stäm av JSON-siffrorna mot spelet:** Kontrollera att **tomma rutor**, **vägrutor**, **egna varor/dygn** (per era) och **trupper/dygn** stämmer 100 % mot värdena i spelets rådhus/översikt (och lägg vid behov till en klickbar *"Visa uppdelning per byggnad"* för full spårbarhet).

### ✅ Genomfört 2027-01-01 (v3.6.5 / ?v=430)
- **Fullt motiverad JSON-analys (Massjälvhjälp) & 100 % spårbarhet per byggnad:** Uppdelning av både *Egna varor/dygn* och *Varor till Skattkammaren/dygn* per namngiven era, 5 närmast utgående upphöjda byggnader, exakt räkning av tomma rutor & vägrutor samt en 6-kolumners klickbart sorteringsbar spårbarhetstabell (📚 FP, 📦 Egna varor, 🏛️ Skattis, 🪖 Trupper).
- **Framtida finslip på spårbarhetstabellen:** Visa enskilt värde per byggnad (med totalsumman inom parentes) för enklare jämförelse samt räkna in väntevärde för slumpmässiga enheter (t.ex. *Mån-* och *Solmarknader*).

### ✅ Genomfört 2027-01-01 (v3.6.6 / ?v=437)
- [x] **🪪 Renodlade spelar-ikoner i listor:** Topplistorna visar en enda klickbar 🪪-symbol per registrerad spelare (rensas automatiskt vid chattkopiering), medan badges, supporter-badge och Kronjuvel samlas i Visitkortet (js/core/profile-card.js).
- [x] **📰 14-nyheters LIVE PULS & Admin-editor (dmin.html):** Deterministisk FoE-dagsblandning som fördelar samtliga aktiva nyheter över dagens 5 pass (kl. 07–23) och visar alla nattetid (kl. 23–07), styrd via ny flik 📰 LIVE PULS i dmin.html med klickbar Statistik-palett (pp_settings).

- [x] **📱 Mobil-genomgång & UI-finlir (360–600 px / ?v=438):** Radbrytande LIVE PULS på mobil, 1-kolumns summeringskort i *Min stad* och touch-scroll i spårbarhetstabellen.

- [x] **🔐 Säkerhet (Bearer-token i pi.js) & Admin-bevakning (?v=440):** Personlig JWT-autentisering i alla REST-anrop med automatisk 401-förnyelse samt automatisk sifferbricka i dmin.html för ogodkända byggnadsönskemål. **Samtliga punkter i slutspurten inför v3.7.0 är klara!**

### 🧹 Arkitekturstädning genomförd 2027-01-01 (?v=445)
- [x] **Konsolidering & moduluppdelning:** utils.js (gemensamma kärnhjälpare), city-insights.js (utbruten ur city-import.js), css/city.css & css/mobile.css (utbrutna ur css/style.css), 	rends-charts.js (utbruten ur serverpuls-trends.js) samt utformaterade enradare i pp.js, city-forms.js och ui-help.js.
