import { createFileRoute } from "@tanstack/react-router";
import React, { useState, useEffect, useCallback } from "react";
import type { GameState } from "../game/gameState";
import { LIGHTHOUSE_POS } from "../game/gameState";
import { GameMap } from "../components/GameMap";
import { StatusPanel } from "../components/StatusPanel";
import { CraftingPanel } from "../components/CraftingPanel";
import { GameLog } from "../components/GameLog";
import { StoryModal } from "../components/StoryModal";
import { EpilogueModal } from "../components/EpilogueModal";

export const Route = createFileRoute("/")({
  component: GameScreen,
});

function GameScreen() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [storyOpen, setStoryOpen] = useState(false);
  const [epilogueOpen, setEpilogueOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);

  // Charger la sauvegarde
  const loadGame = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/game");
      if (!res.ok) throw new Error("Erreur de chargement");
      const data = await res.json();
      if (data.success && data.state) {
        setGameState(data.state);
        // Si le phare vient d'être allumé ou était allumé
        if (data.state.lighthouseLit && !gameState?.lighthouseLit) {
          // Si premier chargement ou transition
        }
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGame();
  }, []);

  // Action générique vers l'API
  const sendAction = async (action: string, payload?: any) => {
    if (isActing) return;
    try {
      setIsActing(true);
      const res = await fetch("/api/game", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, payload }),
      });
      const data = await res.json();
      if (data.success && data.state) {
        const wasLit = gameState?.lighthouseLit;
        setGameState(data.state);
        if (!wasLit && data.state.lighthouseLit) {
          setEpilogueOpen(true);
        }
      } else if (data.error) {
        // Notification dans logs locaux si échec
        if (gameState) {
          setGameState({
            ...gameState,
            logs: [data.error, ...gameState.logs].slice(0, 50),
          });
        }
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsActing(false);
    }
  };

  // Déplacement
  const handleMove = useCallback(
    (dx: number, dy: number) => {
      sendAction("move", { dx, dy });
    },
    [gameState, isActing]
  );

  const handleTileClick = (x: number, y: number) => {
    if (!gameState) return;
    if (x === gameState.playerX && y === gameState.playerY) {
      // Clic sur sa propre case = récolte
      sendAction("gather");
      return;
    }
    sendAction("move", { targetX: x, targetY: y });
  };

  // Clavier (Flèches et ZQSD / WASD)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (storyOpen || epilogueOpen) return;
      const key = e.key.toLowerCase();

      if (key === "arrowup" || key === "w" || key === "z") {
        e.preventDefault();
        handleMove(0, -1);
      } else if (key === "arrowdown" || key === "s") {
        e.preventDefault();
        handleMove(0, 1);
      } else if (key === "arrowleft" || key === "a" || key === "q") {
        e.preventDefault();
        handleMove(-1, 0);
      } else if (key === "arrowright" || key === "d") {
        e.preventDefault();
        handleMove(1, 0);
      } else if (key === "e" || key === " ") {
        e.preventDefault();
        sendAction("gather");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleMove, storyOpen, epilogueOpen]);

  if (loading && !gameState) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center", color: "#fbbf24", display: "flex", flexDirection: "column", gap: "1rem", alignItems: "center" }}>
          <div style={{ fontSize: "3rem" }}>🔥</div>
          <h2 style={{ fontSize: "1.25rem", fontWeight: "bold" }}>Éveil des braises en cours...</h2>
          <p style={{ fontSize: "0.85rem", color: "#94a3b8" }}>Connexion à la terre d'Aube-Céleste...</p>
        </div>
      </div>
    );
  }

  if (error || !gameState) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center", color: "#f87171" }}>
          <p>Erreur: {error}</p>
          <button onClick={loadGame} style={{ marginTop: "1rem", padding: "0.5rem 1rem", background: "#334155", color: "#fff", border: "none", borderRadius: "0.375rem" }}>
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  const currentTileKey = `${gameState.playerX},${gameState.playerY}`;
  const currentTile = gameState.tiles[currentTileKey];
  const canGather = Boolean(currentTile && currentTile.resourceRemaining > 0 && gameState.energy >= 2);

  const isAtLighthouse = gameState.playerX === LIGHTHOUSE_POS.x && gameState.playerY === LIGHTHOUSE_POS.y;
  const canLightLighthouse = isAtLighthouse && gameState.collectedJournals.length >= 4 && !gameState.lighthouseLit;

  const exploredSet = new Set(gameState.exploredTiles);

  return (
    <div className="app-container">
      {/* Header Banner */}
      <header className="header-banner">
        <div>
          <h1 style={{ fontSize: "1.35rem", fontWeight: "bold", color: "#fef08a", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span>🔥</span> Les Braises de l'Aube
          </h1>
          <p style={{ fontSize: "0.8rem", color: "#94a3b8" }}>
            RPG d'exploration et de survie en vue de dessus · Sauvegarde Cloud SQL
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <button
            onClick={() => setStoryOpen(true)}
            style={{
              padding: "0.4rem 0.8rem",
              borderRadius: "0.5rem",
              background: "rgba(120, 53, 15, 0.4)",
              border: "1px solid #d97706",
              color: "#fef08a",
              fontWeight: "600",
              fontSize: "0.8rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
            }}
          >
            <span>📜</span>
            <span>Journal ({gameState.collectedJournals.length}/4)</span>
          </button>

          {gameState.lighthouseLit && (
            <button
              onClick={() => setEpilogueOpen(true)}
              style={{
                padding: "0.4rem 0.8rem",
                borderRadius: "0.5rem",
                background: "linear-gradient(90deg, #f59e0b, #eab308)",
                border: "none",
                color: "#0f172a",
                fontWeight: "bold",
                fontSize: "0.8rem",
                cursor: "pointer",
                boxShadow: "0 0 10px rgba(245, 158, 11, 0.6)",
              }}
            >
              🌅 Voir l'Épilogue
            </button>
          )}
        </div>
      </header>

      {/* Main Game Interface */}
      <main className="game-layout">
        {/* Left: Map */}
        <div>
          <GameMap
            tiles={gameState.tiles}
            exploredTiles={exploredSet}
            playerX={gameState.playerX}
            playerY={gameState.playerY}
            lighthouseLit={gameState.lighthouseLit}
            collectedJournals={gameState.collectedJournals}
            onTileClick={handleTileClick}
          />

          {/* Direct Controls for mobile / touch */}
          <div style={{ display: "flex", justifyContent: "center", gap: "0.5rem", marginTop: "0.75rem" }}>
            <button
              onClick={() => handleMove(0, -1)}
              style={{ padding: "0.5rem 1rem", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "0.375rem", fontSize: "1rem", cursor: "pointer" }}
            >
              ▲
            </button>
            <button
              onClick={() => handleMove(-1, 0)}
              style={{ padding: "0.5rem 1rem", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "0.375rem", fontSize: "1rem", cursor: "pointer" }}
            >
              ◀
            </button>
            <button
              onClick={() => handleMove(0, 1)}
              style={{ padding: "0.5rem 1rem", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "0.375rem", fontSize: "1rem", cursor: "pointer" }}
            >
              ▼
            </button>
            <button
              onClick={() => handleMove(1, 0)}
              style={{ padding: "0.5rem 1rem", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "0.375rem", fontSize: "1rem", cursor: "pointer" }}
            >
              ▶
            </button>
          </div>
        </div>

        {/* Right: Panels */}
        <div className="sidebar-panels">
          <StatusPanel
            energy={gameState.energy}
            maxEnergy={gameState.maxEnergy}
            warmth={gameState.warmth}
            dayTurn={gameState.dayTurn}
            inventory={gameState.inventory}
            collectedCount={gameState.collectedJournals.length}
            playerX={gameState.playerX}
            playerY={gameState.playerY}
            onOpenStory={() => setStoryOpen(true)}
            onGather={() => sendAction("gather")}
            canGather={canGather}
            onLightLighthouse={() => sendAction("light_lighthouse")}
            canLightLighthouse={canLightLighthouse}
            onReset={() => {
              if (confirm("Réinitialiser l'aventure et commencer une nouvelle expédition ?")) {
                sendAction("reset");
              }
            }}
            isGathering={isActing}
          />

          <CraftingPanel
            inventory={gameState.inventory}
            onCraft={(recipeId) => sendAction("craft", { recipeId })}
            disabled={isActing}
          />

          <GameLog logs={gameState.logs} />
        </div>
      </main>

      {/* Modals */}
      <StoryModal
        isOpen={storyOpen}
        onClose={() => setStoryOpen(false)}
        collectedJournals={gameState.collectedJournals}
        lighthouseLit={gameState.lighthouseLit}
        canLight={canLightLighthouse}
        onLightLighthouse={() => {
          sendAction("light_lighthouse");
          setStoryOpen(false);
        }}
      />

      <EpilogueModal
        isOpen={epilogueOpen}
        onClose={() => setEpilogueOpen(false)}
      />
    </div>
  );
}
