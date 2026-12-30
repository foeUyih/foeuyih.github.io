/**
 * ============================================================================
 * MODUL: js/city/city-import.js
 * ANSVAR: Import och tolkning av stadsfiler från FoE Helper (.json), inklusive
 *         personliga MB-nivåer, förifyllning för admin och 💡 Önska-flöde.
 * BEROENDEN: stadByggnadLista, aktivAnvandare, aktivProfil, supabaseUpsert/Delete
 * PUBLIKA FUNKTIONER: hanteraFoeHelperJson(), extraheraMbPersonligData(),
 *                     extraheraKatalogDefaultsFranDef(), ritaJsonSaknadLista(),
 *                     oppnaJsonSaknadForm(), onskaJsonSaknadByggnad()
 * ============================================================================
 */
let stadJsonSaknade = [];
let aktivJsonSaknadIdx = null;

function extraheraMbPersonligData(ent) {
  if (!ent || ent.type !== "greatbuilding") return { egen_niva: null, egen_bonus: null };
  const niva = Number(ent.level) || null;
  const bonus = {};

  for (const b of (ent.bonuses || [])) {
    if (b.isBonusMultiplier) continue;
    const val = Number(b.value) || 0;    const target = b.targetedFeature || "all";
    if (target !== "all") continue;

    if (b.type === "military_boost") {
      bonus.rod_att_stad = (bonus.rod_att_stad || 0) + val;
      bonus.rod_forsv_stad = (bonus.rod_forsv_stad || 0) + val;
    } else if (b.type === "fierce_resistance") {
      bonus.bla_att_stad = (bonus.bla_att_stad || 0) + val;
      bonus.bla_forsv_stad = (bonus.bla_forsv_stad || 0) + val;
    } else if (b.type === "advanced_tactics") {
      bonus.rod_att_stad = (bonus.rod_att_stad || 0) + val;
      bonus.rod_forsv_stad = (bonus.rod_forsv_stad || 0) + val;
      bonus.bla_att_stad = (bonus.bla_att_stad || 0) + val;
      bonus.bla_forsv_stad = (bonus.bla_forsv_stad || 0) + val;
    } else if (b.type === "clan_goods" || b.type === "clan_goods_extended") {
      bonus.skattis = (bonus.skattis || 0) + val * 5;
    }
  }

  const prods = ent.state?.current_product?.products || [];
  let fpSum = 0;
  for (const p of prods) {
    if (p.name === "strategy_points" && p.product?.resources?.strategy_points) {
      fpSum += Number(p.product.resources.strategy_points) || 0;
    }
  }
  if (fpSum > 0) bonus.fp = fpSum;

  return { egen_niva: niva, egen_bonus: Object.keys(bonus).length > 0 ? bonus : null };
}

