let allaByggnader = [];
let byggnadSortering = "eff_per_ruta";
let valdaByggnadIds = [];

async function laddaByggnaderVy() {
  const container = document.getElementById("byggnaderListaPublik");
  if (!container) return;

  if (allaByggnader.length > 0) {
    ritaByggnadTabell();
    return;
  }

  container.innerHTML = "<p style='color:#94a3b8;'>⏳ Hämtar global byggnadsdatabas...</p>";
  try {
    const url = `${SUPABASE_URL}/rest/v1/vy_byggnader?select=*&order=eff_per_ruta.desc`;
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    allaByggnader = await res.json();
    ritaByggnadTabell();
  } catch (err) {
    container.innerHTML = `<p style='color:#ef4444;'>❌ Kunde inte ladda byggnader: ${err.message}</p>`;
  }
}

function sorteraByggnader(kolumn, btn) {
  byggnadSortering = kolumn;
  document.querySelectorAll(".byg-sort-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  ritaByggnadTabell();
}

function vaxlaByggnadDuell(id) {
  if (valdaByggnadIds.includes(id)) {
    valdaByggnadIds = valdaByggnadIds.filter(x => x !== id);
  } else {
    if (valdaByggnadIds.length >= 2) valdaByggnadIds.shift();
    valdaByggnadIds.push(id);
  }
  ritaByggnadTabell();
}

function ritaByggnadDuellBox() {
  if (valdaByggnadIds.length === 0) return "";
  if (valdaByggnadIds.length === 1) {
    const b1 = allaByggnader.find(b => b.id === valdaByggnadIds[0]);
    return `<div style="background:rgba(45,212,191,0.08); border:1px solid var(--accent-primary); border-radius:8px; padding:10px 14px; margin-bottom:12px; font-size:0.84rem; display:flex; justify-content:space-between; align-items:center;">
      <span>⚔️ <b>Byggnadsduell:</b> Vald: <b>${b1?.namn}</b> — kryssa i en byggnad till i tabellen för att jämföra!</span>
      <button type="button" class="btn-mini" onclick="valdaByggnadIds=[]; ritaByggnadTabell();">Rensa</button>
    </div>`;
  }

  const b1 = allaByggnader.find(b => b.id === valdaByggnadIds[0]);
  const b2 = allaByggnader.find(b => b.id === valdaByggnadIds[1]);
  if (!b1 || !b2) return "";

  const diffEff = (Number(b1.eff_per_ruta) - Number(b2.eff_per_ruta)).toFixed(1).replace(".", ",");
  const diffIsf = (Number(b1.er_isf_tot) - Number(b2.er_isf_tot)).toFixed(1).replace(".", ",");
  const diffFp = (Number(b1.fp) || 0) - (Number(b2.fp) || 0);
  const vinnare = Number(b1.eff_per_ruta) >= Number(b2.eff_per_ruta) ? b1.namn : b2.namn;

  return `
    <div style="background:rgba(56,189,248,0.08); border:1px solid var(--accent-secondary); border-radius:8px; padding:12px 16px; margin-bottom:14px; font-size:0.85rem;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <strong style="color:var(--accent-secondary);">⚔️ BYGGNADSDUELL: ${b1.namn} vs ${b2.namn}</strong>
        <button type="button" class="btn-mini" onclick="valdaByggnadIds=[]; ritaByggnadTabell();">✖ Stäng duell</button>
      </div>
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:8px; color:#cbd5e1;">
        <div>📐 Yta: <b>${b1.effektiv_yta}</b> vs <b>${b2.effektiv_yta}</b> rutor</div>
        <div>⚡ Eff/ruta: <b>${b1.eff_per_ruta}</b> vs <b>${b2.eff_per_ruta}</b> (${Number(b1.eff_per_ruta) >= Number(b2.eff_per_ruta) ? "+" : ""}${diffEff})</div>
        <div>🛡️ ISF E/R: <b>${b1.er_isf_tot}</b> vs <b>${b2.er_isf_tot}</b> (${Number(b1.er_isf_tot) >= Number(b2.er_isf_tot) ? "+" : ""}${diffIsf})</div>
        <div>📚 FP/dygn: <b>${b1.fp || 0}</b> vs <b>${b2.fp || 0}</b> (${diffFp >= 0 ? "+" : ""}${diffFp})</div>
      </div>
      <div style="margin-top:8px; color:#2dd4bf; font-weight:600;">🏆 Yteffektivast totalt: ${vinnare}</div>
    </div>`;
}

function ritaByggnadTabell() {
  const container = document.getElementById("byggnaderListaPublik");
  if (!container) return;

  const sok = (document.getElementById("bygSokInput")?.value || "").trim().toLowerCase();
  const filtrerade = allaByggnader
    .filter(b => !sok || b.namn.toLowerCase().includes(sok) || (b.era || "").toLowerCase().includes(sok))
    .sort((a, b) => (Number(b[byggnadSortering]) || 0) - (Number(a[byggnadSortering]) || 0));

  const duellHtml = ritaByggnadDuellBox();

  if (filtrerade.length === 0) {
    container.innerHTML = duellHtml + "<p style='color:#94a3b8;'>Inga byggnader matchar sökningen (lägg till byggnader via Adminpanelen).</p>";
    return;
  }

  const rader = filtrerade.map((b, idx) => {
    const isfRod = (Number(b.rod_att_stad) || 0) + (Number(b.rod_att_isf) || 0);
    const isfBla = (Number(b.bla_att_stad) || 0) + (Number(b.bla_att_isf) || 0);
    const arVald = valdaByggnadIds.includes(b.id);
    return `
      <tr style="border-bottom: 1px solid var(--border-subtle); background:${arVald ? "rgba(56,189,248,0.12)" : "transparent"};">
        <td style="padding: 8px 6px;"><input type="checkbox" ${arVald ? "checked" : ""} onchange="vaxlaByggnadDuell(${b.id})" title="Välj för Byggnadsduell"></td>
        <td style="padding: 8px 6px; color: #94a3b8;">${idx + 1}.</td>
        <td style="padding: 8px 6px;"><b>${b.namn}</b><br><span style="font-size:0.75rem; color:#94a3b8;">${b.era || "Rymdhubben"} • ${b.storlek} rutor ${b.vag ? "(Väg)" : "(Väglös)"}${b.skattis ? ` • 🏛️ ${b.skattis} varor` : ""}</span></td>
        <td style="padding: 8px 6px; text-align:right; color:#2dd4bf; font-weight:700;">${Number(b.eff_per_ruta).toFixed(1).replace(".", ",")}</td>
        <td style="padding: 8px 6px; text-align:right; color:#38bdf8; font-weight:600;">${Number(b.er_isf_tot).toFixed(1).replace(".", ",")}</td>
        <td style="padding: 8px 6px; text-align:right; font-size:0.8rem;">🔴 ${isfRod}% / 🔵 ${isfBla}%</td>
        <td style="padding: 8px 6px; text-align:right;">${b.fp || 0}</td>
      </tr>`;
  }).join("");

  container.innerHTML = `
    <p style="font-size:0.78rem; color:#94a3b8; margin:0 0 10px 0;">
      ℹ️ Värden avser högsta tidsålder för rättvis jämförelse. Kryssa i valfria <b>två byggnader</b> för att starta en <b>Byggnadsduell</b>.
    </p>
    ${duellHtml}
    <div style="overflow-x:auto;">
      <table style="width:100%; border-collapse:collapse; font-size:0.85rem; color:var(--text-main);">
        <thead>
          <tr style="border-bottom: 2px solid var(--border-subtle); color:#94a3b8; text-align:left;">
            <th style="padding:8px 6px; width:28px;">⚔️</th>
            <th style="padding:8px 6px;">#</th>
            <th style="padding:8px 6px;">Byggnad</th>
            <th style="padding:8px 6px; text-align:right;">Eff/ruta</th>
            <th style="padding:8px 6px; text-align:right;">ISF E/R</th>
            <th style="padding:8px 6px; text-align:right;">ISF Attack</th>
            <th style="padding:8px 6px; text-align:right;">FP</th>
          </tr>
        </thead>
        <tbody>${rader}</tbody>
      </table>
    </div>`;
}
