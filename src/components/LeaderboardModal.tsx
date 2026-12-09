import React, { useState, useEffect } from "react";

interface LeaderboardEntry {
  id: number;
  user_id: string;
  player_name: string;
  moves: number;
  created_at: number;
}

interface LeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentMoves?: number;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  isOpen,
  onClose,
  currentMoves,
}) => {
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
        }
      }
    } catch (e) {
      console.error("Erreur de chargement du classement:", e);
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

  const top3 = scores.slice(0, 3);
  const first = top3[0];
  const second = top3[1];
  const third = top3[2];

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
          maxWidth: "600px",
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
            Panthéon d'Aube-Céleste
          </h2>
          <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "#f59e0b", fontWeight: "bold" }}>
            Podium & Classement des Veilleurs (Moins de Déplacements)
          </div>
          {currentMoves !== undefined && (
            <div style={{ marginTop: "0.5rem", fontSize: "0.8rem", color: "#94a3b8" }}>
              Votre expédition actuelle : <strong style={{ color: "#fbbf24", fontFamily: "monospace" }}>{currentMoves} pas</strong>
            </div>
          )}
        </div>

        {/* Podium Visuel Top 3 */}
        {scores.length > 0 && (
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
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1, maxWidth: "130px" }}>
              {second ? (
                <>
                  <div style={{ fontSize: "1.3rem" }}>🥈</div>
                  <div style={{ fontSize: "0.8rem", fontWeight: "bold", color: "#e2e8f0", textAlign: "center", wordBreak: "break-word" }}>
                    {second.player_name}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#cbd5e1", fontFamily: "monospace", fontWeight: "bold" }}>
                    {second.moves} pas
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
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1.1, maxWidth: "150px" }}>
              {first ? (
                <>
                  <div style={{ fontSize: "1.8rem", filter: "drop-shadow(0 0 10px #fbbf24)" }}>👑</div>
                  <div style={{ fontSize: "0.9rem", fontWeight: "bold", color: "#fef08a", textAlign: "center", wordBreak: "break-word" }}>
                    {first.player_name}
                  </div>
                  <div style={{ fontSize: "0.85rem", color: "#fbbf24", fontFamily: "monospace", fontWeight: "bold" }}>
                    {first.moves} pas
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
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1, maxWidth: "130px" }}>
              {third ? (
                <>
                  <div style={{ fontSize: "1.3rem" }}>🥉</div>
                  <div style={{ fontSize: "0.8rem", fontWeight: "bold", color: "#fdba74", textAlign: "center", wordBreak: "break-word" }}>
                    {third.player_name}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#fed7aa", fontFamily: "monospace", fontWeight: "bold" }}>
                    {third.moves} pas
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

        {/* Tableau Complet des Scores */}
        <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid #334155", borderRadius: "0.75rem", padding: "0.75rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "#94a3b8", fontWeight: "bold", paddingBottom: "0.4rem", borderBottom: "1px solid #334155" }}>
            <span>RANG & NOM</span>
            <span>DÉPLACEMENTS</span>
          </div>

          {loading ? (
            <div style={{ textAlign: "center", padding: "1.5rem", color: "#94a3b8", fontSize: "0.85rem" }}>
              Chargement des registres...
            </div>
          ) : scores.length === 0 ? (
            <div style={{ textAlign: "center", padding: "1.5rem", color: "#64748b", fontSize: "0.85rem" }}>
              Aucun score pour le moment. Terminez l'aventure en allumant le Phare pour entrer dans la légende !
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", maxHeight: "200px", overflowY: "auto", marginTop: "0.4rem" }}>
              {scores.map((entry, idx) => {
                const isTop1 = idx === 0;
                const isTop2 = idx === 1;
                const isTop3 = idx === 2;

                const medal = isTop1 ? "🥇" : isTop2 ? "🥈" : isTop3 ? "🥉" : `#${idx + 1}`;

                return (
                  <div
                    key={entry.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "0.4rem 0.65rem",
                      borderRadius: "0.375rem",
                      backgroundColor: isTop1
                        ? "rgba(245, 158, 11, 0.15)"
                        : idx % 2 === 0
                        ? "rgba(30, 41, 59, 0.4)"
                        : "transparent",
                      border: isTop1 ? "1px solid rgba(245, 158, 11, 0.4)" : "none",
                      fontSize: "0.85rem",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                      <span style={{ width: "24px", textAlign: "center", fontWeight: "bold", color: isTop1 ? "#fbbf24" : isTop2 ? "#cbd5e1" : isTop3 ? "#fdba74" : "#64748b" }}>
                        {medal}
                      </span>
                      <span style={{ fontWeight: idx < 3 ? "bold" : "normal", color: isTop1 ? "#fef08a" : "#f1f5f9" }}>
                        {entry.player_name}
                      </span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <span style={{ fontFamily: "monospace", fontWeight: "bold", color: isTop1 ? "#fbbf24" : "#e2e8f0" }}>
                        {entry.moves} pas
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bouton Fermer */}
        <div style={{ display: "flex", justifyContent: "center" }}>
          <button
            onClick={onClose}
            style={{
              padding: "0.6rem 1.75rem",
              borderRadius: "0.5rem",
              background: "#1e293b",
              color: "#cbd5e1",
              fontWeight: "bold",
              fontSize: "0.85rem",
              border: "1px solid #475569",
              cursor: "pointer",
            }}
          >
            Fermer le Panthéon
          </button>
        </div>
      </div>
    </div>
  );
};
