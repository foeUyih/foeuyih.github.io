const { chromium } = require("playwright");

(async () => {
  const apiUrl = process.env.FOE_API_URL;
  if (!apiUrl) {
    throw new Error("Saknar FOE_API_URL i GitHub Secrets!");
  }

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36"
  });

  const malUrl = "https://foestats.com" + "/se/se5/players/";
  console.log("Öppnar " + malUrl);
  await page.goto(malUrl, { waitUntil: "domcontentloaded", timeout: 60000 });

  await page.waitForFunction(() => {
    const rader = [...document.querySelectorAll("table tr")];
    return rader.length > 2 && (rader.at(1)?.innerText || "").trim().length > 0;
  }, { timeout: 30000 });

  // Rensa bort eventuell cookie- eller välkomstpopup (.modal-overlay) som täcker sidan
  await page.evaluate(() => {
    document.querySelectorAll(".modal-overlay, [class*='modal'], [class*='cookie']").forEach(el => el.remove());
    document.body.style.overflow = "auto";
  });
  await page.waitForTimeout(500);

  // 1. Välj 100 rader per sida och invänta API-svaret
  const select100 = page.locator("select").filter({ has: page.locator('option[value="100"]') }).first();
  if (await select100.count() > 0) {
    await Promise.all([
      page.waitForResponse(r => r.url().includes("://forge-db.com") && r.status() === 200, { timeout: 20000 }).catch(() => {}),
      select100.selectOption("100", { force: true })
    ]);
    await page.waitForTimeout(1000);
  }

  // 2. Klicka på kolumnrubriken "Battles Change" och invänta API-svaret
  const battlesTh = page.locator("th").filter({ hasText: /battles\s*change/i }).first();
  if (await battlesTh.count() > 0) {
    await Promise.all([
      page.waitForResponse(r => r.url().includes("://forge-db.com") && r.status() === 200, { timeout: 20000 }).catch(() => {}),
      battlesTh.click({ force: true })
    ]);
    await page.waitForTimeout(1000);

    // Dubbelkolla att högsta värdet ligger överst, klicka en gång till annars
    const behovOmvand = await page.evaluate(() => {
      const rader = [...document.querySelectorAll("table tr")].filter(tr => tr.querySelectorAll("td").length >= 10);
      if (rader.length < 2) return true;
      const forsta = Number(([...rader.at(0).querySelectorAll("td")].at(9)?.innerText || "0").replace(/[^\d\-]/g, "")) || 0;
      const sista = Number(([...rader.at(-1).querySelectorAll("td")].at(9)?.innerText || "0").replace(/[^\d\-]/g, "")) || 0;
      return forsta <= sista;
    });

    if (behovOmvand) {
      await Promise.all([
        page.waitForResponse(r => r.url().includes("://forge-db.com") && r.status() === 200, { timeout: 20000 }).catch(() => {}),
        battlesTh.click({ force: true })
      ]);
      await page.waitForTimeout(1000);
    }
  }

  // Hjälpfunktion med exakta kolumnindex: 2=Spelare, 3=Imperium, 4=Poäng, 5=PointsChange, 9=BattlesChange
  const lasTabell = () => page.evaluate(() => {
    return [...document.querySelectorAll("table tr")]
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

  // 3. Bläddra sida för sida tills Battles Change når 0 (max 10 sidor)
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

    if (aktivaPaSidan.length < sidRader.length || sidRader.length === 0) {
      break;
    }

    sidaNr++;
    const nastaBtn = page.locator("button, a").filter({ hasText: new RegExp(`^${sidaNr}$|next|nästa`, "i") }).first();
    if (await nastaBtn.count() === 0 || await nastaBtn.isDisabled()) {
      break;
    }

    await Promise.all([
      page.waitForResponse(r => r.url().includes("://forge-db.com") && r.status() === 200, { timeout: 20000 }).catch(() => {}),
      nastaBtn.click({ force: true })
    ]);
    await page.waitForTimeout(1000);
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
