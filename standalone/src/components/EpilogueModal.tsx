import React, { useState, useEffect } from "react";
import type { Language } from "../game/i18n";
import { translations } from "../game/i18n";
import { loadLocalLeaderboard, saveLocalScore, fetchGlobalOrLocalLeaderboard } from "../game/localEngine";

interface LeaderboardEntry {
  id: number;
  user_id?: string;
  player_name: string;
  moves: number;
  created_at: number;
}

interface EpilogueModalProps {
  isOpen: boolean;
  lang?: Language;
  onClose: () => void;
  moveCount: number;
  defaultPlayerName?: string;
}

export const EpilogueModal: React.FC<EpilogueModalProps> = ({
  isOpen,
  lang = "fr",
  onClose,
  moveCount,
  defaultPlayerName = "Voyageur",
}) => {
  const t = translations[lang];
  const [name, setName] = useState(defaultPlayerName);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    // Si le joueur a déjà entré un nom personnalisé dans son navigateur, le reprendre en priorité
    const cachedName = localStorage.getItem("braises_player_name");
    if (cachedName && cachedName.trim()) {
      setName(cachedName.trim());
    } else if (defaultPlayerName && defaultPlayerName !== "Voyageur") {
      setName(defaultPlayerName);
    }
  }, [defaultPlayerName]);

  const loadLeaderboard = async () => {
    try {
      const res = await fetch("/api/leaderboard");
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.scores) {
          setLeaderboard(data.scores);
          return;
        }
      }
      throw new Error("API non disponible");
    } catch (e) {
      const fallback = await fetchGlobalOrLocalLeaderboard();
      setLeaderboard(fallback);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadLeaderboard();
      setSaveSuccess(false);
    }
  }, [isOpen]);

  const handleSaveScore = async () => {
    if (saving || saveSuccess) return;
    try {
      setSaving(true);
      const res = await fetch("/api/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          moves: moveCount,
          customName: name,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          if (name.trim()) {
            localStorage.setItem("braises_player_name", name.trim());
          }
          setLeaderboard(data.scores);
          setSaveSuccess(true);
          return;
        }
      }
      throw new Error("API non disponible");
    } catch (e) {
      // Sauvegarde locale
      const updatedScores = saveLocalScore(name, moveCount);
      if (name.trim()) {
        localStorage.setItem("braises_player_name", name.trim());
      }
      setLeaderboard(updatedScores);
      setSaveSuccess(true);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        backgroundColor: "rgba(0, 0, 0, 0.88)",
        backdropFilter: "blur(6px)",
      }}
    >
      <div
        style={{
          backgroundColor: "#0b101b",
          border: "2px solid #f59e0b",
          borderRadius: "1rem",
          maxWidth: "640px",
          width: "100%",
          padding: "1.75rem",
          boxShadow: "0 0 50px rgba(245, 158, 11, 0.35)",
          display: "flex",
          flexDirection: "column",
          gap: "1.1rem",
          maxHeight: "92vh",
          overflowY: "auto",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "2.6rem" }}>🌅</div>
          <h2 style={{ fontSize: "1.35rem", fontWeight: "bold", color: "#fef08a" }}>
            {t.epilogueTitle}
          </h2>
          <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "#f59e0b", fontWeight: "bold" }}>
            {t.epilogueSubtitle}
          </div>
        </div>

        {/* Récit de fin */}
        <div
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.7)",
            border: "1px solid rgba(217, 119, 6, 0.3)",
            borderRadius: "0.75rem",
            padding: "1rem",
            fontSize: "0.85rem",
            color: "#e2e8f0",
            lineHeight: "1.5",
            display: "flex",
            flexDirection: "column",
            gap: "0.5rem",
          }}
        >
          <p>
            {t.epilogueStory1}
          </p>
          <p style={{ color: "#fef08a", fontStyle: "italic" }}>
            {t.epilogueStory2}
          </p>
        </div>

        {/* Section Sauvegarde du Score */}
        <div
          style={{
            backgroundColor: "rgba(120, 53, 15, 0.25)",
            border: "1px solid #d97706",
            borderRadius: "0.75rem",
            padding: "1rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
            <div>
              <span style={{ fontSize: "0.8rem", color: "#cbd5e1" }}>{t.epiloguePerformance} </span>
              <strong style={{ fontSize: "1.1rem", color: "#fbbf24", fontFamily: "monospace" }}>
                {moveCount} {t.stepsCount}
              </strong>
            </div>
            <div style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
              {t.epilogueObjective}
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.epiloguePlaceholder}
              maxLength={30}
              style={{
                flex: 1,
                padding: "0.5rem 0.75rem",
                borderRadius: "0.375rem",
                background: "#0f172a",
                border: "1px solid #475569",
                color: "#f1f5f9",
                fontSize: "0.85rem",
                outline: "none",
              }}
            />
            <button
              onClick={handleSaveScore}
              disabled={saving || saveSuccess}
              style={{
                padding: "0.5rem 1rem",
                borderRadius: "0.375rem",
                background: saveSuccess
                  ? "#334155"
                  : "linear-gradient(90deg, #f59e0b, #d97706)",
                color: saveSuccess ? "#94a3b8" : "#0f172a",
                fontWeight: "bold",
                fontSize: "0.85rem",
                border: "none",
                cursor: saving || saveSuccess ? "not-allowed" : "pointer",
                boxShadow: saveSuccess ? "none" : "0 0 10px rgba(245, 158, 11, 0.4)",
                whiteSpace: "nowrap",
                transition: "all 0.2s ease",
              }}
            >
              {saving ? t.epilogueSavingBtn : saveSuccess ? t.epilogueSavedSuccessBtn : t.epilogueSaveBtn}
            </button>
          </div>

          {saveSuccess && (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <div style={{ fontSize: "0.75rem", color: "#34d399", fontWeight: "600", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                <span>✅</span>
                <span>{t.epilogueSuccessNotice}</span>
              </div>
              <a
                href={`https://github.com/DethSpike27/les-braises-de-laube/issues/new?title=${encodeURIComponent("Score: " + (name.trim() || "Voyageur") + " - " + moveCount + " pas")}&body=${encodeURIComponent("PLAYER: " + (name.trim() || "Voyageur") + "\nMOVES: " + moveCount)}&labels=score`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.4rem",
                  padding: "0.45rem 0.75rem",
                  borderRadius: "0.375rem",
                  background: "rgba(245, 158, 11, 0.2)",
                  border: "1px solid #f59e0b",
                  color: "#fef08a",
                  fontSize: "0.75rem",
                  fontWeight: "bold",
                  textDecoration: "none",
                  cursor: "pointer",
                }}
              >
                <span>🌍</span>
                <span>{lang === "fr" ? "Publier au Panthéon Mondial (GitHub)" : "Submit to Global Leaderboard"}</span>
                <span>↗</span>
              </a>
            </div>
          )}
        </div>

        {/* Classement des Meilleurs Veilleurs avec ex-aequo */}
        <div style={{ background: "rgba(15, 23, 42, 0.9)", border: "1px solid #334155", borderRadius: "0.75rem", padding: "0.85rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem", borderBottom: "1px solid #334155", paddingBottom: "0.35rem" }}>
            <span style={{ fontSize: "0.8rem", fontWeight: "bold", color: "#fef08a", display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <span>🏆</span> {t.podiumTitle}
            </span>
            <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>{t.podiumMovesHeader}</span>
          </div>

          {leaderboard.length === 0 ? (
            <div style={{ textAlign: "center", padding: "1rem", color: "#64748b", fontSize: "0.8rem" }}>
              {t.noScoresYet}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", maxHeight: "160px", overflowY: "auto" }}>
              {(() => {
                const tiers: { rank: number; moves: number; names: string[] }[] = [];
                const map: Record<number, { rank: number; moves: number; names: string[] }> = {};
                let rank = 1;
                for (const entry of leaderboard) {
                  if (!map[entry.moves]) {
                    const tier = { rank, moves: entry.moves, names: [entry.player_name] };
                    map[entry.moves] = tier;
                    tiers.push(tier);
                    rank++;
                  } else if (!map[entry.moves].names.includes(entry.player_name)) {
                    map[entry.moves].names.push(entry.player_name);
                  }
                }

                return tiers.map((tier) => {
                  const isTop1 = tier.rank === 1;
                  const isTop3 = tier.rank <= 3;
                  const medal = isTop1 ? "🥇" : tier.rank === 2 ? "🥈" : tier.rank === 3 ? "🥉" : `#${tier.rank}`;

                  return (
                    <div
                      key={tier.rank}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "0.35rem 0.6rem",
                        borderRadius: "0.375rem",
                        backgroundColor: isTop1
                          ? "rgba(245, 158, 11, 0.15)"
                          : isTop3
                          ? "rgba(30, 41, 59, 0.6)"
                          : "transparent",
                        border: isTop1 ? "1px solid rgba(245, 158, 11, 0.4)" : "none",
                        fontSize: "0.8rem",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <span style={{ width: "24px", fontWeight: "bold", color: isTop1 ? "#fbbf24" : isTop3 ? "#e2e8f0" : "#64748b" }}>
                          {medal}
                        </span>
                        <span style={{ fontWeight: isTop3 ? "bold" : "normal", color: isTop1 ? "#fef08a" : "#f1f5f9" }}>
                          {tier.names.join(", ")}
                        </span>
                      </div>
                      <span style={{ fontFamily: "monospace", fontWeight: "bold", color: isTop1 ? "#fbbf24" : "#cbd5e1", whiteSpace: "nowrap", marginLeft: "0.5rem" }}>
                        {tier.moves} {t.stepsCount}
                      </span>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </div>

        <button
          onClick={onClose}
          style={{
            padding: "0.6rem 1.25rem",
            borderRadius: "0.5rem",
            background: "#1e293b",
            border: "1px solid #475569",
            color: "#f1f5f9",
            fontWeight: "bold",
            fontSize: "0.85rem",
            cursor: "pointer",
            textAlign: "center",
          }}
        >
          {t.epilogueCloseBtn}
        </button>
      </div>
    </div>
  );
};
