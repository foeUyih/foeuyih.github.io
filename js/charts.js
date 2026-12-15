let aktivKurvTyp = "impDag";
let aktivPulsKurva = "serverTotal";
let senastSasongGraf = "";
const doldSerie = new Set();
const doldPulsSerie = new Set();

const GRAF_FARGER = [
  "#38bdf8", "#f59e0b", "#10b981", "#ef4444", "#a855f7",
  "#ec4899", "#14b8a6", "#f97316", "#6366f1", "#84cc16"
];

function bytKurva(typ, btn) {
  aktivKurvTyp = typ;
  doldSerie.clear();
  document.querySelectorAll(".chart-mode").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  ritaKurvor();
}

function bytPulsKurva(lage, btn) {
  document.querySelectorAll(".puls-mode").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");

  if (lage === "varldskamp" && typeof ritaVarldskampPuls === "function") {
    const fran = document.getElementById("franDatum").value;
    const till = document.getElementById("tillDatum").value;
    ritaVarldskampPuls(fran <= till ? fran : till, fran <= till ? till : fran);
    return;
  }

  aktivPulsKurva = lage;
  doldPulsSerie.clear();
  ritaServerpuls();
}


function beraknaMedianTal(lista) {
  if (!lista || lista.length === 0) return 0;
  const s = [...lista].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 !== 0 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

function ritaKurvor() {
  const container = document.querySelector("#kurvorVy .chart-container");
  if (!container || !db.logg || db.logg.length === 0) return;

  const sasong = document.getElementById("sasongVal").value;
  if (sasong !== senastSasongGraf) {
    doldSerie.clear();
    senastSasongGraf = sasong;
  }

  const fran = document.getElementById("franDatum").value;
  const till = document.getElementById("tillDatum").value;
  const minD = fran <= till ? fran : till;
  const maxD = fran <= till ? till : fran;

  const basLogg = hamtaSasongLogg(sasong);
  const datumLista = [...new Set(basLogg.map(l => l.datum))]
    .filter(d => d >= minD && d <= maxD)
    .sort();

  if (datumLista.length === 0) {
    container.innerHTML = "<p style='color:#94a3b8;'>Ingen stridsdata för vald period.</p>";
    return;
  }

  const periodData = basLogg.filter(l => l.datum >= minD && l.datum <= maxD);
  const valdaImp = [...document.querySelectorAll(".imp-filter:checked")].map(cb => cb.value);
  const antal = parseInt(document.getElementById("antalTopp").value, 10) || 10;

  let serier = [];

  if (aktivKurvTyp === "impDag" || aktivKurvTyp === "impAck") {
    const impTot = {};
    periodData.forEach(r => {
      impTot[r.impId] = (impTot[r.impId] || 0) + r.strider;
    });

    const malImp = valdaImp.length > 0
      ? valdaImp
      : Object.keys(impTot).sort((a, b) => impTot[b] - impTot[a]).slice(0, antal);

    serier = malImp.map((impId, idx) => {
      let ack = 0;
      const varden = datumLista.map(d => {
        const dagSum = periodData
          .filter(r => r.impId === impId && r.datum === d)
          .reduce((sum, r) => sum + r.strider, 0);
        ack += dagSum;
        return aktivKurvTyp === "impAck" ? ack : dagSum;
      });
      return {
        id: impId,
        namn: db.imperier[impId]?.namn || impId,
        farg: GRAF_FARGER[idx % GRAF_FARGER.length],
        varden
      };
    });
  } else if (aktivKurvTyp === "spelareDag") {
    const spTot = {};
    periodData.forEach(r => {
      if (valdaImp.length === 0 || valdaImp.includes(r.impId)) {
        spTot[r.spelareId] = (spTot[r.spelareId] || 0) + r.strider;
      }
    });

    const malSp = Object.keys(spTot).sort((a, b) => spTot[b] - spTot[a]).slice(0, antal);
    serier = malSp.map((spId, idx) => {
      const varden = datumLista.map(d =>
        periodData
          .filter(r => r.spelareId === spId && r.datum === d)
          .reduce((sum, r) => sum + r.strider, 0)
      );
      return {
        id: spId,
        namn: db.spelare[spId]?.namn || spId,
        farg: GRAF_FARGER[idx % GRAF_FARGER.length],
        varden
      };
    });
  }

  ritaSvgDiagram(container, datumLista, serier, doldSerie, "vaxlaSerie");
}

function ritaServerpuls() {
  const container = document.getElementById("pulsContainer");
  const legendEl = document.getElementById("pulsLegend");
  if (!container) return;

  const valdSasong = document.getElementById("sasongVal")?.value || "ALLA";
  const franDatum = document.getElementById("franDatum")?.value || "";
  const tillDatum = document.getElementById("tillDatum")?.value || "";

  let datumLista = [];
  let serier = [];
  let sammanfattning = "";

  if (aktivPulsKurva === "kvantum_dag") {
    const kvLista = (db.kvantum || []).filter(k =>
      k.datum &&
      (!franDatum || k.datum >= franDatum) &&
      (!tillDatum || k.datum <= tillDatum)
    );
    datumLista = [...new Set(kvLista.map(k => k.datum))].sort();
    if (datumLista.length === 0) {
      if (legendEl) legendEl.innerHTML = "";
      container.innerHTML = "<p style='color:#94a3b8;'>Ingen Kvantumdata i valt datumintervall.</p>";
      return;
    }

    const perDag = {};
    datumLista.forEach(d => { perDag[d] = 0; });
    kvLista.forEach(k => {
      perDag[k.datum] += Math.max(0, Number(k.deltaStrider) || 0);
    });

    const varden = datumLista.map(d => perDag[d]);
    const med = beraknaMedianTal(varden);
    const snitt = Math.round(varden.reduce((a, b) => a + b, 0) / varden.length);
    serier = [{ id: "kvantumDag", namn: "🌀 Kvantum-strider / dag (Δ QI / 10)", farg: "#a855f7", varden }];
    sammanfattning = `Dagssnitt: <b>${snitt.toLocaleString("sv-SE")}</b> • Median: <b>${med.toLocaleString("sv-SE")}</b> Kvantum-strider/dag`;
  } else {
    if (!db.logg || db.logg.length === 0) return;

    const filtreradLogg = db.logg.filter(r =>
      (valdSasong === "ALLA" || r.sasongId === valdSasong) &&
      (!franDatum || r.datum >= franDatum) &&
      (!tillDatum || r.datum <= tillDatum)
    );

    datumLista = [...new Set(filtreradLogg.map(l => l.datum))].sort();

    if (datumLista.length === 0) {
      if (legendEl) legendEl.innerHTML = "";
      container.innerHTML = "<p style='color:#94a3b8;'>Ingen stridsdata i valt intervall.</p>";
      return;
    }

    const dagStat = {};
    datumLista.forEach(d => {
      dagStat[d] = { strider: 0, spelare: new Set(), lista: [] };
    });

    filtreradLogg.forEach(r => {
      if (dagStat[r.datum] && r.strider > 0) {
        dagStat[r.datum].strider += r.strider;
        dagStat[r.datum].spelare.add(r.spelareId);
        dagStat[r.datum].lista.push(r.strider);
      }
    });

    if (aktivPulsKurva === "serverTotal" || aktivPulsKurva === "total_strider") {
      const varden = datumLista.map(d => dagStat[d].strider);
      const med = beraknaMedianTal(varden);
      const snitt = Math.round(varden.reduce((a, b) => a + b, 0) / varden.length);
      serier = [{ id: "serverTotal", namn: "⚔️ Totalstrider / dag", farg: "#ef4444", varden }];
      sammanfattning = `Dagssnitt: <b>${snitt.toLocaleString("sv-SE")}</b> • Median: <b>${med.toLocaleString("sv-SE")}</b> strider/dag`;
    } else if (aktivPulsKurva === "serverSpelare" || aktivPulsKurva === "aktiva_spelare") {
      const varden = datumLista.map(d => dagStat[d].spelare.size);
      const med = beraknaMedianTal(varden);
      const snitt = Math.round(varden.reduce((a, b) => a + b, 0) / varden.length);
      serier = [{ id: "serverSpelare", namn: "👥 Aktiva krigare / dag", farg: "#38bdf8", varden }];
      sammanfattning = `Dagssnitt: <b>${snitt.toLocaleString("sv-SE")}</b> • Median: <b>${med.toLocaleString("sv-SE")}</b> krigare/dag`;
    } else if (aktivPulsKurva === "serverSnitt" || aktivPulsKurva === "snitt_krigare") {
      const snittVarden = datumLista.map(d => {
        const ant = dagStat[d].spelare.size;
        return ant > 0 ? Math.round(dagStat[d].strider / ant) : 0;
      });
      const medianVarden = datumLista.map(d => beraknaMedianTal(dagStat[d].lista));
      const periodSnitt = beraknaMedianTal(snittVarden);
      const periodMedian = beraknaMedianTal(medianVarden);

      serier = [
        { id: "pulsSnitt", namn: "📊 Medelvärde (Snitt / krigare)", farg: "#f59e0b", varden: snittVarden },
        { id: "pulsMedian", namn: "🎯 Median (Typisk krigare)", farg: "#10b981", varden: medianVarden }
      ];
      sammanfattning = `Typiskt dagssnitt: <b>${periodSnitt}</b> strider • Typisk median: <b>${periodMedian}</b> strider`;
    }
  }

  if (legendEl) {
    legendEl.innerHTML = `
      <div style="font-size:0.82rem; color:#cbd5e1; background:rgba(15,23,42,0.6); padding:6px 10px; border-radius:6px; border:1px solid #1e293b; margin-bottom:10px; display:inline-block;">
        ${sammanfattning}
      </div>`;
  }


  ritaSvgDiagram(container, datumLista, serier, doldPulsSerie, "vaxlaPulsSerie");
}

function ritaSvgDiagram(container, datumLista, serier, doldSet, toggleFnNamn) {
  let html = `<div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;">`;
  serier.forEach(s => {
    const arDold = doldSet.has(s.id);
    html += `
      <button type="button" onclick="${toggleFnNamn}('${s.id}')"
        style="display:inline-flex; align-items:center; gap:6px; padding:4px 10px; border-radius:999px; cursor:pointer; font-size:0.8rem;
               border:1px solid ${arDold ? "#334155" : s.farg};
               background:${arDold ? "transparent" : "rgba(255,255,255,0.06)"};
               color:${arDold ? "#64748b" : "#f8fafc"};">
        <span style="width:9px; height:9px; border-radius:50%; background:${arDold ? "#475569" : s.farg};"></span>
        ${s.namn}
      </button>`;
  });
  html += `</div>`;

  const synligaSerier = serier.filter(s => !doldSet.has(s.id));
  const allaVarden = synligaSerier.flatMap(s => s.varden);
  const maxVal = Math.max(10, ...allaVarden);

  const W = 860, H = 320;
  const padL = 62, padR = 24, padT = 20, padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const getX = i => datumLista.length <= 1 ? padL + plotW / 2 : padL + (i / (datumLista.length - 1)) * plotW;
  const getY = v => padT + plotH - (v / maxVal) * plotH;

  let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; max-height:360px; overflow:visible;">`;

  // Stödlinjer & Y-axel
  for (let i = 0; i <= 4; i++) {
    const v = Math.round((maxVal / 4) * i);
    const y = getY(v);
    svg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#1e293b" stroke-width="1"/>`;
    svg += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#64748b" font-size="11">${v.toLocaleString("sv-SE")}</text>`;
  }

  // X-axel (glesas ut automatiskt när fler än 10 dagar loggats så datumen aldrig krockar)
  const steg = datumLista.length > 10 ? Math.ceil(datumLista.length / 10) : 1;
  datumLista.forEach((d, i) => {
    if (i % steg === 0 || i === datumLista.length - 1) {
      const x = getX(i);
      const kortDatum = d.slice(5);
      svg += `<text x="${x}" y="${H - 12}" text-anchor="middle" fill="#94a3b8" font-size="11">${kortDatum}</text>`;
    }
  });

  // Linjer & datapunkter med hover-tooltip
  synligaSerier.forEach(s => {
    const punkter = s.varden.map((v, i) => `${getX(i)},${getY(v)}`).join(" ");
    if (s.varden.length > 1) {
      svg += `<polyline fill="none" stroke="${s.farg}" stroke-width="2.5" stroke-linejoin="round" points="${punkter}"/>`;
    }
    s.varden.forEach((v, i) => {
      const cx = getX(i);
      const cy = getY(v);
      svg += `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${s.farg}" stroke="#0f172a" stroke-width="1.5">
        <title>${s.namn} (${datumLista[i]}): ${v.toLocaleString("sv-SE")}</title>
      </circle>`;
    });
  });

  svg += `</svg>`;
  container.innerHTML = html + `<div style="overflow-x:auto;">${svg}</div>`;
}

function vaxlaSerie(id) {
  if (doldSerie.has(id)) doldSerie.delete(id);
  else doldSerie.add(id);
  ritaKurvor();
}

function vaxlaPulsSerie(id) {
  if (doldPulsSerie.has(id)) doldPulsSerie.delete(id);
  else doldPulsSerie.add(id);
  ritaServerpuls();
}
