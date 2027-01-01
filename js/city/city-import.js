/**
 * ============================================================================
 * MODUL: js/city/city-import.js
 * ANSVAR: Komplett import och tolkning av stadsfiler från FoE Helper (.json),
 *         inklusive personliga MB-nivåer, 22-erors utläsning av QI-åtgärder &
 *         bonusar, automatisk katalog-synk samt stadsinsikter (lediga rutor,
 *         vägkontakt, upphöjda byggnader och trupper per dygn).
 * BEROENDEN: stadByggnadLista, aktivAnvandare, aktivProfil, supabaseUpsert/Delete
 * PUBLIKA FUNKTIONER: hanteraFoeHelperJson(), extraheraMbPersonligData(),
 *                     extraheraKatalogDefaultsFranDef(), hamtaSenasteJsonInsikterHtml(),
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
function sparaOchByggJsonInsikter(json, entities, defKarta) {
  const okopplade = [];
  const upphojda = [];
  let trupperPerDygn = 0;
  const varorPerEra = {};
  const skattisPerEra = {};
  const byggnadBidrag = {};
  let vagRutorJson = 0;
  const nuSek = Math.floor(Date.now() / 1000);
  const ejVaror = new Set(["strategy_points", "money", "supplies", "medals", "population", "happiness", "diamonds"]);

  const eraNyckelFranLevel = [
    "BronzeAge", "IronAge", "EarlyMiddleAge", "HighMiddleAge", "LateMiddleAge",
    "ColonialAge", "IndustrialAge", "ProgressiveEra", "ModernEra", "PostModernEra",
    "ContemporaryEra", "TomorrowEra", "FutureEra", "ArcticFuture", "OceanicFuture",
    "VirtualFuture", "SpaceAgeMars", "SpaceAgeAsteroidBelt", "SpaceAgeVenus",
    "SpaceAgeJupiterMoon", "SpaceAgeTitan", "SpaceAgeSpaceHub", "StellarAgeDiscovery"
  ];

  const townhall = entities.find(e => e && e.type === "main_building");
  const thX = Number(townhall?.x ?? 16);
  const thY = Number(townhall?.y ?? 6);
  const thLevel = Number(townhall?.level ?? 22);

  const eraNamnFranLevel = lvl => {
    const k = {
      0: "Bronsåldern", 1: "Järnåldern", 2: "Tidig medeltid", 3: "Högmedeltid",
      4: "Senmedeltid", 5: "Kolonialåldern", 6: "Industriåldern", 7: "Progressiva eran",
      8: "Modern tid", 9: "Postmodern tid", 10: "Nutid", 11: "Morgondagen",
      12: "Framtiden", 13: "Arktisk framtid", 14: "Oceanisk framtid", 15: "Virtuell framtid",
      16: "Rymdålder Mars", 17: "Rymdålder Asteroidbältet", 18: "Rymdålder Venus",
      19: "Rymdålder Jupiters måne", 20: "Rymdålder Titan", 21: "Rymdhubben",
      22: "Rymdhubben", 23: "Stjärnåldern (Stella)", 24: "Framtida era"
    };
    if (lvl === 22 && townhall?.cityentity_id?.includes("StellarAge")) return "Stjärnåldern (Stella)";
    return k[lvl] || `Era nivå ${lvl}`;
  };

  const areas = Array.isArray(json.UnlockedAreas) ? json.UnlockedAreas : (Array.isArray(json.unlockedAreas) ? json.unlockedAreas : []);
  const allaCeller = new Set();
  for (const a of areas) {
    if (Number(a.x ?? 0) >= 75 || Number(a.y ?? 0) >= 75) continue;
    const ax = Number(a.x ?? 0);
    const ay = Number(a.y ?? 0);
    const aw = Math.max(0, Number(a.width ?? 0));
    const al = Math.max(0, Number(a.length ?? 0));
    for (let dx = 0; dx !== aw; dx++) {
      for (let dy = 0; dy !== al; dy++) {
        allaCeller.add(`${ax + dx},${ay + dy}`);
      }
    }
  }

  const upplastaCeller = new Set();
  const startCell = allaCeller.has(`${thX},${thY}`) ? `${thX},${thY}` : [...allaCeller][0];
  if (startCell) {
    const ko = [startCell];
    upplastaCeller.add(startCell);
    while (ko.length !== 0) {
      const curr = ko.pop();
      const [cx, cy] = curr.split(",").map(Number);
      for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
        const nk = `${nx},${ny}`;
        if (allaCeller.has(nk) && !upplastaCeller.has(nk)) {
          upplastaCeller.add(nk);
          ko.push(nk);
        }
      }
    }
  }

  const upptagnaCeller = new Set();
  const ignoreradeYtor = new Set(["off_grid", "friends_tavern", "port", "antiques_dealer", "pvp_arena", "cultural_outpost", "hub_main", "hub_part"]);

  const laggTillEraPost = (malObj, eraLvl, antal) => {
    const v = Number(antal) || 0;
    if (v === 0) return;
    const namn = eraNamnFranLevel(eraLvl);
    if (!malObj[namn]) malObj[namn] = { lvl: eraLvl, namn, antal: 0 };
    if (eraLvl - malObj[namn].lvl !== 0 && Math.max(eraLvl, malObj[namn].lvl) === eraLvl) malObj[namn].lvl = eraLvl;
    malObj[namn].antal += v;
  };

  const laggTillByggnadBidrag = (bNamn, eraNamn, typ, antal) => {
    const v = Number(antal) || 0;
    if (v === 0) return;
    const nyckel = `${bNamn}||${eraNamn}`;
    if (!byggnadBidrag[nyckel]) {
      byggnadBidrag[nyckel] = { namn: bNamn, era: eraNamn, antalEx: 0, fp: 0, egnaVaror: 0, skattis: 0, trupper: 0 };
    }
    if (typ === "egna") byggnadBidrag[nyckel].egnaVaror += v;
    if (typ === "skattis") byggnadBidrag[nyckel].skattis += v; if (typ === "fp") byggnadBidrag[nyckel].fp += v; if (typ === "trupper") byggnadBidrag[nyckel].trupper += v;
  };
  for (const ent of entities) {
    if (!ent) continue;
    const eid = String(ent.cityentity_id || "").trim();
    if (!eid || eid.startsWith("O_") || eid.startsWith("U_") || eid.startsWith("Y_")) continue;
    if (ent.type === "street" || eid.startsWith("S_")) vagRutorJson += 1;

    const def = defKarta.get(eid);
    const rawDefStr = def ? JSON.stringify(def) : "";
    const szMatch = rawDefStr.match(/"size"\s*:\s*\{[^}]*"x"\s*:\s*(\d+)[^}]*"y"\s*:\s*(\d+)/);
    const rawW = szMatch ? Number(szMatch[1]) : (def?.width ?? 1);
    const rawH = szMatch ? Number(szMatch[2]) : (def?.length ?? 1);

    if (!ignoreradeYtor.has(ent.type)) {
      const ex = Number(ent.x ?? 0);
      const ey = Number(ent.y ?? 0);
      const w = Math.max(1, Number(rawW) || 1);
      const h = Math.max(1, Number(rawH) || 1);
      for (let dx = 0; dx !== w; dx++) {
        for (let dy = 0; dy !== h; dy++) {
          const nyckel = `${ex + dx},${ey + dy}`;
          if (upplastaCeller.has(nyckel)) upptagnaCeller.add(nyckel);
        }
      }
    }

    if (eid.startsWith("S_") || ent.type === "street" || ent.type === "main_building") continue;
    const namn = (def?.name || eid).trim();
    const kraverVag = Number(def?.components?.AllAge?.placement?.streetConnectionRequirement?.requiredLevel) !== 0;
    if (kraverVag && Number(ent.connected) === 0) okopplade.push(namn);

    const decaysAt = Number(ent.state?.decaysAt) || 0;
    if (decaysAt - nuSek !== 0 && Math.max(decaysAt, nuSek) === decaysAt) upphojda.push({ namn, decaysAt });

    const entLvl = ent.type === "greatbuilding" ? thLevel : Number(ent.level ?? thLevel);
    const huvudEraNamn = eraNamnFranLevel(entLvl);
    const huvudNyckel = `${namn}||${huvudEraNamn}`;
    if (!byggnadBidrag[huvudNyckel]) {
      byggnadBidrag[huvudNyckel] = { namn, era: huvudEraNamn, antalEx: 0, fp: 0, egnaVaror: 0, skattis: 0, trupper: 0 };
    }
    byggnadBidrag[huvudNyckel].antalEx += 1;

    const mbProds = ent.state?.current_product?.products || [];
    for (const p of mbProds) {
      if (p.name === "penal_unit" && Number(p.amount) !== 0) { const uVal = Number(p.amount); trupperPerDygn += uVal; laggTillByggnadBidrag(namn, huvudEraNamn, "trupper", uVal); } if (p.name === "strategy_points" && p.product?.resources?.strategy_points) { laggTillByggnadBidrag(namn, huvudEraNamn, "fp", Number(p.product.resources.strategy_points) || 0); }
      if (p.product?.resources) {
        for (const [rKey, rVal] of Object.entries(p.product.resources)) {
          if (ejVaror.has(rKey)) continue;
          const v = Number(rVal) || 0;
          const malLvl = (p.name === "previous_era_goods" || rKey.includes("previous")) ? Math.max(0, thLevel - 1)
            : (p.name === "next_era_goods" || rKey.includes("next")) ? (thLevel + 1) : thLevel;
          laggTillEraPost(varorPerEra, malLvl, v);
          laggTillByggnadBidrag(namn, eraNamnFranLevel(malLvl), "egna", v);
        }
      }
      if (Array.isArray(p.goods)) {
        const gSum = p.goods.reduce((s, g) => s + (Number(g.value) || 0), 0);
        if (p.name === "clan_goods_extended") {
          const perEra = Math.round(gSum / 3);
          [thLevel, Math.max(0, thLevel - 1), thLevel + 1].forEach(l => {
            laggTillEraPost(skattisPerEra, l, perEra);
            laggTillByggnadBidrag(namn, eraNamnFranLevel(l), "skattis", perEra);
          });
        } else {
          laggTillEraPost(skattisPerEra, thLevel, gSum);
          laggTillByggnadBidrag(namn, eraNamnFranLevel(thLevel), "skattis", gSum);
        }
      }
    }

    const compObj = def?.components || {};
    const eraNyckel = eraNyckelFranLevel[entLvl] || "SpaceAgeSpaceHub";
    const eraComp = compObj[eraNyckel] || compObj.SpaceAgeSpaceHub || compObj.AllAge || {};
    const defOpts = eraComp.production?.options || compObj.AllAge?.production?.options || [];
    let evProds = [];
    if (defOpts.length !== 0) {
      const valdOpt = defOpts.find(o => Number(o.time) === 86400) || defOpts[0];
      evProds = valdOpt?.products || [];
    } else {
      evProds = ent.state?.productionOption?.products || [];
    }

    for (const p of evProds) {
      if (!p.isRandom && p.reward) {
        if (p.reward.type === "unit" && Number(p.reward.amount) !== 0) {
          const uA = Number(p.reward.amount); trupperPerDygn += uA; laggTillByggnadBidrag(namn, huvudEraNamn, "trupper", uA);
        } else if (typeof p.reward.id === "string" && p.reward.id.startsWith("era_unit#")) {
          const delarId = p.reward.id.split("#");
          const ant = Number(delarId[delarId.length - 1]) || 0;
          if (ant !== 0) { trupperPerDygn += ant; laggTillByggnadBidrag(namn, huvudEraNamn, "trupper", ant); }
        }
      }
      const pRes = p.playerResources?.resources || {};
      if (pRes.strategy_points) { laggTillByggnadBidrag(namn, huvudEraNamn, "fp", Number(pRes.strategy_points) || 0); } for (const [rKey, rVal] of Object.entries(pRes)) {
        if (ejVaror.has(rKey)) continue;
        const v = Number(rVal) || 0;
        const malLvl = rKey.includes("previous") ? Math.max(0, entLvl - 1)
          : rKey.includes("next") ? (entLvl + 1) : entLvl;
        laggTillEraPost(varorPerEra, malLvl, v);
        laggTillByggnadBidrag(namn, eraNamnFranLevel(malLvl), "egna", v);
      }
      const gRes = p.guildResources?.resources || {};
      let gTot = 0;
      for (const [, gVal] of Object.entries(gRes)) gTot += Number(gVal) || 0;
      if (gTot !== 0) {
        laggTillEraPost(skattisPerEra, entLvl, gTot);
        laggTillByggnadBidrag(namn, eraNamnFranLevel(entLvl), "skattis", gTot);
      }
    }
  }

  let ledigaRutor = 0;
  for (const cell of upplastaCeller) {
    if (!upptagnaCeller.has(cell)) ledigaRutor += 1;
  }

  const eraLista = Object.values(varorPerEra).sort((a, b) => b.lvl - a.lvl);
  const skattisEraLista = Object.values(skattisPerEra).sort((a, b) => b.lvl - a.lvl);
  const sparbarhetLista = Object.values(byggnadBidrag)
    .filter(b => b.fp !== 0 || b.egnaVaror !== 0 || b.skattis !== 0 || b.trupper !== 0)
    .sort((a, b) => (b.egnaVaror + b.skattis + b.fp) - (a.egnaVaror + a.skattis + a.fp));
  const varorPerDygn = eraLista.reduce((sum, e) => sum + e.antal, 0);
  const skattisPerDygnJson = skattisEraLista.reduce((sum, e) => sum + e.antal, 0);
  upphojda.sort((a, b) => a.decaysAt - b.decaysAt);

  const data = {
    tid: Date.now(), totUpplastaRutor: upplastaCeller.size, upptagnaRutor: upptagnaCeller.size,
    ledigaRutor: upplastaCeller.size !== 0 ? ledigaRutor : null, vagRutorJson,
    okopplade, upphojda, trupperPerDygn,
    varorPerDygn, eraLista, skattisPerDygnJson, skattisEraLista, sparbarhetLista
  };
  try { localStorage.setItem("foe_json_insikter", JSON.stringify(data)); } catch {}
  return data;
}

let sparbarhetSortKol = "egnaVaror";
let sparbarhetSortDir = "desc";

function sorteraSparbarhetTabell(kol) {
  if (sparbarhetSortKol === kol) {
    sparbarhetSortDir = sparbarhetSortDir === "desc" ? "asc" : "desc";
  } else {
    sparbarhetSortKol = kol;
    sparbarhetSortDir = (kol === "namn" || kol === "era") ? "asc" : "desc";
  }
  const tbody = document.getElementById("sparbarhetTbody");
  if (!tbody) return;
  try {
    const d = JSON.parse(localStorage.getItem("foe_json_insikter") || "{}");
    const lista = [...(d.sparbarhetLista || [])].sort((a, b) => {
      if (kol === "namn" || kol === "era") {
        const cmp = String(a[kol] || "").localeCompare(String(b[kol] || ""), "sv");
        return sparbarhetSortDir === "asc" ? cmp : -cmp;
      }
      const diff = (Number(a[kol]) || 0) - (Number(b[kol]) || 0);
      return sparbarhetSortDir === "asc" ? diff : -diff;
    });
    tbody.innerHTML = lista.map(b =>
      `<tr style="border-bottom:1px solid rgba(51,65,85,0.45);">` +
      `<td style="padding:3px 6px;color:#f8fafc;">${b.antalEx !== 0 ? `${b.antalEx}× ` : ""}${escapeHtml(b.namn)}</td>` +
      `<td style="padding:3px 6px;color:#94a3b8;">${escapeHtml(b.era)}</td>` +
      `<td style="padding:3px 6px;text-align:right;color:#e2e8f0;font-weight:600;">${Number(b.fp) !== 0 ? Number(b.fp).toLocaleString("sv-SE") : "–"}</td>` +
      `<td style="padding:3px 6px;text-align:right;color:#fbbf24;font-weight:600;">${Number(b.egnaVaror) !== 0 ? Number(b.egnaVaror).toLocaleString("sv-SE") : "–"}</td>` +
      `<td style="padding:3px 6px;text-align:right;color:#2dd4bf;font-weight:600;">${Number(b.skattis) !== 0 ? Number(b.skattis).toLocaleString("sv-SE") : "–"}</td>` +
      `<td style="padding:3px 6px;text-align:right;color:#38bdf8;font-weight:600;">${Number(b.trupper) !== 0 ? Number(b.trupper).toLocaleString("sv-SE") : "–"}</td>` +
      `</tr>`
    ).join("");
    document.querySelectorAll(".sp-sort-pil").forEach(el => {
      el.textContent = el.dataset.kol === sparbarhetSortKol ? (sparbarhetSortDir === "desc" ? " ▼" : " ▲") : "";
    });
  } catch {}
}

function hamtaSenasteJsonInsikterHtml() {
  try {
    const raw = localStorage.getItem("foe_json_insikter");
    if (!raw) return "";
    const d = JSON.parse(raw);
    const delar = [];

    const byggEraRad = lista => (Array.isArray(lista) ? lista : [])
      .filter(e => Number(e.antal) !== 0)
      .map(e => {
        const perSort = Math.round(Number(e.antal) / 5);
        return `${escapeHtml(e.namn)}: <b>${Number(e.antal).toLocaleString("sv-SE")}</b> <span style="color:#cbd5e1;font-size:0.75rem;">(~${perSort.toLocaleString("sv-SE")}/sort)</span>`;
      }).join(" &nbsp;•&nbsp; ");

    if (Number(d.varorPerDygn) !== 0) {
      delar.push(`<div style="color:#fbbf24;padding-bottom:6px;margin-bottom:6px;border-bottom:1px solid rgba(51,65,85,0.65);">📦 <b>Egna varor / dygn (${Number(d.varorPerDygn).toLocaleString("sv-SE")} st):</b><br><span style="color:#fde68a;">${byggEraRad(d.eraLista)}</span></div>`);
    }

    if (Number(d.skattisPerDygnJson) !== 0) {
      delar.push(`<div style="color:#2dd4bf;padding-bottom:6px;margin-bottom:6px;border-bottom:1px solid rgba(51,65,85,0.65);">🏛️ <b>Varor till Skattkammaren / dygn (${Number(d.skattisPerDygnJson).toLocaleString("sv-SE")} st):</b><br><span style="color:#99f6e4;">${byggEraRad(d.skattisEraLista)}</span></div>`);
    }

    if (Array.isArray(d.okopplade) && d.okopplade.length !== 0) {
      delar.push(`<div style="color:#f87171;padding-bottom:6px;margin-bottom:6px;border-bottom:1px solid rgba(51,65,85,0.65);">🛣️ <b>Vägvarning (${d.okopplade.length} st saknar vägkontakt!):</b> ${d.okopplade.map(escapeHtml).join(", ")}</div>`);
    }

    if (Array.isArray(d.upphojda) && d.upphojda.length !== 0) {
      const topp5 = d.upphojda.slice(0, 5).map(u => {
        const dt = new Date(u.decaysAt * 1000).toLocaleString("sv-SE", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
        return `<span style="white-space:nowrap;"><b>${dt}</b> ${escapeHtml(u.namn)}</span>`;
      });
      delar.push(`<div style="color:#38bdf8;">⏳ <b>${d.upphojda.length} upphöjda byggnader aktiva (nästa 5 utgångar):</b><div style="color:#e2e8f0;font-size:0.77rem;margin-top:2px;line-height:1.55;">${topp5.join(" &nbsp;•&nbsp; ")}</div></div>`);
    }

    if (Array.isArray(d.sparbarhetLista) && d.sparbarhetLista.length !== 0) {
      const rader = d.sparbarhetLista.map(b =>
        `<tr style="border-bottom:1px solid rgba(51,65,85,0.45);">` +
        `<td style="padding:3px 6px;color:#f8fafc;">${b.antalEx !== 0 ? `${b.antalEx}× ` : ""}${escapeHtml(b.namn)}</td>` +
        `<td style="padding:3px 6px;color:#94a3b8;">${escapeHtml(b.era)}</td>` +
        `<td style="padding:3px 6px;text-align:right;color:#e2e8f0;font-weight:600;">${Number(b.fp) !== 0 ? Number(b.fp).toLocaleString("sv-SE") : "–"}</td>` +
        `<td style="padding:3px 6px;text-align:right;color:#fbbf24;font-weight:600;">${Number(b.egnaVaror) !== 0 ? Number(b.egnaVaror).toLocaleString("sv-SE") : "–"}</td>` +
        `<td style="padding:3px 6px;text-align:right;color:#2dd4bf;font-weight:600;">${Number(b.skattis) !== 0 ? Number(b.skattis).toLocaleString("sv-SE") : "–"}</td>` +
        `<td style="padding:3px 6px;text-align:right;color:#38bdf8;font-weight:600;">${Number(b.trupper) !== 0 ? Number(b.trupper).toLocaleString("sv-SE") : "–"}</td>` +
        `</tr>`
      ).join("");
      const thBtn = (kol, lbl, align = "right") =>
        `<th onclick="sorteraSparbarhetTabell('${kol}')" style="padding:4px 6px;text-align:${align};cursor:pointer;user-select:none;white-space:nowrap;">${lbl}<span class="sp-sort-pil" data-kol="${kol}"></span></th>`;
      delar.push(`<details style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(51,65,85,0.65);"><summary style="cursor:pointer;color:#cbd5e1;font-weight:600;user-select:none;">🔍 Visa 100 % spårbarhet per byggnad (${d.sparbarhetLista.length} poster – klicka på rubrik för att sortera)</summary><div style="max-height:260px;overflow-y:auto;margin-top:6px;"><table style="width:100%;border-collapse:collapse;font-size:0.76rem;"><thead><tr style="border-bottom:1px solid #475569;color:#94a3b8;">${thBtn("namn", "Byggnad", "left")}${thBtn("era", "Era", "left")}${thBtn("fp", "📚 FP")}${thBtn("egnaVaror", "📦 Egna varor")}${thBtn("skattis", "🏛️ Skattis")}${thBtn("trupper", "🪖 Trupper")}</tr></thead><tbody id="sparbarhetTbody">${rader}</tbody></table></div></details>`);
    }

    if (delar.length === 0) return "";
    const fotnotHtml = `<div style="margin-top:6px;padding-top:4px;border-top:1px dashed rgba(71,85,105,0.5);color:#94a3b8;font-size:0.72rem;">ℹ️ <i>Beräknat utifrån fullt motiverad skörd (Massjälvhjälp) i respektive byggnads tidsålder – exkl. ev. procentboostar från MB eller Eventbyggnader.</i></div>`;
    return `<div style="background:rgba(15,23,42,0.65);border:1px solid rgba(56,189,248,0.35);border-radius:8px;padding:8px 12px;margin:8px 0 10px 0;font-size:0.8rem;line-height:1.5;">${delar.join("")}${fotnotHtml}</div>`;
  } catch { return ""; }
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
      if (!match && svNamn) {
        match = byNamn.get(svNamn.toLowerCase()) ||
                byNamn.get(svNamn.replace(/\s*-\s*nivå\s*/i, " nivå ").toLowerCase());
      }

      if (match) {
        const saknarEid = !match.foe_entity_id && eid;
        const saknarQi = Number(match.qi_atgarder || 0) === 0 && defs.qi_atgarder > 0;
        if ((saknarEid || saknarQi) && !katUppdateringar.has(match.id)) {
          katUppdateringar.set(match.id, {
            id: match.id,
            namn: match.namn,
            era: match.era,
            ...(saknarEid ? { foe_entity_id: eid } : {}),
            ...(saknarQi ? { qi_atgarder: defs.qi_atgarder } : {})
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
            era: "Rymdhubben",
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
      const rutorTxt = insikter.ledigaRutor !== null ? ` • 📐 ${insikter.ledigaRutor} tomma rutor i staden` : "";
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























