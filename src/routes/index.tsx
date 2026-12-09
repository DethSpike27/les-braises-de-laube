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
import { IntroModal } from "../components/IntroModal";
import { LeaderboardModal } from "../components/LeaderboardModal";
import { LighthouseModal } from "../components/LighthouseModal";
import { sounds } from "../game/sounds";

export const Route = createFileRoute("/")({
  component: GameScreen,
});

function GameScreen() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userFirstName, setUserFirstName] = useState("Voyageur");
  const [storyOpen, setStoryOpen] = useState(false);
  const [selectedStoryFragmentId, setSelectedStoryFragmentId] = useState<number | undefined>(undefined);
  const [epilogueOpen, setEpilogueOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [lighthouseModalOpen, setLighthouseModalOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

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
        if (data.firstName) {
          setUserFirstName(data.firstName);
        }

        // Ouvrir automatiquement l'intro au premier tour ou si jamais vu
        const hasSeenIntro = localStorage.getItem("braises_intro_seen");
        if (!hasSeenIntro || data.state.dayTurn <= 1) {
          setIntroOpen(true);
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

  const closeIntro = () => {
    sounds.startAmbientWind();
    setIntroOpen(false);
    localStorage.setItem("braises_intro_seen", "true");
  };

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
        const prevJournals = gameState?.collectedJournals?.length || 0;
        const prevLogs = gameState?.logs || [];
        const newLogs = data.state.logs || [];

        setGameState(data.state);

        // Effets sonores
        if (action === "move") {
          sounds.playFootstep();
        } else if (action === "gather") {
          const currentTile = gameState?.tiles[`${gameState?.playerX},${gameState?.playerY}`];
          sounds.playGather(currentTile?.biome || "forest");
        } else if (action === "craft") {
          if (payload?.recipeId === "campfire") {
            sounds.playCampfire();
          } else {
            sounds.playGather("rock");
          }
        }

        // Sons réactifs selon les événements
        if (newLogs.length > 0 && newLogs[0] !== prevLogs[0]) {
          const latestLog = newLogs[0];
          if (latestLog.includes("Fragment") || latestLog.includes("PHARE") || latestLog.includes("Cache")) {
            sounds.playDiscovery();
          } else if (latestLog.includes("bourrasque") || latestLog.includes("ÉTEINT") || latestLog.includes("hypothermie")) {
            sounds.playGustOfWind();
          }
        }

        if (!wasLit && data.state.lighthouseLit) {
          setLighthouseModalOpen(false);
          setEpilogueOpen(true);
          sounds.playLighthouseFanfare();
        } else if (
          data.state.playerX === LIGHTHOUSE_POS.x &&
          data.state.playerY === LIGHTHOUSE_POS.y &&
          data.state.collectedJournals.length >= 4 &&
          !data.state.lighthouseLit
        ) {
          // Détection automatique de l'arrivée sur le Phare avec les 4 notes
          setLighthouseModalOpen(true);
        } else if (data.state.collectedJournals.length > prevJournals) {
          // Trouver le nouvel ID de fragment ramassé
          const newlyFound = data.state.collectedJournals.find(
            (id: number) => !gameState?.collectedJournals?.includes(id)
          ) || data.state.collectedJournals[data.state.collectedJournals.length - 1];

          setSelectedStoryFragmentId(newlyFound);
          setStoryOpen(true);
        }
      } else if (data.error) {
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
      if (gameState?.lighthouseLit) return;
      sounds.startAmbientWind();
      sendAction("move", { dx, dy });
    },
    [gameState, isActing]
  );

  const handleTileClick = (x: number, y: number) => {
    if (!gameState) return;
    if (gameState.lighthouseLit) return;
    sounds.startAmbientWind();
    if (x === gameState.playerX && y === gameState.playerY) {
      sendAction("gather");
      return;
    }
    sendAction("move", { targetX: x, targetY: y });
  };

  // Clavier
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (storyOpen || epilogueOpen || introOpen || leaderboardOpen) return;
      if (gameState?.lighthouseLit) return; // Partie terminée : aucun déplacement
      sounds.startAmbientWind();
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
  }, [handleMove, storyOpen, epilogueOpen, introOpen]);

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
          <h1 style={{ fontSize: "1.1rem", fontWeight: "bold", color: "#fef08a", display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <span>🔥</span> Les Braises de l'Aube
          </h1>
          <p style={{ fontSize: "0.72rem", color: "#94a3b8" }}>
            RPG d'exploration et de survie en vue de dessus · Sauvegarde Cloud SQL
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <button
            onClick={() => {
              const muted = sounds.toggleMute();
              setIsMuted(muted);
              if (!muted) {
                sounds.startAmbientWind();
              }
            }}
            title={isMuted ? "Activer l'ambiance sonore" : "Couper le son"}
            style={{
              padding: "0.3rem 0.55rem",
              borderRadius: "0.375rem",
              background: "#1e293b",
              border: "1px solid #475569",
              color: isMuted ? "#94a3b8" : "#fef08a",
              fontWeight: "600",
              fontSize: "0.75rem",
              cursor: "pointer",
            }}
          >
            {isMuted ? "🔇" : "🔊"}
          </button>

          <button
            onClick={() => setIntroOpen(true)}
            style={{
              padding: "0.3rem 0.6rem",
              borderRadius: "0.375rem",
              background: "#1e293b",
              border: "1px solid #475569",
              color: "#cbd5e1",
              fontWeight: "600",
              fontSize: "0.75rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "0.25rem",
            }}
          >
            <span>📖</span>
            <span>Aide</span>
          </button>

          <button
            onClick={() => setLeaderboardOpen(true)}
            style={{
              padding: "0.3rem 0.6rem",
              borderRadius: "0.375rem",
              background: "rgba(245, 158, 11, 0.15)",
              border: "1px solid #f59e0b",
              color: "#fef08a",
              fontWeight: "600",
              fontSize: "0.75rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "0.25rem",
              boxShadow: "0 0 10px rgba(245, 158, 11, 0.2)",
            }}
          >
            <span>🏆</span>
            <span>Podium</span>
          </button>

          <button
            onClick={() => setStoryOpen(true)}
            style={{
              padding: "0.3rem 0.6rem",
              borderRadius: "0.375rem",
              background: "rgba(120, 53, 15, 0.4)",
              border: "1px solid #d97706",
              color: "#fef08a",
              fontWeight: "600",
              fontSize: "0.75rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "0.25rem",
            }}
          >
            <span>📜</span>
            <span>Journal ({gameState.collectedJournals.length}/4)</span>
          </button>

          {gameState.lighthouseLit && (
            <button
              onClick={() => setEpilogueOpen(true)}
              style={{
                padding: "0.3rem 0.6rem",
                borderRadius: "0.375rem",
                background: "linear-gradient(90deg, #f59e0b, #eab308)",
                border: "none",
                color: "#0f172a",
                fontWeight: "bold",
                fontSize: "0.75rem",
                cursor: "pointer",
                boxShadow: "0 0 10px rgba(245, 158, 11, 0.6)",
              }}
            >
              🌅 Épilogue
            </button>
          )}

          <button
            onClick={() => {
              if (window.confirm("Êtes-vous sûr de vouloir recommencer l'aventure au début ? Toute la progression sera réinitialisée.")) {
                sendAction("reset");
                setIntroOpen(true);
              }
            }}
            title="Réinitialiser la carte et recommencer l'aventure"
            style={{
              padding: "0.3rem 0.6rem",
              borderRadius: "0.375rem",
              background: "rgba(239, 68, 68, 0.15)",
              border: "1px solid rgba(239, 68, 68, 0.4)",
              color: "#fca5a5",
              fontWeight: "600",
              fontSize: "0.75rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "0.25rem",
              transition: "all 0.15s ease",
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.backgroundColor = "rgba(239, 68, 68, 0.25)";
              e.currentTarget.style.borderColor = "#ef4444";
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.backgroundColor = "rgba(239, 68, 68, 0.15)";
              e.currentTarget.style.borderColor = "rgba(239, 68, 68, 0.4)";
            }}
          >
            <span>🔄</span>
            <span>Recommencer</span>
          </button>
        </div>
      </header>

      {/* Main Game Interface */}
      <main className="game-layout">
        {/* Left: Journal de Bord + Map */}
        <div>
          <GameLog logs={gameState.logs} />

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
          {!gameState.lighthouseLit ? (
            <div style={{ display: "flex", justifyContent: "center", gap: "0.35rem", marginTop: "0.35rem" }}>
              <button
                onClick={() => handleMove(0, -1)}
                style={{ padding: "0.25rem 0.65rem", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "0.3rem", fontSize: "0.85rem", cursor: "pointer" }}
              >
                ▲
              </button>
              <button
                onClick={() => handleMove(-1, 0)}
                style={{ padding: "0.25rem 0.65rem", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "0.3rem", fontSize: "0.85rem", cursor: "pointer" }}
              >
                ◀
              </button>
              <button
                onClick={() => handleMove(0, 1)}
                style={{ padding: "0.25rem 0.65rem", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "0.3rem", fontSize: "0.85rem", cursor: "pointer" }}
              >
                ▼
              </button>
              <button
                onClick={() => handleMove(1, 0)}
                style={{ padding: "0.25rem 0.65rem", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "0.3rem", fontSize: "0.85rem", cursor: "pointer" }}
              >
                ▶
              </button>
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "0.35rem", marginTop: "0.35rem", background: "rgba(245, 158, 11, 0.15)", border: "1px solid #f59e0b", borderRadius: "0.35rem", color: "#fef08a", fontSize: "0.75rem", fontWeight: "bold" }}>
              ✨ L'embrasement du Phare a sauvé la contrée. Votre quête est achevée !
            </div>
          )}
        </div>

        {/* Right: Panels */}
        <div className="sidebar-panels">
          <StatusPanel
            energy={gameState.energy}
            maxEnergy={gameState.maxEnergy}
            warmth={gameState.warmth}
            dayTurn={gameState.dayTurn}
            moveCount={gameState.moveCount || 0}
            inventory={gameState.inventory}
            collectedCount={gameState.collectedJournals.length}
            playerX={gameState.playerX}
            playerY={gameState.playerY}
            onOpenStory={() => setStoryOpen(true)}
            onGather={() => sendAction("gather")}
            canGather={canGather}
            onLightLighthouse={() => setLighthouseModalOpen(true)}
            canLightLighthouse={canLightLighthouse}
            isGathering={isActing}
          />

          <CraftingPanel
            inventory={gameState.inventory}
            onCraft={(recipeId) => sendAction("craft", { recipeId })}
            disabled={isActing}
          />
        </div>
      </main>

      {/* Intro Modal (Instructions & But du jeu) */}
      <IntroModal
        isOpen={introOpen}
        onClose={closeIntro}
      />

      {/* Story Modal */}
      <StoryModal
        isOpen={storyOpen}
        onClose={() => setStoryOpen(false)}
        collectedJournals={gameState.collectedJournals}
        lighthouseLit={gameState.lighthouseLit}
        initialFragmentId={selectedStoryFragmentId}
        canLight={canLightLighthouse}
        onLightLighthouse={() => {
          sendAction("light_lighthouse");
          setStoryOpen(false);
        }}
      />

      {/* Epilogue Modal */}
      <EpilogueModal
        isOpen={epilogueOpen}
        onClose={() => setEpilogueOpen(false)}
        moveCount={gameState.moveCount || (gameState.dayTurn ? gameState.dayTurn - 1 : 0)}
        defaultPlayerName={userFirstName}
      />

      {/* Leaderboard / Podium Modal */}
      <LeaderboardModal
        isOpen={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        currentMoves={gameState.moveCount || (gameState.dayTurn ? gameState.dayTurn - 1 : 0)}
      />

      {/* Popup dédié pour l'Embrasement du Phare */}
      <LighthouseModal
        isOpen={lighthouseModalOpen}
        onClose={() => setLighthouseModalOpen(false)}
        onLight={() => sendAction("light_lighthouse")}
        isLighting={isActing}
      />
    </div>
  );
}
