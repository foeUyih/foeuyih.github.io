const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36"
  });

  page.on("request", req => {
    if (req.url().includes("datatables/players")) {
      console.log("EXAKT API-URL:", req.url());
    }
  });

  await page.goto("https://foestats.com" + "/se/se5/players/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(5000);

  const info = await page.evaluate(() => ({
    knappar: [...document.querySelectorAll("button")].map(b => ({ text: b.innerText.trim(), cls: b.className })),
    selects: [...document.querySelectorAll("select")].map(s => ({ id: s.id, name: s.name, options: [...s.options].map(o => o.value) })),
    harJQuery: !!window.jQuery,
    overlays: [...document.querySelectorAll("[class*='modal'], [class*='overlay'], [class*='fc-']")].map(e => e.className)
  }));

  console.log("DIAGNOSTIK:", JSON.stringify(info, null, 2));
  await browser.close();
})();
