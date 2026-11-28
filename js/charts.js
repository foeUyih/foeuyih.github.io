let aktivKurvTyp = "impDag";
let minGraf = null;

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
  const canvas = document.getElementById("statChart");
  if (!canvas || allaRader.length === 0) return;

  const franDag = parseInt(document.getElementById("franDag").value, 10) || 1;
  const tillDag = parseInt(document.getElementById("tillDag").value, 10) || 1;
  const valdaImp = Array.from(document.querySelectorAll(".val-imp:checked")).map(cb => cb.value);

  const dagarLista = [];
  for (let d = franDag; d <= tillDag; d++) {
    dagarLista.push(d);
  }
  const etiketter = dagarLista.map(d => `Dag ${d}`);
  const periodData = allaRader.filter(r => r.dag >= franDag && r.dag <= tillDag);

  let datasets = [];

  if (aktivKurvTyp === "impDag" || aktivKurvTyp === "impAck") {
    const impSumma = {};
    periodData.forEach(r => { impSumma[r.imperium] = (impSumma[r.imperium] || 0) + r.strider; });
    const sorteradeImp = Object.keys(impSumma).sort((a, b) => impSumma[b] - impSumma[a]);
    const malImp = valdaImp.length > 0 ? valdaImp : sorteradeImp.slice(0, 5);

    datasets = malImp.map((imp, idx) => {
      let ackumulerat = 0;
      const varden = dagarLista.map(dag => {
        const dagSum = periodData
          .filter(r => r.dag === dag && r.imperium === imp)
          .reduce((sum, r) => sum + r.strider, 0);
        ackumulerat += dagSum;
        return aktivKurvTyp === "impAck" ? ackumulerat : dagSum;
      });

      const farg = FARG_PALETT.at(idx % FARG_PALETT.length);
      return {
        label: imp,
        data: varden,
        borderColor: farg,
        backgroundColor: farg + "22",
        borderWidth: 3,
        tension: 0.25,
        pointRadius: 4
      };
    });
  } else if (aktivKurvTyp === "spelareDag") {
    const filtrerad = valdaImp.length > 0
      ? periodData.filter(r => valdaImp.includes(r.imperium))
      : periodData;

    const spSumma = {};
    filtrerad.forEach(r => { spSumma[r.spelare] = (spSumma[r.spelare] || 0) + r.strider; });
    const toppSpelare = Object.keys(spSumma).sort((a, b) => spSumma[b] - spSumma[a]).slice(0, 5);

    datasets = toppSpelare.map((sp, idx) => {
      const varden = dagarLista.map(dag => {
        return filtrerad
          .filter(r => r.dag === dag && r.spelare === sp)
          .reduce((sum, r) => sum + r.strider, 0);
      });

      const farg = FARG_PALETT.at(idx % FARG_PALETT.length);
      return {
        label: sp,
        data: varden,
        borderColor: farg,
        backgroundColor: farg + "22",
        borderWidth: 3,
        tension: 0.25,
        pointRadius: 4
      };
    });
  }

  if (minGraf) {
    minGraf.destroy();
  }

  minGraf = new Chart(canvas, {
    type: "line",
    data: { labels: etiketter, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { labels: { color: "#f8fafc", font: { size: 13 } } }
      },
      scales: {
        x: { ticks: { color: "#94a3b8" }, grid: { color: "#1e293b" } },
        y: { ticks: { color: "#94a3b8" }, grid: { color: "#334155" }, beginAtZero: true }
      }
    }
  });
}
