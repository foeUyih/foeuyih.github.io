const { chromium } = require("playwright");

(async () => {
  const apiUrl = process.env.FOE_API_URL;
  if (!apiUrl) throw new Error("Saknar FOE_API_URL i GitHub Secrets!");

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36"
  });

  // Samla upp alla JSON-svar som kommer från DataTables-API:et
  const insamlade = new Map();
  page.on("response", async res => {
    if (res.url().includes("/api/datatables/players/se/se5") && res.status() === 200) {
      try {
        const json = await res.json();
        const lista = json.data || [];
        for (const p of lista) {
          const namn = String(Array.isArray(p) ? p.at(2) : (p.name || p.player_name || "")).replace(/<[^>]*>/g, "").trim();
          const imp = String(Array.isArray(p) ? p.at(3) : (p.guild_name || p.guild || "")).replace(/<[^>]*>/g, "").trim();
          const poang = String(Array.isArray(p) ? p.at(4) : (p.points || "0")).replace(/<[^>]*>/g, "").trim();
          const pChange = String(Array.isArray(p) ? p.at(5) : (p.points_change || "0")).replace(/<[^>]*>/g, "").trim();
          const bChange = Number(String(Array.isArray(p) ? p.at(9) : (p.battles_change || 0)).replace(/[^\d\-]/g, "")) || 0;

          if (namn && imp && bChange > 0) {
            insamlade.set(namn, { spelare: namn, imperium: imp, poang, pointsChange: pChange, battlesChange: bChange });
          }
        }
      } catch {}
    }
  });

  const malUrl = "https://foestats.com" + "/se/se5/players/";
  console.log("Öppnar " + malUrl);
  await page.goto(malUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector("table tbody tr", { timeout: 30000 });
  await page.waitForTimeout(2000);

  // Använd DataTables eget JS-API för att sätta 100 rader & sortera på kolumn 9 fallande (då skapas giltig fs-nyckel automatiskt!)
  const harDataTables = await page.evaluate(() => {
    if (window.jQuery && window.jQuery.fn.DataTable) {
      const dt = window.jQuery("table").DataTable();
      dt.page.len(100).order([9, "desc"]).draw();
      return true;
    }
    return false;
  });

  console.log("Använde DataTables API:", harDataTables);
  await page.waitForTimeout(4000);

  // Bläddra genom sidorna (sida 1..8) via DataTables API eller nästa-knapp tills inga nya aktiva tillkommer
  for (let sida = 1; sida < 8; sida++) {
    const fore = insamlade.size;
    console.log(`Efter sida ${sida}: ${fore} aktiva spelare insamlade.`);

    const gickVidare = await page.evaluate((nastaSida) => {
      if (window.jQuery && window.jQuery.fn.DataTable) {
        const dt = window.jQuery("table").DataTable();
        const info = dt.page.info();
        if (nastaSida < info.pages) {
          dt.page(nastaSida).draw("page");
          return true;
        }
        return false;
      }
      const btn = [...document.querySelectorAll("button, a")].find(b => b.innerText.trim() === String(nastaSida + 1));
      if (btn && !btn.disabled) {
        btn.click();
        return true;
      }
      return false;
    }, sida);

    if (!gickVidare) break;
    await page.waitForTimeout(3500);
    if (insamlade.size === fore) break; // Inga fler spelare med >= 1 strid på denna sida
  }

  await browser.close();

  const allaAktiva = [...insamlade.values()];
  console.log("Totalt antal unika aktiva spelare (>= 1 strid):", allaAktiva.length);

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
