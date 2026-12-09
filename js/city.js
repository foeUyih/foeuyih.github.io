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
      supabaseGet(`user_stad?user_id=eq.${aktivAnvandare.id}&select=id,byggnad_id,antal,egen_anteckning&order=id.asc`)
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

  const namnKarta = new Map(stadByggnadLista.map(b => [b.id, b.era ? `${b.namn} (${b.era})` : b.namn]));
  listaEl.innerHTML = stadRader.map(r => {
    const namn = namnKarta.get(r.byggnad_id) || `#${r.byggnad_id}`;
    return `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:6px 0; border-bottom:1px solid #1e293b;">
        <span><b>${r.antal}×</b> ${escapeHtml(namn)}</span>
        <button type="button" class="btn-mini" onclick="taBortStadByggnad(${r.id})">✖</button>
      </div>`;
  }).join("");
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
