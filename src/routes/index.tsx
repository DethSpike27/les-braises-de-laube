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
import type { Language } from "../game/i18n";
import { translations } from "../game/i18n";

export const Route = createFileRoute("/")({
  component: GameScreen,
});

function GameScreen() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userFirstName, setUserFirstName] = useState("Voyageur");
  
  // Initialiser la langue immédiatement depuis le localStorage
  const [lang, setLang] = useState<Language>(() => {
    if (typeof window !== "undefined") {
      const savedLang = localStorage.getItem("braises_lang") as Language;
      if (savedLang === "fr" || savedLang === "en") {
        return savedLang;
      }
    }
    return "fr";
  });

  // Écran d'accueil au chargement : permet de choisir sa langue sans précipitation
  const [splashDismissed, setSplashDismissed] = useState(() => {
    if (typeof window !== "undefined") {
      return sessionStorage.getItem("braises_splash_dismissed") === "true";
    }
    return false;
  });

  const [storyOpen, setStoryOpen] = useState(false);
  const [selectedStoryFragmentId, setSelectedStoryFragmentId] = useState<number | undefined>(undefined);
  const [epilogueOpen, setEpilogueOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [lighthouseModalOpen, setLighthouseModalOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const switchLanguage = (newLang: Language) => {
    setLang(newLang);
    if (typeof window !== "undefined") {
      localStorage.setItem("braises_lang", newLang);
    }
  };

  const handleStartGame = () => {
    sounds.startAmbientWind();
    setSplashDismissed(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("braises_splash_dismissed", "true");
    }
  };

  const t = translations[lang];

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

  // Action générique vers l'API avec Optimistic UI pour le déplacement
  const sendAction = async (action: string, payload?: any) => {
    // Si c'est un déplacement, appliquer la mise à jour optimiste immédiatement (0 ms de lag)
    if (action === "move" && gameState && !gameState.lighthouseLit) {
      sounds.playFootstep();
      let targetX = gameState.playerX;
      let targetY = gameState.playerY;

      if (payload?.targetX !== undefined && payload?.targetY !== undefined) {
        targetX = payload.targetX;
        targetY = payload.targetY;
      } else if (payload?.dx !== undefined && payload?.dy !== undefined) {
        targetX = Math.max(0, Math.min(19, gameState.playerX + payload.dx));
        targetY = Math.max(0, Math.min(19, gameState.playerY + payload.dy));
      }

      const targetKey = `${targetX},${targetY}`;
      const targetTile = gameState.tiles[targetKey];

      // Si pas d'obstacle rivière non franchi
      if (!targetTile || targetTile.biome !== "river") {
        const newExplored = new Set(gameState.exploredTiles);
        const sight = gameState.inventory.lantern || gameState.inventory.hasTorch ? 2 : 1;

        for (let dy = -sight; dy <= sight; dy++) {
          for (let dx = -sight; dx <= sight; dx++) {
            const nx = targetX + dx;
            const ny = targetY + dy;
            if (nx >= 0 && nx < 20 && ny >= 0 && ny < 20) {
              newExplored.add(`${nx},${ny}`);
            }
          }
        }

        // Déplacement optimiste instantané
        setGameState((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            playerX: targetX,
            playerY: targetY,
            moveCount: (prev.moveCount || 0) + 1,
            exploredTiles: Array.from(newExplored),
          };
        });
      }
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
    [gameState]
  );

  const handleTileClick = useCallback((x: number, y: number) => {
    if (!gameState) return;
    if (gameState.lighthouseLit) return;
    sounds.startAmbientWind();
    if (x === gameState.playerX && y === gameState.playerY) {
      sendAction("gather");
      return;
    }
    sendAction("move", { targetX: x, targetY: y });
  }, [gameState]);

  // Clavier
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!splashDismissed) return;
      if (storyOpen || epilogueOpen || introOpen || leaderboardOpen || lighthouseModalOpen) return;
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
  }, [handleMove, splashDismissed, storyOpen, epilogueOpen, introOpen, leaderboardOpen, lighthouseModalOpen, gameState?.lighthouseLit]);

  // Écran d'accueil au démarrage : Laisse tout le temps au joueur de choisir sa langue !
  if (!splashDismissed) {
    const isEn = lang === "en";

    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "1.5rem",
          background: "radial-gradient(ellipse at center, #171d2b 0%, #070a10 75%)",
          color: "#f1f5f9",
          position: "relative",
        }}
      >
        {/* Boîte de présentation centrale */}
        <div
          style={{
            maxWidth: "520px",
            width: "100%",
            backgroundColor: "rgba(15, 23, 42, 0.95)",
            border: "2px solid #f59e0b",
            borderRadius: "1.25rem",
            padding: "2rem 1.75rem",
            boxShadow: "0 0 50px rgba(245, 158, 11, 0.35)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "1.4rem",
            textAlign: "center",
            backdropFilter: "blur(10px)",
          }}
        >
          <div style={{ fontSize: "3.5rem", filter: "drop-shadow(0 0 16px rgba(245, 158, 11, 0.6))" }}>
            🔥
          </div>

          <div>
            <h1 style={{ fontSize: "1.6rem", fontWeight: "bold", color: "#fef08a", letterSpacing: "0.02em" }}>
              {isEn ? "The Embers of Dawn" : "Les Braises de l'Aube"}
            </h1>
            <p style={{ fontSize: "0.85rem", color: "#f59e0b", marginTop: "0.35rem", fontStyle: "italic" }}>
              {isEn
                ? "Top-down survival exploration RPG · The Black Winter"
                : "RPG d'exploration et de survie en vue de dessus · L'Hiver Noir"}
            </p>
          </div>

          {/* Sélecteur de langue avec indication claire */}
          <div
            style={{
              width: "100%",
              padding: "1rem",
              backgroundColor: "rgba(10, 14, 23, 0.7)",
              borderRadius: "0.75rem",
              border: "1px solid #334155",
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: "0.82rem", color: "#94a3b8", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              🌐 {isEn ? "Select your language / Choisissez votre langue" : "Choisissez votre langue / Select your language"}
            </span>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", width: "100%", maxWidth: "340px" }}>
              <button
                onClick={() => switchLanguage("fr")}
                style={{
                  padding: "0.65rem 1rem",
                  borderRadius: "0.5rem",
                  fontSize: "0.95rem",
                  fontWeight: "bold",
                  border: lang === "fr" ? "2px solid #f59e0b" : "1px solid #475569",
                  background: lang === "fr" ? "linear-gradient(90deg, #f59e0b, #d97706)" : "#1e293b",
                  color: lang === "fr" ? "#0f172a" : "#cbd5e1",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: lang === "fr" ? "0 0 15px rgba(245, 158, 11, 0.4)" : "none",
                  transition: "all 0.15s ease",
                }}
              >
                Français
              </button>

              <button
                onClick={() => switchLanguage("en")}
                style={{
                  padding: "0.65rem 1rem",
                  borderRadius: "0.5rem",
                  fontSize: "0.95rem",
                  fontWeight: "bold",
                  border: lang === "en" ? "2px solid #f59e0b" : "1px solid #475569",
                  background: lang === "en" ? "linear-gradient(90deg, #f59e0b, #d97706)" : "#1e293b",
                  color: lang === "en" ? "#0f172a" : "#cbd5e1",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: lang === "en" ? "0 0 15px rgba(245, 158, 11, 0.4)" : "none",
                  transition: "all 0.15s ease",
                }}
              >
                English
              </button>
            </div>
          </div>

          {/* Bouton pour entrer dans l'expédition ou message d'erreur si la connexion a échoué */}
          {error ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", alignItems: "center", width: "100%", maxWidth: "340px" }}>
              <span style={{ color: "#f87171", fontSize: "0.85rem" }}>
                {isEn ? "Failed to connect to the valley:" : "Impossible de joindre la vallée :"} {error}
              </span>
              <button
                onClick={loadGame}
                style={{
                  width: "100%",
                  padding: "0.75rem 1.25rem",
                  borderRadius: "0.5rem",
                  background: "#334155",
                  border: "1px solid #64748b",
                  color: "#f8fafc",
                  fontSize: "0.9rem",
                  fontWeight: "bold",
                  cursor: "pointer",
                }}
              >
                🔄 {isEn ? "Retry Connection" : "Réessayer la connexion"}
              </button>
            </div>
          ) : (
            <button
              onClick={handleStartGame}
              disabled={loading && !gameState}
              style={{
                width: "100%",
                maxWidth: "340px",
                padding: "0.85rem 1.5rem",
                borderRadius: "0.6rem",
                fontSize: "1rem",
                fontWeight: "bold",
                border: "none",
                background: "linear-gradient(90deg, #f59e0b, #eab308)",
                color: "#0f172a",
                cursor: loading && !gameState ? "wait" : "pointer",
                boxShadow: "0 0 25px rgba(245, 158, 11, 0.5)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                transition: "transform 0.15s ease",
                opacity: loading && !gameState ? 0.75 : 1,
              }}
            >
              <span>🧭</span>
              <span>
                {loading && !gameState
                  ? (isEn ? "Kindling the embers..." : "Éveil des braises...")
                  : (isEn ? "Start Expedition" : "Lancer l'Expédition")}
              </span>
            </button>
          )}
        </div>
      </div>
    );
  }

  if (error || !gameState) {
    const isEn = lang === "en";
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "1.5rem",
          background: "radial-gradient(ellipse at center, #171d2b 0%, #070a10 75%)",
          color: "#f1f5f9",
          position: "relative",
        }}
      >
        {/* Sélecteur de langue toujours disponible même en cas d'erreur de réseau */}
        <div style={{ position: "absolute", top: "1.5rem", right: "1.5rem", display: "flex", background: "#1e293b", border: "1px solid #475569", borderRadius: "0.375rem", overflow: "hidden", padding: "2px" }}>
          <button
            onClick={() => switchLanguage("fr")}
            style={{
              padding: "0.35rem 0.75rem",
              fontSize: "0.8rem",
              fontWeight: "bold",
              border: "none",
              background: lang === "fr" ? "linear-gradient(90deg, #f59e0b, #d97706)" : "transparent",
              color: lang === "fr" ? "#0f172a" : "#94a3b8",
              cursor: "pointer",
              borderRadius: "0.25rem",
            }}
          >
            Français
          </button>
          <button
            onClick={() => switchLanguage("en")}
            style={{
              padding: "0.35rem 0.75rem",
              fontSize: "0.8rem",
              fontWeight: "bold",
              border: "none",
              background: lang === "en" ? "linear-gradient(90deg, #f59e0b, #d97706)" : "transparent",
              color: lang === "en" ? "#0f172a" : "#94a3b8",
              cursor: "pointer",
              borderRadius: "0.25rem",
            }}
          >
            English
          </button>
        </div>

        <div
          style={{
            maxWidth: "460px",
            width: "100%",
            backgroundColor: "rgba(15, 23, 42, 0.95)",
            border: "1px solid rgba(239, 68, 68, 0.5)",
            borderRadius: "1rem",
            padding: "2rem",
            boxShadow: "0 0 30px rgba(0, 0, 0, 0.7)",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          <div style={{ fontSize: "2.5rem" }}>❄️</div>
          <h2 style={{ fontSize: "1.2rem", color: "#fca5a5", fontWeight: "bold" }}>
            {isEn ? "Connection to the valley interrupted" : "Connexion à la vallée interrompue"}
          </h2>
          <p style={{ fontSize: "0.85rem", color: "#94a3b8", lineHeight: "1.5" }}>
            {error || (isEn ? "The game data is taking longer than expected to load." : "Les données de jeu mettent plus de temps que prévu à charger.")}
          </p>
          <button
            onClick={loadGame}
            style={{
              marginTop: "0.5rem",
              padding: "0.75rem 1.5rem",
              background: "linear-gradient(90deg, #f59e0b, #d97706)",
              color: "#0f172a",
              fontWeight: "bold",
              border: "none",
              borderRadius: "0.5rem",
              cursor: "pointer",
              boxShadow: "0 0 15px rgba(245, 158, 11, 0.4)",
            }}
          >
            🔄 {isEn ? "Retry" : "Réessayer"}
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
            <span>🔥</span> {t.gameTitle}
          </h1>
          <p style={{ fontSize: "0.72rem", color: "#94a3b8" }}>
            {t.gameSubtitle}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          {/* Sélecteur de Langue FR / EN */}
          <div style={{ display: "flex", background: "#1e293b", border: "1px solid #475569", borderRadius: "0.375rem", overflow: "hidden", padding: "1px" }}>
            <button
              onClick={() => switchLanguage("fr")}
              style={{
                padding: "0.25rem 0.5rem",
                fontSize: "0.72rem",
                fontWeight: "bold",
                border: "none",
                background: lang === "fr" ? "linear-gradient(90deg, #f59e0b, #d97706)" : "transparent",
                color: lang === "fr" ? "#0f172a" : "#94a3b8",
                cursor: "pointer",
              }}
            >
              FR
            </button>
            <button
              onClick={() => switchLanguage("en")}
              style={{
                padding: "0.25rem 0.5rem",
                fontSize: "0.72rem",
                fontWeight: "bold",
                border: "none",
                background: lang === "en" ? "linear-gradient(90deg, #f59e0b, #d97706)" : "transparent",
                color: lang === "en" ? "#0f172a" : "#94a3b8",
                cursor: "pointer",
              }}
            >
              EN
            </button>
          </div>

          <button
            onClick={() => {
              const muted = sounds.toggleMute();
              setIsMuted(muted);
              if (!muted) {
                sounds.startAmbientWind();
              }
            }}
            title={isMuted ? t.unmuteSound : t.muteSound}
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
            <span>{t.helpBtn}</span>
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
            <span>{t.podiumBtn}</span>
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
            <span>{t.journalBtn} ({gameState.collectedJournals.length}/4)</span>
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
              🌅 {t.epilogueBtn}
            </button>
          )}

          <button
            onClick={() => {
              if (window.confirm(t.restartConfirm)) {
                sendAction("reset");
                setIntroOpen(true);
              }
            }}
            title={t.restartBtn}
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
          >
            <span>🔄</span>
            <span>{t.restartBtn}</span>
          </button>
        </div>
      </header>

      {/* Main Game Interface */}
      <main className="game-layout">
        {/* Left: Journal de Bord + Map */}
        <div>
          <GameLog
            logs={gameState.logs}
            lang={lang}
            currentTile={currentTile}
            playerX={gameState.playerX}
            playerY={gameState.playerY}
          />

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
              {t.questFinished}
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
            lang={lang}
            onOpenStory={() => setStoryOpen(true)}
            onGather={() => sendAction("gather")}
            canGather={canGather}
            onLightLighthouse={() => setLighthouseModalOpen(true)}
            canLightLighthouse={canLightLighthouse}
            isGathering={isActing}
          />

          <CraftingPanel
            inventory={gameState.inventory}
            lang={lang}
            onCraft={(recipeId) => sendAction("craft", { recipeId })}
            disabled={isActing}
          />
        </div>
      </main>

      {/* Intro Modal (Instructions & But du jeu) */}
      <IntroModal
        isOpen={introOpen}
        lang={lang}
        onLanguageChange={switchLanguage}
        onClose={closeIntro}
      />

      {/* Story Modal */}
      <StoryModal
        isOpen={storyOpen}
        lang={lang}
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
        lang={lang}
        onClose={() => setEpilogueOpen(false)}
        moveCount={gameState.moveCount || (gameState.dayTurn ? gameState.dayTurn - 1 : 0)}
        defaultPlayerName={userFirstName}
      />

      {/* Leaderboard / Podium Modal */}
      <LeaderboardModal
        isOpen={leaderboardOpen}
        lang={lang}
        onClose={() => setLeaderboardOpen(false)}
        currentMoves={gameState.moveCount || (gameState.dayTurn ? gameState.dayTurn - 1 : 0)}
      />

      {/* Popup dédié pour l'Embrasement du Phare */}
      <LighthouseModal
        isOpen={lighthouseModalOpen}
        lang={lang}
        onClose={() => setLighthouseModalOpen(false)}
        onLight={() => sendAction("light_lighthouse")}
        isLighting={isActing}
      />
    </div>
  );
}
