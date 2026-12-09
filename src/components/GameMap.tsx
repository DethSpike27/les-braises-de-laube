import React from "react";
import type { TileData } from "../game/gameState";
import { MAP_SIZE, LIGHTHOUSE_POS } from "../game/gameState";
import { TileIcon } from "./TileIcon";

interface GameMapProps {
  tiles: Record<string, TileData>;
  exploredTiles: Set<string>;
  playerX: number;
  playerY: number;
  lighthouseLit: boolean;
  collectedJournals: number[];
  onTileClick: (x: number, y: number) => void;
}

export const GameMap: React.FC<GameMapProps> = ({
  tiles,
  exploredTiles,
  playerX,
  playerY,
  lighthouseLit,
  collectedJournals,
  onTileClick,
}) => {
  const rows = [];

  for (let y = 0; y < MAP_SIZE; y++) {
    const cols = [];
    for (let x = 0; x < MAP_SIZE; x++) {
      const key = `${x},${y}`;
      const tile = tiles[key];
      const isExplored = lighthouseLit || exploredTiles.has(key);
      const isPlayer = playerX === x && playerY === y;

      const isAdjacent = Math.abs(playerX - x) <= 1 && Math.abs(playerY - y) <= 1 && !isPlayer;

      let biomeClass = "tile-rock";
      if (isExplored && tile) {
        biomeClass = `tile-${tile.biome}`;
        if (tile.biome === "lighthouse" && lighthouseLit) {
          biomeClass += " lit";
        }
      }

      cols.push(
        <button
          key={key}
          onClick={() => onTileClick(x, y)}
          disabled={!isAdjacent && !isPlayer}
          title={
            !isExplored
              ? "Brouillard d'obscurité"
              : tile
              ? `${tile.biome.toUpperCase()} (${x}, ${y}) - Ressources: ${tile.resourceRemaining}`
              : ""
          }
          className={`tile-btn ${!isExplored ? "fog" : biomeClass} ${isAdjacent ? "adjacent" : ""}`}
        >
          {isExplored && tile ? (
            <TileIcon
              biome={tile.biome}
              isLitLighthouse={x === LIGHTHOUSE_POS.x && y === LIGHTHOUSE_POS.y && lighthouseLit}
              hasCampfire={tile.hasCampfire}
              hasPlayer={isPlayer}
              isJournal={tile.biome === "journal"}
              journalFound={tile.journalId ? collectedJournals.includes(tile.journalId) : false}
              remaining={tile.resourceRemaining}
            />
          ) : (
            <span style={{ fontSize: "10px", color: "rgba(71, 85, 105, 0.4)", fontFamily: "monospace" }}>
              ·
            </span>
          )}
        </button>
      );
    }
    rows.push(cols);
  }

  return (
    <div className="map-card">
      <div className="map-grid">{rows}</div>
    </div>
  );
};
