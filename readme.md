# ⚔️ FoE Stridsstatistik & Stadsanalys SE (v3.0)

Svensk statistik- och stadsoptimeringsportal för **Forge of Empires** (`SE1`–`SE5`).
Byggd med statisk frontend (HTML/CSS/Vanilla JS) och **Supabase** (PostgreSQL + REST API + Row Level Security).

---

## 🚀 Funktioner i v3.0

### 1. Stridsstatistik & Kvantum (ISF & QI)
- **Alla svenska världar:** Stöd för `SE1`–`SE5` + serverjämförelse (`Världskampen`).
- **Automatisk säsongsspärr:** Kommande/tomma säsonger döljs i menyn tills första stridsraden importerats.
- **Rapporter & Diagram:**
  - `Imperier`: Daglig och total stridsstatistik + **🎯 Jämbördiga rivaler (`±3` runt `⭐ Eget lag`)**.
  - `Lag-snitt`, `Spelare`, `Stridsindex`, `Höjdpunkter` (inkl. Kvantum-dominant, Kvantum-raket, QI-rivaler & Topp 5-chattkvitto), `Laguppställning`, `Duellen`, `Formkurvan`, `Stridskurvor` och `💓 Serverpuls`.
- **Chattvänligt format:** Samtliga rapporter är formaterade för 1-klickskopiering till FoE:s imperiechatt.

### 2. Byggnadsanalys & *Min stad*
- **3 sätt att komma igång:**
  1. **💻 PC (FoE Helper):** Direktimport av hela staden och personliga MB-nivåer via JSON-fil.
  2. **📱 Mobil (Snabbbyggare):** Enkel "+/−"-lista för de byggnader man överväger att byta ut.
  3. **🏗️ 3 färdiga stadsmallar:** *Slagfält & Strid*, *Allround* och *Utvecklingsstad*.
- **Full bonusberäkning:**
  - Tidsåldersmultiplikator (`STAD_ERA_FAKTORER` med *Rymdhubben = 100 %*).
  - **ISF (Röd/Blå Attack & Försvar)**, **Imperieexpedition (IE)**, **Kvantum (QI Röd/Blå + ⚡ QI-åtgärder/h)**, **FP**, **FP/ruta** och **Skattis** (inkl. `5×`-skalning på MB-varor).
  - `⏳`-flagga för tidsbegränsade byggnader (*Upphöjd / Aktiv*).
- **🔄 Byt-simulator:** Räkna ut exakt yta- och bonusförändring vid byte av byggnader, med stöd för **lediga rutor**, valfri ut-byggnad samt **1-klicks `✅ Genomför bytet i Min stad`**.
- **Självgående katalog (`💡 Önska`):** Vanliga spelare föreslår saknade byggnader utan gissade värden; admin granskar och förifyller direkt från FoE Helper JSON.

---

## 🛠️ Drift & Admin-rutiner (~35–45 min/månad)

All administration sköts direkt i webbläsaren via **`admin.html`** (kräver `roll = 'admin'` eller `'mod'` i tabellen `user_profiler`):

1. **Löpande import (1–2 ggr/vecka, ~5 min):**
   - Importera ISF- och QI-data i `admin.html`. Säsonger skapas/aktiveras automatiskt i menyn så snart första raden importerats, och uppladdningen loggas i `import_logg`.
2. **Nya eventbyggnader (~10 min efter eventstart):**
   - Granska spelarnas `💡 Önska`-förslag under **Admin → Byggnader**, klistra in rådata från FoE Helper JSON så förifylls bonusfälten automatiskt, och klicka **✅ Godkänn**.
3. **Ge någon annan Admin-behörighet:**
   - Be personen skapa ett vanligt konto på portalen och sätt sedan `roll = 'admin'` på deras rad i tabellen `user_profiler` i Supabase.

---

## 💻 Teknisk arkitektur & Skalbarhet

### 4-mappsstruktur (0 jättefiler, tydlig Separation of Concerns)
- `index.html` & `admin.html` – Huvudportal respektive administrationspanel.
- `css/style.css` – Gemensam responsiv mörk design.
- `js/core/` – Infrastruktur & delade beräkningsmotorer:
  - `config.js`, `api.js`, `auth.js`, `data.js`, `utils.js`, `app.js` (inkl. kakfri besöksräknare i `besoks_logg`).
  - `formatters.js` – Enhetlig siffer-, stjärn- och rapportformatering.
  - `stats-engine.js` – Gemensam aggregeringsmotor för Imperier, Spelare (Stridsindex) och Kvantum.
  - `rivals-engine.js` – Återanvändbar `±N`-rivalmotor för ISF, QI och framtida spelarjämförelser.
- `js/admin/` – `admin-core.js` (session, säsonger, `import_logg`, `besoks_logg`) & `admin-katalog.js`.
- `js/city/` – `city-data.js`, `city-import.js`, `city-tools.js`, `city-simulator.js`, `city-ui.js` & `buildings-katalog.js`.
- `js/reports/` – 9 tunna rapportmoduler + `charts.js` och `chat.js`.
- `pages/` – Statiska hjälpsidor och spelhandbok (`hjalp.html`, `byggnader-info.html`, `om.html` m.fl.).

### Arkitekturval & Skalbarhet
- **Serverberäknade SQL-vyer & RLS:** Tunga beräkningar (`effektiv_yta`, `eff_per_ruta`, `vy_user_stad_analys`, `vy_serverpuls_dag`) utförs direkt i PostgreSQL i Supabase med Row Level Security (RLS), vilket ger minimal klientbelastning och ~0 kr/mån i driftkostnad.
- **Skalningsgränser:** Stadsanalysen skalar till tusentals samtidiga användare eftersom varje spelare enbart laddar sin egen stadslista. När stridsloggarna efter 2–3 års drift passerar ~50 000–100 000 rader kan historiska säsongssummeringar flyttas till en aggregerad SQL-vy i Supabase (enligt samma mönster som `vy_serverpuls_dag`).

---

## 🗺️ Framtida vidareutveckling (Backlog v3.1+)

- [ ] **🏛️ Avancerad Stadsanalys 2.0:**
  - Multiplikativa bonusar från Prestige-MB & Specialbyggnader (procentuell ökning på FP, varor och skattis i stadens sammanfattningskort).
  - Egen varuproduktion per dygn i sammanfattningen.
  - Exakt ytbokföring med separata poster för **vägar** och **tomma rutor** så att totalytan matchar upplåsta expansioner på rutan när.
- [ ] **🎯 Ny huvudflik – *Rivaler & Långtidskurvor*:**
  - Samla **Jämbördiga rivaler (`±3`)** för **Imperier**, **Kvantum (QI)** och **Spelare** på en egen dedikerad flik.
  - Interaktiva **utvecklingskurvor över flera säsonger** som följer både etablerade spelare och nykomlingar/rekruter över tid.
- [ ] **🌀 Kvantum-lyft & Mästerskapsvy:**
  - Utfällbar **QI-omgångsväljare** kopplad till Från/Till-datum samt mästerskapsvy (`championships`) i huvudmenyn.
- [ ] **🎨 CSS-refaktorering:**
  - Flytta kvarvarande inline-stilar i `js/city/*.js` till återanvändbara CSS-klasser i `css/style.css`.

