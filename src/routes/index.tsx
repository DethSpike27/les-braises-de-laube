import { createFileRoute } from "@tanstack/react-router";
import React, { useState, useEffect, useCallback, useRef } from "react";
import type { GameState } from "../game/gameState";
import { LIGHTHOUSE_POS } from "../game/gameState";
import { GameMap } from "../components/GameMap";
import { StatusPanel } from "../components/StatusPanel";
import { CraftingPanel } from "../components/CraftingPanel";
import { GameLog } from "../components/GameLog";
import { StoryModal } from "../components/StoryModal";
import { EpilogueModal } from "../components/EpilogueModal";
import { IntroModal } from "../components/IntroModal";
import { SplashScreen } from "../components/SplashScreen";
import { LeaderboardModal } from "../components/LeaderboardModal";
import { LighthouseModal } from "../components/LighthouseModal";
import { RescueModal } from "../components/RescueModal";
import { sounds } from "../game/sounds";
import type { Language } from "../game/i18n";
import { translations } from "../game/i18n";
import { loadLocalGameState, saveLocalGameState, processGameActionLocally } from "../game/localEngine";

export const Route = createFileRoute("/")({
  component: GameScreen,
});

function GameScreen() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const latestStateRef = useRef<GameState | null>(null);
  const syncTimeoutRef = useRef<any>(null);

  // Garder la référence sur le dernier état synchronisé localement
  useEffect(() => {
    latestStateRef.current = gameState;
  }, [gameState]);

  // Synchronisation transparente en tâche de fond vers D1 (debouncée à 400ms)
  const scheduleBackgroundSync = useCallback((stateToSync: GameState) => {
    saveLocalGameState(stateToSync);
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }
    syncTimeoutRef.current = setTimeout(async () => {
      try {
        await fetch("/api/game", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "sync", payload: { state: stateToSync } }),
        });
      } catch {
        // En cas de coupure réseau temporaire, la persistance locale prend le relais
      }
    }, 400);
  }, []);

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

  // Écran d'ouverture cinématique avec l'image : toujours affiché au chargement/rechargement (5 secondes min. puis bouton ✕)
  const [showSplash, setShowSplash] = useState(true);

  // Par défaut au lancement : ouvrir la grande page narrative d'introduction / règles
  const [introOpen, setIntroOpen] = useState(true);

  const [storyOpen, setStoryOpen] = useState(false);
  const [selectedStoryFragmentId, setSelectedStoryFragmentId] = useState<number | undefined>(undefined);
  const [epilogueOpen, setEpilogueOpen] = useState(false);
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

  const t = translations[lang];

  // Charger la sauvegarde
  const loadGame = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/game");
      if (!res.ok) throw new Error("Erreur de chargement");
      const data = await res.json();
      const local = loadLocalGameState();
      if (data.success && data.state) {
        // Si le stockage local du joueur possède une partie plus avancée (plus de pas ou de fragments),
        // on évite d'écraser avec une sauvegarde serveur stale/anonyme inférieure
        const serverMoves = data.state.moveCount || 0;
        const localMoves = local.moveCount || 0;
        const serverNotes = data.state.collectedJournals?.length || 0;
        const localNotes = local.collectedJournals?.length || 0;

        if (localNotes > serverNotes || (localNotes === serverNotes && localMoves > serverMoves)) {
          setGameState(local);
        } else {
          setGameState(data.state);
          saveLocalGameState(data.state);
        }

        if (data.firstName) {
          setUserFirstName(data.firstName);
        }
        return;
      }
      throw new Error("Format invalide");
    } catch (err: any) {
      // Fallback gracieux si l'API n'est pas disponible (ex: GitHub Pages statique)
      const local = loadLocalGameState();
      setGameState(local);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGame();
  }, []);

  // Détection automatique de l'arrivée au Phare avec les 4 notes
  useEffect(() => {
    if (
      gameState &&
      gameState.playerX === LIGHTHOUSE_POS.x &&
      gameState.playerY === LIGHTHOUSE_POS.y &&
      gameState.collectedJournals.length >= 4 &&
      !gameState.lighthouseLit &&
      !storyOpen &&
      !epilogueOpen &&
      !introOpen &&
      !gameState.isFainted
    ) {
      setLighthouseModalOpen(true);
    }
  }, [
    gameState?.playerX,
    gameState?.playerY,
    gameState?.collectedJournals.length,
    gameState?.lighthouseLit,
    gameState?.isFainted,
    storyOpen,
    epilogueOpen,
    introOpen,
  ]);

  const handleFinishSplash = () => {
    setShowSplash(false);
    sounds.startAmbientWind();
    setIntroOpen(true);
  };

  const closeIntro = () => {
    sounds.startAmbientWind();
    setIntroOpen(false);
  };

  // Traitement 100% réactif (0 ms) avec exécution locale immédiate et sync silencieuse
  const sendAction = async (action: string, payload?: any) => {
    const currentState = latestStateRef.current || gameState;
    if (!currentState) return;

    // Si le phare est déjà allumé, bloquer toute action sauf reset
    if (currentState.lighthouseLit && action !== "reset") return;

    try {
      const localResult = processGameActionLocally(currentState, action, payload, lang);
      if (!localResult.success || !localResult.state) {
        if (localResult.error) {
          const errState: GameState = {
            ...currentState,
            logs: [localResult.error!, ...currentState.logs].slice(0, 50),
          };
          latestStateRef.current = errState;
          setGameState(errState);
        }
        return;
      }

      const nextState = localResult.state;
      const wasLit = currentState.lighthouseLit;
      const prevJournals = currentState.collectedJournals?.length || 0;
      const prevLogs = currentState.logs || [];
      const newLogs = nextState.logs || [];

      // Effets sonores
      try {
        if (action === "move") {
          sounds.playFootstep();
        } else if (action === "gather") {
          const currentTile = currentState.tiles[`${currentState.playerX},${currentState.playerY}`];
          sounds.playGather(currentTile?.biome || "forest");
        } else if (action === "craft") {
          if (payload?.recipeId === "campfire") {
            sounds.playCampfire();
          } else {
            sounds.playGather("rock");
          }
        }

        if (newLogs.length > 0 && newLogs[0] !== prevLogs[0]) {
          const latestLog = newLogs[0];
          if (latestLog.includes("Fragment") || latestLog.includes("PHARE") || latestLog.includes("Cache") || latestLog.includes("murmure")) {
            sounds.playDiscovery();
          } else if (latestLog.includes("bourrasque") || latestLog.includes("ÉTEINT") || latestLog.includes("hypothermie")) {
            sounds.playGustOfWind();
          }
        }
      } catch {}

      // Mise à jour d'état instantanée 60 FPS
      latestStateRef.current = nextState;
      setGameState(nextState);

      // Détection immédiate du Phare et des fragments
      if (!wasLit && nextState.lighthouseLit) {
        setLighthouseModalOpen(false);
        setEpilogueOpen(true);
        sounds.playLighthouseFanfare();
      } else if (
        nextState.playerX === LIGHTHOUSE_POS.x &&
        nextState.playerY === LIGHTHOUSE_POS.y &&
        nextState.collectedJournals.length >= 4 &&
        !nextState.lighthouseLit
      ) {
        setLighthouseModalOpen(true);
      } else if (nextState.collectedJournals.length > prevJournals) {
        const newlyFound = nextState.collectedJournals.find(
          (id: number) => !currentState.collectedJournals?.includes(id)
        ) || nextState.collectedJournals[nextState.collectedJournals.length - 1];

        setSelectedStoryFragmentId(newlyFound);
        setStoryOpen(true);
      }

      // Synchronisation en tâche de fond vers Gizmos D1 (non bloquante)
      if (action === "reset") {
        saveLocalGameState(nextState);
        try {
          await fetch("/api/game", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "reset" }),
          });
        } catch {}
      } else {
        scheduleBackgroundSync(nextState);
      }
    } catch (err) {
      console.error("Action error:", err);
    }
  };

  // Déplacement
  const handleMove = useCallback(
    (dx: number, dy: number) => {
      const current = latestStateRef.current || gameState;
      if (current?.lighthouseLit) return;
      sounds.startAmbientWind();
      sendAction("move", { dx, dy });
    },
    []
  );

  const handleTileClick = useCallback((x: number, y: number) => {
    const current = latestStateRef.current || gameState;
    if (!current) return;
    if (current.lighthouseLit) return;
    sounds.startAmbientWind();
    if (x === current.playerX && y === current.playerY) {
      // Si on clique sur la case où se trouve le joueur au Phare avec les 4 notes, ouvrir le dialogue d'embrasement
      if (x === LIGHTHOUSE_POS.x && y === LIGHTHOUSE_POS.y && current.collectedJournals.length >= 4) {
        setLighthouseModalOpen(true);
        return;
      }
      sendAction("gather");
      return;
    }
    sendAction("move", { targetX: x, targetY: y });
  }, []);

  // Clavier (capturé avec { capture: true } pour ne jamais être bloqué par le focus d'un bouton)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignorer uniquement si l'utilisateur tape du texte dans un vrai champ input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      const current = latestStateRef.current || gameState;
      if (storyOpen || epilogueOpen || introOpen || leaderboardOpen || lighthouseModalOpen || current?.isFainted) return;
      if (current?.lighthouseLit) return; // Partie terminée : aucun déplacement

      // Libérer le focus si un bouton est sélectionné
      if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
        document.activeElement.blur();
      }

      const key = e.key.toLowerCase();
      let handled = false;

      // Déplacements classiques (flèches, ZQSD, WASD, codes physiques et touches)
      if (
        key === "arrowup" ||
        key === "w" ||
        key === "z" ||
        key === "8" ||
        e.code === "ArrowUp" ||
        e.code === "KeyW" ||
        e.code === "KeyZ" ||
        e.code === "Numpad8"
      ) {
        handleMove(0, -1);
        handled = true;
      } else if (
        key === "arrowdown" ||
        key === "s" ||
        key === "2" ||
        e.code === "ArrowDown" ||
        e.code === "KeyS" ||
        e.code === "Numpad2"
      ) {
        handleMove(0, 1);
        handled = true;
      } else if (
        key === "arrowleft" ||
        key === "a" ||
        key === "q" ||
        key === "4" ||
        e.code === "ArrowLeft" ||
        e.code === "KeyA" ||
        e.code === "KeyQ" ||
        e.code === "Numpad4"
      ) {
        handleMove(-1, 0);
        handled = true;
      } else if (
        key === "arrowright" ||
        key === "d" ||
        key === "6" ||
        e.code === "ArrowRight" ||
        e.code === "KeyD" ||
        e.code === "Numpad6"
      ) {
        handleMove(1, 0);
        handled = true;
      } 
      // Pavé numérique et diagonales :
      // 9 = Haut-Droit, 7 = Haut-Gauche, 3 = Bas-Droit, 1 = Bas-Gauche
      else if (key === "9" || e.code === "Numpad9") {
        handleMove(1, -1); // Droite / Haut
        handled = true;
      } else if (key === "7" || e.code === "Numpad7") {
        handleMove(-1, -1); // Gauche / Haut
        handled = true;
      } else if (key === "3" || e.code === "Numpad3") {
        handleMove(1, 1); // Droite / Bas
        handled = true;
      } else if (key === "1" || e.code === "Numpad1") {
        handleMove(-1, 1); // Gauche / Bas
        handled = true;
      } 
      // Récolte : E, Espace ou 5 du pavé numérique
      else if (key === "e" || key === " " || key === "5" || e.code === "KeyE" || e.code === "Space" || e.code === "Numpad5") {
        sendAction("gather");
        handled = true;
      }

      if (handled) {
        e.preventDefault();
        e.stopPropagation();
        sounds.startAmbientWind();
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [handleMove, storyOpen, epilogueOpen, introOpen, leaderboardOpen, lighthouseModalOpen]);

  // Si l'écran cinématique de démarrage est actif (5 secondes min. avec bouton ✕)
  if (showSplash) {
    return (
      <SplashScreen
        onFinish={handleFinishSplash}
        lang={lang}
      />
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
        {/* Sélecteur de langue toujours disponible */}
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

        {/* Si c'est l'écran d'introduction initial et que les données se chargent encore en arrière-plan */}
        {introOpen ? (
          <IntroModal
            isOpen={true}
            lang={lang}
            isLoading={loading}
            onLanguageChange={switchLanguage}
            onClose={() => {
              if (gameState) {
                closeIntro();
              }
            }}
          />
        ) : (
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
        )}
      </div>
    );
  }

  const currentTileKey = `${gameState.playerX},${gameState.playerY}`;
  const currentTile = gameState.tiles[currentTileKey];
  const isBaseCamp = gameState.playerX === 10 && gameState.playerY === 18;
  const hasWarmthSecurity = Boolean(currentTile?.hasCampfire || isBaseCamp);

  // Fouille de fortune strictement réservée à l'agonie thermique (0 Bois, pas de feu, Chaleur < 30%, case non encore fouillée)
  const isAgony = gameState.inventory.wood === 0 && !hasWarmthSecurity && gameState.warmth < 30;
  const isScavenge = Boolean(
    currentTile &&
    currentTile.resourceRemaining <= 0 &&
    currentTile.biome !== "river" &&
    currentTile.biome !== "ice_ford" &&
    !currentTile.scavenged &&
    isAgony
  );

  const canGather = Boolean(
    currentTile &&
    ((currentTile.resourceRemaining > 0 && gameState.energy >= 2) ||
     (isScavenge && gameState.energy >= 6))
  );
  const canRest = hasWarmthSecurity;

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
                setShowSplash(true);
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
        {/* Left: Map + Direct Controls */}
        <div>
          <GameMap
            tiles={gameState.tiles}
            exploredTiles={exploredSet}
            playerX={gameState.playerX}
            playerY={gameState.playerY}
            lighthouseLit={gameState.lighthouseLit}
            collectedJournals={gameState.collectedJournals}
            onTileClick={handleTileClick}
            isBlizzard={gameState.isBlizzard}
          />

          {/* Direct Controls for mobile / touch (avec support des 8 directions) */}
          {!gameState.lighthouseLit ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.25rem", marginTop: "0.4rem" }}>
              <div style={{ display: "flex", gap: "0.25rem" }}>
                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleMove(-1, -1);
                  }}
                  tabIndex={-1}
                  title="Haut-Gauche (7)"
                  style={{ padding: "0.3rem 0.6rem", background: "#1e293b", color: "#cbd5e1", border: "1px solid #334155", borderRadius: "0.3rem", fontSize: "0.8rem", cursor: "pointer" }}
                >
                  ↖
                </button>
                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleMove(0, -1);
                  }}
                  tabIndex={-1}
                  title="Haut (8)"
                  style={{ padding: "0.3rem 0.75rem", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "0.3rem", fontSize: "0.85rem", cursor: "pointer" }}
                >
                  ▲
                </button>
                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleMove(1, -1);
                  }}
                  tabIndex={-1}
                  title="Haut-Droit (9)"
                  style={{ padding: "0.3rem 0.6rem", background: "#1e293b", color: "#cbd5e1", border: "1px solid #334155", borderRadius: "0.3rem", fontSize: "0.8rem", cursor: "pointer" }}
                >
                  ↗
                </button>
              </div>
              <div style={{ display: "flex", gap: "0.25rem" }}>
                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleMove(-1, 0);
                  }}
                  tabIndex={-1}
                  title="Gauche (4)"
                  style={{ padding: "0.3rem 0.75rem", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "0.3rem", fontSize: "0.85rem", cursor: "pointer" }}
                >
                  ◀
                </button>
                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    if (canLightLighthouse) {
                      setLighthouseModalOpen(true);
                    } else {
                      sendAction("gather");
                    }
                  }}
                  tabIndex={-1}
                  title={canLightLighthouse ? t.lightLighthouseBtn : "Récolter (5 / E)"}
                  style={{
                    padding: "0.3rem 0.65rem",
                    background: canLightLighthouse ? "linear-gradient(90deg, #f59e0b, #eab308)" : (canGather ? "#059669" : "#334155"),
                    color: canLightLighthouse ? "#0f172a" : "#fff",
                    border: canLightLighthouse ? "1px solid #fde047" : "1px solid #475569",
                    borderRadius: "0.3rem",
                    fontSize: "0.8rem",
                    cursor: "pointer",
                    fontWeight: "bold",
                    boxShadow: canLightLighthouse ? "0 0 10px rgba(245, 158, 11, 0.7)" : "none",
                  }}
                >
                  {canLightLighthouse ? "🔥" : "⛏️"}
                </button>
                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleMove(1, 0);
                  }}
                  tabIndex={-1}
                  title="Droite (6)"
                  style={{ padding: "0.3rem 0.75rem", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "0.3rem", fontSize: "0.85rem", cursor: "pointer" }}
                >
                  ▶
                </button>
              </div>
              <div style={{ display: "flex", gap: "0.25rem" }}>
                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleMove(-1, 1);
                  }}
                  tabIndex={-1}
                  title="Bas-Gauche (1)"
                  style={{ padding: "0.3rem 0.6rem", background: "#1e293b", color: "#cbd5e1", border: "1px solid #334155", borderRadius: "0.3rem", fontSize: "0.8rem", cursor: "pointer" }}
                >
                  ↙
                </button>
                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleMove(0, 1);
                  }}
                  tabIndex={-1}
                  title="Bas (2)"
                  style={{ padding: "0.3rem 0.75rem", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "0.3rem", fontSize: "0.85rem", cursor: "pointer" }}
                >
                  ▼
                </button>
                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleMove(1, 1);
                  }}
                  tabIndex={-1}
                  title="Bas-Droit (3)"
                  style={{ padding: "0.3rem 0.6rem", background: "#1e293b", color: "#cbd5e1", border: "1px solid #334155", borderRadius: "0.3rem", fontSize: "0.8rem", cursor: "pointer" }}
                >
                  ↘
                </button>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "0.35rem", marginTop: "0.35rem", background: "rgba(245, 158, 11, 0.15)", border: "1px solid #f59e0b", borderRadius: "0.35rem", color: "#fef08a", fontSize: "0.75rem", fontWeight: "bold" }}>
              {t.questFinished}
            </div>
          )}
        </div>

        {/* Right: Panels */}
        <div className="sidebar-panels">
          <GameLog
            logs={gameState.logs}
            lang={lang}
            currentTile={currentTile}
            playerX={gameState.playerX}
            playerY={gameState.playerY}
            collectedJournals={gameState.collectedJournals}
          />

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
            onGather={() => {
              sounds.playGather(currentTile?.biome || "clearing");
              sendAction("gather");
            }}
            canGather={canGather}
            isScavenge={isScavenge}
            onRest={() => {
              sounds.playCampfire();
              sendAction("rest");
            }}
            canRest={canRest}
            isBlizzard={gameState.isBlizzard}
            onLightLighthouse={() => setLighthouseModalOpen(true)}
            canLightLighthouse={canLightLighthouse}
            isGathering={isActing}
          />

          <CraftingPanel
            inventory={gameState.inventory}
            lang={lang}
            onCraft={(recipeId) => {
              sounds.playCraftSuccess();
              sendAction("craft", { recipeId });
            }}
            disabled={isActing}
          />
        </div>
      </main>

      {/* Intro Modal (Instructions & But du jeu) */}
      <IntroModal
        isOpen={introOpen}
        lang={lang}
        isLoading={loading && !gameState}
        onLanguageChange={switchLanguage}
        onClose={closeIntro}
      />

      {/* Story Modal */}
      <StoryModal
        isOpen={storyOpen}
        lang={lang}
        onClose={() => {
          setStoryOpen(false);
          // Si on est déjà au Phare avec les 4 notes en fermant le journal, ouvrir le popup du phare
          if (
            gameState &&
            gameState.playerX === LIGHTHOUSE_POS.x &&
            gameState.playerY === LIGHTHOUSE_POS.y &&
            gameState.collectedJournals.length >= 4 &&
            !gameState.lighthouseLit
          ) {
            setLighthouseModalOpen(true);
          }
        }}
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

      {/* Popup d'Evanouissement et Rapatriement de Secours */}
      <RescueModal
        isOpen={Boolean(gameState.isFainted)}
        lang={lang}
        penaltySteps={gameState.faintPenaltySteps || (Math.abs(gameState.playerX - 10) + Math.abs(gameState.playerY - 18))}
        loreIndex={gameState.faintLoreIndex ?? 0}
        onRecover={() => sendAction("rescue_recover")}
        onRestart={() => {
          if (confirm(translations[lang].restartConfirm)) {
            sendAction("reset");
          }
        }}
      />
    </div>
  );
}
