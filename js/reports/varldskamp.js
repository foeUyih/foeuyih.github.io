const VARLD_NAMN = {
  se1: "SE1 – Arvahall",
  se2: "SE2 – Brisgard",
  se3: "SE3 – Cirgard",
  se4: "SE4 – Dinegu",
  se5: "SE5 – East-Nagach"
};

let varldskampCache = { nyckel: "", data: [] };

async function hamtaVarldskampData(franDatum, tillDatum) {
  const nyckel = `${franDatum}_${tillDatum}`;
  if (varldskampCache.nyckel === nyckel) return varldskampCache.data;

  let alla = [];
  let start = 0;
  const steg = 1000;

  while (true) {
    const url = `${SUPABASE_URL}/rest/v1/stridslogg?datum=gte.${franDatum}&datum=lte.${tillDatum}&select=varld_id,datum,spelare_id,strider`;
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Range: `${start}-${start + steg - 1}`
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const del = await res.json();
    alla = alla.concat(del);
    if (del.length < steg) break;
    start += steg;
  }

  varldskampCache = { nyckel, data: alla };
  return alla;
}

async function visaVarldskampRapport(info) {
  const utskriftEl = document.getElementById("utskrift");
  utskriftEl.innerText = `⏳ Hämtar stridsdata för samtliga världar (${info.franDatum} – ${info.tillDatum})...`;

  try {
    const rader = await hamtaVarldskampData(info.franDatum, info.tillDatum);
    const rubrik = info.arEnskild
      ? `🌍 VÄRLDSKAMPEN (${info.tillDatum})`
      : `🌍 VÄRLDSKAMPEN (${info.franDatum} – ${info.tillDatum}, ${info.periodDagar} dagar)`;

    const perVarld = {};
    Object.keys(VARLD_NAMN).forEach(v => {
      perVarld[v] = { id: v, namn: VARLD_NAMN[v], strider: 0, spSum: {} };
    });

    rader.forEach(r => {
      const v = perVarld[r.varld_id];
      if (!v) return;
      const s = Number(r.strider) || 0;
      v.strider += s;
      if (s > 0) v.spSum[r.spelare_id] = (v.spSum[r.spelare_id] || 0) + s;
    });

    const aktivaVarldar = Object.values(perVarld)
      .filter(v => v.strider > 0)
      .sort((a, b) => b.strider - a.strider);

    const tommaVarldar = Object.values(perVarld).filter(v => v.strider === 0);

    if (aktivaVarldar.length === 0) {
      utskriftEl.innerText = `${rubrik}\n\nIngen stridsstatistik hittades för någon värld under vald period.`;
      return;
    }

    const totalAlla = aktivaVarldar.reduce((acc, v) => acc + v.strider, 0);
    const linjer = [rubrik, ""];

    aktivaVarldar.forEach((v, idx) => {
      const spVarden = Object.values(v.spSum);
      const aktiva = spVarden.length;
      const snitt = aktiva > 0 ? Math.round(v.strider / aktiva) : 0;
      const med = typeof beraknaMedian === "function" ? Math.round(beraknaMedian(spVarden)) : 0;
      const andel = totalAlla > 0 ? ((v.strider / totalAlla) * 100).toFixed(1).replace(".", ",") : "0,0";

      linjer.push(
        `${idx + 1}. ${v.namn}: ${formateraTal(v.strider)} strider (${andel}%) • ${formateraTal(aktiva)} krigare • Snitt: ${formateraTal(snitt)} | Median: ${formateraTal(med)}`
      );
    });

    if (tommaVarldar.length > 0) {
      linjer.push("", `Utan inlagd data: ${tommaVarldar.map(v => v.id.toUpperCase()).join(", ")}`);
    }

    utskriftEl.innerText = linjer.join("\n") + (typeof RAPPORT_FOTNOT !== "undefined" ? RAPPORT_FOTNOT : "");

  } catch (err) {
    utskriftEl.innerText = `❌ Kunde inte hämta data för Världskampen: ${err.message}`;
  }
}