function extraheraKatalogDefaultsFranDef(def) {
  const res = {
    storlek: 16, vag: 1, fp: 0, skattis: 0, qi_atgarder: 0,
    rod_att_stad: 0, rod_att_isf: 0, rod_att_ie: 0,
    rod_forsv_stad: 0, rod_forsv_isf: 0, rod_forsv_ie: 0,
    bla_att_stad: 0, bla_att_isf: 0, bla_att_ie: 0,
    bla_forsv_stad: 0, bla_forsv_isf: 0, bla_forsv_ie: 0,
    kvantum_rod_att: 0, kvantum_rod_forsv: 0, kvantum_bla_att: 0, kvantum_bla_forsv: 0
  };
  if (!def || typeof def !== "object") return res;

  const comp = def.components || {};
  const allAge = comp.AllAge || {};
  const sz = allAge.placement?.size;
  if (sz) res.storlek = (Number(sz.x) || 0) * (Number(sz.y) || 0) || 16;
  res.vag = Number(allAge.placement?.streetConnectionRequirement?.requiredLevel) > 0 ? 1 : 0;

  const eraComp = comp.StellarAgeDiscovery || comp.SpaceAgeSpaceHub || comp.SpaceAgeTitan || allAge;
  const allaBoosts = [
    ...(eraComp.boosts?.boosts || []),
    ...(eraComp !== allAge ? (allAge.boosts?.boosts || []) : [])
  ];

  for (const b of allaBoosts) {
    if (b.isBonusMultiplier) continue;
    const val = Number(b.value) || 0;
    const target = b.targetedFeature || "all";
    const t = b.type || "";

    if (t === "guild_raids_action_points_collection" || t.includes("action_points") || t.includes("quantum_action")) {
      res.qi_atgarder += val;
      continue;
    }

    const arAll = t === "att_def_boost_attacker_defender" || t === "advanced_tactics";
    const arRodBoth = t === "att_def_boost_attacker" || t === "military_boost";
    const arBlaBoth = t === "att_def_boost_defender" || t === "fierce_resistance";
    const arRodAtt = t === "att_boost_attacker" || t === "attack_boost";
    const arRodFor = t === "def_boost_attacker" || t === "attacker_defense_boost";
    const arBlaAtt = t === "att_boost_defender" || t === "defender_attack_boost";
    const arBlaFor = t === "def_boost_defender" || t === "defense_boost";

    if (target === "guild_raids" || target === "quantum_invasion" || t.includes("quantum")) {
      if (arAll) {
        res.kvantum_rod_att += val; res.kvantum_rod_forsv += val;
        res.kvantum_bla_att += val; res.kvantum_bla_forsv += val;
      } else if (arRodBoth) {
        res.kvantum_rod_att += val; res.kvantum_rod_forsv += val;
      } else if (arBlaBoth) {
        res.kvantum_bla_att += val; res.kvantum_bla_forsv += val;
      } else if (arRodAtt) {
        res.kvantum_rod_att += val;
      } else if (arRodFor) {
        res.kvantum_rod_forsv += val;
      } else if (arBlaAtt) {
        res.kvantum_bla_att += val;
      } else if (arBlaFor) {
        res.kvantum_bla_forsv += val;
      }
      continue;
    }

    const sfx = target === "battleground" ? "isf" : target === "guild_expedition" ? "ie" : "stad";
    if (arAll) {
      res[`rod_att_${sfx}`] += val; res[`rod_forsv_${sfx}`] += val;
      res[`bla_att_${sfx}`] += val; res[`bla_forsv_${sfx}`] += val;
    } else if (arRodBoth) {
      res[`rod_att_${sfx}`] += val; res[`rod_forsv_${sfx}`] += val;
    } else if (arBlaBoth) {
      res[`bla_att_${sfx}`] += val; res[`bla_forsv_${sfx}`] += val;
    } else if (arRodAtt) {
      res[`rod_att_${sfx}`] += val;
    } else if (arRodFor) {
      res[`rod_forsv_${sfx}`] += val;
    } else if (arBlaAtt) {
      res[`bla_att_${sfx}`] += val;
    } else if (arBlaFor) {
      res[`bla_forsv_${sfx}`] += val;
    }
  }

  const opts = eraComp.production?.options || allAge.production?.options || [];
  if (opts.length > 0) {
    const valdOpt = opts.find(o => Number(o.time) === 86400) ||
      opts.slice().sort((a, b) => (Number(b.time) || 0) - (Number(a.time) || 0))[0];
    for (const p of (valdOpt?.products || [])) {
      const pRes = p.playerResources?.resources || {};
      if (pRes.strategy_points) res.fp += Number(pRes.strategy_points) || 0;
      const gRes = p.guildResources?.resources || {};
      for (const [gKey, gVal] of Object.entries(gRes)) {
        res.skattis += Number(gVal) || 0;
      }
    }
  }

  return res;
}
function ritaJsonSaknadLista(totEx = null, antalTyper = null) {
  const box = document.getElementById("stadJsonImportBox");
  const res = document.getElementById("stadJsonResultat");
  if (!box || !res) return;
  box.style.display = "block";
  box.scrollIntoView({ behavior: "smooth", block: "nearest" });

  const arAdmin = aktivProfil?.roll === "admin" || aktivProfil?.roll === "mod";
  const rubrikHtml = totEx !== null
    ? `<div style="color:#6ee7b7;font-weight:600;">✅ Importerade ${totEx} byggnader (${antalTyper} olika typer)!</div>`
    : `<div style="color:#6ee7b7;font-weight:600;">✅ Byggnad sparad till katalogen och inlagd i din stad!</div>`;

  const saknadeHtml = stadJsonSaknade.length > 0
    ? `<div style="margin-top:8px;padding-top:8px;border-top:1px solid #334155;">
         <div style="color:#fbbf24;font-weight:600;margin-bottom:4px;">⚠️ ${stadJsonSaknade.length} byggnadstyper saknas i katalogen:</div>
         <div style="max-height:180px;overflow-y:auto;">
           ${stadJsonSaknade.map((s, i) => `
             <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:3px 0;border-bottom:1px solid #1e293b;">
               <span>${s.antal}× <b>${escapeHtml(s.namn)}</b> <span style="color:#94a3b8;font-size:0.74rem;">(${s.storlek} rutor • ${s.vag ? "Väg" : "Väglös"})</span></span>
               ${arAdmin
                 ? `<button type="button" class="btn-mini" style="padding:1px 6px;" onclick="oppnaJsonSaknadForm(${i})">➕ Lägg till</button>`
                 : `<button type="button" class="btn-mini" style="padding:1px 6px;" onclick="onskaJsonSaknadByggnad(${i})">💡 Önska</button>`}
             </div>`).join("")}
         </div>
       </div>`
    : `<div style="margin-top:6px;color:#2dd4bf;">🎉 Samtliga byggnader i din JSON-fil finns nu i katalogen!</div>`;

  res.innerHTML = rubrikHtml + saknadeHtml;
}



