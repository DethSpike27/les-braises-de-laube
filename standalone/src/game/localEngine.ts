import type { GameState } from "./gameState";
import { createInitialGameState, MAP_SIZE, LIGHTHOUSE_POS, JOURNAL_FRAGMENTS } from "./gameState";
import { CRAFTING_RECIPES } from "./crafting";
import { FAINT_MYTHS } from "./i18n";

const LOCAL_STORAGE_KEY = "braises_game_save_v1";

export function loadLocalGameState(): GameState {
  if (typeof window === "undefined") return createInitialGameState();
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const state = JSON.parse(raw) as GameState;
      if (state.moveCount === undefined) {
        state.moveCount = state.dayTurn ? state.dayTurn - 1 : 0;
      }
      return state;
    }
  } catch (e) {
    console.error("Erreur lecture sauvegarde locale:", e);
  }
  const initial = createInitialGameState();
  saveLocalGameState(initial);
  return initial;
}

export function saveLocalGameState(state: GameState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error("Erreur écriture sauvegarde locale:", e);
  }
}

export function processGameActionLocally(
  prevState: GameState,
  action: string,
  payload?: any,
  lang: "fr" | "en" = "fr"
): { success: boolean; state?: GameState; error?: string } {
  let state = JSON.parse(JSON.stringify(prevState)) as GameState;

  const appendLog = (msg: string) => {
    state.logs.unshift(msg);
    if (state.logs.length > 50) {
      state.logs.pop();
    }
  };

  if (action === "reset") {
    state = createInitialGameState();
    appendLog("Une nouvelle expédition commence dans les brumes...");
    saveLocalGameState(state);
    return { success: true, state };
  }

  // Rayon de vision : 2 si Lanterne Éternelle (avec carburant), Torche de Braises ou Torche active, sinon 1
  const hasFuel = state.inventory.torchFuel === undefined || state.inventory.torchFuel > 0;
  const isLanternActive = state.inventory.lantern && hasFuel;
  const isEmberTorchActive = state.inventory.emberTorch && hasFuel;
  const visionRadius = (isLanternActive || isEmberTorchActive || state.inventory.hasTorch) ? 2 : 1;

  const revealTiles = (px: number, py: number) => {
    const currentVision = ((state.inventory.lantern && (state.inventory.torchFuel === undefined || state.inventory.torchFuel > 0)) ||
      state.inventory.hasTorch ||
      (state.inventory.emberTorch && (state.inventory.torchFuel === undefined || state.inventory.torchFuel > 0)))
      ? 2
      : 1;
    const explored = new Set(state.exploredTiles);
    for (let dy = -currentVision; dy <= currentVision; dy++) {
      for (let dx = -currentVision; dx <= currentVision; dx++) {
        if (Math.abs(dx) <= currentVision && Math.abs(dy) <= currentVision) {
          const nx = px + dx;
          const ny = py + dy;
          if (nx >= 0 && nx < MAP_SIZE && ny >= 0 && ny < MAP_SIZE) {
            explored.add(`${nx},${ny}`);
          }
        }
      }
    }

    if (!state.lighthouseLit && explored.size > 25) {
      const toRemove: string[] = [];
      for (const key of explored) {
        const [txStr, tyStr] = key.split(",");
        const tx = Number(txStr);
        const ty = Number(tyStr);

        if (tx === LIGHTHOUSE_POS.x && ty === LIGHTHOUSE_POS.y) continue;
        if (tx === 10 && ty === 18) continue;
        const tileObj = state.tiles[key];
        if (tileObj && (tileObj.hasCampfire || tileObj.hasBeacon)) continue;

        const dist = Math.max(Math.abs(tx - px), Math.abs(ty - py));
        if (dist > visionRadius + 2) {
          if (Math.random() < 0.18) {
            toRemove.push(key);
          }
        }
      }
      toRemove.forEach((k) => explored.delete(k));
    }

    state.exploredTiles = Array.from(explored);
  };

  if (action === "move") {
    if (state.lighthouseLit) {
      return { success: false, error: "La quête est accomplie ! Le Phare de l'Aube est embrasé." };
    }

    const { dx, dy, targetX, targetY } = payload || {};
    let nx = state.playerX;
    let ny = state.playerY;

    if (targetX !== undefined && targetY !== undefined) {
      const diffX = targetX - state.playerX;
      const diffY = targetY - state.playerY;
      if (Math.abs(diffX) > 1 || Math.abs(diffY) > 1 || (diffX === 0 && diffY === 0)) {
        return { success: false, error: "Déplacement uniquement vers une case adjacente." };
      }
      nx = targetX;
      ny = targetY;
    } else if (dx !== undefined && dy !== undefined) {
      nx = state.playerX + dx;
      ny = state.playerY + dy;
    }

    if (nx < 0 || nx >= MAP_SIZE || ny < 0 || ny >= MAP_SIZE) {
      return { success: false, error: "Vous ne pouvez pas sortir des terres d'Aube-Céleste." };
    }

    const targetTileKey = `${nx},${ny}`;
    const targetTile = state.tiles[targetTileKey];

    if (targetTile && targetTile.biome === "river") {
      if (state.inventory.woodenBridges > 0) {
        state.inventory.woodenBridges -= 1;
        targetTile.biome = "bridge";
        appendLog(`Vous jetez un pont de bois sur les flots tumultueux en (${nx}, ${ny}).`);
      } else {
        appendLog(lang === "en" ? "The freezing water is too swift to cross! Craft a Wooden Bridge or seek a Frozen Ford." : "L'eau glaciale est trop tumultueuse pour traverser ! Fabriquez un Pont en bois ou cherchez un Gué Gelé.");
        return { success: false, error: "Rivière infranchissable sans Pont en bois." };
      }
    }

    // Gué gelé naturel : traversée précaire et dangereuse sans pont
    let iceFordPenaltyWarmth = 0;
    let iceFordPenaltyEnergy = 0;
    if (targetTile && targetTile.biome === "ice_ford") {
      if (state.inventory.woodenBridges > 0) {
        state.inventory.woodenBridges -= 1;
        targetTile.biome = "bridge";
        appendLog(lang === "en" ? `You secure the treacherous frozen ford with a solid wooden bridge at (${nx}, ${ny}).` : `Vous sécurisez le gué gelé avec un pont de bois solide en (${nx}, ${ny}).`);
      } else {
        iceFordPenaltyWarmth = 35;
        iceFordPenaltyEnergy = 8;
        appendLog(lang === "en"
          ? "🧊 CRACK! The fragile ice buckles beneath you in the Frozen Ford! Freezing water rushes in (-35% Warmth, -8 Energy)!"
          : "🧊 CRAC ! La glace cède sous vos pas dans le Gué Gelé ! L'eau glaciale s'engouffre (-35% Chaleur, -8 Énergie) !");
      }
    }

    const isFreezing = state.warmth <= 0;
    const isChilly = state.warmth < 25;
    let energyCost = isFreezing ? 3 : isChilly ? 2 : 1;

    // Pénalité Blizzard : avancer à découvert dans le vent hurleur coûte +1 énergie
    if (state.isBlizzard && targetTile?.biome !== "forest" && !targetTile?.hasCampfire && !isBaseCamp) {
      energyCost += 1;
    }

    if (state.inventory.snowshoes) {
      if (energyCost > 1) {
        energyCost = Math.max(1, energyCost - 1);
      } else if ((state.moveCount || 0) % 2 === 1) {
        energyCost = 0;
      }
    }

    let isDesperationStep = false;
    if (state.energy < energyCost) {
      // Marche de la dernière chance : l'énergie est épuisée, on puise directement dans la chaleur corporelle (-15%)
      isDesperationStep = true;
      state.energy = 0;
    } else {
      state.energy = Math.max(0, state.energy - energyCost);
    }

    state.playerX = nx;
    state.playerY = ny;
    state.dayTurn += 1;
    state.moveCount = (state.moveCount || 0) + 1;

    if (isDesperationStep) {
      state.warmth = Math.max(0, state.warmth - 15);
      appendLog(
        lang === "en"
          ? "⚠️ EXHAUSTION! You push forward with zero energy through the deep drifts (-15% Body Warmth)!"
          : "⚠️ ÉNERGIE ÉPUISÉE ! Vous avancez à bout de forces dans la neige (-15% Chaleur corporelle) !"
      );
    }

    if (!state.isBlizzard && state.dayTurn > 4 && state.dayTurn % 11 === 0) {
      state.isBlizzard = true;
      state.blizzardTurnsLeft = 3;
      appendLog("❄️🌪️ ALERTE BLIZZARD ! Une tempête glaciale féroce balaye la vallée ! Abritez-vous en forêt ou près d'un feu !");
    } else if (state.isBlizzard) {
      state.blizzardTurnsLeft = Math.max(0, (state.blizzardTurnsLeft || 1) - 1);
      if (state.blizzardTurnsLeft === 0) {
        state.isBlizzard = false;
        appendLog("🌤️ Le blizzard faiblit enfin... La tempête laisse place au calme givré de l'Aube.");
      }
    }

    const isBaseCamp = nx === 10 && ny === 18;
    if (targetTile?.hasCampfire || isBaseCamp) {
      state.warmth = 100;
      state.energy = Math.min(state.maxEnergy, state.energy + 5);

      const isSanctuaryTile = targetTile?.biome === "journal";
      const isJournalRead = Boolean(targetTile?.journalId && state.collectedJournals.includes(targetTile.journalId));

      if (!state.inventory.hasTorch && !state.inventory.lantern && !state.inventory.emberTorch) {
        state.inventory.hasTorch = true;
        if (isBaseCamp) {
          appendLog(isBaseCamp ? "⛺ Vous reprenez des forces au campement de départ (+5 Énergie, chaleur 100%) !" : "🔥 Vous rallumez votre torche auprès du feu de camp (+5 Énergie, chaleur 100%) !");
        } else if (isSanctuaryTile && isJournalRead) {
          appendLog(lang === "en"
            ? "🔥📜 You relight your torch at the Sanctuary campfire (Note already transcribed). (+5 Energy, 100% Warmth)!"
            : "🔥📜 Vous rallumez votre torche au feu du Sanctuaire d'archives (Note déjà consignée). (+5 Énergie, chaleur 100%) !");
        } else {
          appendLog("🔥 Vous rallumez votre torche auprès du feu de camp (+5 Énergie, chaleur 100%) !");
        }
      } else if (targetTile?.hasCampfire && isSanctuaryTile && isJournalRead) {
        appendLog(lang === "en"
          ? "🔥📜 You halt at the Sanctuary campfire (Note already transcribed). (+5 Energy, 100% Warmth)!"
          : "🔥📜 Vous faites halte au feu de camp du Sanctuaire d'archives (Note déjà consignée). (+5 Énergie, chaleur 100%) !");
      }
    } else {
      const hasWarmSource = state.inventory.lantern || state.inventory.hasTorch || state.inventory.emberTorch;
      const isHarshTile = targetTile?.resourceRemaining === 0 || targetTile?.biome === "bridge";
      
      let coldDrain = isHarshTile ? 8 : 6;
      if (hasWarmSource) {
        coldDrain = isHarshTile ? 4 : 3;
      }

      if (state.isBlizzard && targetTile?.biome !== "forest") {
        if (!state.inventory.lantern) {
          coldDrain += 3;
        }
      }

      // Toundra du Grand Froid (Approche du Phare au Nord, y <= 5)
      if (ny <= 5 && !targetTile?.hasCampfire) {
        coldDrain += 2;
      }

      if (state.inventory.winterCloak) {
        coldDrain = Math.max(1, Math.round(coldDrain / 2));
      }

      state.warmth = Math.max(0, state.warmth - coldDrain - iceFordPenaltyWarmth);
      state.energy = Math.max(0, state.energy - iceFordPenaltyEnergy);
    }

    // Consommation passive de carburant pour Lanterne Éternelle et Torche de Braises (tous les 18 pas)
    if (state.inventory.lantern || state.inventory.emberTorch) {
      if (state.inventory.torchFuel === undefined) {
        state.inventory.torchFuel = 18;
      }
      state.inventory.torchFuel -= 1;

      if (state.inventory.torchFuel <= 0) {
        if (state.inventory.fibers > 0) {
          state.inventory.fibers -= 1;
          state.inventory.torchFuel = 18;
          appendLog(lang === "en"
            ? (state.inventory.lantern ? "🏮 The Lantern wick is replaced with 1 Fiber (-1 Fiber, +18 burn steps)." : "🔥 The torch embers are stoked with 1 Fiber (-1 Fiber, +18 burn steps).")
            : (state.inventory.lantern ? "🏮 La mèche de la Lanterne est renouvelée avec 1 Fibre (-1 Fibre, +18 pas de flamme)." : "🔥 Les braises de votre torche sont attisées avec 1 Fibre (-1 Fibre, +18 pas de flamme)."));
        } else if (state.inventory.wood > 0) {
          state.inventory.wood -= 1;
          state.inventory.torchFuel = 18;
          appendLog(lang === "en"
            ? (state.inventory.lantern ? "🏮 The Lantern is replenished with 1 Wood (-1 Wood, +18 burn steps)." : "🔥 The torch is fed with 1 Wood (-1 Wood, +18 burn steps).")
            : (state.inventory.lantern ? "🏮 La Lanterne est alimentée avec 1 Bois de réserve (-1 Bois, +18 pas de flamme)." : "🔥 Les braises de la torche sont nourries avec 1 Bois (-1 Bois, +18 pas de flamme)."));
        } else {
          state.inventory.torchFuel = 0;
          appendLog(lang === "en"
            ? (state.inventory.lantern ? "⚠️ Out of fuel (0 Fiber, 0 Wood), the Lantern dims! Vision drops to 1 tile!" : "⚠️ Out of fuel (0 Fiber, 0 Wood), the Ember Torch dims to 1 tile!")
            : (state.inventory.lantern ? "⚠️ Faute de combustible (0 Fibre, 0 Bois), la Lanterne s'étouffe ! Votre vision baisse à 1 case !" : "⚠️ Faute de combustible (0 Fibre, 0 Bois), la Torche de Braises s'affaiblit à 1 case !"));
        }
      }
    }

    if (state.warmth <= 0 && state.energy <= 0 && !isBaseCamp && !targetTile?.hasCampfire) {
      // Déclenchement de l'évanouissement : le joueur est terrassé
      const manhattanDist = Math.abs(nx - 10) + Math.abs(ny - 18);
      state.isFainted = true;
      state.faintPenaltySteps = Math.max(1, manhattanDist);
      state.faintLoreIndex = Math.floor(Math.random() * 4);
      appendLog(
        lang === "en"
          ? `❄️💀 BLACKOUT! Piercing frost and total fatigue strike you down at (${nx}, ${ny})!`
          : `❄️💀 ÉVANOUISSEMENT ! Le froid polaire et l'épuisement vous terrassent au sol en (${nx}, ${ny}) !`
      );
    } else if (state.warmth <= 0) {
      appendLog("❄️ HYPOTHERMIE SÉVÈRE ! Vous grelottez, chaque pas coûte 3 Énergie ! Trouvez un feu vite !");
    } else if (state.warmth < 25 && state.warmth + (targetTile?.hasCampfire || isBaseCamp ? 0 : 3) >= 25) {
      appendLog("🥶 Le froid glacial s'infiltre... Vos mouvements vous coûtent 2 Énergie.");
    }

    // Bourrasque imprévisible :
    // - Torche Végétale : 8% de base (22% en blizzard)
    // - Torche de Braises : très résistante (seulement 2% de risque au vent)
    // - Lanterne Éternelle : immunité totale aux bourrasques !
    if (state.inventory.lantern) {
      // La lanterne ne s'éteint jamais au vent
    } else if (state.inventory.emberTorch) {
      const hasFuel = state.inventory.torchFuel === undefined || state.inventory.torchFuel > 0;
      if (hasFuel && Math.random() < 0.02) {
        appendLog(lang === "en"
          ? "💨 A violent gale shakes your glowing embers, but the alchemical core holds fast!"
          : "💨 Une violente rafale fait vaciller vos braises ardentes mais le foyer résiste vaillamment !");
      }
    } else if (state.inventory.hasTorch) {
      const gustChance = Math.random();
      const threshold = state.isBlizzard ? 0.22 : 0.08;
      if (gustChance < threshold) {
        state.inventory.hasTorch = false;
        appendLog(lang === "en" ? "💨 A fierce gust blows out your torch! Cold rushes in and fog closes around you!" : "💨 Une violente bourrasque souffle et ÉTEINT votre torche ! Le froid pénètre et la brume se referme !");
      }
    }

    revealTiles(nx, ny);

    if (!state.heardNotesNearby) {
      state.heardNotesNearby = [];
    }

    for (let jid = 1; jid <= 4; jid++) {
      if (state.collectedJournals.includes(jid)) continue;
      for (const [, t] of Object.entries(state.tiles)) {
        if (t.biome === "journal" && t.journalId === jid) {
          const isNoteTileRevealed = state.exploredTiles.includes(`${t.x},${t.y}`);
          // On n'alerte que si la case de la note est encore cachée dans le brouillard
          if (!isNoteTileRevealed) {
            const dist = Math.abs(t.x - nx) + Math.abs(t.y - ny);
            if (dist > 0 && dist <= 4) {
              // Ne jouer le son et n'afficher le murmure que la première fois pour chaque note !
              if (!state.heardNotesNearby.includes(jid)) {
                state.heardNotesNearby.push(jid);
                if (lang === "en") {
                  const dirX = t.x > nx ? "East" : t.x < nx ? "West" : "";
                  const dirY = t.y > ny ? "South" : t.y < ny ? "North" : "";
                  const dir = [dirY, dirX].filter(Boolean).join("-") || "nearby";
                  appendLog(`📜✨ The wind carries a parchment whisper toward the ${dir} (~${dist} tiles away)...`);
                } else {
                  const dirX = t.x > nx ? "l'Est" : t.x < nx ? "l'Ouest" : "";
                  const dirY = t.y > ny ? "le Sud" : t.y < ny ? "le Nord" : "";
                  const dir = [dirY, dirX].filter(Boolean).join("-") || "tout près";
                  appendLog(`📜✨ Le vent apporte un murmure de parchemin vers ${dir} (à ~${dist} cases)...`);
                }
              }
            }
          }
          break;
        }
      }
    }

    if (targetTile && targetTile.biome === "ruins" && targetTile.hasCache) {
      targetTile.hasCache = false;
      const lootType = Math.random();
      if (lootType < 0.4) {
        state.inventory.berries += 4;
        state.inventory.wood += 3;
        appendLog("📦 Cache de survivants trouvée sous les pierres ! (+4 Baies de conserve, +3 Bois sec)");
      } else if (lootType < 0.75) {
        state.inventory.iron += 2;
        state.inventory.fibers += 3;
        appendLog("📦 Coffre scellé découvert dans les décombres ! (+2 Fer ouvré, +3 Fibres tressées)");
      } else {
        state.inventory.woodenBridges += 1;
        appendLog("📦 Vestiges d'un abri : Vous récupérez un Pont en bois démonté prêt à l'emploi !");
      }
    }

    if (targetTile && targetTile.biome === "journal" && targetTile.journalId) {
      const jid = targetTile.journalId;
      if (!state.collectedJournals.includes(jid)) {
        state.collectedJournals.push(jid);
        const frag = JOURNAL_FRAGMENTS[jid];
        appendLog(`📜 Fragment découvert : "${frag.title}" à ${frag.locationName} ! (${state.collectedJournals.length}/4)`);
      }
    }

    if (nx === LIGHTHOUSE_POS.x && ny === LIGHTHOUSE_POS.y) {
      if (state.collectedJournals.length >= 4 && !state.lighthouseLit) {
        appendLog("✨ Vous êtes au pied du grand Phare avec les 4 fragments ! Vous pouvez embraser la flamme de l'Aube !");
      } else if (!state.lighthouseLit) {
        appendLog(`Le Phare est gelé et silencieux. Il vous manque encore ${4 - state.collectedJournals.length} fragment(s) de journal pour comprendre le rituel.`);
      }
    }
  } else if (action === "gather") {
    const currentTileKey = `${state.playerX},${state.playerY}`;
    const tile = state.tiles[currentTileKey];

    if (!tile) return { success: false, error: "Case inconnue." };
    if (tile.resourceRemaining <= 0) {
      const isBase = state.playerX === 10 && state.playerY === 18;
      const hasWarmthSecurity = tile.hasCampfire || isBase;
      const isAgony = state.inventory.wood === 0 && !hasWarmthSecurity && state.warmth < 30;

      if (tile.biome === "river" || tile.biome === "ice_ford") {
        appendLog(lang === "en" ? "Cannot scavenge in the freezing waters." : "Impossible de fouiller l'eau glaciale.");
        return { success: false, error: "Zone inexploitable." };
      }

      if (tile.scavenged) {
        appendLog(lang === "en" ? "The snow on this tile has already been dug and sifted through." : "La neige sur cette case a déjà été fouillée et retournée de fond en comble.");
        return { success: false, error: "Case déjà fouillée." };
      }

      if (!isAgony) {
        appendLog(lang === "en" ? "This area has already been stripped of natural resources." : "Cette zone a déjà été dépouillée de ses richesses naturelles.");
        return { success: false, error: "Zone épuisée." };
      }

      if (state.energy < 6) {
        appendLog(lang === "en" ? "Too exhausted to dig through freezing snow (6 Energy required)." : "Trop épuisé(e) pour fouiller la neige gelée (6 Énergie requise).");
        return { success: false, error: "Pas assez d'énergie (6 requis)." };
      }

      tile.scavenged = true;
      state.energy -= 6;
      state.warmth = Math.max(0, state.warmth - 5);

      const scavengeRoll = Math.random();
      if (scavengeRoll < 0.45) {
        state.inventory.wood += 1;
        appendLog(lang === "en"
          ? "❄️ AGONY: Scraping through hardened snow with numb hands (-5% Warmth), you pry loose dead twigs (+1 Wood)!"
          : "❄️ AGONIE : En grattant la neige durcie de vos mains gelées (-5% Chaleur), vous arrachez quelques brindilles mortes (+1 Bois) !");
      } else if (scavengeRoll < 0.85) {
        state.inventory.fibers += 1;
        appendLog(lang === "en"
          ? "❄️ AGONY: Beneath the frost layer (-5% Warmth), you pull free a clump of dried moss (+1 Fiber)!"
          : "❄️ AGONIE : Sous la couche de givre (-5% Chaleur), vous dégagez une touffe de mousse sèche (+1 Fibre) !");
      } else {
        appendLog(lang === "en"
          ? "❄️ AGONY: You frantically dig through frozen snow (-5% Warmth)... but find only frozen earth."
          : "❄️ AGONIE : Vous fouillez désespérément la neige glacée (-5% Chaleur)... mais ne trouvez que de la terre gelée.");
      }

      saveLocalGameState(state);
      return { success: true, state };
    }

    if (state.energy < 2) {
      appendLog("Trop fatigué(e) pour récolter. Reposez-vous auprès d'un feu.");
      return { success: false, error: "Pas assez d'énergie (2 requis)." };
    }

    state.energy -= 2;
    tile.resourceRemaining -= 1;

    if (tile.biome === "forest") {
      const hasAxe = state.inventory.stoneAxe;
      const gain = hasAxe ? 4 : 2;
      state.inventory.wood += gain;
      if (hasAxe) {
        state.inventory.axeDurability = (state.inventory.axeDurability ?? 8) - 1;
        if (state.inventory.axeDurability <= 0) {
          state.inventory.stoneAxe = false;
          state.inventory.axeDurability = undefined;
          appendLog(lang === "en" ? "🪓 CRACK! Your Stone Axe shattered from wear!" : "🪓 CRAC ! Votre Hache en pierre s'est brisée d'usure !");
        }
      }
      appendLog(lang === "en" ? `🌲 You chop dry timber (+${gain} Wood).` : `🌲 Vous abattez du bois sec (+${gain} Bois).`);
    } else if (tile.biome === "rock") {
      const hasPickaxe = state.inventory.ironPickaxe;
      const stoneGain = hasPickaxe ? 4 : 2;
      state.inventory.stone += stoneGain;
      if (Math.random() > 0.4 || hasPickaxe) {
        state.inventory.iron += 1;
        appendLog(lang === "en" ? `⛏️ You break apart the ore-rich rock (+${stoneGain} Stone, +1 Iron).` : `⛏️ Vous brisez la roche (+${stoneGain} Pierre, +1 Fer).`);
      } else {
        appendLog(lang === "en" ? `🪨 You gather solid stone (+${stoneGain} Stone).` : `🪨 Vous ramassez de la pierre solide (+${stoneGain} Pierre).`);
      }
      if (hasPickaxe) {
        state.inventory.pickaxeDurability = (state.inventory.pickaxeDurability ?? 8) - 1;
        if (state.inventory.pickaxeDurability <= 0) {
          state.inventory.ironPickaxe = false;
          state.inventory.pickaxeDurability = undefined;
          appendLog(lang === "en" ? "⛏️ SNAP! Your Iron Pickaxe broke after heavy mining!" : "⛏️ CRAC ! Votre Pioche en fer s'est rompue sous l'effort !");
        }
      }
    } else if (tile.biome === "clearing") {
      state.inventory.berries += 2;
      state.inventory.fibers += 2;
      appendLog(lang === "en" ? "🌿 You forage berries and wild plant fibers (+2 Berries, +2 Fibers)." : "🌿 Vous cueillez des fruits et fibres d'herbes (+2 Baies, +2 Fibres).");
    } else if (tile.biome === "ruins") {
      const hasPickaxe = state.inventory.ironPickaxe;
      const ironGain = hasPickaxe ? 3 : 2;
      state.inventory.iron += ironGain;
      state.inventory.stone += 1;
      if (hasPickaxe) {
        state.inventory.pickaxeDurability = (state.inventory.pickaxeDurability ?? 8) - 1;
        if (state.inventory.pickaxeDurability <= 0) {
          state.inventory.ironPickaxe = false;
          state.inventory.pickaxeDurability = undefined;
          appendLog(lang === "en" ? "⛏️ SNAP! Your Iron Pickaxe broke in the ruins!" : "⛏️ CRAC ! Votre Pioche en fer s'est rompue dans les décombres !");
        }
      }
      appendLog(lang === "en" ? `🏛️ You excavate ancient masonry (+${ironGain} Iron, +1 Stone).` : `🏛️ Vous fouillez les décombres anciens (+${ironGain} Fer, +1 Pierre).`);
    } else {
      appendLog(lang === "en" ? "Nothing of particular interest to harvest here." : "Rien de particulier à récolter ici.");
    }
  } else if (action === "craft") {
    const { recipeId } = payload || {};
    const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);

    if (!recipe) return { success: false, error: "Recette inexistante." };

    const inv = state.inventory;
    const cost = recipe.cost;
    if (
      (cost.wood && inv.wood < cost.wood) ||
      (cost.stone && inv.stone < cost.stone) ||
      (cost.iron && inv.iron < cost.iron) ||
      (cost.fibers && inv.fibers < cost.fibers) ||
      (cost.berries && inv.berries < cost.berries)
    ) {
      appendLog(`Ressources insuffisantes pour fabriquer : ${recipe.name}.`);
      return { success: false, error: "Ressources insuffisantes." };
    }

    if (cost.wood) inv.wood -= cost.wood;
    if (cost.stone) inv.stone -= cost.stone;
    if (cost.iron) inv.iron -= cost.iron;
    if (cost.fibers) inv.fibers -= cost.fibers;
    if (cost.berries) inv.berries -= cost.berries;

    if (recipe.id === "campfire") {
      const currentKey = `${state.playerX},${state.playerY}`;
      const currentTile = state.tiles[currentKey];
      currentTile.hasCampfire = true;
      state.energy = Math.min(state.maxEnergy, state.energy + 40);
      state.warmth = 100;
      inv.hasTorch = true;
      revealTiles(state.playerX, state.playerY);
      appendLog("🔥 Vous dressez un feu de camp (+40 Énergie, chaleur 100%) et rallumez votre torche !");

      // Si un fragment de journal se trouve sur cette case et n'est pas encore ramassé, le feu le dégage immédiatement
      if (currentTile && currentTile.biome === "journal" && currentTile.journalId) {
        const jid = currentTile.journalId;
        if (!state.collectedJournals.includes(jid)) {
          state.collectedJournals.push(jid);
          const frag = JOURNAL_FRAGMENTS[jid];
          appendLog(lang === "en" ? `📜 The fire melts the snow! Fragment recovered: "${frag.titleEn || frag.title}" (${state.collectedJournals.length}/4)` : `📜 La chaleur du feu fait fondre la neige ! Fragment récupéré : "${frag.title}" (${state.collectedJournals.length}/4)`);
        }
      }
    } else if (recipe.id === "beacon") {
      const currentKey = `${state.playerX},${state.playerY}`;
      state.tiles[currentKey].hasBeacon = true;
      appendLog("🚩 Vous plantez une balise de signalisation ! Elle reste visible à travers le brouillard.");
    } else if (recipe.id === "stone_axe") {
      inv.stoneAxe = true;
      inv.axeDurability = 8;
      appendLog(lang === "en" ? "🪓 You forge a sturdy Stone Axe (8 uses). Timber yields are doubled!" : "🪓 Vous forgez une Hache en pierre (8 usages). Le bois cède deux fois plus vite !");
    } else if (recipe.id === "iron_pickaxe") {
      inv.ironPickaxe = true;
      inv.pickaxeDurability = 8;
      appendLog(lang === "en" ? "⛏️ You craft a sharp Iron Pickaxe (8 uses). Ore and stone yields are increased!" : "⛏️ Vous assemblez une Pioche en fer acérée (8 usages). La roche et le fer n'ont plus de secret !");
    } else if (recipe.id === "snowshoes") {
      inv.snowshoes = true;
      appendLog("🎿 Vous assemblez des Raquettes à neige. Vos pas dans la poudreuse vous coûtent bien moins d'efforts !");
    } else if (recipe.id === "winter_cloak") {
      inv.winterCloak = true;
      appendLog("🧥 Vous revêtez le Manteau Polaire renforcé. La morsure du froid est atténuée de moitié !");
    } else if (recipe.id === "ember_torch") {
      inv.emberTorch = true;
      inv.hasTorch = true;
      inv.torchFuel = 18;
      revealTiles(state.playerX, state.playerY);
      appendLog(lang === "en"
        ? "🔥 You kindle the alchemical Ember Torch (18 burn steps). Wind can barely touch it!"
        : "🔥 Vous embrasez la Torche de Braises alchimique (18 pas de combustible). Le vent n'a presque plus de prise !");
    } else if (recipe.id === "wooden_bridge") {
      inv.woodenBridges += 1;
      appendLog("🪵 Vous charpentez un Pont en bois démontable, prêt pour la rivière.");
    } else if (recipe.id === "lantern") {
      inv.lantern = true;
      inv.torchFuel = 18;
      revealTiles(state.playerX, state.playerY);
      appendLog(lang === "en"
        ? "🏮 You illuminate the Eternal Lantern (18 burn steps). Its steady golden glow parts shadows 2 tiles away!"
        : "🏮 Vous allumez la Lanterne Éternelle (18 pas de combustible). Sa clarté dorée et inébranlable disperse les ombres à 2 cases !");
    } else if (recipe.id === "torch") {
      inv.hasTorch = true;
      revealTiles(state.playerX, state.playerY);
      appendLog("🔦 Vous fabriquez une torche. Votre champ de vision s'élargit !");
    } else if (recipe.id === "berry_snack") {
      if (state.isBlizzard) {
        state.energy = Math.min(state.maxEnergy, state.energy + 8);
        state.warmth = Math.max(0, state.warmth - 10);
        appendLog(
          lang === "en"
            ? "❄️🫐 Frozen berries! Chewing bitter ice crystals gives little stamina (+8 Energy) and chills your core (-10% Warmth)!"
            : "❄️🫐 Baies gelées par le blizzard ! Mâcher des glaçons amers vous nourrit peu (+8 Énergie) et vous glace le sang (-10% Chaleur) !"
        );
      } else {
        state.energy = Math.min(state.maxEnergy, state.energy + 15);
        state.warmth = Math.min(100, state.warmth + 5);
        appendLog(
          lang === "en"
            ? "🫐 You chew a handful of wild berries (+15 Energy, +5% Warmth)."
            : "🫐 Vous savourez une poignée de baies sauvages (+15 Énergie, +5% Chaleur)."
        );
      }
    }
  } else if (action === "rest") {
    const currentTileKey = `${state.playerX},${state.playerY}`;
    const tile = state.tiles[currentTileKey];
    const isBase = state.playerX === 10 && state.playerY === 18;
    if (!tile?.hasCampfire && !isBase) {
      return { success: false, error: "Vous ne pouvez vous reposer qu'auprès d'un feu de camp ou au campement." };
    }
    state.energy = Math.min(state.maxEnergy, state.energy + 15);
    state.warmth = 100;
    state.dayTurn += 1;
    revealTiles(state.playerX, state.playerY);

    const isSanctuaryTile = tile?.biome === "journal";
    const isJournalRead = Boolean(tile?.journalId && state.collectedJournals.includes(tile.journalId));
    if (isSanctuaryTile && isJournalRead) {
      appendLog(lang === "en"
        ? "🔥📜 You rest by the Sanctuary fire (+15 Energy, 100% Warmth). The transcribed note remains safe in your pack."
        : "🔥📜 Vous vous reposez au feu du Sanctuaire d'archives (+15 Énergie, chaleur 100%). La note archivée est en sécurité dans votre sac.");
    } else {
      appendLog("🔥 Vous vous reposez auprès des braises chaudes (+15 Énergie, chaleur 100%).");
    }
  } else if (action === "light_lighthouse") {
    if (state.playerX !== LIGHTHOUSE_POS.x || state.playerY !== LIGHTHOUSE_POS.y) {
      return { success: false, error: "Vous devez être sur la case du Phare (10, 1)." };
    }

    if (state.collectedJournals.length < 4) {
      return { success: false, error: "Il vous faut les 4 fragments du journal pour allumer le Phare." };
    }

    state.lighthouseLit = true;
    const allTiles: string[] = [];
    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        allTiles.push(`${x},${y}`);
      }
    }
    state.exploredTiles = allTiles;
    appendLog("🔥✨ LE PHARE DE L'AUBE EST EMBRASÉ ! Une colonne de flamme s'élance vers les nuages ! La brume s'évanouit et le givre cède la place au printemps !");
  } else if (action === "rescue_recover") {
    // Rapatriement au camp de base
    const penalty = state.faintPenaltySteps || (Math.abs(state.playerX - 10) + Math.abs(state.playerY - 18));
    const mythList = FAINT_MYTHS[lang] || FAINT_MYTHS.fr;
    const myth = mythList[(state.faintLoreIndex ?? 0) % mythList.length] || mythList[0];
    state.playerX = 10;
    state.playerY = 18;
    state.moveCount = (state.moveCount || 0) + penalty;
    state.energy = Math.min(state.maxEnergy, 30);
    state.warmth = 100;
    state.isFainted = false;
    state.faintPenaltySteps = undefined;
    state.faintLoreIndex = undefined;
    // Kit d'urgence de secours : s'assurer que le joueur a au moins de quoi se chauffer/survivre
    state.inventory.wood = Math.max(state.inventory.wood, 3);
    state.inventory.stone = Math.max(state.inventory.stone, 2);
    state.inventory.fibers = Math.max(state.inventory.fibers, 2);

    // Régénération partielle de la nature autour du campement de départ
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const key = `${10 + dx},${18 + dy}`;
        const t = state.tiles[key];
        if (t && (t.biome === "forest" || t.biome === "clearing")) {
          t.resourceRemaining = Math.max(t.resourceRemaining, 1);
        }
      }
    }

    if (lang === "en") {
      appendLog(`${myth.logText} (+${penalty} moves penalty). The hearth embers restore your vigor (+30 Energy, 100% Warmth).`);
    } else {
      appendLog(`${myth.logText} (+${penalty} pas de pénalité). Les braises raniment votre être (+30 Énergie, 100% Chaleur).`);
    }
  }

  saveLocalGameState(state);
  return { success: true, state };
}

