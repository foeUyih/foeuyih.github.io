/**
 * MODUL: js/admin/admin-katalog.js
 * ANSVAR: Granskning, redigering, era-skalning (100% Rymdhubben) och ID-koppling av byggnader.
 * SUPABASE / DATA: Läser och uppdaterar tabellen byggnader (verifierad, foe_entity_id m.fl.).
 * BEROENDEN: hamtaSparadSession() och supabaseFetch() från admin-core.js.
 * ANVÄNDS AV: admin.html (fliken Byggnader).
 */

async function kopplaAdminEntityId(forslagId) {
  const forslag = adminByggnader.find(x => x.id === forslagId);
  if (!forslag || !forslag.foe_entity_id) return;
  const sokNamn = prompt(`Koppla ID "${forslag.foe_entity_id}" till befintlig godkänd byggnad.\nSkriv exakt namn på målbyggnaden i katalogen:`, forslag.namn);
  if (!sokNamn) return;
  const mal = adminByggnader.find(x => x.id !== forslagId && x.verifierad !== false && (x.namn || "").trim().toLowerCase() === sokNamn.trim().toLowerCase());
  if (!mal) return alert(`Hittade ingen godkänd byggnad med namnet "${sokNamn.trim()}".`);
  if (!confirm(`Koppla foe_entity_id "${forslag.foe_entity_id}" till "${mal.namn}" (${mal.era}) och radera dubblettförslaget "${forslag.namn}"?`)) return;

  const session = hamtaSparadSession();
  try {
    await supabaseFetch(`/rest/v1/byggnader?id=eq.${mal.id}`, {
      method: "PATCH",
      body: JSON.stringify({ foe_entity_id: forslag.foe_entity_id })
    }, session?.access_token);
    await supabaseFetch(`/rest/v1/byggnader?id=eq.${forslagId}`, {
      method: "DELETE"
    }, session?.access_token);
    await laddaAdminByggnader();
  } catch (err) {
    alert("Kunde inte koppla ID: " + err.message);
  }
}
const ADMIN_ERA_FAKTORER = {
  "Stjärnupptäckt": 1.12, "Rymdhubben": 1.00, "Titan": 0.88, "Jupiters måne": 0.78,
  "Venus": 0.69, "Asteroidbältet": 0.61, "Mars": 0.54, "Virtuell framtid": 0.48,
  "Oceanisk framtid": 0.43, "Arktisk framtid": 0.39, "Framtiden": 0.35, "Morgondagen": 0.32,
  "Nutid": 0.29, "Postmodern tid": 0.27, "Modern tid": 0.25, "Progressiva eran": 0.23,
  "Industriåldern": 0.21, "Kolonialåldern": 0.19, "Senmedeltiden": 0.18,
  "Högmedeltiden": 0.17, "Tidig medeltid": 0.16, "Järnåldern": 0.15
};

function skalaAdminByggnadTillRymdhubben() {
  const eraEl = document.getElementById("bygEra");
  if (!eraEl) return;
  const era = eraEl.value;
  const faktor = ADMIN_ERA_FAKTORER[era];
  if (!faktor || faktor === 1) return alert("Byggnaden står redan i Rymdhubben (100%) eller saknar era-faktor.");
  const falt = [
    "rAttStad", "rAttIsf", "rAttIe", "rForStad", "rForIsf", "rForIe",
    "bAttStad", "bAttIsf", "bAttIe", "bForStad", "bForIsf", "bForIe",
    "kvRodAtt", "kvRodFor", "kvBlaAtt", "kvBlaFor"
  ];
  falt.forEach(id => {
    const el = document.getElementById(id);
    if (el && Number(el.value) > 0) {
      el.value = Math.round(Number(el.value) / faktor);
    }
  });
  eraEl.value = "Rymdhubben";
  raknaByggnadPreview();
}

