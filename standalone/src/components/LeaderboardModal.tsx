import React, { useState, useEffect } from "react";
import type { Language } from "../game/i18n";
import { translations } from "../game/i18n";
import { loadLocalLeaderboard, fetchGlobalOrLocalLeaderboard } from "../game/localEngine";

interface LeaderboardEntry {
  id: number;
  user_id?: string;
  player_name: string;
  moves: number;
  created_at: number;
}

interface ScoreTier {
  rank: number;
  moves: number;
  names: string[];
}

interface LeaderboardModalProps {
  isOpen: boolean;
  lang?: Language;
  onClose: () => void;
  currentMoves?: number;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  isOpen,
  lang = "fr",
  onClose,
  currentMoves,
}) => {
  const t = translations[lang];
  const [scores, setScores] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchScores = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/leaderboard");
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.scores) {
          setScores(data.scores);
          return;
        }
      }
      throw new Error("API non disponible");
    } catch (e) {
      // Fallback local ou JSON mondial pour environnement statique / GitHub Pages
      const fallback = await fetchGlobalOrLocalLeaderboard();
      setScores(fallback);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchScores();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Regrouper les scores identiques pour gérer les ex-aequo
  const tiers: ScoreTier[] = [];
  const mapMovesToTier: Record<number, ScoreTier> = {};

  let currentRank = 1;
  for (const s of scores) {
    if (!mapMovesToTier[s.moves]) {
      const tier: ScoreTier = {
        rank: currentRank,
        moves: s.moves,
        names: [s.player_name],
      };
      mapMovesToTier[s.moves] = tier;
      tiers.push(tier);
      currentRank++;
    } else {
      if (!mapMovesToTier[s.moves].names.includes(s.player_name)) {
        mapMovesToTier[s.moves].names.push(s.player_name);
      }
    }
  }

  const tier1 = tiers[0];
  const tier2 = tiers[1];
  const tier3 = tiers[2];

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
        backgroundColor: "rgba(0, 0, 0, 0.85)",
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
          gap: "1.25rem",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        {/* Titre & Entête */}
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "2.4rem", filter: "drop-shadow(0 0 10px #f59e0b)" }}>🏆</div>
          <h2 style={{ fontSize: "1.4rem", fontWeight: "bold", color: "#fef08a", marginTop: "0.25rem" }}>
            {t.podiumTitle}
          </h2>
          <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "#f59e0b", fontWeight: "bold" }}>
            {t.podiumSubtitle}
          </div>
          {currentMoves !== undefined && (
            <div style={{ marginTop: "0.5rem", fontSize: "0.8rem", color: "#94a3b8" }}>
              {t.podiumCurrentExpedition} : <strong style={{ color: "#fbbf24", fontFamily: "monospace" }}>{currentMoves} {t.stepsCount}</strong>
            </div>
          )}
        </div>

        {/* Podium Visuel Top 3 avec support des ex-aequo */}
        {tiers.length > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              gap: "0.75rem",
              padding: "1rem 0.5rem 0.5rem",
              background: "radial-gradient(ellipse at center, rgba(120, 53, 15, 0.25) 0%, transparent 70%)",
            }}
          >
            {/* 2ème Place (Argent) */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1, minWidth: "120px", maxWidth: "160px" }}>
              {tier2 ? (
                <>
                  <div style={{ fontSize: "1.3rem" }}>🥈</div>
                  <div style={{ fontSize: "0.75rem", fontWeight: "bold", color: "#e2e8f0", textAlign: "center", wordBreak: "break-word", lineHeight: "1.3" }}>
                    {tier2.names.join(", ")}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#cbd5e1", fontFamily: "monospace", fontWeight: "bold", marginTop: "0.15rem" }}>
                    {tier2.moves} {t.stepsCount}
                  </div>
                  <div
                    style={{
                      width: "100%",
                      height: "65px",
                      background: "linear-gradient(180deg, #94a3b8, #475569)",
                      borderRadius: "0.5rem 0.5rem 0 0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#0f172a",
                      fontWeight: "900",
                      fontSize: "1.2rem",
                      marginTop: "0.35rem",
                      boxShadow: "0 4px 10px rgba(0,0,0,0.5)",
                    }}
                  >
                    2
                  </div>
                </>
              ) : (
                <div style={{ height: "65px" }} />
              )}
            </div>

            {/* 1ère Place (Or) */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1.2, minWidth: "140px", maxWidth: "180px" }}>
              {tier1 ? (
                <>
                  <div style={{ fontSize: "1.8rem", filter: "drop-shadow(0 0 10px #fbbf24)" }}>👑</div>
                  <div style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#fef08a", textAlign: "center", wordBreak: "break-word", lineHeight: "1.3" }}>
                    {tier1.names.join(", ")}
                  </div>
                  <div style={{ fontSize: "0.85rem", color: "#fbbf24", fontFamily: "monospace", fontWeight: "bold", marginTop: "0.15rem" }}>
                    {tier1.moves} {t.stepsCount}
                  </div>
                  <div
                    style={{
                      width: "100%",
                      height: "95px",
                      background: "linear-gradient(180deg, #fbbf24, #d97706)",
                      borderRadius: "0.5rem 0.5rem 0 0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#0f172a",
                      fontWeight: "900",
                      fontSize: "1.5rem",
                      marginTop: "0.35rem",
                      boxShadow: "0 0 20px rgba(245, 158, 11, 0.6)",
                      border: "2px solid #fef08a",
                      borderBottom: "none",
                    }}
                  >
                    1
                  </div>
                </>
              ) : (
                <div style={{ height: "95px" }} />
              )}
            </div>

            {/* 3ème Place (Bronze) */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1, minWidth: "120px", maxWidth: "160px" }}>
              {tier3 ? (
                <>
                  <div style={{ fontSize: "1.3rem" }}>🥉</div>
                  <div style={{ fontSize: "0.75rem", fontWeight: "bold", color: "#fdba74", textAlign: "center", wordBreak: "break-word", lineHeight: "1.3" }}>
                    {tier3.names.join(", ")}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#fed7aa", fontFamily: "monospace", fontWeight: "bold", marginTop: "0.15rem" }}>
                    {tier3.moves} {t.stepsCount}
                  </div>
                  <div
                    style={{
                      width: "100%",
                      height: "45px",
                      background: "linear-gradient(180deg, #b45309, #78350f)",
                      borderRadius: "0.5rem 0.5rem 0 0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#fef08a",
                      fontWeight: "900",
                      fontSize: "1.1rem",
                      marginTop: "0.35rem",
                      boxShadow: "0 4px 10px rgba(0,0,0,0.5)",
                    }}
                  >
                    3
                  </div>
                </>
              ) : (
                <div style={{ height: "45px" }} />
              )}
            </div>
          </div>
        )}

        {/* Tableau Complet des Rangs avec regroupement ex-aequo */}
        <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid #334155", borderRadius: "0.75rem", padding: "0.75rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "#94a3b8", fontWeight: "bold", paddingBottom: "0.4rem", borderBottom: "1px solid #334155" }}>
            <span>{t.podiumRankHeader}</span>
            <span>{t.podiumMovesHeader}</span>
          </div>

          {loading ? (
            <div style={{ textAlign: "center", padding: "1.5rem", color: "#94a3b8", fontSize: "0.85rem" }}>
              {t.loadingScores}
            </div>
          ) : tiers.length === 0 ? (
            <div style={{ textAlign: "center", padding: "1.5rem", color: "#64748b", fontSize: "0.85rem" }}>
              {t.noScoresYet}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", maxHeight: "280px", overflowY: "auto", marginTop: "0.4rem" }}>
              {tiers.map((tier) => {
                const isTop1 = tier.rank === 1;
                const isTop2 = tier.rank === 2;
                const isTop3 = tier.rank === 3;

                const medal = isTop1 ? "🥇" : isTop2 ? "🥈" : isTop3 ? "🥉" : `#${tier.rank}`;

                return (
                  <div
                    key={tier.rank}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "0.45rem 0.65rem",
                      borderRadius: "0.375rem",
                      backgroundColor: isTop1
                        ? "rgba(245, 158, 11, 0.15)"
                        : tier.rank % 2 === 0
                        ? "rgba(30, 41, 59, 0.4)"
                        : "transparent",
                      border: isTop1 ? "1px solid rgba(245, 158, 11, 0.4)" : "none",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                      <span style={{ fontSize: "1rem", minWidth: "26px", textAlign: "center" }}>{medal}</span>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", alignItems: "center" }}>
                        {tier.names.map((name, i) => (
                          <span
                            key={i}
                            style={{
                              fontWeight: isTop1 ? "bold" : "600",
                              color: isTop1 ? "#fef08a" : "#f1f5f9",
                              fontSize: "0.85rem",
                              backgroundColor: "rgba(15, 23, 42, 0.6)",
                              padding: "0.1rem 0.4rem",
                              borderRadius: "0.25rem",
                              border: "1px solid rgba(51, 65, 85, 0.5)",
                            }}
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <span style={{ fontFamily: "monospace", fontWeight: "bold", color: isTop1 ? "#fbbf24" : "#94a3b8", fontSize: "0.85rem", whiteSpace: "nowrap", marginLeft: "0.5rem" }}>
                      {tier.moves} {t.stepsCount}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bouton Fermer */}
        <div style={{ textAlign: "center" }}>
          <button
            onClick={onClose}
            style={{
              padding: "0.5rem 1.75rem",
              borderRadius: "0.5rem",
              background: "#1e293b",
              border: "1px solid #475569",
              color: "#f1f5f9",
              fontWeight: "600",
              fontSize: "0.85rem",
              cursor: "pointer",
            }}
          >
            {t.podiumClose}
          </button>
        </div>
      </div>
    </div>
  );
};
