import React, { useState } from "react";
import GameMap3D from "./GameMap3D";
import type { TileData } from "../game/gameState";
import { MAP_SIZE, LIGHTHOUSE_POS } from "../game/gameState";
import { TileIcon } from "./TileIcon";
import { WeatherOverlay } from "./WeatherOverlay";

interface TileItemProps {
  x: number;
  y: number;
  tile?: TileData;
  isVisible: boolean;
  isPlayer: boolean;
  isAdjacent: boolean;
  lighthouseLit: boolean;
  isJournalCollected: boolean;
  onClick: (x: number, y: number) => void;
}

const MemoizedTile = React.memo<TileItemProps>(({
  x,
  y,
  tile,
  isVisible,
  isPlayer,
  isAdjacent,
  lighthouseLit,
  isJournalCollected,
  onClick,
}) => {
  let biomeClass = "tile-rock";
  const hasResources = (tile?.resourceRemaining ?? 0) > 0;
  if (isVisible && tile) {
    biomeClass = `tile-${tile.biome}`;
    if (!hasResources && ["forest", "rock", "clearing", "ruins"].includes(tile.biome)) {
      biomeClass += " tile-depleted";
    } else if (hasResources && ["forest", "rock", "clearing", "ruins"].includes(tile.biome)) {
      biomeClass += " tile-rich";
    }
    if (tile.biome === "lighthouse" && lighthouseLit) {
      biomeClass += " lit";
    }
  }

  return (
    <button
      onClick={() => {
        if (isAdjacent || isPlayer) {
          onClick(x, y);
        }
      }}
      tabIndex={-1}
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
          remaining={tile.resourceRemaining}
          isLitLighthouse={x === LIGHTHOUSE_POS.x && y === LIGHTHOUSE_POS.y && lighthouseLit}
          hasCampfire={tile.hasCampfire}
          hasBeacon={tile.hasBeacon}
          hasPlayer={isPlayer}
          isJournal={tile.biome === "journal"}
          isJournalCollected={isJournalCollected}
        />
      ) : null}
    </button>
  );
});

interface GameMapProps {
  tiles: Record<string, TileData>;
  exploredTiles: Set<string>;
  playerX: number;
  playerY: number;
  lighthouseLit: boolean;
  collectedJournals: number[];
  onTileClick: (x: number, y: number) => void;
  isBlizzard?: boolean;
}

export const GameMap: React.FC<GameMapProps> = ({
  tiles,
  exploredTiles,
  playerX,
  playerY,
  lighthouseLit,
  collectedJournals,
  onTileClick,
  isBlizzard = false,
}) => {
  const [view3D, setView3D] = useState(true);
  const elements = [];

  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      const key = `${x},${y}`;
      const tile = tiles[key];
      const isExplored = lighthouseLit || exploredTiles.has(key);
      const isPlayer = playerX === x && playerY === y;
      const isAdjacent = Math.abs(playerX - x) <= 1 && Math.abs(playerY - y) <= 1 && !isPlayer;
      const hasBeaconOrFire = Boolean(tile && (tile.hasCampfire || tile.hasBeacon));
      const isVisible = isExplored || hasBeaconOrFire;
      const isJournalCollected = Boolean(tile?.journalId && collectedJournals.includes(tile.journalId));

      elements.push(
        <MemoizedTile
          key={key}
          x={x}
          y={y}
          tile={tile}
          isVisible={isVisible}
          isPlayer={isPlayer}
          isAdjacent={isAdjacent}
          lighthouseLit={lighthouseLit}
          isJournalCollected={isJournalCollected}
          onClick={onTileClick}
        />
      );
    }
  }

  return (
    <div className="map-card" style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => setView3D((v) => !v)}
        style={{ position: "absolute", top: "1rem", right: "1rem", zIndex: 30, padding: "0.35rem 0.8rem", borderRadius: "0.5rem", border: "1px solid #475569", background: "#0f172a", color: "#e2e8f0", cursor: "pointer" }}
      >
        {view3D ? "2D" : "3D"}
      </button>
      {view3D ? (
        <GameMap3D
          tiles={tiles}
          exploredTiles={exploredTiles}
          playerX={playerX}
          playerY={playerY}
          lighthouseLit={lighthouseLit}
          collectedJournals={collectedJournals}
          onTileClick={onTileClick}
          isBlizzard={isBlizzard}
          onUnavailable={() => setView3D(false)}
        />
      ) : (
        <>
          <WeatherOverlay isBlizzard={isBlizzard} />
          <div className="map-grid">{elements}</div>
        </>
      )}
    </div>
  );
};
