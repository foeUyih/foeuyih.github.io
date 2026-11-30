let aktivKurvTyp = "impDag";
let doltSerier = new Set();

const FARG_PALETT = [
  "#f59e0b", "#3b82f6", "#10b981", "#ef4444", "#a855f7",
  "#ec4899", "#14b8a6", "#f97316", "#84cc16", "#06b6d4",
  "#8b5cf6", "#f43f5e", "#eab308", "#22c55e", "#6366f1",
  "#d946ef", "#0ea5e9", "#fb923c", "#4ade80", "#c084fc"
];

function bytKurva(typ, knapp) {
  aktivKurvTyp = typ;
  doltSerier.clear();
  document.querySelectorAll(".chart-mode").forEach(b => b.classList.remove("active"));
  knapp.classList.add("active");
  ritaKurva();
}

function vaxlaSerie(namn) {
  if (doltSerier.has(namn)) doltSerier.delete(namn);
  else doltSerier.add(namn);
  ritaKurva();
}

function isoleraSerie(namn, allaNamn) {
  const andraSynliga = allaNamn.filter(n => n !== namn && !doltSerier.has(n));
  if (andraSynliga.length === 0) doltSerier.clear();
  else doltSerier = new Set(allaNamn.filter(n => n !== namn));
  ritaKurva();
}

function formateraKortTal(tal) {
  if (tal >= 1000) return Math.round(tal / 1000) + "k";
  return Math.round(tal).toString();
}

function visaTooltip(evt, namn, datum, varde) {
  const tip = document.getElementById("chartTooltip");
  if (!tip) return;
  tip.style.display = "block";
  tip.innerHTML = `<strong>${namn}</strong><br>${datum}: <span>${formateraTal(varde)} strider</span>`;
  
  const rect = evt.target.ownerSVGElement.getBoundingClientRect();
  const x = evt.clientX - rect.left + 12;
  const y = evt.clientY - rect.top - 10;
  tip.style.left = Math.min(x, rect.width - 170) + "px";
  tip.style.top = Math.max(10, y) + "px";
}

function doljTooltip() {
  const tip = document.getElementById("chartTooltip");
  if (tip) tip.style.display = "none";
}

