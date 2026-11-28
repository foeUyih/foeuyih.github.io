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
  if (doltSerier.has(namn)) {
    doltSerier.delete(namn);
  } else {
    doltSerier.add(namn);
  }
  ritaKurva();
}

function isoleraSerie(namn, allaNamn) {
  const andraSynliga = allaNamn.filter(n => n !== namn && !doltSerier.has(n));
  if (andraSynliga.length === 0) {
    doltSerier.clear();
  } else {
    doltSerier = new Set(allaNamn.filter(n => n !== namn));
  }
  ritaKurva();
}

function formateraKortTal(tal) {
  if (tal >= 1000) return Math.round(tal / 1000) + "k";
  return Math.round(tal).toString();
}

function visaTooltip(evt, namn, dag, varde) {
  const tip = document.getElementById("chartTooltip");
  if (!tip) return;
  tip.style.display = "block";
  tip.innerHTML = `<strong>${namn}</strong><br>Dag ${dag}: <span>${formateraTal(varde)} strider</span>`;
  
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
  if (!container || allaRader.length === 0) return;

  const franDag = parseInt(document.getElementById("franDag").value, 10) || 1;
  const tillDag = parseInt(document.getElementById("tillDag").value, 10) || 1;
  const antalTopp = parseInt(document.getElementById("antalTopp").value, 10) || 20;
  const valdaImp = Array.from(document.querySelectorAll(".val-imp:checked")).map(cb => cb.value);

  const dagarLista = [];
  for (let d = franDag; d <= tillDag; d++) {
    dagarLista.push(d);
  }
  const periodData = allaRader.filter(r => r.dag >= franDag && r.dag <= tillDag);

  let serier = [];

  if (aktivKurvTyp === "impDag" || aktivKurvTyp === "impAck") {
    const impSumma = {};
    periodData.forEach(r => { impSumma[r.imperium] = (impSumma[r.imperium] || 0) + r.strider; });
    const sorteradeImp = Object.keys(impSumma).sort((a, b) => impSumma[b] - impSumma[a]);

    // Samma urvalslogik som fliken Imperier: ikryssade eller Topp X
    const malImp = valdaImp.length > 0
      ? sorteradeImp.filter(imp => valdaImp.includes(imp))
      : sorteradeImp.slice(0, antalTopp);

    serier = malImp.map((imp, idx) => {
      let ack = 0;
      const varden = dagarLista.map(dag => {
        const sum = periodData
          .filter(r => r.dag === dag && r.imperium === imp)
          .reduce((s, r) => s + r.strider, 0);
        ack += sum;
        return aktivKurvTyp === "impAck" ? ack : sum;
      });
      return { namn: imp, varden, farg: FARG_PALETT.at(idx % FARG_PALETT.length) };
    });
  } else if (aktivKurvTyp === "spelareDag") {
    // Samma urvalslogik som fliken Spelare: filtrera på ikryssade imperier, sedan Topp X
    const filtrerad = valdaImp.length > 0
      ? periodData.filter(r => valdaImp.includes(r.imperium))
      : periodData;

    const spSumma = {};
    filtrerad.forEach(r => { spSumma[r.spelare] = (spSumma[r.spelare] || 0) + r.strider; });
    const toppSp = Object.keys(spSumma)
      .sort((a, b) => spSumma[b] - spSumma[a])
      .slice(0, antalTopp);

    serier = toppSp.map((sp, idx) => {
      const varden = dagarLista.map(dag => {
        return filtrerad
          .filter(r => r.dag === dag && r.spelare === sp)
          .reduce((s, r) => s + r.strider, 0);
      });
      return { namn: sp, varden, farg: FARG_PALETT.at(idx % FARG_PALETT.length) };
    });
  }

  const synligaSerier = serier.filter(s => !doltSerier.has(s.namn));
  const allaVarden = synligaSerier.flatMap(s => s.varden);
  const maxVal = Math.max(10, ...allaVarden);

  const W = 820, H = 250;
  const padL = 48, padR = 20, padT = 16, padB = 32;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const getX = (i) => dagarLista.length <= 1 ? padL + plotW / 2 : padL + (i / (dagarLista.length - 1)) * plotW;
  const getY = (val) => padT + plotH - (val / maxVal) * plotH;

  let gridHtml = "";
  for (let i = 0; i <= 4; i++) {
    const val = (maxVal / 4) * i;
    const y = getY(val);
    gridHtml += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#1e293b" stroke-width="1" />`;
    gridHtml += `<text x="${padL - 8}" y="${y + 4}" fill="#64748b" font-size="11" text-anchor="end">${formateraKortTal(val)}</text>`;
  }

  let xHtml = "";
  dagarLista.forEach((dag, i) => {
    const x = getX(i);
    xHtml += `<text x="${x}" y="${H - 10}" fill="#64748b" font-size="11" text-anchor="middle">D${dag}</text>`;
  });

  let linesHtml = "";
  synligaSerier.forEach(serie => {
    const pts = serie.varden.map((v, i) => `${getX(i)},${getY(v)}`).join(" ");
    if (dagarLista.length > 1) {
      linesHtml += `<polyline fill="none" stroke="${serie.farg}" stroke-width="2" stroke-linejoin="round" points="${pts}" />`;
    }
    serie.varden.forEach((v, i) => {
      const cx = getX(i);
      const cy = getY(v);
      const safeNamn = serie.namn.replace(/'/g, "\\'");
      linesHtml += `
        <circle cx="${cx}" cy="${cy}" r="3.5" fill="${serie.farg}" stroke="#0f172a" stroke-width="1.5"
          style="cursor:pointer;"
          onmouseover="visaTooltip(evt, '${safeNamn}', ${dagarLista.at(i)}, ${v})"
          onmouseout="doljTooltip()"
          onclick="visaTooltip(evt, '${safeNamn}', ${dagarLista.at(i)}, ${v})" />`;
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
