# ⚔️ FoE Stridsstatistik – SE5 (East-Nagach)

Självgående statistikportal och guidehubb för svenska Forge of Empires-servern SE5, byggd utan tunga externa ramverk.

## 🏗️ Arkitektur & Filstruktur
- `index.html` – Huvudgränssnitt med kontrollpanel, flikmeny, SVG-grafer, utfällbar hjälp/om-panel och lagchatt.
- `css/style.css` – Responsiv design med hög kontrast (`#000000` ytterbakgrund, `#111317` arbetsyta, `#1a1d24` kort).
- `js/chat.js` – API-koppling och lagchatt.
- `js/data.js` – Datahämtning med `localStorage`-snabbcache och bakgrundssynk.
- `js/reports_main.js` – Grundrapporter (Imperier, Spelare, Stridsindex).
- `js/reports_extra.js` – Fördjupade rapporter (Höjdpunkter, Duellen, Formkurvan).
- `js/reports_team.js` – Lag-effektivitet (snitt per spelare/dag och serverandel i %).
- `js/charts.js` – Egenbyggd interaktiv SVG-grafmotor (inkl. "Serverdöden": totalstrider, aktiva krigare och snitt per krigare).
- `js/app.js` – Tillståndshantering, datumfiltrering (aktuell säsong överst som standard) och modulär sidladdning.
- `pages/` – Modulära undersidor (`imperium.html`, `isf.html`, `ie.html`, `kvantum.html`, `om.html`).
- `scripts/auto_import.js` & `.github/workflows/auto_import.yml` – Playwright-robot via GitHub Actions som kl. 09:30 (08:30 UTC) hämtar samtliga aktiva spelare (`>= 1` strid) från *foestats.com* för gårdagens datum.

## 🗄️ Databasmodell (Google Apps Script + Sheets)
- **Imperium** (`imp_id`, `namn`, `aktiv`)
- **Spelarnamn** (`spelare_id`, `namn`, `imp_id`, `tidsalder`, `ark_niva`, `status`, `total_poang`)
- **Sasonger** (`sasong_id`, `namn`, `startdatum`, `liga`) – nyaste raden styr automatimporten.
- **Stridslogg** (`logg_id`, `sasong_id`, `dag`, `spelare_id`, `imp_id`, `points_change`, `strider`)
- **Meddelanden** (`tid`, `namn`, `text`) – krockskyddad med `LockService`.

## 🚀 Kommande utbyggnad
- Normalisera byggnadstabellen (mastertabell `Byggnader` + kopplingstabell `SpelarByggnader`).
- Fylla på med brödtext och regler i `pages/imperium.html`, `isf.html`, `ie.html` och `kvantum.html`.
