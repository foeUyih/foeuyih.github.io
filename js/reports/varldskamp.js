/**
 * MODUL: js/reports/varldskamp.js
 * ANSVAR: Sammanslagen statistik och ranking över samtliga svenska servrar (SE1–SE5).
 * SUPABASE / DATA: Läser från globala db och allaKvantumPoster (data.js).
 * BEROENDEN: stats-engine.js, formatters.js.
 * ANVÄNDS AV: imperier.js och spelare.js när Världskampen är vald.
 */

const VARLD_NAMN = {
  se1: "SE1 – Arvahall",
  se2: "SE2 – Brisgard",
  se3: "SE3 – Cirgard",
  se4: "SE4 – Dinegu",
  se5: "SE5 – East-Nagach"
};

let serverpulsVyCache = { nyckel: "", data: [] };

async function hamtaServerpulsVy(franDatum, tillDatum) {
  const nyckel = `${franDatum}_${tillDatum}`;
  if (serverpulsVyCache.nyckel === nyckel) return serverpulsVyCache.data;

  const url = `${SUPABASE_URL}/rest/v1/vy_serverpuls_dag?datum=gte.${franDatum}&datum=lte.${tillDatum}&select=*&order=datum.asc`;
  const res = await fetch(url, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`
    }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  serverpulsVyCache = { nyckel, data };
  return data;
}

async function ritaVarldskampPuls(franDatum, tillDatum) {
  const container = document.getElementById("pulsContainer");
  const legendEl = document.getElementById("pulsLegend");
  if (!container) return;

  container.innerHTML = "<p style='color:#94a3b8; padding:12px;'>⏳ Hämtar serverpuls från PostgreSQL (vy_serverpuls_dag)...</p>";
  try {
    const rader = await hamtaServerpulsVy(franDatum, tillDatum);
    const dagar = [...new Set(rader.map(r => r.datum))].sort();
    if (dagar.length === 0) {
      container.innerHTML = "<p style='color:#94a3b8; padding:12px;'>Ingen stridsdata hittades för vald period.</p>";
      return;
    }

    const farger = { se1: "#2dd4bf", se2: "#38bdf8", se3: "#f59e0b", se4: "#a855f7", se5: "#f43f5e" };
    const serier = Object.keys(VARLD_NAMN).map(vId => {
      const perDag = {};
      rader.filter(r => r.varld_id === vId).forEach(r => {
        perDag[r.datum] = (perDag[r.datum] || 0) + (Number(r.total_strider) || 0);
      });
      return {
        id: vId,
        namn: VARLD_NAMN[vId],
        farg: farger[vId] || "#cbd5e1",
        varden: dagar.map(d => perDag[d] || 0)
      };
    }).filter(s => s.varden.some(v => v > 0));

    if (legendEl) {
      legendEl.innerHTML = `<div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:10px;">` +
        serier.map(s => `<span style="display:inline-flex; align-items:center; gap:6px; font-size:0.82rem; color:#cbd5e1;"><span style="width:12px; height:12px; border-radius:3px; background:${s.farg}; display:inline-block;"></span>${s.namn}</span>`).join("") +
        `</div>`;
    }

    const maxVal = Math.max(1, ...serier.flatMap(s => s.varden));
    const W = 760, H = 260, padL = 58, padR = 20, padT = 18, padB = 34;
    const gW = W - padL - padR, gH = H - padT - padB;
    const xPos = i => padL + (dagar.length === 1 ? gW / 2 : (i / (dagar.length - 1)) * gW);
    const yPos = v => padT + gH - (v / maxVal) * gH;

    const linjerSvg = serier.map(s => {
      const pts = s.varden.map((v, i) => `${xPos(i).toFixed(1)},${yPos(v).toFixed(1)}`).join(" ");
      const punkter = s.varden.map((v, i) => `<circle cx="${xPos(i).toFixed(1)}" cy="${yPos(v).toFixed(1)}" r="3.5" fill="${s.farg}"><title>${s.namn} (${dagar[i]}): ${formateraTal(v)} strider</title></circle>`).join("");
      return `<polyline fill="none" stroke="${s.farg}" stroke-width="2.5" points="${pts}" />${punkter}`;
    }).join("");

    const stegX = Math.max(1, Math.ceil(dagar.length / 8));
    const xEtiketter = dagar.map((d, i) => (i % stegX === 0 || i === dagar.length - 1)
      ? `<text x="${xPos(i).toFixed(1)}" y="${H - 10}" fill="#94a3b8" font-size="11" text-anchor="middle">${d.slice(5)}</text>`
      : "").join("");

    const yEtiketter = [0, 0.5, 1].map(p => {
      const val = Math.round(maxVal * p);
      const y = yPos(val);
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(148,163,184,0.15)" /><text x="${padL - 8}" y="${y + 4}" fill="#94a3b8" font-size="11" text-anchor="end">${formateraTal(val)}</text>`;
    }).join("");

    container.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; display:block;">${yEtiketter}${xEtiketter}${linjerSvg}</svg>`;
  } catch (err) {
    container.innerHTML = `<p style='color:#ef4444; padding:12px;'>❌ Fel vid hämtning av serverpuls: ${err.message}</p>`;
  }
}
// SLUT PÅ VARLDSKAMP.JS

