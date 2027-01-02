import { describe, expect, it } from "vitest";
import { canOpenLighthouseModal } from "../../standalone/src/game/lighthouseAccess";
import {
  createInitialGameState,
  LIGHTHOUSE_POS,
} from "../../standalone/src/game/gameState";
import { processGameActionLocally } from "../../standalone/src/game/localEngine";

// Régression : à bout d'énergie devant le Phare, le joueur s'évanouit puis est
// rapatrié au campement. Le popup « Embraser le Phare » ne doit ni s'ouvrir
// pendant l'évanouissement, ni rester ouvert une fois le joueur au camp.
function stateAtLighthouseApproach() {
  const state = createInitialGameState();
  state.playerX = LIGHTHOUSE_POS.x;
  state.playerY = LIGHTHOUSE_POS.y + 1;
  state.collectedJournals = [1, 2, 3, 4];
  state.lighthouseLit = false;
  state.energy = 0;
  state.warmth = 10;
  state.isFainted = false;
  state.isBlizzard = false;
  state.blizzardTurnsLeft = 0;
  return state;
}

describe("popup du Phare après épuisement", () => {
  it("refuse le popup hors de la case du Phare, évanoui, sans les 4 notes ou phare déjà allumé", () => {
    const atLighthouse = stateAtLighthouseApproach();
    atLighthouse.playerY = LIGHTHOUSE_POS.y;

    expect(canOpenLighthouseModal(atLighthouse)).toBe(true);

    expect(canOpenLighthouseModal({ ...atLighthouse, isFainted: true })).toBe(false);
    expect(canOpenLighthouseModal({ ...atLighthouse, playerX: 10, playerY: 18 })).toBe(false);
    expect(canOpenLighthouseModal({ ...atLighthouse, collectedJournals: [1, 2, 3] })).toBe(false);
    expect(canOpenLighthouseModal({ ...atLighthouse, lighthouseLit: true })).toBe(false);
    expect(canOpenLighthouseModal(null)).toBe(false);
  });

  it("évanouissement à l'arrivée puis rapatriement au camp : le popup ne doit jamais être autorisé", () => {
    const before = stateAtLighthouseApproach();

    const moved = processGameActionLocally(before, "move", { dx: 0, dy: -1 }, "fr");
    expect(moved.success).toBe(true);
    const fainted = moved.state!;
    // Le joueur est bien arrivé sur la case du Phare, à bout de forces.
    expect(fainted.playerX).toBe(LIGHTHOUSE_POS.x);
    expect(fainted.playerY).toBe(LIGHTHOUSE_POS.y);
    expect(fainted.energy).toBe(0);
    expect(fainted.isFainted).toBe(true);
    // ... mais le popup ne doit pas s'ouvrir tant qu'il est évanoui.
    expect(canOpenLighthouseModal(fainted)).toBe(false);

    const recovered = processGameActionLocally(fainted, "rescue_recover", undefined, "fr");
    expect(recovered.success).toBe(true);
    const atCamp = recovered.state!;
    // Le rapatriement au camp et la recharge d'énergie sont inchangés.
    expect(atCamp.playerX).toBe(10);
    expect(atCamp.playerY).toBe(18);
    expect(atCamp.energy).toBe(30);
    expect(atCamp.warmth).toBe(100);
    expect(atCamp.isFainted).toBe(false);
    expect(canOpenLighthouseModal(atCamp)).toBe(false);

    // L'action « allumer » échoue au camp (comportement existant).
    const light = processGameActionLocally(atCamp, "light_lighthouse", undefined, "fr");
    expect(light.success).toBe(false);
    expect(light.error).toContain("Phare");
    expect(light.state).toBeUndefined();
  });

  it("un joueur debout sur le Phare avec les 4 notes et encore conscient peut toujours l'embraser", () => {
    const before = stateAtLighthouseApproach();
    before.warmth = 60;

    const moved = processGameActionLocally(before, "move", { dx: 0, dy: -1 }, "fr");
    const ready = moved.state!;
    expect(ready.playerX).toBe(LIGHTHOUSE_POS.x);
    expect(ready.playerY).toBe(LIGHTHOUSE_POS.y);
    expect(ready.energy).toBe(0);
    expect(ready.isFainted).toBeFalsy();
    expect(canOpenLighthouseModal(ready)).toBe(true);

    const light = processGameActionLocally(ready, "light_lighthouse", undefined, "fr");
    expect(light.success).toBe(true);
    expect(light.state?.lighthouseLit).toBe(true);
    expect(canOpenLighthouseModal(light.state)).toBe(false);
  });
});
