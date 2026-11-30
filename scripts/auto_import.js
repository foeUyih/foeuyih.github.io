const { chromium } = require("playwright");

(async () => {
  const apiUrl = process.env.FOE_API_URL;
  if (!apiUrl) throw new Error("Saknar FOE_API_URL i GitHub Secrets!");

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36"
  });

  // Fånga sidans eget anrop till DataTables-API:et (inkl. giltig fs-nyckel och metod)
  let dtReq = null;
  page.on("request", req => {
    if (req.url().includes("/api/datatables/players/se/se5") && !dtReq) {
      dtReq = {
        url: req.url(),
        method: req.method(),
        postData: req.postData()
      };
    }
  });

  const malUrl = "https://foestats.com" + "/se/se5/players/";
  console.log("Öppnar " + malUrl);
  await page.goto(malUrl, { waitUntil: "domcontentloaded", timeout: 60000 });

  // Vänta tills DataTables-anropet har fångats (max 25 sek)
  for (let i = 0; i < 50 && !dtReq; i++) {
    await page.waitForTimeout(500);
  }

  if (!dtReq) {
    await browser.close();
    throw new Error("Kunde inte fånga DataTables-anropet från sidan!");
  }

  console.log("Fångade DataTables-anrop! Metod:", dtReq.method);

  // Kör ett eget anrop inifrån webbläsaren mot samma slutpunkt med length=1000 & order på kolumn 9 desc
  const jsonSvar = await page.evaluate(async (reqInfo) => {
    const u = new URL(reqInfo.url);

    if (reqInfo.method === "POST" && reqInfo.postData) {
      let bodyObj = {};
      try {
        bodyObj = JSON.parse(reqInfo.postData);
      } catch {
        const params = new URLSearchParams(reqInfo.postData);
        params.set("length", "1000");
        params.set("start", "0");
        params.set("order[column]", "9");
        params.set("order[dir]", "desc");
        const r = await fetch(u.toString(), {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
          body: params.toString()
        });
        return await r.json();
      }
      bodyObj.length = 1000;
      bodyObj.start = 0;
      bodyObj.order = [{ column: 9, dir: "desc" }];
      const r = await fetch(u.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyObj)
      });
      return await r.json();
    } else {
      u.searchParams.set("length", "1000");
      u.searchParams.set("start", "0");
      u.searchParams.set("order[column]", "9");
      u.searchParams.set("order[dir]", "desc");
      const r = await fetch(u.toString());
      return await r.json();
    }
  }, dtReq);

  await browser.close();

  const rader = jsonSvar.data || [];
  console.log("Antal rader hämtade direkt från API:", rader.length);
  if (rader.length > 0) {
    console.log("Exempelpost:", JSON.stringify(rader.at(0)));
  }

  const allaAktiva = rader
    .map(p => {
      if (Array.isArray(p)) {
        return {
          spelare: String(p.at(2) || "").replace(/<[^>]*>/g, "").trim(),
          imperium: String(p.at(3) || "").replace(/<[^>]*>/g, "").trim(),
          poang: String(p.at(4) || "0").replace(/<[^>]*>/g, "").trim(),
          pointsChange: String(p.at(5) || "0").replace(/<[^>]*>/g, "").trim(),
          battlesChange: Number(String(p.at(9) || "0").replace(/[^\d\-]/g, "")) || 0
        };
      }
      return {
        spelare: String(p.name || p.player_name || "").trim(),
        imperium: String(p.guild_name || p.guild || "").trim(),
        poang: String(p.points || "0"),
        pointsChange: String(p.points_change || "0"),
        battlesChange: Number(p.battles_change || 0)
      };
    })
    .filter(r => r.spelare && r.imperium && r.battlesChange > 0);

  console.log("Antal aktiva spelare (>= 1 strid):", allaAktiva.length);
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
