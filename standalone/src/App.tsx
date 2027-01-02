import React, { useState, useEffect, useCallback, useRef } from "react";
import type { GameState } from "./game/gameState";
import { canOpenLighthouseModal } from "./game/lighthouseAccess";
import { GameMap } from "./components/GameMap";
import { GameMap3D } from "./components/GameMap3D";
import { StatusPanel } from "./components/StatusPanel";
import { CraftingPanel } from "./components/CraftingPanel";
import { GameLog } from "./components/GameLog";
import { StoryModal } from "./components/StoryModal";
import { EpilogueModal } from "./components/EpilogueModal";
import { IntroModal } from "./components/IntroModal";
import { SplashScreen } from "./components/SplashScreen";
import { LeaderboardModal } from "./components/LeaderboardModal";
import { LighthouseModal } from "./components/LighthouseModal";
import { RescueModal } from "./components/RescueModal";
import { sounds } from "./game/sounds";
import type { Language } from "./game/i18n";
import { translations } from "./game/i18n";
import { loadLocalGameState, saveLocalGameState, processGameActionLocally } from "./game/localEngine";

export function App() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const gameStateRef = useRef<GameState | null>(null);
  gameStateRef.current = gameState;
  const isActingRef = useRef(false);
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
  const [viewMode, setViewMode] = useState<"2d" | "3d">(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("braises_view_mode") as "2d" | "3d") || "3d";
    }
    return "3d";
  });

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
      // L'ouverture du popup du Phare est un état d'interface transitoire, jamais
      // sauvegardé. On le referme au chargement : une sauvegarde au camp (après un
      // évanouissement / rapatriement) ne doit jamais rouvrir la popup au rechargement.
      setLighthouseModalOpen(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGame();
  }, []);

  // Détection automatique de l'arrivée au Phare avec les 4 notes
  useEffect(() => {
    if (canOpenLighthouseModal(gameState) && !storyOpen && !epilogueOpen && !introOpen) {
      setLighthouseModalOpen(true);
    }
  }, [
    gameState,
    storyOpen,
    epilogueOpen,
    introOpen,
  ]);

  // Garde-fou : le popup du Phare ne doit jamais rester ouvert dès que le joueur
  // n'est plus sur la case du Phare (rapatrié au camp après évanouissement),
  // qu'il est évanoui, que le Phare est déjà embrasé ou qu'il manque des notes.
  useEffect(() => {
    if (lighthouseModalOpen && !canOpenLighthouseModal(gameState)) {
      setLighthouseModalOpen(false);
    }
  }, [lighthouseModalOpen, gameState]);

  const handleFinishSplash = () => {
    setShowSplash(false);
    sounds.startAmbientWind();
    setIntroOpen(true);
  };

  const closeIntro = () => {
    sounds.startAmbientWind();
    setIntroOpen(false);
  };

  // Action générique vers l'API avec Optimistic UI et verrou de concurrence pour le déplacement
  const sendAction = async (action: string, payload?: any) => {
    // Si une action réseau ou un déplacement est déjà en cours d'envoi, ne pas télescoper les requêtes
    if (isActingRef.current) return;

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

      // Si pas d'obstacle rivière infranchissable (traversable si déjà un pont ou si on possède un pont dans l'inventaire)
      const canCrossRiver = !targetTile || targetTile.biome !== "river" || gameState.inventory.woodenBridges > 0;
      if (canCrossRiver) {
        const newExplored = new Set(gameState.exploredTiles);
        const sight = (gameState.inventory.lantern || gameState.inventory.hasTorch || gameState.inventory.emberTorch) ? 2 : 1;

        for (let dy = -sight; dy <= sight; dy++) {
          for (let dx = -sight; dx <= sight; dx++) {
            const nx = targetX + dx;
            const ny = targetY + dy;
            if (nx >= 0 && nx < 20 && ny >= 0 && ny < 20) {
              newExplored.add(`${nx},${ny}`);
            }
          }
        }

        // Déplacement optimiste instantané (avec pose visuelle du pont et décompte immédiat si rivière)
        setGameState((prev) => {
          if (!prev) return prev;
          const updatedTiles = { ...prev.tiles };
          const updatedInv = { ...prev.inventory };
          if (targetTile && (targetTile.biome === "river" || targetTile.biome === "ice_ford") && updatedInv.woodenBridges > 0) {
            updatedInv.woodenBridges -= 1;
            updatedTiles[targetKey] = {
              ...targetTile,
              biome: "bridge",
            };
          }
          return {
            ...prev,
            playerX: targetX,
            playerY: targetY,
            moveCount: (prev.moveCount || 0) + 1,
            exploredTiles: Array.from(newExplored),
            inventory: updatedInv,
            tiles: updatedTiles,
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

      // Révélation instantanée optimiste (0 ms de lag) dès la fabrication d'une torche ou de la lanterne
      if (gameState && (payload?.recipeId === "torch" || payload?.recipeId === "ember_torch" || payload?.recipeId === "lantern" || payload?.recipeId === "campfire")) {
        const recipeId = payload.recipeId;
        const newSight = 2;
        const newExplored = new Set(gameState.exploredTiles);
        for (let dy = -newSight; dy <= newSight; dy++) {
          for (let dx = -newSight; dx <= newSight; dx++) {
            const nx = gameState.playerX + dx;
            const ny = gameState.playerY + dy;
            if (nx >= 0 && nx < 20 && ny >= 0 && ny < 20) {
              newExplored.add(`${nx},${ny}`);
            }
          }
        }
        setGameState((prev) => prev ? {
          ...prev,
          exploredTiles: Array.from(newExplored),
        } : prev);
      }
    }

    try {
      isActingRef.current = true;
      setIsActing(true);
      const res = await fetch("/api/game", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, payload }),
      });
      let data: any;
      if (res.ok) {
        data = await res.json();
      } else {
        throw new Error("API non disponible");
      }

      if (data.success && data.state) {
        const wasLit = gameState?.lighthouseLit;
        const prevJournals = gameState?.collectedJournals?.length || 0;
        const prevLogs = gameState?.logs || [];
        const newLogs = data.state.logs || [];

        setGameState(data.state);
        saveLocalGameState(data.state);

        // Sons réactifs selon les événements
        if (newLogs.length > 0 && newLogs[0] !== prevLogs[0]) {
          const latestLog = newLogs[0];
          if (latestLog.includes("BLIZZARD") || latestLog.includes("tempête")) {
            sounds.playBlizzardWarning();
          } else if (latestLog.includes("Fragment") || latestLog.includes("PHARE") || latestLog.includes("Cache") || latestLog.includes("murmure")) {
            sounds.playDiscovery();
          } else if (latestLog.includes("bourrasque") || latestLog.includes("ÉTEINT") || latestLog.includes("hypothermie")) {
            sounds.playGustOfWind();
          }
        }

        if (!wasLit && data.state.lighthouseLit) {
          setLighthouseModalOpen(false);
          setEpilogueOpen(true);
          sounds.playLighthouseFanfare();
        } else if (canOpenLighthouseModal(data.state)) {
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

        // Si le joueur n'est plus en état d'embraser le Phare (évanoui, rapatrié au
        // camp, phare déjà allumé...), le popup ne doit pas rester ouvert.
        if (!canOpenLighthouseModal(data.state)) {
          setLighthouseModalOpen(false);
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
      // Fallback local instantané si API absente ou erreur réseau
      if (gameState) {
        const localResult = processGameActionLocally(gameState, action, payload, lang);
        if (localResult.success && localResult.state) {
          const wasLit = gameState.lighthouseLit;
          const prevJournals = gameState.collectedJournals?.length || 0;
          const prevLogs = gameState.logs || [];
          const newLogs = localResult.state.logs || [];

          setGameState(localResult.state);

          if (newLogs.length > 0 && newLogs[0] !== prevLogs[0]) {
            const latestLog = newLogs[0];
            if (latestLog.includes("BLIZZARD") || latestLog.includes("tempête")) {
              sounds.playBlizzardWarning();
            } else if (latestLog.includes("Fragment") || latestLog.includes("PHARE") || latestLog.includes("Cache") || latestLog.includes("murmure")) {
              sounds.playDiscovery();
            } else if (latestLog.includes("bourrasque") || latestLog.includes("ÉTEINT") || latestLog.includes("hypothermie")) {
              sounds.playGustOfWind();
            }
          }

          if (!wasLit && localResult.state.lighthouseLit) {
            setLighthouseModalOpen(false);
            setEpilogueOpen(true);
            sounds.playLighthouseFanfare();
          } else if (canOpenLighthouseModal(localResult.state)) {
            setLighthouseModalOpen(true);
          } else if (localResult.state.collectedJournals.length > prevJournals) {
            const newlyFound = localResult.state.collectedJournals.find(
              (id: number) => !gameState.collectedJournals?.includes(id)
            ) || localResult.state.collectedJournals[localResult.state.collectedJournals.length - 1];

            setSelectedStoryFragmentId(newlyFound);
            setStoryOpen(true);
          }

          // Même garde-fou que ci-dessus : évanouissement + rapatriement au camp
          // ne doivent jamais laisser le popup du Phare ouvert sur la carte.
          if (!canOpenLighthouseModal(localResult.state)) {
            setLighthouseModalOpen(false);
          }
        } else if (localResult.error) {
          setGameState({
            ...gameState,
            logs: [localResult.error, ...gameState.logs].slice(0, 50),
          });
        }
      }
    } finally {
      isActingRef.current = false;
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
      // Si on clique sur la case où se trouve le joueur au Phare avec les 4 notes, ouvrir le dialogue d'embrasement
      if (canOpenLighthouseModal(gameState)) {
        setLighthouseModalOpen(true);
        return;
      }
      sendAction("gather");
      return;
    }
    sendAction("move", { targetX: x, targetY: y });
  }, [gameState]);

  // Clavier
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (storyOpen || epilogueOpen || introOpen || leaderboardOpen || lighthouseModalOpen || gameState?.isFainted) return;
      if (gameState?.lighthouseLit) return; // Partie terminée : aucun déplacement
      sounds.startAmbientWind();
      const key = e.key.toLowerCase();

      // Déplacements classiques (flèches, ZQSD, WASD)
      if (key === "arrowup" || key === "w" || key === "z" || key === "8" || e.code === "Numpad8") {
        e.preventDefault();
        handleMove(0, -1);
      } else if (key === "arrowdown" || key === "s" || key === "2" || e.code === "Numpad2") {
        e.preventDefault();
        handleMove(0, 1);
      } else if (key === "arrowleft" || key === "a" || key === "q" || key === "4" || e.code === "Numpad4") {
        e.preventDefault();
        handleMove(-1, 0);
      } else if (key === "arrowright" || key === "d" || key === "6" || e.code === "Numpad6") {
        e.preventDefault();
        handleMove(1, 0);
      } 
      // Pavé numérique et diagonales :
      // 9 = Haut-Droit, 7 = Haut-Gauche, 3 = Bas-Droit, 1 = Bas-Gauche
      else if (key === "9" || e.code === "Numpad9") {
        e.preventDefault();
        handleMove(1, -1); // Droite / Haut
      } else if (key === "7" || e.code === "Numpad7") {
        e.preventDefault();
        handleMove(-1, -1); // Gauche / Haut
      } else if (key === "3" || e.code === "Numpad3") {
        e.preventDefault();
        handleMove(1, 1); // Droite / Bas
      } else if (key === "1" || e.code === "Numpad1") {
        e.preventDefault();
        handleMove(-1, 1); // Gauche / Bas
      } 
      // Récolte : E, Espace ou 5 du pavé numérique
      else if (key === "e" || key === " " || key === "5" || e.code === "Numpad5") {
        e.preventDefault();
        sendAction("gather");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleMove, storyOpen, epilogueOpen, introOpen, leaderboardOpen, lighthouseModalOpen, gameState?.lighthouseLit, gameState?.isFainted]);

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

  const canLightLighthouse = canOpenLighthouseModal(gameState);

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

          {/* Bascule 2D / 3D */}
          <div style={{ display: "flex", background: "#1e293b", border: "1px solid #475569", borderRadius: "0.375rem", overflow: "hidden", padding: "1px" }}>
            <button
              onClick={() => {
                setViewMode("3d");
                if (typeof window !== "undefined") localStorage.setItem("braises_view_mode", "3d");
              }}
              title={lang === "fr" ? "Vue 3D Low-Poly" : "3D Low-Poly View"}
              style={{
                padding: "0.25rem 0.5rem",
                fontSize: "0.72rem",
                fontWeight: "bold",
                border: "none",
                background: viewMode === "3d" ? "linear-gradient(90deg, #f59e0b, #d97706)" : "transparent",
                color: viewMode === "3d" ? "#0f172a" : "#94a3b8",
                cursor: "pointer",
              }}
            >
              🏔️ 3D
            </button>
            <button
              onClick={() => {
                setViewMode("2d");
                if (typeof window !== "undefined") localStorage.setItem("braises_view_mode", "2d");
              }}
              title={lang === "fr" ? "Vue Carte 2D" : "2D Grid View"}
              style={{
                padding: "0.25rem 0.5rem",
                fontSize: "0.72rem",
                fontWeight: "bold",
                border: "none",
                background: viewMode === "2d" ? "linear-gradient(90deg, #f59e0b, #d97706)" : "transparent",
                color: viewMode === "2d" ? "#0f172a" : "#94a3b8",
                cursor: "pointer",
              }}
            >
              🗺️ 2D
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
          {viewMode === "3d" ? (
            <GameMap3D
              tiles={gameState.tiles}
              exploredTiles={exploredSet}
              playerX={gameState.playerX}
              playerY={gameState.playerY}
              lighthouseLit={gameState.lighthouseLit}
              collectedJournals={gameState.collectedJournals}
              onTileClick={handleTileClick}
              isBlizzard={gameState.isBlizzard}
            />
          ) : (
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
          )}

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
            onLightLighthouse={() => {
              if (canOpenLighthouseModal(gameState)) setLighthouseModalOpen(true);
            }}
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
          if (canOpenLighthouseModal(gameState)) {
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
