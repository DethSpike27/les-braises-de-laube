import { LIGHTHOUSE_POS } from "./gameState";
import type { GameState } from "./gameState";

// Le popup d'embrasement ne doit être proposé que si le joueur est réellement
// debout sur la case du Phare, conscient (pas évanoui/rapatrié au camp),
// avec les 4 fragments et le phare encore éteint.
export function canOpenLighthouseModal(
  state: Pick<GameState, "playerX" | "playerY" | "collectedJournals" | "lighthouseLit" | "isFainted"> | null | undefined
): boolean {
  if (!state) return false;
  return (
    !state.lighthouseLit &&
    !state.isFainted &&
    state.playerX === LIGHTHOUSE_POS.x &&
    state.playerY === LIGHTHOUSE_POS.y &&
    state.collectedJournals.length >= 4
  );
}
