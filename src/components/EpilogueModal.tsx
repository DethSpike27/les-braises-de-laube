import React, { useState, useEffect } from "react";

interface LeaderboardEntry {
  id: number;
  user_id: string;
  player_name: string;
  moves: number;
  created_at: number;
}

interface EpilogueModalProps {
  isOpen: boolean;
  onClose: () => void;
  moveCount: number;
  defaultPlayerName?: string;
}

export const EpilogueModal: React.FC<EpilogueModalProps> = ({
  isOpen,
  onClose,
  moveCount,
  defaultPlayerName = "Voyageur",
}) => {
  const [name, setName] = useState(defaultPlayerName);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [savedName, setSavedName] = useState("");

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
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadLeaderboard();
      setSaveSuccess(false);
    }
  }, [isOpen]);

  const handleSaveScore = async () => {
    if (saving) return;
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
      const data = await res.json();
      if (data.success) {
        if (name.trim()) {
          localStorage.setItem("braises_player_name", name.trim());
        }
        setLeaderboard(data.scores);
        setSavedCount((c) => c + 1);
        setSaveSuccess(true);
      }
    } catch (e) {
      console.error(e);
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
            Le Réveil des Braises
          </h2>
          <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "#f59e0b", fontWeight: "bold" }}>
            Épilogue & Hall des Veilleurs d'Aube-Céleste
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
            Sous vos doigts noircis par le charbon et la roche, la lentille d'obsidienne s'embrase soudain d'un éclat d'or pur.
            Une colonne de lumière colossale traverse les cieux d'encre, déchirant en lambeaux la brume séculaire qui emprisonnait la vallée.
          </p>
          <p style={{ color: "#fef08a", fontStyle: "italic" }}>
            Au loin, sur les crêtes méridionales, les villageois ont vu votre signal. Mille feux de joie s'illuminent dans l'air glacé pour vous saluer. L'Hiver Noir s'achève !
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
              <span style={{ fontSize: "0.8rem", color: "#cbd5e1" }}>Votre performance : </span>
              <strong style={{ fontSize: "1.1rem", color: "#fbbf24", fontFamily: "monospace" }}>
                {moveCount} déplacements
              </strong>
            </div>
            <div style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
              (Objectif : le moins de pas possible !)
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Votre prénom"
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
              disabled={saving}
              style={{
                padding: "0.5rem 1rem",
                borderRadius: "0.375rem",
                background: "linear-gradient(90deg, #f59e0b, #d97706)",
                color: "#0f172a",
                fontWeight: "bold",
                fontSize: "0.85rem",
                border: "none",
                cursor: saving ? "not-allowed" : "pointer",
                boxShadow: "0 0 10px rgba(245, 158, 11, 0.4)",
                whiteSpace: "nowrap",
              }}
            >
              {saving ? "Enregistrement..." : savedCount > 0 ? "Enregistrer à nouveau ✨" : "Enregistrer mon score 🏆"}
            </button>
          </div>

          {saveSuccess && (
            <div style={{ fontSize: "0.75rem", color: "#34d399", fontWeight: "600" }}>
              ✅ Score enregistré dans le Panthéon ! Vous pouvez ré-enregistrer autant de fois que vous le désirez.
            </div>
          )}
        </div>

        {/* Classement des Meilleurs Veilleurs */}
        <div style={{ background: "rgba(15, 23, 42, 0.9)", border: "1px solid #334155", borderRadius: "0.75rem", padding: "0.85rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem", borderBottom: "1px solid #334155", paddingBottom: "0.35rem" }}>
            <span style={{ fontSize: "0.8rem", fontWeight: "bold", color: "#fef08a", display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <span>🏆</span> Top Veilleurs d'Aube-Céleste (Moins de Pas)
            </span>
            <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>Meilleurs scores</span>
          </div>

          {leaderboard.length === 0 ? (
            <div style={{ textAlign: "center", padding: "1rem", color: "#64748b", fontSize: "0.8rem" }}>
              Soyez le premier à inscrire votre nom dans le Panthéon !
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", maxHeight: "160px", overflowY: "auto" }}>
              {leaderboard.map((entry, idx) => {
                const isTop1 = idx === 0;
                const isTop3 = idx < 3;
                return (
                  <div
                    key={entry.id}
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
                      <span style={{ width: "20px", fontWeight: "bold", color: isTop1 ? "#fbbf24" : isTop3 ? "#e2e8f0" : "#64748b" }}>
                        #{idx + 1}
                      </span>
                      <span style={{ fontWeight: isTop3 ? "bold" : "normal", color: isTop1 ? "#fef08a" : "#f1f5f9" }}>
                        {entry.player_name}
                      </span>
                    </div>
                    <span style={{ fontFamily: "monospace", fontWeight: "bold", color: isTop1 ? "#fbbf24" : "#cbd5e1" }}>
                      {entry.moves} pas
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <button
          onClick={onClose}
          style={{
            padding: "0.6rem 1.25rem",
            borderRadius: "0.5rem",
            background: "#1e293b",
            color: "#cbd5e1",
            fontWeight: "bold",
            fontSize: "0.85rem",
            border: "1px solid #475569",
            cursor: "pointer",
            textAlign: "center",
          }}
        >
          Contempler la Vallée Libérée
        </button>
      </div>
    </div>
  );
};
