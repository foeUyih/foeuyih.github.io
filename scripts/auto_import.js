const { chromium } = require("playwright");

(async () => {
  const apiUrl = process.env.FOE_API_URL;
  if (!apiUrl) throw new Error("Saknar FOE_API_URL i GitHub Secrets!");

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1400, height: 900 },
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36"
  });

  // Logga alla XHR/Fetch-anrop så vi ser exakt vad sidan gör
  const apiAnrop = [];
  page.on("request", req => {
    if (["fetch", "xhr"].includes(req.resourceType())) {
      apiAnrop.push(req.url());
    }
  });

  const malUrl = "https://foestats.com" + "/se/se5/players/";
  console.log("Öppnar " + malUrl);
  await page.goto(malUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(4000);

  console.log("Upptäckta XHR/Fetch-anrop:", JSON.stringify(apiAnrop.map(u => u.split("?").at(0))));

  // 1. Stäng eventuell cookie- eller välkomstpopup på riktigt genom att klicka på dess knapp
  const popupKnappar = page.locator("button, a").filter({
    hasText: /accept|agree|godkänn|tillåt|ok|got it|close|stäng|continue|fortsätt/i
  });
  const antalPopupKnappar = await popupKnappar.count();
  console.log("Hittade popup/stäng-knappar:", antalPopupKnappar);
  for (let i = 0; i < Math.min(antalPopupKnappar, 3); i++) {
    await popupKnappar.nth(i).click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(500);
  }

  // Om en .modal-overlay ändå ligger kvar, ta bort den
  await page.evaluate(() => {
    document.querySelectorAll(".modal-overlay").forEach(el => el.remove());
  });

  // Vänta in tabellen
  await page.waitForSelector("table tbody tr", { timeout: 20000 });

  // 2. Välj 100 rader per sida
  const select100 = page.locator("select").filter({ has: page.locator('option[value="100"]') }).first();
  if (await select100.count() > 0) {
    await select100.selectOption("100");
    await page.waitForTimeout(2500);
  }

  // 3. Sortera på Battles Change (kolumn 9) – klicka 1 gång och kolla ordningen
  const battlesTh = page.locator('th[data-dt-column="9"], th').filter({ hasText: /battles\s*change/i }).first();
  if (await battlesTh.count() > 0) {
    await battlesTh.click();
    await page.waitForTimeout(2500);

    const behovOmvand = await page.evaluate(() => {
      const rader = [...document.querySelectorAll("table tbody tr")].filter(tr => tr.querySelectorAll("td").length >= 10);
      if (rader.length < 2) return true;
      const forsta = Number(([...rader.at(0).querySelectorAll("td")].at(9)?.innerText || "0").replace(/[^\d\-]/g, "")) || 0;
      const sista = Number(([...rader.at(-1).querySelectorAll("td")].at(9)?.innerText || "0").replace(/[^\d\-]/g, "")) || 0;
      return forsta <= sista;
    });

    if (behovOmvand) {
      await battlesTh.click();
      await page.waitForTimeout(2500);
    }
  }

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

  // 4. Bläddra sida för sida tills Battles Change når 0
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

    sidaNr++;
    const nastaBtn = page.locator("button, a").filter({ hasText: new RegExp(`^${sidaNr}$|next|nästa`, "i") }).first();
    if (await nastaBtn.count() === 0 || await nastaBtn.isDisabled()) break;

    await nastaBtn.click();
    await page.waitForTimeout(2500);
  }

  await browser.close();

  if (allaAktiva.length < 50) {
    throw new Error(`Fick bara ut ${allaAktiva.length} aktiva spelare, avbryter för säkerhets skull.`);
  }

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
