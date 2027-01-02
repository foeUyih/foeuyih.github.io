/**
 * ============================================================================
 * MODUL: js/city/city-insights.js
 * ANSVAR: Beräknar och renderar stadsinsikter ur FoE Helper-JSON (tomma rutor,
 *         vägkontakt, 5 närmast utgående upphöjda byggnader, era-uppdelade
 *         egna varor & Skattis per dygn samt 6-kolumners spårbarhetstabell).
 * BEROENDEN: utils.js (escapeHtml).
 * PUBLIKA FUNKTIONER: sparaOchByggJsonInsikter(), sorteraSparbarhetTabell(),
 *                     hamtaSenasteJsonInsikterHtml()
 * ANVÄNDS AV: city-import.js, city-ui.js.
 * ============================================================================
 */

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
      byggnadBidrag[huvudNyckel] = { namn, era: huvudEraNamn, antalEx: 0, fp: 0, egnaVaror: 0, skattis: 0, trupper: 0, isfRod: 0, isfBla: 0, qiRod: 0, qiBla: 0 };
    }
    byggnadBidrag[huvudNyckel].antalEx += 1;

    // Läs byggnadens exakta boosts i dess faktiska tidsålder ur def.components
    const boostComp = def?.components || {};
    const boostEraKey = eraNyckelFranLevel[entLvl] || eraNyckelFranLevel[thLevel] || "AllAge";
    const boostEraComp = boostComp[boostEraKey] || boostComp.AllAge || {};
    const boostAllAge = boostComp.AllAge || {};
    const allaBoosts = [
      ...(boostEraComp.boosts?.boosts || []),
      ...(boostEraComp !== boostAllAge ? (boostAllAge.boosts?.boosts || []) : [])
    ];
    let rAtt = 0, rFor = 0, bAtt = 0, bFor = 0, qrAtt = 0, qrFor = 0, qbAtt = 0, qbFor = 0;
    for (const bst of allaBoosts) {
      if (bst.isBonusMultiplier) continue;
      const val = Number(bst.value) || 0;
      const target = bst.targetedFeature || "all";
      const t = bst.type || "";
      const arAll = t === "att_def_boost_attacker_defender" || t === "advanced_tactics";
      const arRodBoth = t === "att_def_boost_attacker" || t === "military_boost";
      const arBlaBoth = t === "att_def_boost_defender" || t === "fierce_resistance";
      const arRodAtt = t === "att_boost_attacker" || t === "attack_boost";
      const arRodFor = t === "def_boost_attacker" || t === "attacker_defense_boost";
      const arBlaAtt = t === "att_boost_defender" || t === "defender_attack_boost";
      const arBlaFor = t === "def_boost_defender" || t === "defense_boost";
      if (target === "guild_raids" || target === "quantum_invasion" || t.includes("quantum")) {
        if (arAll) { qrAtt += val; qrFor += val; qbAtt += val; qbFor += val; }
        else if (arRodBoth) { qrAtt += val; qrFor += val; }
        else if (arBlaBoth) { qbAtt += val; qbFor += val; }
        else if (arRodAtt) qrAtt += val;
        else if (arRodFor) qrFor += val;
        else if (arBlaAtt) qbAtt += val;
        else if (arBlaFor) qbFor += val;
      } else if (target === "all" || target === "battleground") {
        if (arAll) { rAtt += val; rFor += val; bAtt += val; bFor += val; }
        else if (arRodBoth) { rAtt += val; rFor += val; }
        else if (arBlaBoth) { bAtt += val; bFor += val; }
        else if (arRodAtt) rAtt += val;
        else if (arRodFor) rFor += val;
        else if (arBlaAtt) bAtt += val;
        else if (arBlaFor) bFor += val;
      }
    }
    byggnadBidrag[huvudNyckel].isfRod += (rAtt + rFor) / 2;
    byggnadBidrag[huvudNyckel].isfBla += (bAtt + bFor) / 2;
    byggnadBidrag[huvudNyckel].qiRod += (qrAtt + qrFor) / 2;
    byggnadBidrag[huvudNyckel].qiBla += (qbAtt + qbFor) / 2;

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
      const raChans = p.isRandom ? Number(p.dropChance ?? p.probability ?? p.chance ?? 0) : 100;
      const faktor = p.isRandom ? (raChans > 1 ? raChans / 100 : raChans) : 1;
      if (p.reward) {
        if (faktor > 0) {
          if (p.reward.type === "unit" && Number(p.reward.amount) !== 0) {
            const uA = Number(p.reward.amount) * faktor; trupperPerDygn += uA; laggTillByggnadBidrag(namn, huvudEraNamn, "trupper", uA);
          } else if (typeof p.reward.id === "string" && p.reward.id.startsWith("era_unit#")) {
            const delarId = p.reward.id.split("#");
            const ant = (Number(delarId[delarId.length - 1]) || 0) * faktor;
            if (ant !== 0) { trupperPerDygn += ant; laggTillByggnadBidrag(namn, huvudEraNamn, "trupper", ant); }
          }
        }
      }
      if (faktor > 0) {
        const pRes = p.playerResources?.resources || {};
        if (pRes.strategy_points) { laggTillByggnadBidrag(namn, huvudEraNamn, "fp", (Number(pRes.strategy_points) || 0) * faktor); }
        for (const [rKey, rVal] of Object.entries(pRes)) {
          if (ejVaror.has(rKey)) continue;
          const v = (Number(rVal) || 0) * faktor;
          const malLvl = rKey.includes("previous") ? Math.max(0, entLvl - 1)
            : rKey.includes("next") ? (entLvl + 1) : entLvl;
          laggTillEraPost(varorPerEra, malLvl, v);
          laggTillByggnadBidrag(namn, eraNamnFranLevel(malLvl), "egna", v);
        }
        const gRes = p.guildResources?.resources || {};
        let gTot = 0;
        for (const [, gVal] of Object.entries(gRes)) gTot += (Number(gVal) || 0) * faktor;
        if (gTot !== 0) {
          laggTillEraPost(skattisPerEra, entLvl, gTot);
          laggTillByggnadBidrag(namn, eraNamnFranLevel(entLvl), "skattis", gTot);
        }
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
    .filter(b => b.fp !== 0 || b.egnaVaror !== 0 || b.skattis !== 0 || b.trupper !== 0 || b.isfRod !== 0 || b.isfBla !== 0 || b.qiRod !== 0 || b.qiBla !== 0)
    .sort((a, b) => ((b.egnaVaror + b.skattis + b.fp + b.isfRod + b.isfBla + b.qiRod + b.qiBla) / Math.max(1, Number(b.antalEx) || 1)) - ((a.egnaVaror + a.skattis + a.fp + a.isfRod + a.isfBla + a.qiRod + a.qiBla) / Math.max(1, Number(a.antalEx) || 1)));
  const varorPerDygn = Math.round(eraLista.reduce((sum, e) => sum + e.antal, 0));
  const skattisPerDygnJson = Math.round(skattisEraLista.reduce((sum, e) => sum + e.antal, 0));
  upphojda.sort((a, b) => a.decaysAt - b.decaysAt);

  const data = {
    tid: Date.now(), totUpplastaRutor: upplastaCeller.size, upptagnaRutor: upptagnaCeller.size,
    ledigaRutor: upplastaCeller.size !== 0 ? ledigaRutor : null, vagRutorJson,
    okopplade, upphojda, trupperPerDygn,
    trupperPerDygn: Math.round(trupperPerDygn * 10) / 10, varorPerDygn, eraLista, skattisPerDygnJson, skattisEraLista, sparbarhetLista
  };
  try { localStorage.setItem("foe_json_insikter", JSON.stringify(data)); } catch {}
  return data;
}