function hittaLiknandeByggnad(b) {
  if (b.verifierad !== false) return "";
  const bas = String(b.namn || "").replace(/\s*[–-]\s*(nivå\s*\d+|silver|guld|upphöjd).*$/i, "").trim().toLowerCase();
  if (bas.length < 4) return "";
  const traff = adminByggnader.find(x => x.id !== b.id && x.verifierad !== false && String(x.namn || "").toLowerCase().includes(bas));
  return traff ? ` <span style="font-size:0.74rem; color:#fbbf24;">(Liknar: ${traff.namn})</span>` : "";
}
/**
 * ============================================================================
 * MODUL: js/admin/admin-katalog.js
 * ANSVAR: Hantering, granskning (godkänn ⚠️), redigering, sökning och
 *         bulk-import av byggnadskatalogen i admin.html.
 * BEROENDEN: supabaseFetch(), hamtaSparadSession() (admin-core.js)
 * PUBLIKA FUNKTIONER: laddaAdminByggnader(), ritaAdminByggnadLista(),
 *                     godkannAdminByggnad(), redigeraAdminByggnad(),
 *                     taBortAdminByggnad(), sparaByggnad(),
 *                     importeraByggnaderBulk(), raknaByggnadPreview()
 * ============================================================================
 */
let adminByggnader = [];
let redigerarByggnadId = null;

function raknaByggnadPreview() {
  const n = id => Number(document.getElementById(id)?.value) || 0;
  const yta = n("bygStorlek") + n("bygVag");
  if (yta <= 0) return;

  const totAlla =
    n("rAttStad") + (n("rAttStad") + n("rAttIsf")) + (n("rAttStad") + n("rAttIe")) +
    n("rForStad") + (n("rForStad") + n("rForIsf")) + (n("rForStad") + n("rForIe")) +
    n("bAttStad") + (n("bAttStad") + n("bAttIsf")) + (n("bAttStad") + n("bAttIe")) +
    n("bForStad") + (n("bForStad") + n("bForIsf")) + (n("bForStad") + n("bForIe"));

  const totIsf =
    (n("rAttStad") + n("rAttIsf")) + (n("rForStad") + n("rForIsf")) +
    (n("bAttStad") + n("bAttIsf")) + (n("bForStad") + n("bForIsf"));

  const totKv = (n("kvRodAtt") + n("kvRodFor") + n("kvBlaAtt") + n("kvBlaFor")) * 1.5;

  const prevEl = document.getElementById("bygPreview");
  if (prevEl) {
    prevEl.textContent = `Eff/ruta: ${((totAlla + totKv) / yta).toFixed(1).replace(".", ",")} • ISF E/R: ${(totIsf / yta).toFixed(1).replace(".", ",")} • Kvantum E/R: ${(totKv / yta).toFixed(1).replace(".", ",")}`;
  }
}

async function laddaAdminByggnader() {
  const box = document.getElementById("byggnadListaAdmin");
  const dl = document.getElementById("bygNamnLista");
  if (!box) return;
  try {
    const data = await supabaseFetch("/rest/v1/byggnader?select=*&order=verifierad.asc,namn.asc");
    adminByggnader = Array.isArray(data) ? data : [];

    if (dl) {
      const unikaNamn = [...new Set(adminByggnader.map(b => b.namn))];
      dl.innerHTML = unikaNamn.map(n => `<option value="${n.replace(/"/g, "&quot;")}"></option>`).join("");
    }
    ritaAdminByggnadLista();
  } catch (err) {
    box.textContent = `Fel: ${err.message}`;
  }
}

function ritaAdminByggnadLista() {
  const box = document.getElementById("byggnadListaAdmin");
  if (!box) return;
  const q = (document.getElementById("adminBygSok")?.value || "").trim().toLowerCase();
  const visade = q
    ? adminByggnader.filter(b =>
        (b.namn || "").toLowerCase().includes(q) ||
        (b.era || "").toLowerCase().includes(q) ||
        (b.kommentar || "").toLowerCase().includes(q)
      )
    : adminByggnader;

  box.innerHTML = visade.map(b => {
    const varning = b.verifierad === false ? "⚠️ " : "";
    const infoIkon = b.kommentar ? ` <span title="${b.kommentar.replace(/"/g, "&quot;")}">ℹ️</span>` : "";
    const godkannBtn = b.verifierad === false
      ? `<button type="button" class="btn-mini" style="width:auto; border-color:#10b981; color:#6ee7b7;" onclick="godkannAdminByggnad(${b.id})">✅ Godkänn</button>`
      : "";
    return `
      <div class="imp-rad" style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:4px 0;">
        <span style="flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${varning}<b>${b.namn}</b> (${b.era})${infoIkon}${hittaLiknandeByggnad(b)}</span>
        <div style="display:flex; gap:6px; flex-shrink:0;">
          ${godkannBtn}${(b.verifierad === false && b.foe_entity_id) ? `🔗 Koppla ID</button>` : ""}
          <button type="button" class="btn-mini" style="width:auto;" onclick="redigeraAdminByggnad(${b.id})">✏️ Redigera</button>
          <button type="button" class="btn-mini" style="width:auto; border-color:#ef4444; color:#fca5a5;" onclick="taBortAdminByggnad(${b.id})">🗑️</button>
        </div>
      </div>`;
  }).join("") || "Inga byggnader matchar sökningen.";
}

