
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

 // 1. Lyssna efter sidans eget API-anrop mot ://forge-db.com (oavsett sökväg)
  let fangadApiUrl = null;
  page.on("request", req => {
    const url = req.url();
    if (url.includes("://forge-db.com") && !url.includes("dashboard") && !fangadApiUrl) {
      fangadApiUrl = url;
      console.log("Hittade API-URL:", url.split("?").at(0));
    }
  });
  
  const malUrl = "https://foestats.com" + "/se/se5/players/";
  console.log("Öppnar " + malUrl);
  await page.goto(malUrl, { waitUntil: "domcontentloaded", timeout: 60000 });

  // Vänta tills sidan gjort sitt API-anrop (max 20 sek)
  for (let i = 0; i < 40 && !fangadApiUrl; i++) {
    await page.waitForTimeout(500);
  }

  if (!fangadApiUrl) {
    await browser.close();
    throw new Error("Fångade inget API-anrop från foestats.com!");
  }

  console.log("Fångade giltig API-länk! Hämtar alla aktiva spelare...");

  // 2. Anropa samma API inifrån webbläsaren med limit=1000 och sortering på battles_change
  const resultat = await page.evaluate(async (basUrl) => {
    const u = new URL(basUrl);
    u.searchParams.set("limit", "1000");
    u.searchParams.set("page", "1");
    u.searchParams.set("sort", "battles_change");
    u.searchParams.set("order", "desc");
    const svar = await fetch(u.toString());
    return await svar.json();
  }, fangadApiUrl);

  await browser.close();

  const lista = resultat.data || resultat.players || resultat.rows || (Array.isArray(resultat) ? resultat : []);
  console.log("Antal rader i JSON-svar:", lista.length);
  if (lista.length > 0) {
    console.log("Exempelpost:", JSON.stringify(lista.at(0)));
  }

  const allaAktiva = lista
    .map(p => ({
      spelare: String(p.name || p.player_name || "").trim(),
      imperium: String(p.guild_name || p.guild || "").trim(),
      poang: String(p.points || "0"),
      pointsChange: String(p.points_change || "0"),
      battlesChange: Number(p.battles_change || 0)
    }))
    .filter(r => r.spelare && r.imperium && r.battlesChange > 0);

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
