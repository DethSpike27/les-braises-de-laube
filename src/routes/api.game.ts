import { createFileRoute } from "@tanstack/react-router";
import { getGameSave, saveGameSave, getUserIdFromRequest, extractFirstName } from "../game/db";
import { createInitialGameState, MAP_SIZE, LIGHTHOUSE_POS, JOURNAL_FRAGMENTS } from "../game/gameState";
import type { GameState } from "../game/gameState";
import { CRAFTING_RECIPES } from "../game/crafting";
import { FAINT_MYTHS } from "../game/i18n";

export const Route = createFileRoute("/api/game")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const userId = getUserIdFromRequest(request);
          const firstName = extractFirstName(userId, request);
          const state = await getGameSave(userId);
          return new Response(JSON.stringify({ success: true, userId, firstName, state }), {
            headers: { "Content-Type": "application/json" },
          });
        } catch (err: any) {
          return new Response(JSON.stringify({ success: false, error: err.message }), {
            headers: { "Content-Type": "application/json" },
            status: 500,
          });
        }
      },
      POST: async ({ request }) => {
        try {
          const userId = getUserIdFromRequest(request);
          const body = await request.json() as { action: string; payload?: any };
          const { action, payload } = body;

          let state = await getGameSave(userId);

          const appendLog = (msg: string) => {
            state.logs.unshift(msg);
            if (state.logs.length > 50) {
              state.logs.pop();
            }
          };

          if (action === "sync" && payload?.state) {
            // Sauvegarde de synchronisation directe transmise par le client autonome
            const incomingState = payload.state;
            await saveGameSave(userId, incomingState);
            return new Response(JSON.stringify({ success: true, state: incomingState }), {
              headers: { "Content-Type": "application/json" },
            });
          }

          if (action === "reset") {
            state = createInitialGameState();
            appendLog("Une nouvelle expédition commence dans les brumes...");
            await saveGameSave(userId, state);
            return new Response(JSON.stringify({ success: true, state }), {
              headers: { "Content-Type": "application/json" },
            });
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

            // Brouillard dynamique (La brume rampante se referme avec le temps) :
            // Toutes les cases explorées distantes de plus de (visionRadius + 3) cases du joueur
            // ont une chance de se ré-obscurcir progressivement, SAUF :
            // - Les cases avec un feu de camp actif (hasCampfire)
            // - Les cases avec une balise de repère (hasBeacon)
            // - La case du Phare (10, 1) ou la case de départ (10, 18)
            // - Si le Phare a déjà été allumé (dans ce cas toute la carte reste révélée)
            if (!state.lighthouseLit && explored.size > 25) {
              const toRemove: string[] = [];
              for (const key of explored) {
                const [txStr, tyStr] = key.split(",");
                const tx = Number(txStr);
                const ty = Number(tyStr);

                // Exceptions protégées contre le brouillard
                if (tx === LIGHTHOUSE_POS.x && ty === LIGHTHOUSE_POS.y) continue;
                if (tx === 10 && ty === 18) continue;
                const tileObj = state.tiles[key];
                if (tileObj && (tileObj.hasCampfire || tileObj.hasBeacon)) continue;

                const dist = Math.max(Math.abs(tx - px), Math.abs(ty - py));
                if (dist > visionRadius + 2) {
                  // Probabilité progressive de ré-engloutissement par le brouillard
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
            // Empêcher les déplacements si la partie est terminée
            if (state.lighthouseLit) {
              await saveGameSave(userId, state);
              return new Response(JSON.stringify({ success: false, error: "La quête est accomplie ! Le Phare de l'Aube est embrasé.", state }), {
                headers: { "Content-Type": "application/json" },
                status: 200,
              });
            }

            const { dx, dy, targetX, targetY } = payload as { dx?: number; dy?: number; targetX?: number; targetY?: number };
            let nx = state.playerX;
            let ny = state.playerY;

            if (targetX !== undefined && targetY !== undefined) {
              // Déplacement au clic : doit être adjacent (dx, dy max 1)
              const diffX = targetX - state.playerX;
              const diffY = targetY - state.playerY;
              if (Math.abs(diffX) > 1 || Math.abs(diffY) > 1 || (diffX === 0 && diffY === 0)) {
                await saveGameSave(userId, state);
                return new Response(JSON.stringify({ success: false, error: "Déplacement uniquement vers une case adjacente.", state }), {
                  headers: { "Content-Type": "application/json" },
                  status: 200,
                });
              }
              nx = targetX;
              ny = targetY;
            } else if (dx !== undefined && dy !== undefined) {
              nx = state.playerX + dx;
              ny = state.playerY + dy;
            }

            // Vérification limites
            if (nx < 0 || nx >= MAP_SIZE || ny < 0 || ny >= MAP_SIZE) {
              await saveGameSave(userId, state);
              return new Response(JSON.stringify({ success: false, error: "Vous ne pouvez pas sortir des terres d'Aube-Céleste.", state }), {
                headers: { "Content-Type": "application/json" },
                status: 200,
              });
            }

            const targetTileKey = `${nx},${ny}`;
            const targetTile = state.tiles[targetTileKey];

            // Rivière : infranchissable sauf si on pose un pont ou pont existant
            if (targetTile && targetTile.biome === "river") {
              if (state.inventory.woodenBridges > 0) {
                state.inventory.woodenBridges -= 1;
                targetTile.biome = "bridge";
                appendLog(`Vous jetez un pont de bois sur les flots tumultueux en (${nx}, ${ny}).`);
              } else {
                appendLog("L'eau glaciale est trop tumultueuse pour traverser ! Fabriquez un Pont en bois ou cherchez un Gué Gelé.");
                await saveGameSave(userId, state);
                return new Response(JSON.stringify({ success: false, error: "Rivière infranchissable sans Pont en bois.", state }), {
                  headers: { "Content-Type": "application/json" },
                  status: 200,
                });
              }
            }

            // Gué gelé naturel : traversée précaire et dangereuse sans pont
            let iceFordPenaltyWarmth = 0;
            let iceFordPenaltyEnergy = 0;
            if (targetTile && targetTile.biome === "ice_ford") {
              if (state.inventory.woodenBridges > 0) {
                // Si le joueur a un pont, il sécurise le gué
                state.inventory.woodenBridges -= 1;
                targetTile.biome = "bridge";
                appendLog(`Vous sécurisez le gué gelé avec un pont de bois solide en (${nx}, ${ny}).`);
              } else {
                // Traversée périlleuse sur la glace craquante
                iceFordPenaltyWarmth = 35;
                iceFordPenaltyEnergy = 8;
                appendLog("🧊 CRAC ! La glace cède sous vos pas dans le Gué Gelé ! L'eau glaciale s'engouffre (-35% Chaleur, -8 Énergie) !");
              }
            }

            // Coût en énergie : 1 de base (ou réduit par les raquettes), ou 3 si en hypothermie sévère (Chaleur <= 0), 2 si transi de froid (Chaleur < 25%)
            const isBaseCamp = nx === 10 && ny === 18;
            const isFreezing = state.warmth <= 0;
            const isChilly = state.warmth < 25;
            let energyCost = isFreezing ? 3 : isChilly ? 2 : 1;

            if (state.isBlizzard && targetTile?.biome !== "forest" && !targetTile?.hasCampfire && !isBaseCamp) {
              energyCost += 1;
            }

            // Raquettes à neige : 1 pas sur deux ne coûte rien en temps normal (ou réduit les coûts sévères de 1)
            if (state.inventory.snowshoes) {
              if (energyCost > 1) {
                energyCost = Math.max(1, energyCost - 1);
              } else if ((state.moveCount || 0) % 2 === 1) {
                energyCost = 0; // Pas gratuit grâce aux raquettes !
              }
            }

            let isDesperationStep = false;
            if (state.energy < energyCost) {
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
              appendLog("⚠️ ÉNERGIE ÉPUISÉE ! Vous avancez à bout de forces dans la neige (-15% Chaleur corporelle) !");
            }

            // Gestion de l'événement Blizzard périodique :
            // Tous les 10 à 12 tours, un blizzard se déclare pour 3 tours !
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

            // Dégradation de la chaleur :
            // Case avec feu de camp ou camp de base de départ (10, 18) = réchauffe à 100% et restaure l'énergie
            if (targetTile?.hasCampfire || isBaseCamp) {
              state.warmth = 100;
              state.energy = Math.min(state.maxEnergy, state.energy + 5);

              const isSanctuaryTile = targetTile?.biome === "journal";
              const isJournalRead = Boolean(targetTile?.journalId && state.collectedJournals.includes(targetTile.journalId));

              if (!state.inventory.hasTorch && !state.inventory.lantern && !state.inventory.emberTorch) {
                state.inventory.hasTorch = true;
                if (isBaseCamp) {
                  appendLog("⛺ Vous reprenez des forces au campement de départ (+5 Énergie, chaleur 100%) !");
                } else if (isSanctuaryTile && isJournalRead) {
                  appendLog("🔥📜 Vous rallumez votre torche au feu du Sanctuaire d'archives (Note déjà consignée). (+5 Énergie, chaleur 100%) !");
                } else {
                  appendLog("🔥 Vous rallumez votre torche auprès du feu de camp (+5 Énergie, chaleur 100%) !");
                }
              } else if (targetTile?.hasCampfire && isSanctuaryTile && isJournalRead) {
                // Même si la torche est déjà allumée, notifier le joueur qu'il est au feu du sanctuaire sécurisé
                appendLog("🔥📜 Vous faites halte au feu de camp du Sanctuaire d'archives (Note déjà consignée). (+5 Énergie, chaleur 100%) !");
              }
            } else {
              // Système thermique réaliste :
              // - Sans torche : -6% par pas (-8% sur friche/pont gelé)
              // - Avec torche allumée / Lanterne : réduit à -3% par pas (-4% sur friche/pont)
              // - Manteau polaire : divise par 2 la déperdition
              const hasWarmSource = state.inventory.lantern || state.inventory.hasTorch || state.inventory.emberTorch;
              const isHarshTile = targetTile?.resourceRemaining === 0 || targetTile?.biome === "bridge";
              
              let coldDrain = isHarshTile ? 8 : 6;
              if (hasWarmSource) {
                coldDrain = isHarshTile ? 4 : 3;
              }

              // Effet du blizzard : +3 froid supplémentaire sauf si en forêt (qui protège du vent)
              if (state.isBlizzard && targetTile?.biome !== "forest") {
                coldDrain += 3;
              }

              // Toundra du Grand Froid (Approche du Phare au Nord, y <= 5)
              if (ny <= 5 && !targetTile?.hasCampfire) {
                coldDrain += 2;
              }

              // Manteau polaire renforcé : divise la perte de chaleur par deux !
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
                // Tenter de réalimenter automatiquement : 1 Fibre en priorité, sinon 1 Bois
                if (state.inventory.fibers > 0) {
                  state.inventory.fibers -= 1;
                  state.inventory.torchFuel = 18;
                  appendLog(state.inventory.lantern
                    ? "🏮 La mèche de la Lanterne est renouvelée avec 1 Fibre (-1 Fibre, +18 pas de flamme)."
                    : "🔥 Les braises de votre torche sont attisées avec 1 Fibre (-1 Fibre, +18 pas de flamme).");
                } else if (state.inventory.wood > 0) {
                  state.inventory.wood -= 1;
                  state.inventory.torchFuel = 18;
                  appendLog(state.inventory.lantern
                    ? "🏮 La Lanterne est alimentée avec 1 Bois de réserve (-1 Bois, +18 pas de flamme)."
                    : "🔥 Les braises de la torche sont nourries avec 1 Bois (-1 Bois, +18 pas de flamme).");
                } else {
                  state.inventory.torchFuel = 0;
                  appendLog(state.inventory.lantern
                    ? "⚠️ Faute de combustible (0 Fibre, 0 Bois), la Lanterne s'étouffe ! Votre vision baisse à 1 case !"
                    : "⚠️ Faute de combustible (0 Fibre, 0 Bois), la Torche de Braises s'affaiblit à 1 case !");
                }
              }
            }

            // Pénalité d'avertissement et d'hypothermie
            if (state.warmth <= 0 && state.energy <= 0 && !isBaseCamp && !targetTile?.hasCampfire) {
              const manhattanDist = Math.abs(nx - 10) + Math.abs(ny - 18);
              state.isFainted = true;
              state.faintPenaltySteps = Math.max(1, manhattanDist);
              state.faintLoreIndex = Math.floor(Math.random() * 4);
              appendLog(`❄️💀 ÉVANOUISSEMENT ! Le froid polaire et l'épuisement vous terrassent au sol en (${nx}, ${ny}) !`);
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
                // Rare vacillement de braises sous une tempête extrême
                appendLog("💨 Une violente rafale fait vaciller vos braises ardentes mais le foyer résiste vaillamment !");
              }
            } else if (state.inventory.hasTorch) {
              const gustChance = Math.random();
              const threshold = state.isBlizzard ? 0.22 : 0.08;
              if (gustChance < threshold) {
                state.inventory.hasTorch = false;
                appendLog("💨 Une violente bourrasque souffle et ÉTEINT votre torche ! Le froid pénètre et la brume se referme !");
              }
            }

            // Révéler le brouillard
            revealTiles(nx, ny);

            if (!state.heardNotesNearby) {
              state.heardNotesNearby = [];
            }

            // Indice sensoriel de proximité des fragments de journal :
            // Si le joueur est à 3 cases ou moins (Manhattan) d'un fragment non encore collecté
            // et qu'il ne l'a pas déjà entendu
            for (let jid = 1; jid <= 4; jid++) {
              if (state.collectedJournals.includes(jid)) continue;
              // Trouver la tuile du journal
              for (const [posKey, t] of Object.entries(state.tiles)) {
                if (t.biome === "journal" && t.journalId === jid) {
                  const isNoteTileRevealed = state.exploredTiles.includes(`${t.x},${t.y}`);
                  if (!isNoteTileRevealed) {
                    const dist = Math.abs(t.x - nx) + Math.abs(t.y - ny);
                    if (dist > 0 && dist <= 4) {
                      if (!state.heardNotesNearby.includes(jid)) {
                        state.heardNotesNearby.push(jid);
                        const dirX = t.x > nx ? "l'Est" : t.x < nx ? "l'Ouest" : "";
                        const dirY = t.y > ny ? "le Sud" : t.y < ny ? "le Nord" : "";
                        const dir = [dirY, dirX].filter(Boolean).join("-") || "tout près";
                        // Afficher un indice sonore / visuel discret une seule fois
                        appendLog(`📜✨ Le vent apporte un murmure de parchemin vers ${dir} (à ~${dist} cases)...`);
                      }
                    }
                  }
                  break;
                }
              }
            }

            // Vérifier découverte d'une cache de survivants dans les ruines
            if (targetTile && targetTile.biome === "ruins" && targetTile.hasCache) {
              targetTile.hasCache = false;
              // Récompense aléatoire : baies, fer ou fibres oubliées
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

            // Vérifier découverte de fragment de journal
            if (targetTile && targetTile.biome === "journal" && targetTile.journalId) {
              const jid = targetTile.journalId;
              if (!state.collectedJournals.includes(jid)) {
                state.collectedJournals.push(jid);
                const frag = JOURNAL_FRAGMENTS[jid];
                appendLog(`📜 Fragment découvert : "${frag.title}" à ${frag.locationName} ! (${state.collectedJournals.length}/4)`);
              }
            }

            // Vérifier si sur le phare
            if (nx === LIGHTHOUSE_POS.x && ny === LIGHTHOUSE_POS.y) {
              if (state.collectedJournals.length >= 4 && !state.lighthouseLit) {
                appendLog("✨ Vous êtes au pied du grand Phare avec les 4 fragments ! Vous pouvez embraser la flamme de l'Aube !");
              } else if (!state.lighthouseLit) {
                appendLog(`Le Phare est gelé et silencieux. Il vous manque encore ${4 - state.collectedJournals.length} fragment(s) de journal pour comprendre le rituel.`);
              }
            }
          } else if (action === "gather") {
            // Récolte sur la case courante
            const currentTileKey = `${state.playerX},${state.playerY}`;
            const tile = state.tiles[currentTileKey];

            if (!tile) {
              await saveGameSave(userId, state);
              return new Response(JSON.stringify({ success: false, error: "Case inconnue.", state }), {
                headers: { "Content-Type": "application/json" },
                status: 200,
              });
            }

            if (tile.resourceRemaining <= 0) {
              // Fouille de fortune (Scavenge) dans la neige sur case vide :
              // STRICTEMENT réservée aux situations d'agonie thermique (0 Bois, pas de feu, et Chaleur < 30%)
              // ET 1 seule tentative à vie par case !
              const isBase = state.playerX === 10 && state.playerY === 18;
              const hasWarmthSecurity = tile.hasCampfire || isBase;
              const isAgony = state.inventory.wood === 0 && !hasWarmthSecurity && state.warmth < 30;

              if (tile.biome === "river" || tile.biome === "ice_ford") {
                appendLog("Impossible de fouiller l'eau glaciale.");
                await saveGameSave(userId, state);
                return new Response(JSON.stringify({ success: false, error: "Zone inexploitable.", state }), {
                  headers: { "Content-Type": "application/json" },
                  status: 200,
                });
              }

              if (tile.scavenged) {
                appendLog("La neige sur cette case a déjà été fouillée et retournée de fond en comble.");
                await saveGameSave(userId, state);
                return new Response(JSON.stringify({ success: false, error: "Case déjà fouillée.", state }), {
                  headers: { "Content-Type": "application/json" },
                  status: 200,
                });
              }

              if (!isAgony) {
                appendLog("Cette zone a déjà été dépouillée de ses richesses naturelles.");
                await saveGameSave(userId, state);
                return new Response(JSON.stringify({ success: false, error: "Zone épuisée.", state }), {
                  headers: { "Content-Type": "application/json" },
                  status: 200,
                });
              }

              if (state.energy < 6) {
                appendLog("Trop épuisé(e) pour fouiller la neige gelée (6 Énergie requise).");
                await saveGameSave(userId, state);
                return new Response(JSON.stringify({ success: false, error: "Pas assez d'énergie (6 requis).", state }), {
                  headers: { "Content-Type": "application/json" },
                  status: 200,
                });
              }

              // Marquer la case comme fouillée à vie
              tile.scavenged = true;
              state.energy -= 6;
              state.warmth = Math.max(0, state.warmth - 5); // Gratter la neige glacée à mains nues fait perdre 5% de chaleur

              const scavengeRoll = Math.random();
              if (scavengeRoll < 0.45) {
                state.inventory.wood += 1;
                appendLog("❄️ AGONIE : En grattant la neige durcie de vos mains gelées (-5% Chaleur), vous arrachez quelques brindilles mortes (+1 Bois) !");
              } else if (scavengeRoll < 0.85) {
                state.inventory.fibers += 1;
                appendLog("❄️ AGONIE : Sous la couche de givre (-5% Chaleur), vous dégagez une touffe de mousse sèche (+1 Fibre) !");
              } else {
                appendLog("❄️ AGONIE : Vous fouillez désespérément la neige glacée (-5% Chaleur)... mais ne trouvez que de la terre gelée.");
              }

              saveStateToDb(env, state);
              return new Response(JSON.stringify({ success: true, state }), {
                headers: { "Content-Type": "application/json" },
              });
            }

            if (state.energy < 2) {
              appendLog("Trop fatigué(e) pour récolter. Reposez-vous auprès d'un feu.");
              await saveGameSave(userId, state);
              return new Response(JSON.stringify({ success: false, error: "Pas assez d'énergie (2 requis).", state }), {
                headers: { "Content-Type": "application/json" },
                status: 200,
              });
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
                  appendLog("🪓 CRAC ! Votre Hache en pierre s'est brisée d'usure !");
                }
              }
              appendLog(`🌲 Vous abattez du bois sec (+${gain} Bois).`);
            } else if (tile.biome === "rock") {
              const hasPickaxe = state.inventory.ironPickaxe;
              const stoneGain = hasPickaxe ? 4 : 2;
              state.inventory.stone += stoneGain;
              // Petite chance de fer
              if (Math.random() > 0.4 || hasPickaxe) {
                state.inventory.iron += 1;
                appendLog(`⛏️ Vous brisez la roche (+${stoneGain} Pierre, +1 Fer).`);
              } else {
                appendLog(`🪨 Vous ramassez de la pierre solide (+${stoneGain} Pierre).`);
              }
              if (hasPickaxe) {
                state.inventory.pickaxeDurability = (state.inventory.pickaxeDurability ?? 8) - 1;
                if (state.inventory.pickaxeDurability <= 0) {
                  state.inventory.ironPickaxe = false;
                  state.inventory.pickaxeDurability = undefined;
                  appendLog("⛏️ CRAC ! Votre Pioche en fer s'est rompue sous l'effort !");
                }
              }
            } else if (tile.biome === "clearing") {
              state.inventory.berries += 2;
              state.inventory.fibers += 2;
              appendLog("🌿 Vous cueillez des fruits et fibres d'herbes (+2 Baies, +2 Fibres).");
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
                  appendLog("⛏️ CRAC ! Votre Pioche en fer s'est rompue dans les décombres !");
                }
              }
              appendLog(`🏛️ Vous fouillez les décombres anciens (+${ironGain} Fer, +1 Pierre).`);
            } else {
              appendLog("Rien de particulier à récolter ici.");
            }
          } else if (action === "craft") {
            const { recipeId } = payload as { recipeId: string };
            const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);

            if (!recipe) {
              await saveGameSave(userId, state);
              return new Response(JSON.stringify({ success: false, error: "Recette inexistante.", state }), {
                headers: { "Content-Type": "application/json" },
                status: 200,
              });
            }

            // Vérification des coûts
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
              await saveGameSave(userId, state);
              return new Response(JSON.stringify({ success: false, error: "Ressources insuffisantes.", state }), {
                headers: { "Content-Type": "application/json" },
                status: 200,
              });
            }

            // Déduction
            if (cost.wood) inv.wood -= cost.wood;
            if (cost.stone) inv.stone -= cost.stone;
            if (cost.iron) inv.iron -= cost.iron;
            if (cost.fibers) inv.fibers -= cost.fibers;
            if (cost.berries) inv.berries -= cost.berries;

            // Application
            if (recipe.id === "campfire") {
              const currentKey = `${state.playerX},${state.playerY}`;
              const currentTile = state.tiles[currentKey];
              currentTile.hasCampfire = true;
              state.energy = Math.min(state.maxEnergy, state.energy + 40);
              state.warmth = 100;
              inv.hasTorch = true;
              revealTiles(state.playerX, state.playerY);
              appendLog("🔥 Vous dressez un feu de camp (+40 Énergie, chaleur 100%) et rallumez votre torche !");

              if (currentTile && currentTile.biome === "journal" && currentTile.journalId) {
                const jid = currentTile.journalId;
                if (!state.collectedJournals.includes(jid)) {
                  state.collectedJournals.push(jid);
                  const frag = JOURNAL_FRAGMENTS[jid];
                  appendLog(`📜 La chaleur du feu fait fondre la neige ! Fragment récupéré : "${frag.title}" (${state.collectedJournals.length}/4)`);
                }
              }
            } else if (recipe.id === "beacon") {
              const currentKey = `${state.playerX},${state.playerY}`;
              state.tiles[currentKey].hasBeacon = true;
              appendLog("🚩 Vous plantez une balise de signalisation ! Elle reste visible à travers le brouillard.");
            } else if (recipe.id === "stone_axe") {
              inv.stoneAxe = true;
              inv.axeDurability = 8;
              appendLog("🪓 Vous forgez une Hache en pierre (8 usages). Le bois cède deux fois plus vite !");
            } else if (recipe.id === "iron_pickaxe") {
              inv.ironPickaxe = true;
              inv.pickaxeDurability = 8;
              appendLog("⛏️ Vous assemblez une Pioche en fer acérée (8 usages). La roche et le fer n'ont plus de secret !");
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
              appendLog("🔥 Vous embrasez la Torche de Braises alchimique (18 pas de combustible). Le vent n'a presque plus de prise !");
            } else if (recipe.id === "wooden_bridge") {
              inv.woodenBridges += 1;
              appendLog("🪵 Vous charpentez un Pont en bois démontable, prêt pour la rivière.");
            } else if (recipe.id === "lantern") {
              inv.lantern = true;
              inv.torchFuel = 18;
              revealTiles(state.playerX, state.playerY);
              appendLog("🏮 Vous allumez la Lanterne Éternelle (18 pas de combustible). Sa clarté dorée et inébranlable disperse les ombres à 2 cases !");
            } else if (recipe.id === "torch") {
              inv.hasTorch = true;
              revealTiles(state.playerX, state.playerY);
              appendLog("🔦 Vous fabriquez une torche. Votre champ de vision s'élargit !");
            } else if (recipe.id === "berry_snack") {
              if (state.isBlizzard) {
                state.energy = Math.min(state.maxEnergy, state.energy + 8);
                state.warmth = Math.max(0, state.warmth - 10);
                appendLog("❄️🫐 Baies gelées par le blizzard ! Mâcher des glaçons amers vous nourrit peu (+8 Énergie) et vous glace le sang (-10% Chaleur) !");
              } else {
                state.energy = Math.min(state.maxEnergy, state.energy + 15);
                state.warmth = Math.min(100, state.warmth + 5);
                appendLog("🫐 Vous savourez une poignée de baies sauvages (+15 Énergie, +5% Chaleur).");
              }
            }
          } else if (action === "rest") {
            // Se reposer auprès d'un feu de camp ou au camp de base
            const currentTileKey = `${state.playerX},${state.playerY}`;
            const tile = state.tiles[currentTileKey];
            const isBase = state.playerX === 10 && state.playerY === 18;
            if (!tile?.hasCampfire && !isBase) {
              await saveGameSave(userId, state);
              return new Response(JSON.stringify({ success: false, error: "Vous ne pouvez vous reposer qu'auprès d'un feu de camp ou au campement.", state }), {
                headers: { "Content-Type": "application/json" },
                status: 200,
              });
            }
            state.energy = Math.min(state.maxEnergy, state.energy + 15);
            state.warmth = 100;
            state.dayTurn += 1;
            revealTiles(state.playerX, state.playerY);

            const isSanctuaryTile = tile?.biome === "journal";
            const isJournalRead = Boolean(tile?.journalId && state.collectedJournals.includes(tile.journalId));
            if (isSanctuaryTile && isJournalRead) {
              appendLog("🔥📜 Vous vous reposez au feu du Sanctuaire d'archives (+15 Énergie, chaleur 100%). La note archivée est en sécurité dans votre sac.");
            } else {
              appendLog("🔥 Vous vous reposez auprès des braises chaudes (+15 Énergie, chaleur 100%).");
            }
          } else if (action === "light_lighthouse") {
            // Vérifier conditions : position x=10, y=1 et 4 fragments
            if (state.playerX !== LIGHTHOUSE_POS.x || state.playerY !== LIGHTHOUSE_POS.y) {
              await saveGameSave(userId, state);
              return new Response(JSON.stringify({ success: false, error: "Vous devez être sur la case du Phare (10, 1).", state }), {
                headers: { "Content-Type": "application/json" },
                status: 200,
              });
            }

            if (state.collectedJournals.length < 4) {
              await saveGameSave(userId, state);
              return new Response(JSON.stringify({ success: false, error: "Il vous faut les 4 fragments du journal pour allumer le Phare.", state }), {
                headers: { "Content-Type": "application/json" },
                status: 200,
              });
            }

            state.lighthouseLit = true;
            // Révéler TOUT le brouillard de guerre sur toute la carte !
            const allTiles: string[] = [];
            for (let y = 0; y < MAP_SIZE; y++) {
              for (let x = 0; x < MAP_SIZE; x++) {
                allTiles.push(`${x},${y}`);
              }
            }
            state.exploredTiles = allTiles;
            appendLog("🌟 L'EMBRASEMENT DU PHARE ! Un faisceau d'or incandescent perce la nuit polaire !");
            appendLog("🕊️ Au loin, sur les crêtes et les vallons, mille feux frères s'illuminent en réponse.");
          } else if (action === "rescue_recover") {
            const penalty = state.faintPenaltySteps || (Math.abs(state.playerX - 10) + Math.abs(state.playerY - 18));
            const myth = FAINT_MYTHS.fr[(state.faintLoreIndex ?? 0) % FAINT_MYTHS.fr.length] || FAINT_MYTHS.fr[0];
            state.playerX = 10;
            state.playerY = 18;
            state.moveCount = (state.moveCount || 0) + penalty;
            state.energy = Math.min(state.maxEnergy, 30);
            state.warmth = 100;
            state.isFainted = false;
            state.faintPenaltySteps = undefined;
            state.faintLoreIndex = undefined;

            state.inventory.wood = Math.max(state.inventory.wood, 3);
            state.inventory.stone = Math.max(state.inventory.stone, 2);
            state.inventory.fibers = Math.max(state.inventory.fibers, 2);

            for (let dy = -3; dy <= 3; dy++) {
              for (let dx = -3; dx <= 3; dx++) {
                const key = `${10 + dx},${18 + dy}`;
                const t = state.tiles[key];
                if (t && (t.biome === "forest" || t.biome === "clearing")) {
                  t.resourceRemaining = Math.max(t.resourceRemaining, 1);
                }
              }
            }

            appendLog(`${myth.logText} (+${penalty} pas de pénalité). Les braises raniment votre être (+30 Énergie, 100% Chaleur).`);
          }

          await saveGameSave(userId, state);
          return new Response(JSON.stringify({ success: true, state }), {
            headers: { "Content-Type": "application/json" },
          });
        } catch (err: any) {
          return new Response(JSON.stringify({ success: false, error: err.message }), {
            headers: { "Content-Type": "application/json" },
            status: 500,
          });
        }
      },
    },
  },
});
