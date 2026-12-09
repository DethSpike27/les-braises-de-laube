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

      // Visible si exploré OU si un feu de camp ou une balise y est placé (perce le brouillard !)
      const hasBeaconOrFire = tile && (tile.hasCampfire || tile.hasBeacon);
      const isVisible = isExplored || hasBeaconOrFire;

      let biomeClass = "tile-rock";
      if (isVisible && tile) {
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
            !isVisible
              ? "Brouillard d'obscurité"
              : tile
              ? `${tile.biome.toUpperCase()} (${x}, ${y}) - Ressources: ${tile.resourceRemaining}`
              : ""
          }
          className={`tile-btn ${!isVisible ? "fog" : biomeClass} ${isAdjacent ? "adjacent" : ""}`}
        >
          {isVisible && tile ? (
            <TileIcon
              biome={tile.biome}
              isLitLighthouse={x === LIGHTHOUSE_POS.x && y === LIGHTHOUSE_POS.y && lighthouseLit}
              hasCampfire={tile.hasCampfire}
              hasBeacon={tile.hasBeacon}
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
