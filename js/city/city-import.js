/**
 * ============================================================================
 * MODUL: js/city/city-import.js
 * ANSVAR: Komplett import och tolkning av stadsfiler från FoE Helper (.json),
 *         inklusive personliga MB-nivåer, 22-erors utläsning av QI-åtgärder &
 *         bonusar, automatisk katalog-synk samt stadsinsikter (lediga rutor,
 *         vägkontakt, upphöjda byggnader och trupper per dygn).
 * BEROENDEN: stadByggnadLista, aktivAnvandare, aktivProfil, supabaseUpsert/Delete
 * PUBLIKA FUNKTIONER: hanteraFoeHelperJson(), extraheraMbPersonligData(),
 *                     extraheraKatalogDefaultsFranDef(),
 *                     ritaJsonSaknadLista(), oppnaJsonSaknadForm(), onskaJsonSaknadByggnad()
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
    const val = Number(b.value) || 0;
    const target = b.targetedFeature || "all";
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
    } else if (b.type === "clan_goods") {
      bonus.skattis = (bonus.skattis || 0) + val * 5;
    } else if (b.type === "clan_goods_extended") {
      bonus.skattis = (bonus.skattis || 0) + val * 15;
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

  const eraNycklar = Object.keys(comp).filter(k => k !== "AllAge" && comp[k] && typeof comp[k] === "object");
  const hogstaEraNyckel = eraNycklar.length > 0 ? eraNycklar[eraNycklar.length - 1] : "AllAge";
  const eraComp = comp[hogstaEraNyckel] || allAge;

  const allaBoosts = [
    ...(eraComp.boosts?.boosts || []),
    ...(eraComp !== allAge ? (allAge.boosts?.boosts || []) : [])
  ];

  for (const b of allaBoosts) {
    if (b.isBonusMultiplier) continue;
    const val = Number(b.value) || 0;
    const target = b.targetedFeature || "all";
    const t = b.type || "";

    if (t === "guild_raids_action_points_collection" || (t.includes("action_points") && !t.includes("capacity"))) {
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
      for (const [, gVal] of Object.entries(gRes)) {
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
  const rubrikHtml = totEx !== null
    ? `<div style="color:#6ee7b7;font-weight:600;">✅ Importerade ${totEx} byggnader (${antalTyper} olika typer)!</div>`
    : `<div style="color:#6ee7b7;font-weight:600;">✅ Byggnad sparad till katalogen och inlagd i din stad!</div>`;
  res.innerHTML = rubrikHtml + `<div style="margin-top:6px;color:#2dd4bf;">🎉 Samtliga byggnader i din JSON-fil är nu inlagda i katalogen!</div>`;
}

function oppnaJsonSaknadForm(idx) {
  const item = stadJsonSaknade[idx];
  if (!item) return;
  aktivJsonSaknadIdx = idx;
  oppnaStadByggnadForm(null, false);
}

async function onskaJsonSaknadByggnad(idx) {
  ritaJsonSaknadLista();
}
async function hanteraFoeHelperJson(inputEl) {
  const fil = inputEl?.files?.[0];
  if (!fil || !aktivAnvandare) return;
  const resEl = document.getElementById("stadJsonResultat");
  const boxEl = document.getElementById("stadJsonImportBox");
  if (boxEl) boxEl.style.display = "block";
  if (resEl) resEl.innerHTML = "<p style='color:#2dd4bf;margin:6px 0;'>⏳ Läser, synkar katalogen och matchar din stad...</p>";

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

    const insikter = sparaOchByggJsonInsikter(json, entities, defKarta);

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
    const nyaKatKarta = new Map();
    const katUppdateringar = new Map();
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
      const defs = extraheraKatalogDefaultsFranDef(def);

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
      const arMbEntity = eid.toUpperCase().startsWith("X_") || ent.type === "greatbuilding";
      if (!match && svNamn) {
        const rentSv = svNamn.replace(/\s*\(?nivå\s*\d+\)?/i, "").trim().toLowerCase();
        match = byNamn.get(svNamn.toLowerCase()) ||
                byNamn.get(svNamn.replace(/\s*-\s*nivå\s*/i, " nivå ").toLowerCase()) ||
                byNamn.get(`${rentSv} (nivå 100)`) ||
                byNamn.get(rentSv);
      }

      if (match) {
        const faltAttKolla = [
          "fp", "varor", "skattis", "qi_atgarder",
          "rod_att_stad", "rod_forsv_stad", "bla_att_stad", "bla_forsv_stad",
          "rod_att_isf", "rod_forsv_isf", "bla_att_isf", "bla_forsv_isf",
          "kvantum_rod_att", "kvantum_rod_forsv", "kvantum_bla_att", "kvantum_bla_forsv"
        ];
        const diffFalt = {};
        if (!match.foe_entity_id && eid) diffFalt.foe_entity_id = eid;
        if ((!match.bredd || Number(match.bredd) <= 1) && defs.bredd > 1) diffFalt.bredd = defs.bredd;
        if ((!match.hojd || Number(match.hojd) <= 1) && defs.hojd > 1) diffFalt.hojd = defs.hojd;
        const arMbKat = arMaktigByggnad(match.era) || arMbEntity;
        if (arMbKat) {
          const mbData = extraheraMbPersonligData(ent);
          const mbNiv = Math.max(1, Number(mbData?.egen_niva) || 1);
          const mbBonus = mbData?.egen_bonus || {};
          for (const f of faltAttKolla) {
            const nuVal = Number(match[f] || 0);
            const rawMbVal = Number(mbBonus[f] || defs[f] || 0);
            const skalat100 = Math.round(rawMbVal * (100 / mbNiv) * 10) / 10;
            if (skalat100 > 0 && nuVal === 0) diffFalt[f] = skalat100;
          }
        } else {
          const arFacitEra = String(defs.era || match.era || "") === "Rymdhubben";
          for (const f of faltAttKolla) {
            const nuVal = Number(match[f] || 0);
            const nyVal = Number(defs[f] || 0);
            if (nyVal > 0 && (nuVal === 0 || (arFacitEra && Math.abs(nuVal - nyVal) >= 1))) {
              diffFalt[f] = nyVal;
            }
          }
        }
        if (Object.keys(diffFalt).length > 0 && !katUppdateringar.has(match.id)) {
          katUppdateringar.set(match.id, {
            id: match.id,
            namn: match.namn,
            era: match.era,
            ...diffFalt
          });
        }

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
      } else if (svNamn) {
        const nyckel = svNamn.toLowerCase();
        const befNy = nyaKatKarta.get(nyckel) || {
          antal: 0,
          payload: {
            namn: svNamn,
            era: arMbEntity ? "MB" : "Rymdhubben",
            foe_entity_id: eid,
            verifierad: true,
            skapad_av: aktivAnvandare.id,
            ...defs
          }
        };
        befNy.antal += 1;
        nyaKatKarta.set(nyckel, befNy);
      }
    }

    if (katUppdateringar.size > 0) {
      await supabaseUpsert("byggnader", "id", [...katUppdateringar.values()]).catch(() => {});
    }

    let antalNyaIKatalog = 0;
    if (nyaKatKarta.size > 0) {
      const payloads = [...nyaKatKarta.values()].map(x => x.payload);
      const sparade = await supabaseUpsert("byggnader", "namn,era", payloads).catch(() => []);
      if (Array.isArray(sparade)) {
        for (const rad of sparade) {
          const matchNy = nyaKatKarta.get((rad.namn || "").trim().toLowerCase());
          if (rad?.id && matchNy) {
            if (Array.isArray(stadByggnadLista) && !stadByggnadLista.some(b => String(b.id) === String(rad.id))) { stadByggnadLista.push(rad); }
            antalNyaIKatalog += 1;
            stadObjKarta.set(rad.id, {
              user_id: aktivAnvandare.id,
              byggnad_id: rad.id,
              antal: matchNy.antal,
              egen_niva: null,
              egen_bonus: null
            });
          }
        }
      }
    }

    if (stadObjKarta.size === 0) throw new Error("Kunde inte matcha någon byggnad i JSON-filen.");

    const nyaRader = [...stadObjKarta.values()];
    if (typeof beraknaStadDiff === "function" && typeof visaStadDiffForhandsgranskning === "function") {
      const befRader = (typeof stadRader !== "undefined" && Array.isArray(stadRader)) ? stadRader : [];
      if (Array.isArray(befRader) && befRader.length > 0) {
        visaStadDiffForhandsgranskning(beraknaStadDiff(befRader, nyaRader), nyaRader, [], befRader);
        return;
      }
    }

    await supabaseDelete(`user_stad?user_id=eq.${aktivAnvandare.id}`);
    await supabaseUpsert("user_stad", "user_id,byggnad_id", nyaRader);

    const totEx = nyaRader.reduce((s, r) => s + r.antal, 0);
    await laddaMinStad(true);
    if (resEl) {
      const uppdTxt = katUppdateringar.size > 0 ? ` • 🔄 Kalibrerade ${katUppdateringar.size} katalogbyggnader` : ""; const rutorTxt = (insikter.ledigaRutor !== null ? ` • 📐 ${insikter.ledigaRutor} tomma rutor i staden` : "") + uppdTxt;
      resEl.innerHTML = `<div style="color:#6ee7b7;font-weight:600;">✅ Importerade ${totEx} byggnader (${nyaRader.length} typer)${rutorTxt}!</div>` +
        (antalNyaIKatalog > 0 ? `<div style="color:#38bdf8;font-size:0.8rem;margin-top:4px;">🆕 ${antalNyaIKatalog} nya byggnadstyper lades till direkt som godkända i katalogen.</div>` : "") +
        (katUppdateringar.size > 0 ? `<div style="color:#2dd4bf;font-size:0.8rem;margin-top:2px;">⚡ ${katUppdateringar.size} befintliga katalogbyggnader berikades med QI-åtgärder / ID från JSON.</div>` : "");
    }
    visaStadKvitto(`✅ FoE Helper-import klar: ${totEx} byggnader inlagda!`);
  } catch (fel) {
    if (resEl) resEl.innerHTML = `<p style="color:#ef4444;margin:6px 0;">❌ ${escapeHtml(fel.message)}</p>`;
  } finally {
    inputEl.value = "";
  }
}


























