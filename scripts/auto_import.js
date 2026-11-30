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

  // 1. Välj 100 rader per sida via DOM (precis som igår!)
  await page.evaluate(() => {
    document.querySelectorAll(".modal-overlay").forEach(el => el.remove());
    const sel = [...document.querySelectorAll("select")].find(s =>
      [...s.options].some(o => o.value === "100" || o.text.trim() === "100")
    );
    if (sel && sel.value !== "100") {
      sel.value = "100";
      sel.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  await page.waitForTimeout(3000);

  // 2. Sortera på Battles Change via DOM (klick 1)
  await page.evaluate(() => {
    const th = [...document.querySelectorAll("th")].find(h => /battles\s*change/i.test(h.innerText));
    if (th) th.click();
  });
  await page.waitForTimeout(3000);

  // Kontrollera om högsta stridsvärdet ligger överst, klicka en gång till annars (<=)
  const behovOmvand = await page.evaluate(() => {
    const rader = [...document.querySelectorAll("table tr")].filter(tr => tr.querySelectorAll("td").length >= 10);
    if (rader.length < 2) return true;
    const forsta = Number(([...rader.at(0).querySelectorAll("td")].at(9)?.innerText || "0").replace(/[^\d\-]/g, "")) || 0;
    const sista = Number(([...rader.at(-1).querySelectorAll("td")].at(9)?.innerText || "0").replace(/[^\d\-]/g, "")) || 0;
    return forsta <= sista;
  });

  if (behovOmvand) {
    await page.evaluate(() => {
      const th = [...document.querySelectorAll("th")].find(h => /battles\s*change/i.test(h.innerText));
      if (th) th.click();
    });
    await page.waitForTimeout(3000);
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
    const klickadeNasta = await page.evaluate((malSida) => {
      const btn = [...document.querySelectorAll("button, a")].find(b =>
        b.innerText.trim() === String(malSida) || /next|nästa/i.test(b.innerText)
      );
      if (btn && !btn.disabled) {
        btn.click();
        return true;
      }
      return false;
    }, sidaNr);

    if (!klickadeNasta) {
      break;
    }
    await page.waitForTimeout(3000);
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