function ritaKurva() {
  const container = document.querySelector(".chart-container");
  if (!container || db.logg.length === 0) return;

  const valdSasong = document.getElementById("sasongVal").value;
  const franDatum = document.getElementById("franDatum").value;
  const tillDatum = document.getElementById("tillDatum").value;
  const antalTopp = parseInt(document.getElementById("antalTopp").value, 10) || 10;
  const valdaImpIds = Array.from(document.querySelectorAll(".val-imp:checked")).map(cb => cb.value);

  const periodData = db.logg.filter(l => l.sasongId === valdSasong && l.datum >= franDatum && l.datum <= tillDatum);
  const datumLista = [...new Set(periodData.map(l => l.datum))].sort();

  let serier = [];

  if (aktivKurvTyp === "impDag" || aktivKurvTyp === "impAck") {
    const impSumma = {};
    periodData.forEach(r => { impSumma[r.impId] = (impSumma[r.impId] || 0) + r.strider; });
    const sorteradeIds = Object.keys(impSumma).sort((a, b) => impSumma[b] - impSumma[a]);

    const malIds = valdaImpIds.length > 0
      ? sorteradeIds.filter(id => valdaImpIds.includes(id))
      : sorteradeIds.slice(0, antalTopp);

    serier = malIds.map((impId, idx) => {
      let ack = 0;
      const varden = datumLista.map(dat => {
        const sum = periodData
          .filter(r => r.datum === dat && r.impId === impId)
          .reduce((s, r) => s + r.strider, 0);
        ack += sum;
        return aktivKurvTyp === "impAck" ? ack : sum;
      });
      return { namn: db.imperier[impId]?.namn || impId, varden, farg: FARG_PALETT.at(idx % FARG_PALETT.length) };
    });
  } else if (aktivKurvTyp === "spelareDag") {
    const filtrerad = valdaImpIds.length > 0
      ? periodData.filter(r => valdaImpIds.includes(r.impId))
      : periodData;

    const spSumma = {};
    filtrerad.forEach(r => { spSumma[r.spelareId] = (spSumma[r.spelareId] || 0) + r.strider; });
    const toppSpIds = Object.keys(spSumma)
      .sort((a, b) => spSumma[b] - spSumma[a])
      .slice(0, antalTopp);

    serier = toppSpIds.map((spId, idx) => {
      const varden = datumLista.map(dat => {
        return filtrerad
          .filter(r => r.datum === dat && r.spelareId === spId)
          .reduce((s, r) => s + r.strider, 0);
      });
      return { namn: db.spelare[spId]?.namn || spId, varden, farg: FARG_PALETT.at(idx % FARG_PALETT.length) };
    });
  }

  const synligaSerier = serier.filter(s => !doltSerier.has(s.namn));
  const allaVarden = synligaSerier.flatMap(s => s.varden);
  const maxVal = Math.max(10, ...allaVarden);

  const W = 820, H = 250;
  const padL = 48, padR = 20, padT = 16, padB = 32;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const getX = (i) => datumLista.length <= 1 ? padL + plotW / 2 : padL + (i / (datumLista.length - 1)) * plotW;
  const getY = (val) => padT + plotH - (val / maxVal) * plotH;

  let gridHtml = "";
  for (let i = 0; i <= 4; i++) {
    const val = (maxVal / 4) * i;
    const y = getY(val);
    gridHtml += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#1e293b" stroke-width="1" />`;
    gridHtml += `<text x="${padL - 8}" y="${y + 4}" fill="#64748b" font-size="11" text-anchor="end">${formateraKortTal(val)}</text>`;
  }

  let xHtml = "";
  datumLista.forEach((dat, i) => {
    const x = getX(i);
    const kortDat = dat.length >= 10 ? dat.slice(5) : dat; // Visar MM-DD på axeln
    xHtml += `<text x="${x}" y="${H - 10}" fill="#64748b" font-size="11" text-anchor="middle">${kortDat}</text>`;
  });

  let linesHtml = "";
  synligaSerier.forEach(serie => {
    const pts = serie.varden.map((v, i) => `${getX(i)},${getY(v)}`).join(" ");
    if (datumLista.length > 1) {
      linesHtml += `<polyline fill="none" stroke="${serie.farg}" stroke-width="2" stroke-linejoin="round" points="${pts}" />`;
    }
    serie.varden.forEach((v, i) => {
      const cx = getX(i);
      const cy = getY(v);
      const safeNamn = serie.namn.replace(/'/g, "\\'");
      const safeDat = datumLista.at(i);
      linesHtml += `
        <circle cx="${cx}" cy="${cy}" r="3.5" fill="${serie.farg}" stroke="#0f172a" stroke-width="1.5"
          style="cursor:pointer;"
          onmouseover="visaTooltip(evt, '${safeNamn}', '${safeDat}', ${v})"
          onmouseout="doljTooltip()"
          onclick="visaTooltip(evt, '${safeNamn}', '${safeDat}', ${v})" />`;
    });
  });

  const allaNamnJson = JSON.stringify(serier.map(s => s.namn)).replace(/"/g, "&quot;");
  const legendHtml = serier.map(s => {
    const arDold = doltSerier.has(s.namn);
    const safeNamn = s.namn.replace(/'/g, "\\'");
    return `
      <button type="button" class="legend-pill ${arDold ? 'muted' : ''}"
        onclick="vaxlaSerie('${safeNamn}')"
        ondblclick="isoleraSerie('${safeNamn}', ${allaNamnJson})"
        title="Klicka för att dölja/visa • Dubbelklicka för att isolera en kurva">
        <span class="legend-dot" style="background:${arDold ? '#475569' : s.farg};"></span>
        ${s.namn}
      </button>`;
  }).join("");

  container.innerHTML = `
    <div class="legend-bar">${legendHtml}</div>
    <div style="position:relative;">
      <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; max-height:280px; background:#0f172a; border:1px solid #334155; border-radius:8px; display:block;">
        ${gridHtml}
        ${xHtml}
        ${linesHtml}
      </svg>
      <div id="chartTooltip" class="chart-tooltip"></div>
    </div>
    <p style="font-size:0.78rem; color:#64748b; margin:8px 0 0 0;">💡 Klicka på ett namn ovanför grafen för att tända/släcka kurvan (dubbelklicka för att isolera en kurva). Y-axeln skalas automatiskt.</p>
  `;
}
let aktivPulsKurva = "serverTotal";

function bytPulsKurva(lage, btn) {
  aktivPulsKurva = lage;
  document.querySelectorAll(".puls-mode").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  ritaServerpuls();
}

function ritaServerpuls() {
  const container = document.getElementById("pulsContainer");
  const legendEl = document.getElementById("pulsLegend");
  if (!container) return;

  // Använd dagar från 2026-11-28 och framåt (där samtliga ~500 aktiva krigare är loggade)
  // så att grafen får en helt rättvis mätserie utan hopp från gamla Topp 200-dagar
  const allaDagar = [...new Set(db.logg.map(l => l.datum))].sort();
  const komplettaDagar = allaDagar.filter(d => d >= "2026-11-28");
  const datumLista = komplettaDagar.length >= 2 ? komplettaDagar : allaDagar;

  if (datumLista.length === 0) {
    container.innerHTML = "<p class='sub'>Ingen stridsdata tillgänglig ännu.</p>";
    return;
  }

  const dagStat = {};
  datumLista.forEach(d => {
    dagStat[d] = { strider: 0, spelare: new Set() };
  });

  db.logg.forEach(r => {
    if (dagStat[r.datum]) {
      dagStat[r.datum].strider += r.strider;
      if (r.strider > 0) dagStat[r.datum].spelare.add(r.spelareId);
    }
  });

  let titel = "⚔️ Totalstrider på servern per dag";
  let farg = "#ef4444";
  let varden = datumLista.map(d => dagStat[d].strider);

  if (aktivPulsKurva === "serverSpelare") {
    titel = "👥 Antal aktiva krigare per dag (≥ 1 strid)";
    farg = "#38bdf8";
    varden = datumLista.map(d => dagStat[d].spelare.size);
  } else if (aktivPulsKurva === "serverSnitt") {
    titel = "🎯 Snitt antal strider per aktiv krigare";
    farg = "#f59e0b";
    varden = datumLista.map(d => {
      const ant = dagStat[d].spelare.size;
      return ant > 0 ? Math.round(dagStat[d].strider / ant) : 0;
    });
  }

  if (legendEl) {
    legendEl.innerHTML = `<span class="legend-item active" style="border-color:${farg}; color:#fff;">
      <span class="legend-dot" style="background:${farg};"></span>${titel}
    </span>`;
  }

  ritaSvgLinjediagram(container, datumLista, [{
    id: aktivPulsKurva,
    namn: titel,
    farg,
    varden
  }]);
}