async function godkannAdminByggnad(id) {
  const session = hamtaSparadSession();
  try {
    await supabaseFetch(`/rest/v1/byggnader?id=eq.${id}`, {
      method: "PATCH",
      body: JSON.stringify({ verifierad: true })
    }, session?.access_token);
    await laddaAdminByggnader();
  } catch (err) {
    alert("Kunde inte godkänna: " + err.message);
  }
}

function redigeraAdminByggnad(id) {
  const b = adminByggnader.find(x => x.id === id);
  if (!b) return;
  redigerarByggnadId = id;
  const set = (elId, val) => {
    const el = document.getElementById(elId);
    if (el) el.value = val ?? 0;
  };

  set("bygNamn", b.namn || "");
  set("bygEra", b.era || "Rymdhubben");
  set("bygStorlek", b.storlek);
  set("bygVag", b.vag);
  set("bygFp", b.fp);
  set("bygSkattis", b.skattis);
  set("bygQiAtg", b.qi_atgarder);
  set("bygKommentar", b.kommentar || "");
  set("rAttStad", b.rod_att_stad);   set("rAttIsf", b.rod_att_isf);   set("rAttIe", b.rod_att_ie);
  set("rForStad", b.rod_forsv_stad); set("rForIsf", b.rod_forsv_isf); set("rForIe", b.rod_forsv_ie);
  set("bAttStad", b.bla_att_stad);   set("bAttIsf", b.bla_att_isf);   set("bAttIe", b.bla_att_ie);
  set("bForStad", b.bla_forsv_stad); set("bForIsf", b.bla_forsv_isf); set("bForIe", b.bla_forsv_ie);
  set("kvRodAtt", b.kvantum_rod_att); set("kvRodFor", b.kvantum_rod_forsv);
  set("kvBlaAtt", b.kvantum_bla_att); set("kvBlaFor", b.kvantum_bla_forsv);

  raknaByggnadPreview();
  document.getElementById("bygNamn")?.focus();
}

async function taBortAdminByggnad(id) {
  const b = adminByggnader.find(x => x.id === id);
  if (!b || !confirm(`Ta bort "${b.namn}" (${b.era}) permanent?`)) return;
  const session = hamtaSparadSession();
  try {
    await supabaseFetch(`/rest/v1/byggnader?id=eq.${id}`, { method: "DELETE" }, session?.access_token);
    if (redigerarByggnadId === id) redigerarByggnadId = null;
    await laddaAdminByggnader();
  } catch (err) {
    alert("Kunde inte ta bort: " + err.message);
  }
}