const LEADERBOARD_KEY = "braises_leaderboard_v3";
const FIREBASE_DB_URL = "https://les-braises-de-laube-default-rtdb.firebaseio.com/scores.json";

export async function fetchGlobalOrLocalLeaderboard(): Promise<any[]> {
  // 1. Essayer Firebase Realtime Database
  try {
    const res = await fetch(FIREBASE_DB_URL);
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data === "object") {
        const list = Object.entries(data).map(([key, val]: [string, any]) => ({
          id: key,
          player_name: val.player_name || "Voyageur",
          moves: Number(val.moves) || 999,
          created_at: val.created_at || Date.now(),
        }));
        list.sort((a, b) => a.moves - b.moves);
        return list.slice(0, 25);
      }
    }
  } catch (e) {
    // Si hors-ligne ou erreur, passer au stockage local
  }

  // 2. Fallback stockage local si échec réseau
  return loadLocalLeaderboard();
}

export async function saveGlobalScore(name: string, moves: number): Promise<any[]> {
  const cleanName = (name || "Voyageur").trim().slice(0, 30);
  
  // Toujours sauvegarder en local d'abord
  const localList = saveLocalScore(cleanName, moves);

  // Puis pousser vers Firebase Realtime Database
  try {
    await fetch(FIREBASE_DB_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        player_name: cleanName,
        moves,
        created_at: Date.now(),
      }),
    });
    // Rafraîchir les scores mondiaux
    return await fetchGlobalOrLocalLeaderboard();
  } catch (e) {
    console.warn("Échec de la publication Firebase, score gardé en local:", e);
  }

  return localList;
}

export function loadLocalLeaderboard() {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error(e);
  }
  return [];
}

export function saveLocalScore(name: string, moves: number) {
  const current = loadLocalLeaderboard();
  const cleanName = (name || "Voyageur").trim().slice(0, 30);
  const existingIdx = current.findIndex((e: any) => e.player_name.toLowerCase() === cleanName.toLowerCase());
  if (existingIdx >= 0) {
    if (moves < current[existingIdx].moves) {
      current[existingIdx].moves = moves;
      current[existingIdx].created_at = Date.now();
    }
  } else {
    current.push({
      id: Date.now(),
      player_name: cleanName,
      moves,
      created_at: Date.now(),
    });
  }
  current.sort((a: any, b: any) => a.moves - b.moves);
  if (typeof window !== "undefined") {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(current.slice(0, 25)));
  }
  return current.slice(0, 25);
}