function oppnaJsonSaknadForm(idx) {
  const item = stadJsonSaknade[idx];
  if (!item) return;
  aktivJsonSaknadIdx = idx;
  oppnaStadByggnadForm(null, false);
  const d = item.defaults || {};
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? 0; };
  set("sbNamn", item.namn);
  set("sbStorlek", d.storlek ?? item.storlek ?? 16);
  set("sbVag", d.vag ?? item.vag ?? 1);
  set("sbFp", d.fp);
  set("sbSkattis", d.skattis);
  set("sbQiAtgarder", d.qi_atgarder);
  set("sbRAttStad", d.rod_att_stad);   set("sbRAttIsf", d.rod_att_isf);   set("sbRAttIe", d.rod_att_ie);
  set("sbRForStad", d.rod_forsv_stad); set("sbRForIsf", d.rod_forsv_isf); set("sbRForIe", d.rod_forsv_ie);
  set("sbBAttStad", d.bla_att_stad);   set("sbBAttIsf", d.bla_att_isf);   set("sbBAttIe", d.bla_att_ie);
  set("sbBForStad", d.bla_forsv_stad); set("sbBForIsf", d.bla_forsv_isf); set("sbBForIe", d.bla_forsv_ie);
  set("sbKvRAtt", d.kvantum_rod_att);  set("sbKvRFor", d.kvantum_rod_forsv);
  set("sbKvBAtt", d.kvantum_bla_att);  set("sbKvBFor", d.kvantum_bla_forsv);

  const rub = document.getElementById("sbFormRubrik");
  if (rub) rub.textContent = `➕ Förifyllt från FoE Helper: "${item.namn}" (kontrollera & spara)`;
}