async function sparaByggnad(e) {
  e.preventDefault();
  const session = hamtaSparadSession();
  const n = id => Number(document.getElementById(id)?.value) || 0;
  const kommentarVal = (document.getElementById("bygKommentar")?.value || "").trim();
  const rad = {
    namn: document.getElementById("bygNamn").value.trim(),
    era: document.getElementById("bygEra").value,
    storlek: n("bygStorlek"),
    vag: n("bygVag"),
    fp: n("bygFp"),
    skattis: n("bygSkattis"),
    qi_atgarder: n("bygQiAtg"),
    kommentar: kommentarVal || null,
    verifierad: true,
    rod_att_stad: n("rAttStad"), rod_att_isf: n("rAttIsf"), rod_att_ie: n("rAttIe"),
    rod_forsv_stad: n("rForStad"), rod_forsv_isf: n("rForIsf"), rod_forsv_ie: n("rForIe"),
    bla_att_stad: n("bAttStad"), bla_att_isf: n("bAttIsf"), bla_att_ie: n("bAttIe"),
    bla_forsv_stad: n("bForStad"), bla_forsv_isf: n("bForIsf"), bla_forsv_ie: n("bForIe"),
    kvantum_rod_att: n("kvRodAtt"), kvantum_rod_forsv: n("kvRodFor"),
    kvantum_bla_att: n("kvBlaAtt"), kvantum_bla_forsv: n("kvBlaFor")
  };
  try {
    if (redigerarByggnadId) {
      await supabaseFetch(`/rest/v1/byggnader?id=eq.${redigerarByggnadId}`, {
        method: "PATCH",
        body: JSON.stringify(rad)
      }, session?.access_token);
    } else {
      await supabaseFetch("/rest/v1/byggnader?on_conflict=namn,era", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(rad)
      }, session?.access_token);
    }
    redigerarByggnadId = null;
    e.target.reset();
    raknaByggnadPreview();
    await laddaAdminByggnader();
  } catch (err) {
    alert("Fel vid sparande: " + err.message);
  }
}

async function importeraByggnaderBulk() {
  const session = hamtaSparadSession();
  const statusEl = document.getElementById("bygImportStatus");
  const rawText = document.getElementById("bygCsvInput").value.trim();
  if (!rawText) return;

  const rader = [];
  let rad = [], cell = "", iCitat = false;
  for (let i = 0; i < rawText.length; i++) {
    const ch = rawText[i];
    if (ch === '"') {
      iCitat = !iCitat;
    } else if (ch === "\t" && !iCitat) {
      rad.push(cell.trim());
      cell = "";
    } else if ((ch === "\n" || ch === "\r") && !iCitat) {
      if (ch === "\r" && rawText[i + 1] === "\n") i++;
      rad.push(cell.trim());
      if (rad.some(x => x !== "")) rader.push(rad);
      rad = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell !== "" || rad.length > 0) {
    rad.push(cell.trim());
    if (rad.some(x => x !== "")) rader.push(rad);
  }

  const tal = v => Number(String(v || "0").replace("%", "").replace(/\s/g, "").replace(",", ".").trim()) || 0;
  const unika = new Map();

  rader.forEach(c => {
    const namn = String(c[0] || "").trim();
    if (!namn || namn.toLowerCase().startsWith("namn")) return;
    const era = String(c[2] || "Rymdhubben").trim() || "Rymdhubben";

    unika.set(`${namn.toLowerCase()}_${era.toLowerCase()}`, {
      namn,
      era,
      storlek: tal(c[3]) || 1,
      vag: c[4] !== undefined && String(c[4]).trim() !== "" ? (tal(c[4]) > 0 ? 1 : 0) : 1,
      allierad: String(c[5] || "").trim() || null,
      verifierad: true,
      rod_att_stad: tal(c[7]), rod_att_isf: tal(c[8]), rod_att_ie: tal(c[10]),
      rod_forsv_stad: tal(c[12]), rod_forsv_isf: tal(c[13]), rod_forsv_ie: tal(c[15]),
      bla_att_stad: tal(c[17]), bla_att_isf: tal(c[18]), bla_att_ie: tal(c[20]),
      bla_forsv_stad: tal(c[22]), bla_forsv_isf: tal(c[23]), bla_forsv_ie: tal(c[25]),
      fp: tal(c[27]),
      kvantum_rod_att: tal(c[28]),
      skattis: tal(c[29])
    });
  });

  const lista = [...unika.values()];
  statusEl.style.color = "#cbd5e1";
  statusEl.textContent = `⏳ Läste ${rader.length} rader → importerar ${lista.length} unika byggnader...`;
  try {
    await supabaseFetch("/rest/v1/byggnader?on_conflict=namn,era", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(lista)
    }, session?.access_token);
    statusEl.style.color = "#10b981";
    statusEl.textContent = `✅ Klart! ${lista.length} unika byggnader sparade!`;
    document.getElementById("bygCsvInput").value = "";
    laddaAdminByggnader();
  } catch (err) {
    statusEl.style.color = "#ef4444";
    statusEl.textContent = `❌ Fel: ${err.message}`;
  }
}