let sparbarhetSortKol = "egnaVaror";
let sparbarhetSortDir = "desc";

function formateraSparbarhetCell(totVal, antalEx, sfx = "") {
  const tot = Math.round((Number(totVal) || 0) * 10) / 10;
  if (tot === 0) return "–";
  const ant = Math.max(1, Number(antalEx) || 1);
  if (ant === 1) return `${tot.toLocaleString("sv-SE")}${sfx}`;
  const enskilt = Math.round((tot / ant) * 10) / 10;
  return `${enskilt.toLocaleString("sv-SE")}${sfx} <span style="color:#94a3b8;font-weight:400;">(${tot.toLocaleString("sv-SE")}${sfx})</span>`;
}

function byggSparbarhetsRadHtml(b) {
  return `<tr style="border-bottom:1px solid rgba(51,65,85,0.45);">` +
    `<td style="padding:3px 6px;color:#f8fafc;">${b.antalEx !== 0 ? `${b.antalEx}× ` : ""}${escapeHtml(b.namn)}</td>` +
    `<td style="padding:3px 6px;color:#94a3b8;">${escapeHtml(b.era)}</td>` +
    `<td style="padding:3px 6px;text-align:right;color:#e2e8f0;font-weight:600;">${formateraSparbarhetCell(b.fp, b.antalEx)}</td>` +
    `<td style="padding:3px 6px;text-align:right;color:#fbbf24;font-weight:600;">${formateraSparbarhetCell(b.egnaVaror, b.antalEx)}</td>` +
    `<td style="padding:3px 6px;text-align:right;color:#2dd4bf;font-weight:600;">${formateraSparbarhetCell(b.skattis, b.antalEx)}</td>` +
    `<td style="padding:3px 6px;text-align:right;color:#38bdf8;font-weight:600;">${formateraSparbarhetCell(b.trupper, b.antalEx)}</td>` +
    `<td style="padding:3px 6px;text-align:right;color:#f87171;font-weight:600;">${formateraSparbarhetCell(b.isfRod, b.antalEx, "%")}</td>` +
    `<td style="padding:3px 6px;text-align:right;color:#60a5fa;font-weight:600;">${formateraSparbarhetCell(b.isfBla, b.antalEx, "%")}</td>` +
    `<td style="padding:3px 6px;text-align:right;color:#c084fc;font-weight:600;">${formateraSparbarhetCell(b.qiRod, b.antalEx, "%")}</td>` +
    `<td style="padding:3px 6px;text-align:right;color:#34d399;font-weight:600;">${formateraSparbarhetCell(b.qiBla, b.antalEx, "%")}</td>` +
    `</tr>`;
}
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
      const diff = ((Number(a[kol]) || 0) / Math.max(1, Number(a.antalEx) || 1)) - ((Number(b[kol]) || 0) / Math.max(1, Number(b.antalEx) || 1));
      return sparbarhetSortDir === "asc" ? diff : -diff;
    });
    tbody.innerHTML = lista.map(byggSparbarhetsRadHtml).join("");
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
        const totEra = Math.round(Number(e.antal)); const perSort = Math.round(totEra / 5);
        return `${escapeHtml(e.namn)}: <b>${totEra.toLocaleString("sv-SE")}</b> <span style="color:#cbd5e1;font-size:0.75rem;">(~${perSort.toLocaleString("sv-SE")}/sort)</span>`;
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
      const rader = d.sparbarhetLista.map(byggSparbarhetsRadHtml).join("");
      const thBtn = (kol, lbl, align = "right") =>
        `<th onclick="sorteraSparbarhetTabell('${kol}')" style="padding:4px 6px;text-align:${align};cursor:pointer;user-select:none;white-space:nowrap;">${lbl}<span class="sp-sort-pil" data-kol="${kol}"></span></th>`;
      delar.push(`<details style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(51,65,85,0.65);"><summary style="cursor:pointer;color:#cbd5e1;font-weight:600;user-select:none;">🔍 Visa 100 % spårbarhet per byggnad (${d.sparbarhetLista.length} poster – klicka på rubrik för att sortera)</summary><div style="max-height:260px;overflow-y:auto;overflow-x:auto;margin-top:6px;"><table style="width:100%;border-collapse:collapse;font-size:0.76rem;"><thead><tr style="border-bottom:1px solid #475569;color:#94a3b8;">${thBtn("namn", "Byggnad", "left")}${thBtn("era", "Era", "left")}${thBtn("fp", "📚 FP")}${thBtn("egnaVaror", "📦 Egna varor")}${thBtn("skattis", "🏛️ Skattis")}${thBtn("trupper", "🪖 Trupper")}${thBtn("isfRod", "⚔️ ISF Röd")}${thBtn("isfBla", "🛡️ ISF Blå")}${thBtn("qiRod", "🌀 QI Röd")}${thBtn("qiBla", "🔷 QI Blå")}</tr></thead><tbody id="sparbarhetTbody">${rader}</tbody></table></div></details>`);
    }

    if (delar.length === 0) return "";
    const fotnotHtml = `<div style="margin-top:6px;padding-top:4px;border-top:1px dashed rgba(71,85,105,0.5);color:#94a3b8;font-size:0.72rem;">ℹ️ <i>Beräknat utifrån fullt motiverad skörd (Massjälvhjälp) i respektive byggnads tidsålder – exkl. ev. procentboostar från MB eller Eventbyggnader.</i></div>`;
    return `<div style="background:rgba(15,23,42,0.65);border:1px solid rgba(56,189,248,0.35);border-radius:8px;padding:8px 12px;margin:8px 0 10px 0;font-size:0.8rem;line-height:1.5;"><details><summary style="cursor:pointer;color:#38bdf8;font-weight:600;user-select:none;">📊 Visa era-uppdelade varor, upphöjda byggnader &amp; 100 % spårbarhet${(Array.isArray(d.okopplade) && d.okopplade.length !== 0) ? ` <span style="color:#f87171;">(⚠️ ${d.okopplade.length} vägvarning)</span>` : ""}</summary><div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(51,65,85,0.65);">${delar.join("")}${fotnotHtml}</div></details></div>`;
  } catch { return ""; }
}











