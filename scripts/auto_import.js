const { chromium } = require("playwright");

(async () => {
  const apiUrl = process.env.FOE_API_URL;
  if (!apiUrl) throw new Error("Saknar FOE_API_URL i GitHub Secrets!");

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1400, height: 900 },
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36"
  });

  const malUrl = "https://foestats.com" + "/se/se5/players/";
  console.log("Öppnar " + malUrl);
  await page.goto(malUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector("table tbody tr", { timeout: 30000 });
  await page.waitForTimeout(1500);

  // 1. Klicka på "Accept" i popupen (.modal-overlay) så att fc-token låses upp från "pending"!
  const acceptBtn = page.locator("button").filter({ hasText: /^Accept$/ }).first();
  if (await acceptBtn.isVisible()) {
    console.log("Klickar på Accept i cookie-popupen...");
    await acceptBtn.click();
    await page.waitForTimeout(2000);
  }
  const cancelBtn = page.locator("button.close-btn").first();
  if (await cancelBtn.isVisible()) {
    await cancelBtn.click();
    await page.waitForTimeout(1000);
  }

  // Vänta tills tabellens längdväljare dyker upp efter att sidan laddat om
  const lengthSel = page.locator('select[id^="dt-length-"]').first();
  await lengthSel.waitFor({ state: "visible", timeout: 30000 });

  // 2. Välj 100 rader per sida
  console.log("Väljer 100 rader...");
  await lengthSel.selectOption("100");
  await page.waitForFunction(() => document.querySelectorAll("table tbody tr").length > 50, { timeout: 20000 });

  // 3. Klicka på kolumn 9 (Battles Change) och vänta tills listan vänds med flest strider överst
  const battlesTh = page.locator('th[data-dt-column="9"]').first();
  await battlesTh.click();
  await page.waitForTimeout(2000);

  const forstaEfterKlick1 = await page.evaluate(() => {
    const td = [...document.querySelectorAll("table tbody tr:first-child td")];
    return Number((td.at(9)?.innerText || "0").replace(/[^\d\-]/g, "")) || 0;
  });

  if (forstaEfterKlick1 === 0) {
    console.log("Första klicket sorterade stigande (0 överst), klickar en gång till...");
    await battlesTh.click();
    await page.waitForFunction(() => {
      const td = [...document.querySelectorAll("table tbody tr:first-child td")];
      return (Number((td.at(9)?.innerText || "0").replace(/[^\d\-]/g, "")) || 0) > 0;
    }, { timeout: 20000 });
  }

  // Hjälpfunktion för att läsa ut alla rader på aktuell sida
  const lasTabell = () => page.evaluate(() => {
    return [...document.querySelectorAll("table tbody tr")]
      .filter(tr => tr.querySelectorAll("td").length >= 10)
      .map(tr => {
        const td = [...tr.querySelectorAll("td")].map(c => c.innerText.trim());
        const strider = Number((td.at(9) || "0").replace(/[^\d\-]/g, "")) || 0;
        return {
          spelare: td.at(2) || "",
          imperium: td.at(3) || "",
          poang: td.at(4) || "0",
          pointsChange: td.at(5) || "0",
          battlesChange: strider
        };
      })
      .filter(r => r.spelare && r.imperium);
  });

  // 4. Bläddra sida för sida via button.dt-paging-button.next tills Battles Change når 0
  const allaAktiva = [];
  let sidaNr = 1;

  while (sidaNr <= 10) {
    const sidRader = await lasTabell();
    if (sidaNr === 1 && sidRader.length > 0) {
      console.log("Toppspelare efter sortering:", JSON.stringify(sidRader.at(0)));
    }

    const aktivaPaSidan = sidRader.filter(r => r.battlesChange > 0);
    allaAktiva.push(...aktivaPaSidan);
    console.log(`Sida ${sidaNr}: ${aktivaPaSidan.length} av ${sidRader.length} spelare hade >= 1 strid.`);

    if (aktivaPaSidan.length < sidRader.length || sidRader.length === 0) break;

    const nextBtn = page.locator("button.dt-paging-button.next").first();
    const arInaktiv = await nextBtn.evaluate(el => el.classList.contains("disabled") || el.disabled);
    if (arInaktiv) break;

    const foregaendeEtta = sidRader.at(0)?.spelare;
    await nextBtn.click();

    // Vänta tills rad 1 på skärmen byts ut mot nästa sidas spelare!
    await page.waitForFunction((gammalEtta) => {
      const nyEtta = [...document.querySelectorAll("table tbody tr:first-child td")].at(2)?.innerText.trim();
      return nyEtta && nyEtta !== gammalEtta;
    }, foregaendeEtta, { timeout: 20000 });

    sidaNr++;
  }

  await browser.close();

  if (allaAktiva.length < 50) {
    throw new Error(`Fick bara ut ${allaAktiva.length} aktiva spelare, avbryter för säkerhets skull.`);
  }

  // Gårdagens datum (dagens datum - 1) i svensk tidszon (ÅÅÅÅ-MM-DD)
  const igar = new Date(Date.now() - 86400000);
  const svensktDatum = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(igar);

  console.log(`Skickar ${allaAktiva.length} aktiva spelare för datum ${svensktDatum}...`);
  const res = await fetch(apiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      typ: "import",
      datum: svensktDatum,
      rader: allaAktiva
    })
  });

  const svarText = await res.text();
  console.log("Svar från databasen:", svarText);
})();
