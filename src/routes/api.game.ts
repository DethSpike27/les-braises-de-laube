import { createFileRoute } from "@tanstack/react-router";
import { getGameSave, saveGameSave, getUserIdFromRequest, extractFirstName } from "../game/db";
import { createInitialGameState, MAP_SIZE, LIGHTHOUSE_POS, JOURNAL_FRAGMENTS } from "../game/gameState";
import type { GameState } from "../game/gameState";
import { CRAFTING_RECIPES } from "../game/crafting";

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

          if (action === "reset") {
            state = createInitialGameState();
            appendLog("Une nouvelle expédition commence dans les brumes...");
            await saveGameSave(userId, state);
            return new Response(JSON.stringify({ success: true, state }), {
              headers: { "Content-Type": "application/json" },
            });
          }

          // Rayon de vision : 2 si torche ou lanterne, sinon 1
          const visionRadius = (state.inventory.lantern || state.inventory.hasTorch) ? 2 : 1;

          const revealTiles = (px: number, py: number) => {
            const explored = new Set(state.exploredTiles);
            for (let dy = -visionRadius; dy <= visionRadius; dy++) {
              for (let dx = -visionRadius; dx <= visionRadius; dx++) {
                if (Math.abs(dx) <= visionRadius && Math.abs(dy) <= visionRadius) {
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
              return new Response(JSON.stringify({ success: false, error: "La quête est accomplie ! Le Phare de l'Aube est embrasé." }), {
                headers: { "Content-Type": "application/json" },
                status: 400,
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
                return new Response(JSON.stringify({ success: false, error: "Déplacement uniquement vers une case adjacente." }), {
                  headers: { "Content-Type": "application/json" },
                  status: 400,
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
              return new Response(JSON.stringify({ success: false, error: "Vous ne pouvez pas sortir des terres d'Aube-Céleste." }), {
                headers: { "Content-Type": "application/json" },
                status: 400,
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
                appendLog("L'eau glaciale est trop tumultueuse pour traverser ! Fabriquez un Pont en bois.");
                return new Response(JSON.stringify({ success: false, error: "Rivière infranchissable sans Pont en bois." }), {
                  headers: { "Content-Type": "application/json" },
                  status: 400,
                });
              }
            }

            // Coût en énergie : 1 de base, ou 3 si en hypothermie sévère (Chaleur <= 0), 2 si transi de froid (Chaleur < 25%)
            const isFreezing = state.warmth <= 0;
            const isChilly = state.warmth < 25;
            const energyCost = isFreezing ? 3 : isChilly ? 2 : 1;

            if (state.energy < energyCost) {
              appendLog("Vous êtes gelé(e) et épuisé(e) ! Allumez un feu de camp ou mangez des baies pour reprendre des forces.");
              return new Response(JSON.stringify({ success: false, error: "Énergie épuisée ! Restaurez-vous auprès d'un feu." }), {
                headers: { "Content-Type": "application/json" },
                status: 400,
              });
            }

            state.playerX = nx;
            state.playerY = ny;
            state.energy = Math.max(0, state.energy - energyCost);
            state.dayTurn += 1;
            state.moveCount = (state.moveCount || 0) + 1;

            // Dégradation de la chaleur :
            // Case avec feu de camp ou camp de base de départ (10, 18) = réchauffe à 100% et restaure l'énergie
            const isBaseCamp = nx === 10 && ny === 18;
            if (targetTile?.hasCampfire || isBaseCamp) {
              state.warmth = 100;
              state.energy = Math.min(state.maxEnergy, state.energy + 5);
              if (!state.inventory.hasTorch && !state.inventory.lantern) {
                state.inventory.hasTorch = true;
                appendLog(isBaseCamp ? "⛺ Vous reprenez des forces au campement de départ (+5 Énergie, chaleur 100%) !" : "🔥 Vous rallumez votre torche auprès du feu de camp (+5 Énergie, chaleur 100%) !");
              }
            } else {
              // Système thermique réaliste :
              // - Sur terre normale : -3% de chaleur par pas
              // - Sur terre aride / pont au-dessus de l'eau glacée : -5% de chaleur par pas
              // - Protection thermique : Torche allumée ou Lanterne réduit la perte à seulement -1% (ou -2% sur aride) !
              const hasWarmSource = state.inventory.lantern || state.inventory.hasTorch;
              const isHarshTile = targetTile?.resourceRemaining === 0 || targetTile?.biome === "bridge";
              
              let coldDrain = isHarshTile ? 5 : 3;
              if (hasWarmSource) {
                coldDrain = isHarshTile ? 2 : 1;
              }
              state.warmth = Math.max(0, state.warmth - coldDrain);
            }

            // Pénalité d'avertissement et d'hypothermie
            if (state.warmth <= 0) {
              appendLog("❄️ HYPOTHERMIE SÉVÈRE ! Vous grelottez, chaque pas coûte 3 Énergie ! Trouvez un feu vite !");
            } else if (state.warmth < 25 && state.warmth + (targetTile?.hasCampfire || isBaseCamp ? 0 : 3) >= 25) {
              appendLog("🥶 Le froid glacial s'infiltre... Vos mouvements vous coûtent 2 Énergie.");
            }

            // Bourrasque imprévisible : 8% de chance à chaque pas que le vent souffle fort
            // Si le joueur a une torche (et pas de Lanterne Éternelle), le vent peut l'éteindre !
            if (state.inventory.hasTorch && !state.inventory.lantern) {
              const gustChance = Math.random();
              if (gustChance < 0.08) {
                state.inventory.hasTorch = false;
                appendLog("💨 Une violente bourrasque souffle et ÉTEINT votre torche ! Le froid pénètre et la brume se referme !");
              }
            }

            // Révéler le brouillard
            revealTiles(nx, ny);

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
              return new Response(JSON.stringify({ success: false, error: "Case inconnue." }), {
                headers: { "Content-Type": "application/json" },
                status: 400,
              });
            }

            if (tile.resourceRemaining <= 0) {
              appendLog("Cette zone a déjà été dépouillée de ses richesses naturelles.");
              return new Response(JSON.stringify({ success: false, error: "Zone épuisée." }), {
                headers: { "Content-Type": "application/json" },
                status: 400,
              });
            }

            if (state.energy < 2) {
              appendLog("Trop fatigué(e) pour récolter. Reposez-vous auprès d'un feu.");
              return new Response(JSON.stringify({ success: false, error: "Pas assez d'énergie (2 requis)." }), {
                headers: { "Content-Type": "application/json" },
                status: 400,
              });
            }

            state.energy -= 2;
            tile.resourceRemaining -= 1;

            if (tile.biome === "forest") {
              const gain = state.inventory.stoneAxe ? 4 : 2;
              state.inventory.wood += gain;
              appendLog(`🌲 Vous abattez du bois sec (+${gain} Bois).`);
            } else if (tile.biome === "rock") {
              const stoneGain = state.inventory.ironPickaxe ? 4 : 2;
              state.inventory.stone += stoneGain;
              // Petite chance de fer
              if (Math.random() > 0.4 || state.inventory.ironPickaxe) {
                state.inventory.iron += 1;
                appendLog(`⛏️ Vous brisez la roche (+${stoneGain} Pierre, +1 Fer).`);
              } else {
                appendLog(`🪨 Vous ramassez de la pierre solide (+${stoneGain} Pierre).`);
              }
            } else if (tile.biome === "clearing") {
              state.inventory.berries += 2;
              state.inventory.fibers += 2;
              appendLog("🌿 Vous cueillez des fruits et fibres d'herbes (+2 Baies, +2 Fibres).");
            } else if (tile.biome === "ruins") {
              const ironGain = state.inventory.ironPickaxe ? 3 : 2;
              state.inventory.iron += ironGain;
              state.inventory.stone += 1;
              appendLog(`🏛️ Vous fouillez les décombres anciens (+${ironGain} Fer, +1 Pierre).`);
            } else {
              appendLog("Rien de particulier à récolter ici.");
            }
          } else if (action === "craft") {
            const { recipeId } = payload as { recipeId: string };
            const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);

            if (!recipe) {
              return new Response(JSON.stringify({ success: false, error: "Recette inexistante." }), {
                headers: { "Content-Type": "application/json" },
                status: 400,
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
              return new Response(JSON.stringify({ success: false, error: "Ressources insuffisantes." }), {
                headers: { "Content-Type": "application/json" },
                status: 400,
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
              state.tiles[currentKey].hasCampfire = true;
              state.energy = Math.min(state.maxEnergy, state.energy + 40);
              state.warmth = 100;
              inv.hasTorch = true;
              revealTiles(state.playerX, state.playerY);
              appendLog("🔥 Vous dressez un feu de camp (+40 Énergie, chaleur 100%) et rallumez votre torche !");
            } else if (recipe.id === "beacon") {
              const currentKey = `${state.playerX},${state.playerY}`;
              state.tiles[currentKey].hasBeacon = true;
              appendLog("🚩 Vous plantez une balise de signalisation ! Elle reste visible à travers le brouillard.");
            } else if (recipe.id === "stone_axe") {
              inv.stoneAxe = true;
              appendLog("🪓 Vous forgez une Hache en pierre robuste. Le bois cède plus vite !");
            } else if (recipe.id === "iron_pickaxe") {
              inv.ironPickaxe = true;
              appendLog("⛏️ Vous assemblez une Pioche en fer acérée. La roche et le fer n'ont plus de secret !");
            } else if (recipe.id === "wooden_bridge") {
              inv.woodenBridges += 1;
              appendLog("🪵 Vous charpentez un Pont en bois démontable, prêt pour la rivière.");
            } else if (recipe.id === "lantern") {
              inv.lantern = true;
              revealTiles(state.playerX, state.playerY);
              appendLog("🏮 Vous allumez la Lanterne Éternelle. Son éclat doré disperse les ombres !");
            } else if (recipe.id === "torch") {
              inv.hasTorch = true;
              revealTiles(state.playerX, state.playerY);
              appendLog("🔦 Vous fabriquez une torche. Votre champ de vision s'élargit !");
            } else if (recipe.id === "berry_snack") {
              state.energy = Math.min(state.maxEnergy, state.energy + 25);
              state.warmth = Math.min(100, state.warmth + 15);
              appendLog("🫐 Vous savourez les baies sauvages revigorantes (+25 Énergie, +15% Chaleur).");
            }
          } else if (action === "light_lighthouse") {
            // Vérifier conditions : position x=10, y=1 et 4 fragments
            if (state.playerX !== LIGHTHOUSE_POS.x || state.playerY !== LIGHTHOUSE_POS.y) {
              return new Response(JSON.stringify({ success: false, error: "Vous devez être sur la case du Phare (10, 1)." }), {
                headers: { "Content-Type": "application/json" },
                status: 400,
              });
            }

            if (state.collectedJournals.length < 4) {
              return new Response(JSON.stringify({ success: false, error: "Il vous faut les 4 fragments du journal pour allumer le Phare." }), {
                headers: { "Content-Type": "application/json" },
                status: 400,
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
