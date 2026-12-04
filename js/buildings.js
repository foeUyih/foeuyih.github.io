let allaByggnader = [];
let byggnadSortering = "eff_per_ruta";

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

function ritaByggnadTabell() {
  const container = document.getElementById("byggnaderListaPublik");
  if (!container) return;

  const sok = (document.getElementById("bygSokInput")?.value || "").trim().toLowerCase();
  const filtrerade = allaByggnader
    .filter(b => !sok || b.namn.toLowerCase().includes(sok) || (b.era || "").toLowerCase().includes(sok))
    .sort((a, b) => (Number(b[byggnadSortering]) || 0) - (Number(a[byggnadSortering]) || 0));

  if (filtrerade.length === 0) {
    container.innerHTML = "<p style='color:#94a3b8;'>Inga byggnader matchar sökningen (lägg till byggnader via Adminpanelen).</p>";
    return;
  }

  const rader = filtrerade.map((b, idx) => {
    const isfRod = (Number(b.rod_att_stad) || 0) + (Number(b.rod_att_isf) || 0);
    const isfBla = (Number(b.bla_att_stad) || 0) + (Number(b.bla_att_isf) || 0);
    return `
      <tr style="border-bottom: 1px solid var(--border-subtle);">
        <td style="padding: 8px 6px; color: #94a3b8;">${idx + 1}.</td>
        <td style="padding: 8px 6px;"><b>${b.namn}</b><br><span style="font-size:0.75rem; color:#94a3b8;">${b.era || "-"} • ${b.storlek} rutor ${b.vag ? "(Väg)" : "(Väglös)"}</span></td>
        <td style="padding: 8px 6px; text-align:right; color:#2dd4bf; font-weight:700;">${Number(b.eff_per_ruta).toFixed(1).replace(".", ",")}</td>
        <td style="padding: 8px 6px; text-align:right; color:#38bdf8; font-weight:600;">${Number(b.er_isf_tot).toFixed(1).replace(".", ",")}</td>
        <td style="padding: 8px 6px; text-align:right; font-size:0.8rem;">🔴 ${isfRod}% / 🔵 ${isfBla}%</td>
        <td style="padding: 8px 6px; text-align:right;">${b.fp || 0}</td>
      </tr>`;
  }).join("");

  container.innerHTML = `
    <div style="overflow-x:auto;">
      <table style="width:100%; border-collapse:collapse; font-size:0.85rem; color:var(--text-main);">
        <thead>
          <tr style="border-bottom: 2px solid var(--border-subtle); color:#94a3b8; text-align:left;">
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
