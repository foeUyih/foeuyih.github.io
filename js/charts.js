let aktivKurvTyp = "impDag";

const FARG_PALETT = [
  "#f59e0b", // Guld
  "#3b82f6", // Blå
  "#10b981", // Grön
  "#ef4444", // Röd
  "#a855f7", // Lila
  "#ec4899", // Rosa
  "#14b8a6", // Turkos
  "#f97316"  // Orange
];

function bytKurva(typ, knapp) {
  aktivKurvTyp = typ;
  document.querySelectorAll(".chart-mode").forEach(b => b.classList.remove("active"));
  knapp.classList.add("active");
  ritaKurva();
}

function ritaKurva() {
  const container = document.querySelector(".chart-container");
  if (!container || allaRader.length === 0) return;

  const franDag = parseInt(document.getElementById("franDag").value, 10) || 1;
  const tillDag = parseInt(document.getElementById("tillDag").value, 10) || 1;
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
    const malImp = valdaImp.length > 0 ? valdaImp : sorteradeImp.slice(0, 5);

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
    const filtrerad = valdaImp.length > 0
      ? periodData.filter(r => valdaImp.includes(r.imperium))
      : periodData;

    const spSumma = {};
    filtrerad.forEach(r => { spSumma[r.spelare] = (spSumma[r.spelare] || 0) + r.strider; });
    const toppSp = Object.keys(spSumma).sort((a, b) => spSumma[b] - spSumma[a]).slice(0, 5);

    serier = toppSp.map((sp, idx) => {
      const varden = dagarLista.map(dag => {
        return filtrerad
          .filter(r => r.dag === dag && r.spelare === sp)
          .reduce((s, r) => s + r.strider, 0);
      });
      return { namn: sp, varden, farg: FARG_PALETT.at(idx % FARG_PALETT.length) };
    });
  }

  // Hitta maxvärde för Y-axeln
  const allaVarden = serier.flatMap(s => s.varden);
  const maxVal = Math.max(10, ...allaVarden);

  // Bygg ren SVG-graf
  const W = 800, H = 340;
  const padL = 65, padR = 25, padT = 20, padB = 40;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const getX = (i) => dagarLista.length <= 1 ? padL + plotW / 2 : padL + (i / (dagarLista.length - 1)) * plotW;
  const getY = (val) => padT + plotH - (val / maxVal) * plotH;

  // Stödlinjer Y-axel (5 steg)
  let gridHtml = "";
  for (let i = 0; i <= 4; i++) {
    const val = (maxVal / 4) * i;
    const y = getY(val);
    gridHtml += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#334155" stroke-dasharray="3,3" />`;
    gridHtml += `<text x="${padL - 8}" y="${y + 4}" fill="#94a3b8" font-size="11" text-anchor="end">${formateraTal(val)}</text>`;
  }

  // Etiketter X-axel
  let xHtml = "";
  dagarLista.forEach((dag, i) => {
    const x = getX(i);
    xHtml += `<text x="${x}" y="${H - 12}" fill="#94a3b8" font-size="12" text-anchor="middle">Dag ${dag}</text>`;
  });

  // Linjer och punkter
  let linesHtml = "";
  serier.forEach(serie => {
    const pts = serie.varden.map((v, i) => `${getX(i)},${getY(v)}`).join(" ");
    if (dagarLista.length > 1) {
      linesHtml += `<polyline fill="none" stroke="${serie.farg}" stroke-width="3" points="${pts}" />`;
    }
    serie.varden.forEach((v, i) => {
      const cx = getX(i);
      const cy = getY(v);
      linesHtml += `
        <circle cx="${cx}" cy="${cy}" r="5" fill="${serie.farg}" stroke="#0f172a" stroke-width="2">
          <title>${serie.namn} (Dag ${dagarLista.at(i)}): ${formateraTal(v)} strider</title>
        </circle>`;
    });
  });

  // Färgförklaring (Legend)
  const legendHtml = serier.map(s => `
    <span style="display:inline-flex; align-items:center; gap:6px; margin-right:16px; margin-bottom:6px; font-size:0.88rem;">
      <span style="width:12px; height:12px; border-radius:50%; background:${s.farg}; display:inline-block;"></span>
      ${s.namn}
    </span>
  `).join("");

  container.innerHTML = `
    <div style="margin-bottom: 10px; display:flex; flex-wrap:wrap;">${legendHtml}</div>
    <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; background:#0f172a; border:1px solid #334155; border-radius:8px;">
      ${gridHtml}
      ${xHtml}
      ${linesHtml}
    </svg>
    <p style="font-size:0.78rem; color:#94a3b8; margin:6px 0 0 0;">💡 Håll muspekaren över en punkt för att se exakt antal strider.</p>
  `;
}

window.addEventListener("resize", () => {
  if (aktivFlik === "kurvor") ritaKurva();
});
