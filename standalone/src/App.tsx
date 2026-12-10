import React, { useState, useEffect, useCallback } from "react";
import type { GameState } from "./game/gameState";
import { LIGHTHOUSE_POS } from "./game/gameState";
import { GameMap } from "./components/GameMap";
import { StatusPanel } from "./components/StatusPanel";
import { CraftingPanel } from "./components/CraftingPanel";
import { GameLog } from "./components/GameLog";
import { StoryModal } from "./components/StoryModal";
import { EpilogueModal } from "./components/EpilogueModal";
import { IntroModal } from "./components/IntroModal";
import { SplashScreen } from "./components/SplashScreen";
import { LeaderboardModal } from "./components/LeaderboardModal";
import { LighthouseModal } from "./components/LighthouseModal";
import { sounds } from "./game/sounds";
import type { Language } from "./game/i18n";
import { translations } from "./game/i18n";
import { loadLocalGameState, processGameActionLocally } from "./game/localEngine";

export function App() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userFirstName, setUserFirstName] = useState("Voyageur");

  const [lang, setLang] = useState<Language>(() => {
    if (typeof window !== "undefined") {
      const savedLang = localStorage.getItem("braises_lang") as Language;
      if (savedLang === "fr" || savedLang === "en") {
        return savedLang;
      }
    }
    return "fr";
  });

  const [showSplash, setShowSplash] = useState(true);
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

  const loadGame = () => {
    try {
      setLoading(true);
      const state = loadLocalGameState();
      setGameState(state);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGame();
  }, []);

  const handleFinishSplash = () => {
    setShowSplash(false);
    sounds.startAmbientWind();
    setIntroOpen(true);
  };

  const closeIntro = () => {
    sounds.startAmbientWind();
    setIntroOpen(false);
  };

  const sendAction = async (action: string, payload?: any) => {
    if (!gameState) return;

    if (action === "move" && !gameState.lighthouseLit) {
      sounds.playFootstep();
    } else if (action === "gather") {
      const currentTile = gameState.tiles[`${gameState.playerX},${gameState.playerY}`];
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
      const res = processGameActionLocally(gameState, action, payload);

      if (res.success && res.state) {
        const wasLit = gameState.lighthouseLit;
        const prevJournals = gameState.collectedJournals?.length || 0;
        const prevLogs = gameState.logs || [];
        const newLogs = res.state.logs || [];

        setGameState(res.state);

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

        if (!wasLit && res.state.lighthouseLit) {
          setLighthouseModalOpen(false);
          setEpilogueOpen(true);
          sounds.playLighthouseFanfare();
        } else if (
          res.state.playerX === LIGHTHOUSE_POS.x &&
          res.state.playerY === LIGHTHOUSE_POS.y &&
          res.state.collectedJournals.length >= 4 &&
          !res.state.lighthouseLit
        ) {
          setLighthouseModalOpen(true);
        } else if (res.state.collectedJournals.length > prevJournals) {
          const newlyFound = res.state.collectedJournals.find(
            (id: number) => !gameState.collectedJournals?.includes(id)
          ) || res.state.collectedJournals[res.state.collectedJournals.length - 1];

          setSelectedStoryFragmentId(newlyFound);
          setStoryOpen(true);
        }
      } else if (res.error) {
        setGameState({
          ...gameState,
          logs: [res.error, ...gameState.logs].slice(0, 50),
        });
      }
    } finally {
      setIsActing(false);
    }
  };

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
    sendAction("move", { targetX: x, targetY: y });
  }, [gameState]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (introOpen || storyOpen || epilogueOpen || leaderboardOpen || showSplash || lighthouseModalOpen) return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Numpad8", "Numpad2", "Numpad4", "Numpad6", "Numpad9", "Numpad7", "Numpad3", "Numpad1", "Numpad5"].includes(e.code)) {
        e.preventDefault();
      }

      sounds.startAmbientWind();

      switch (e.code) {
        case "ArrowUp":
        case "KeyW":
        case "Numpad8":
          handleMove(0, -1);
          break;
        case "ArrowDown":
        case "KeyS":
        case "Numpad2":
          handleMove(0, 1);
          break;
        case "ArrowLeft":
        case "KeyA":
        case "Numpad4":
          handleMove(-1, 0);
          break;
        case "ArrowRight":
        case "KeyD":
        case "Numpad6":
          handleMove(1, 0);
          break;
        case "Numpad9":
          handleMove(1, -1);
          break;
        case "Numpad7":
          handleMove(-1, -1);
          break;
        case "Numpad3":
          handleMove(1, 1);
          break;
        case "Numpad1":
          handleMove(-1, 1);
          break;
        case "Space":
        case "KeyE":
        case "Numpad5":
          sendAction("gather");
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [introOpen, storyOpen, epilogueOpen, leaderboardOpen, showSplash, lighthouseModalOpen, handleMove, gameState]);

  if (loading && !gameState) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0b0f14] text-amber-200">
        <div className="text-center space-y-4">
          <div className="animate-spin text-4xl">❄️</div>
          <p className="font-serif italic tracking-wide">{t.loading}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col bg-[#0b0f14] text-slate-100 overflow-hidden font-sans select-none">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-amber-900/40 bg-slate-950/80 px-4 backdrop-blur">
        <div className="flex items-center gap-3">
          <span className="text-xl">🔥</span>
          <h1 className="font-serif text-lg font-bold tracking-wide text-amber-100">
            {t.gameTitle}
          </h1>
          <span className="text-xs px-2 py-0.5 rounded bg-amber-950/80 text-amber-400 border border-amber-800/40 font-mono">
            v1.0
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-amber-900/40 bg-black/40 p-0.5 text-xs">
            <button
              onClick={() => switchLanguage("fr")}
              className={`px-2 py-0.5 rounded font-bold transition-colors ${
                lang === "fr" ? "bg-amber-600 text-white" : "text-amber-400/60 hover:text-amber-200"
              }`}
            >
              FR
            </button>
            <button
              onClick={() => switchLanguage("en")}
              className={`px-2 py-0.5 rounded font-bold transition-colors ${
                lang === "en" ? "bg-amber-600 text-white" : "text-amber-400/60 hover:text-amber-200"
              }`}
            >
              EN
            </button>
          </div>

          <button
            onClick={() => {
              const muted = sounds.toggleMute();
              setIsMuted(muted);
            }}
            className="flex items-center gap-1.5 rounded-lg border border-amber-900/30 bg-slate-900/60 px-2.5 py-1 text-xs text-amber-200/80 hover:bg-slate-800 hover:text-amber-100 transition-colors"
          >
            {isMuted ? "🔇" : "🔊"}
          </button>

          <button
            onClick={() => setIntroOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-amber-900/30 bg-slate-900/60 px-2.5 py-1 text-xs text-amber-200/80 hover:bg-slate-800 hover:text-amber-100 transition-colors"
          >
            <span>📜</span>
            <span className="hidden sm:inline">{t.helpJournal}</span>
          </button>

          <button
            onClick={() => setLeaderboardOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-amber-900/30 bg-slate-900/60 px-2.5 py-1 text-xs text-amber-200/80 hover:bg-slate-800 hover:text-amber-100 transition-colors"
          >
            <span>🏆</span>
            <span className="hidden sm:inline">{t.leaderboardTitle}</span>
          </button>

          <button
            onClick={() => {
              if (confirm(t.confirmNewExpedition)) {
                sendAction("reset");
              }
            }}
            className="flex items-center gap-1.5 rounded-lg border border-rose-900/40 bg-rose-950/40 px-2.5 py-1 text-xs text-rose-300 hover:bg-rose-900/50 hover:text-rose-100 transition-colors"
          >
            <span>🔄</span>
            <span className="hidden sm:inline">{t.resetButton}</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative">
        <aside className="hidden lg:flex w-80 shrink-0 flex-col border-r border-amber-950/40 bg-slate-950/60 p-4 overflow-y-auto">
          {gameState && (
            <StatusPanel
              gameState={gameState}
              lang={lang}
              onGather={() => sendAction("gather")}
              onRest={() => sendAction("rest")}
              onLightLighthouse={() => sendAction("light_lighthouse")}
              isActing={isActing}
            />
          )}
        </aside>

        <main className="flex-1 flex flex-col relative overflow-hidden bg-[#070a0e]">
          {gameState && (
            <GameMap
              gameState={gameState}
              lang={lang}
              onMove={handleMove}
              onTileClick={handleTileClick}
              onGather={() => sendAction("gather")}
            />
          )}
        </main>

        <aside className="hidden md:flex w-80 shrink-0 flex-col border-l border-amber-950/40 bg-slate-950/60 p-4 gap-4 overflow-y-auto">
          {gameState && (
            <>
              <CraftingPanel
                gameState={gameState}
                lang={lang}
                onCraft={(recipeId) => sendAction("craft", { recipeId })}
                isActing={isActing}
              />
              <div className="flex-1 min-h-[220px]">
                <GameLog logs={gameState.logs} lang={lang} />
              </div>
            </>
          )}
        </aside>
      </div>

      <div className="md:hidden flex h-14 shrink-0 border-t border-amber-950/60 bg-slate-950 px-2 py-1 items-center justify-around gap-1 text-xs">
        <button
          onClick={() => sendAction("gather")}
          disabled={isActing}
          className="flex-1 py-2 px-1 rounded bg-amber-900/40 border border-amber-700/50 text-amber-200 font-bold active:scale-95 text-center truncate"
        >
          ⛏️ {t.gatherBtn}
        </button>
        <button
          onClick={() => {
            const currentTile = gameState?.tiles[`${gameState?.playerX},${gameState?.playerY}`];
            const isBase = gameState?.playerX === 10 && gameState?.playerY === 18;
            if (currentTile?.hasCampfire || isBase) {
              sendAction("rest");
            } else {
              sendAction("craft", { recipeId: "campfire" });
            }
          }}
          disabled={isActing}
          className="flex-1 py-2 px-1 rounded bg-orange-950/60 border border-orange-700/60 text-orange-200 font-bold active:scale-95 text-center truncate"
        >
          🔥 {t.campfireShort}
        </button>
        <button
          onClick={() => setIntroOpen(true)}
          className="py-2 px-3 rounded bg-slate-900 border border-slate-700 text-slate-300 font-medium active:scale-95"
        >
          📜
        </button>
      </div>

      {showSplash && <SplashScreen onFinish={handleFinishSplash} lang={lang} />}
      <IntroModal isOpen={introOpen} onClose={closeIntro} lang={lang} />
      <StoryModal
        isOpen={storyOpen}
        onClose={() => setStoryOpen(false)}
        fragmentId={selectedStoryFragmentId}
        lang={lang}
      />
      <LighthouseModal
        isOpen={lighthouseModalOpen}
        onClose={() => setLighthouseModalOpen(false)}
        onIgnite={() => {
          setLighthouseModalOpen(false);
          sendAction("light_lighthouse");
        }}
        lang={lang}
      />
      <EpilogueModal
        isOpen={epilogueOpen}
        onClose={() => setEpilogueOpen(false)}
        moveCount={gameState?.moveCount || gameState?.dayTurn || 0}
        defaultPlayerName={userFirstName}
        lang={lang}
      />
      <LeaderboardModal
        isOpen={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        currentMoves={gameState?.moveCount || gameState?.dayTurn}
        lang={lang}
      />
    </div>
  );
}
export default App;