async function onskaJsonSaknadByggnad(idx) {
  const item = stadJsonSaknade[idx];
  if (!item || !aktivAnvandare) return;

  const payload = {
    namn: item.namn,
    era: "Rymdhubben",
    storlek: item.storlek || 16,
    vag: item.vag ?? 1,
    fp: 0, skattis: 0,
    rod_att_stad: 0, rod_att_isf: 0, rod_att_ie: 0,
    rod_forsv_stad: 0, rod_forsv_isf: 0, rod_forsv_ie: 0,
    bla_att_stad: 0, bla_att_isf: 0, bla_att_ie: 0,
    bla_forsv_stad: 0, bla_forsv_isf: 0, bla_forsv_ie: 0,
    kvantum_rod_att: 0, kvantum_rod_forsv: 0,
    kvantum_bla_att: 0, kvantum_bla_forsv: 0,
    verifierad: false,
    skapad_av: aktivAnvandare.id,
    ...(item.eid ? { foe_entity_id: item.eid } : {})
  };

  try {
    const sparad = await supabaseUpsert("byggnader", "namn,era", [payload]);
    const rad = Array.isArray(sparad) ? sparad[0] : sparad;
    if (rad?.id) {
      await supabaseUpsert("user_stad", "user_id,byggnad_id", [{
        user_id: aktivAnvandare.id,
        byggnad_id: rad.id,
        antal: item.antal || 1
      }]);
    }
    stadJsonSaknade.splice(idx, 1);
    visaStadKvitto(`💡 Önskemål skickat: ${item.antal}× ${item.namn} (tänds automatiskt när admin godkänt)`);
    await laddaMinStad(true);
    ritaJsonSaknadLista();
  } catch (fel) {
    alert("Kunde inte skicka önskemål: " + fel.message);
  }
}
async function hanteraFoeHelperJson(inputEl) {
  const fil = inputEl?.files?.[0];
  if (!fil || !aktivAnvandare) return;
  const resEl = document.getElementById("stadJsonResultat");
  if (resEl) resEl.innerHTML = "<p style='color:#2dd4bf;margin:6px 0;'>⏳ Läser och matchar din stad...</p>";

  try {
    const rawText = await fil.text();
    const json = JSON.parse(rawText);
    const mapData = json.CityMapData || json.cityMapData || {};
    const entities = Object.values(mapData);
    if (entities.length === 0) throw new Error("Hittade ingen CityMapData i filen.");

    const defKarta = new Map();
    const hamtaDefs = obj => {
      if (!obj || typeof obj !== "object") return;
      for (const [k, v] of Object.entries(obj)) {
        if (k === "CityMapData" || k === "cityMapData") continue;
        if (v && typeof v === "object" && typeof v.name === "string" && (v.id || v.asset_id)) {
          defKarta.set(v.id || k, v);
        }
      }
    };
    hamtaDefs(json);
    Object.values(json).forEach(val => { if (val && typeof val === "object" && !Array.isArray(val)) hamtaDefs(val); });

    const byEntityId = new Map();
    const byNamn = new Map();
    stadByggnadLista.forEach(b => {
      if (b.foe_entity_id) {
        const key = b.foe_entity_id.toLowerCase();
        if (!byEntityId.has(key)) byEntityId.set(key, []);
        byEntityId.get(key).push(b);
      }
      const nKey = (b.namn || "").trim().toLowerCase();
      if (!byNamn.has(nKey) || b.era === "Rymdhubben") byNamn.set(nKey, b);
    });

    const stadObjKarta = new Map();
    const saknadeMap = new Map();
        const ignoreraTyper = new Set([
      "street", "main_building", "off_grid", "friends_tavern", "port",
      "antiques_dealer", "pvp_arena", "cultural_outpost", "hub_main", "hub_part"
    ]);

    for (const ent of entities) {
      if (!ent || ignoreraTyper.has(ent.type)) continue;
      const eid = String(ent.cityentity_id || "").trim();
      if (!eid || eid.startsWith("S_") || eid.startsWith("O_") || eid.startsWith("U_") || eid.startsWith("Y_")) continue;

      const def = defKarta.get(eid);
      const svNamn = (def?.name || "").trim();

      const kandidater = byEntityId.get(eid.toLowerCase()) || [];
      let match = null;
      if (kandidater.length === 1) {
        match = kandidater[0];
      } else if (kandidater.length > 1) {
        const entLevel = Number(ent.level) || 0;
        match = [...kandidater].sort((a, b) => {
          const la = Number((a.namn.match(/nivå\s*(\d+)/i) || [])[1]) || 0;
          const lb = Number((b.namn.match(/nivå\s*(\d+)/i) || [])[1]) || 0;
          return Math.abs(la - entLevel) - Math.abs(lb - entLevel);
        })[0];
      }
      if (!match && svNamn) {
        match = byNamn.get(svNamn.toLowerCase()) ||
                byNamn.get(svNamn.replace(/\s*-\s*nivå\s*/i, " nivå ").toLowerCase());
      }

      if (match) {
        const bef = stadObjKarta.get(match.id);
        const arMb = arMaktigByggnad(match.era);
        if (arMb) {
          const mbData = extraheraMbPersonligData(ent);
          stadObjKarta.set(match.id, {
            user_id: aktivAnvandare.id, byggnad_id: match.id, antal: 1,
            egen_niva: mbData.egen_niva, egen_bonus: mbData.egen_bonus
          });
        } else {
          stadObjKarta.set(match.id, {
            user_id: aktivAnvandare.id, byggnad_id: match.id, antal: (bef?.antal || 0) + 1,
            egen_niva: null, egen_bonus: null
          });
        }
      } else {
        const visNamn = svNamn || eid;
        const defs = extraheraKatalogDefaultsFranDef(def);
        const bef = saknadeMap.get(visNamn) || { eid, namn: visNamn, antal: 0, storlek: defs.storlek, vag: defs.vag, defaults: defs };
        bef.antal += 1;
        saknadeMap.set(visNamn, bef);
      }
    }

    if (stadObjKarta.size === 0) throw new Error("Kunde inte matcha någon byggnad mot katalogen.");

    if (typeof beraknaStadDiff === "function" && typeof visaStadDiffForhandsgranskning === "function") { const befRader = await supabaseGet(`user_stad?user_id=eq.${aktivAnvandare.id}&select=byggnad_id,antal,egen_niva,egen_bonus`).catch(() => []); if (Array.isArray(befRader) && befRader.length > 0) { const nyaR = [...stadObjKarta.values()]; const saknS = [...saknadeMap.values()].sort((a, b) => b.antal - a.antal); visaStadDiffForhandsgranskning(beraknaStadDiff(befRader, nyaR), nyaR, saknS, befRader); return; } } await supabaseDelete(`user_stad?user_id=eq.${aktivAnvandare.id}`);
    const nyaRader = [...stadObjKarta.values()];
    await supabaseUpsert("user_stad", "user_id,byggnad_id", nyaRader);

    stadJsonSaknade = [...saknadeMap.values()].sort((a, b) => b.antal - a.antal);
    const totEx = nyaRader.reduce((s, r) => s + r.antal, 0);

    await laddaMinStad();
    ritaJsonSaknadLista(totEx, nyaRader.length);
    visaStadKvitto(`✅ FoE Helper-import klar: ${totEx} byggnader inlagda!`);
  } catch (fel) {
    if (resEl) resEl.innerHTML = `<p style="color:#ef4444;margin:6px 0;">❌ ${escapeHtml(fel.message)}</p>`;
  } finally {
    inputEl.value = "";
  }
}




