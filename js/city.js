let stadRader = [];
let stadByggnadLista = [];

async function hamtaByggnaderForStad() {
  if (stadByggnadLista.length > 0) return stadByggnadLista;
  const rader = await supabaseGet("byggnader?select=id,namn,era&order=namn.asc");
  stadByggnadLista = Array.isArray(rader) ? rader : [];
  return stadByggnadLista;
}

async function laddaMinStad() {
  const listaEl = document.getElementById("stadLista");
  const valEl = document.getElementById("stadByggnadVal");
  if (!listaEl || !valEl) return;

  if (!aktivAnvandare) {
    listaEl.innerHTML = "<p style='color:#94a3b8; margin:0;'>Logga in för att spara din stad.</p>";
    return;
  }

  listaEl.textContent = "Laddar...";
  try {
    const [byggnader, stad] = await Promise.all([
      hamtaByggnaderForStad(),
      supabaseGet(`vy_user_stad_analys?user_id=eq.${aktivAnvandare.id}&select=*&order=eff_per_ruta.asc.nullslast,namn.asc`)
    ]);

    valEl.innerHTML = byggnader.map(b => {
      const eraTag = b.era ? ` (${b.era})` : "";
      return `<option value="${b.id}">${escapeHtml(b.namn + eraTag)}</option>`;
    }).join("");

    stadRader = Array.isArray(stad) ? stad : [];
    ritaMinStad();
  } catch (fel) {
    listaEl.textContent = `Fel: ${fel.message}`;
  }
}

function ritaMinStad() {
  const listaEl = document.getElementById("stadLista");
  if (!listaEl) return;

  if (stadRader.length === 0) {
    listaEl.innerHTML = "<p style='color:#94a3b8; margin:0;'>Inga byggnader tillagda ännu.</p>";
    return;
  }

  const totYta = stadRader.reduce((s, r) => s + (Number(r.total_yta) || 0), 0);
  const totFp = stadRader.reduce((s, r) => s + (Number(r.total_fp) || 0), 0);
  const viktadEff = stadRader.reduce((s, r) => s + (Number(r.eff_per_ruta) || 0) * (Number(r.total_yta) || 0), 0);
  const snittEff = totYta > 0 ? (viktadEff / totYta) : 0;
  const totIsf = stadRader.reduce((s, r) => s + (Number(r.isf_bidrag) || 0), 0);
  const totKv = stadRader.reduce((s, r) => s + (Number(r.kvantum_bidrag) || 0), 0);

  const svagaste = stadRader.slice(0, 3)
    .map(r => `${escapeHtml(r.namn)} (${Number(r.eff_per_ruta || 0).toFixed(1)}/r)`)
    .join(", ");

  const summering = `
    <div style="font-size:0.82rem; color:#cbd5e1; background:rgba(15,23,42,0.6); padding:8px 10px; border-radius:6px; border:1px solid #1e293b; margin-bottom:8px;">
      Yta: <b>${totYta.toFixed(1)}</b> • Snitt Eff/r: <b>${snittEff.toFixed(1)}</b> • FP: <b>${Math.round(totFp)}</b><br>
      ISF-summa: <b>${Math.round(totIsf)}</b> • Kvantum-summa: <b>${Math.round(totKv)}</b><br>
      Byt ut först (lägst Eff/r): ${svagaste}
    </div>`;

  const raderHtml = stadRader.map(r => {
    const eraTag = r.era ? ` (${r.era})` : "";
    const eff = Number(r.eff_per_ruta || 0).toFixed(1);
    const yta = Number(r.total_yta || 0).toFixed(1);
    return `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:6px 0; border-bottom:1px solid #1e293b;">
        <span><b>${r.antal}×</b> ${escapeHtml(r.namn + eraTag)} <span style="color:#94a3b8; font-size:0.82rem;">• ${eff}/r • ${yta} rutor</span></span>
        <button type="button" class="btn-mini" onclick="taBortStadByggnad(${r.id})">✖</button>
      </div>`;
  }).join("");

  listaEl.innerHTML = summering + raderHtml;
}

async function laggTillStadByggnad() {
  if (!aktivAnvandare) return;
  const byggnadId = Number(document.getElementById("stadByggnadVal")?.value);
  const antal = Math.max(1, parseInt(document.getElementById("stadAntalInput")?.value, 10) || 1);
  if (!byggnadId) return;

  await supabaseUpsert("user_stad", "user_id,byggnad_id", [{
    user_id: aktivAnvandare.id,
    byggnad_id: byggnadId,
    antal
  }]);
  await laddaMinStad();
}

async function taBortStadByggnad(radId) {
  if (!aktivAnvandare || !radId) return;
  await supabaseDelete(`user_stad?id=eq.${radId}&user_id=eq.${aktivAnvandare.id}`);
  await laddaMinStad();
}
