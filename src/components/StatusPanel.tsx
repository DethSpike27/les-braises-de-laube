import React from "react";
import type { Inventory } from "../game/gameState";

interface StatusPanelProps {
  energy: number;
  maxEnergy: number;
  warmth: number;
  dayTurn: number;
  moveCount?: number;
  inventory: Inventory;
  collectedCount: number;
  playerX: number;
  playerY: number;
  onOpenStory: () => void;
  onGather: () => void;
  canGather: boolean;
  onLightLighthouse?: () => void;
  canLightLighthouse?: boolean;
  isGathering?: boolean;
}

export const StatusPanel: React.FC<StatusPanelProps> = ({
  energy,
  maxEnergy,
  warmth,
  dayTurn,
  moveCount = 0,
  inventory,
  collectedCount,
  playerX,
  playerY,
  onOpenStory,
  onGather,
  canGather,
  onLightLighthouse,
  canLightLighthouse,
  isGathering,
}) => {
  const energyPercent = Math.round((energy / maxEnergy) * 100);

  return (
    <div
      style={{
        backgroundColor: "rgba(15, 23, 42, 0.9)",
        border: "1px solid #334155",
        borderRadius: "0.625rem",
        padding: "0.65rem 0.85rem",
        boxShadow: "0 6px 12px -2px rgba(0, 0, 0, 0.5)",
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
      }}
    >
      {/* Ligne 1 : Jauges Vitales (Énergie & Chaleur) */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
        {/* Énergie */}
        <div style={{ padding: "0.35rem 0.5rem", borderRadius: "0.375rem", background: "rgba(10, 14, 23, 0.6)", border: "1px solid #1e293b" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", fontWeight: "600", marginBottom: "0.2rem" }}>
            <span style={{ color: "#fbbf24" }}>⚡ Énergie</span>
            <span style={{ color: "#cbd5e1", fontFamily: "monospace" }}>{energy}/{maxEnergy}</span>
          </div>
          <div style={{ width: "100%", height: "5px", background: "#1e293b", borderRadius: "999px", overflow: "hidden" }}>
            <div
              style={{
                width: `${energyPercent}%`,
                height: "100%",
                background: energyPercent > 30 ? "#f59e0b" : "#ef4444",
                transition: "width 0.3s ease",
              }}
            />
          </div>
        </div>

        {/* Chaleur */}
        <div style={{ padding: "0.35rem 0.5rem", borderRadius: "0.375rem", background: "rgba(10, 14, 23, 0.6)", border: "1px solid #1e293b" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", fontWeight: "600", marginBottom: "0.2rem" }}>
            <span style={{ color: "#f97316" }}>🔥 Chaleur</span>
            <span style={{ color: "#cbd5e1", fontFamily: "monospace" }}>{warmth}%</span>
          </div>
          <div style={{ width: "100%", height: "5px", background: "#1e293b", borderRadius: "999px", overflow: "hidden" }}>
            <div
              style={{
                width: `${warmth}%`,
                height: "100%",
                background: warmth > 25 ? "#f97316" : "#ef4444",
                transition: "width 0.3s ease",
              }}
            />
          </div>
        </div>
      </div>

      {/* Ligne 2 : Position, Pas, Fragments & Bouton d'action */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0.35rem 0.65rem",
          borderRadius: "0.375rem",
          background: "rgba(120, 53, 15, 0.15)",
          border: "1px solid rgba(180, 83, 9, 0.3)",
          fontSize: "0.75rem",
        }}
      >
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <span>Pos: <strong style={{ color: "#fef08a" }}>({playerX}, {playerY})</strong></span>
          <span>Pas: <strong style={{ color: "#fbbf24", fontFamily: "monospace" }}>{moveCount}</strong></span>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <button
            onClick={onOpenStory}
            style={{
              padding: "0.25rem 0.55rem",
              borderRadius: "0.3rem",
              background: "rgba(180, 83, 9, 0.4)",
              border: "1px solid #d97706",
              color: "#fef08a",
              fontWeight: "600",
              cursor: "pointer",
              fontSize: "0.72rem",
            }}
          >
            📜 Notes: {collectedCount}/4
          </button>

          {canLightLighthouse && (
            <button
              onClick={onLightLighthouse}
              className="animate-glow"
              style={{
                padding: "0.25rem 0.65rem",
                borderRadius: "0.3rem",
                background: "linear-gradient(90deg, #f59e0b, #eab308)",
                border: "none",
                color: "#0f172a",
                fontWeight: "bold",
                fontSize: "0.72rem",
                cursor: "pointer",
              }}
            >
              🌟 Embraser le Phare !
            </button>
          )}

          {canGather && !canLightLighthouse && (
            <button
              onClick={onGather}
              disabled={isGathering}
              style={{
                padding: "0.25rem 0.65rem",
                borderRadius: "0.3rem",
                background: "#059669",
                border: "1px solid #10b981",
                color: "#fff",
                fontWeight: "bold",
                fontSize: "0.72rem",
                cursor: "pointer",
              }}
            >
              ⛏️ Récolter (E / Espace)
            </button>
          )}
        </div>
      </div>

      {/* Ligne 3 : Sacoche & Équipements */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap", fontSize: "0.75rem" }}>
        <div style={{ display: "flex", gap: "0.3rem", flex: 1 }}>
          <div style={{ flex: 1, padding: "0.25rem 0.4rem", borderRadius: "0.3rem", background: "#0f172a", border: "1px solid #1e293b", textAlign: "center" }}>
            <span style={{ fontSize: "0.68rem", color: "#94a3b8" }}>🪵 </span>
            <strong style={{ color: "#f1f5f9" }}>{inventory.wood}</strong>
          </div>
          <div style={{ flex: 1, padding: "0.25rem 0.4rem", borderRadius: "0.3rem", background: "#0f172a", border: "1px solid #1e293b", textAlign: "center" }}>
            <span style={{ fontSize: "0.68rem", color: "#94a3b8" }}>🪨 </span>
            <strong style={{ color: "#f1f5f9" }}>{inventory.stone}</strong>
          </div>
          <div style={{ flex: 1, padding: "0.25rem 0.4rem", borderRadius: "0.3rem", background: "#0f172a", border: "1px solid #1e293b", textAlign: "center" }}>
            <span style={{ fontSize: "0.68rem", color: "#94a3b8" }}>⛏️ </span>
            <strong style={{ color: "#f1f5f9" }}>{inventory.iron}</strong>
          </div>
          <div style={{ flex: 1, padding: "0.25rem 0.4rem", borderRadius: "0.3rem", background: "#0f172a", border: "1px solid #1e293b", textAlign: "center" }}>
            <span style={{ fontSize: "0.68rem", color: "#94a3b8" }}>🌾 </span>
            <strong style={{ color: "#f1f5f9" }}>{inventory.fibers}</strong>
          </div>
          <div style={{ flex: 1, padding: "0.25rem 0.4rem", borderRadius: "0.3rem", background: "#0f172a", border: "1px solid #1e293b", textAlign: "center" }}>
            <span style={{ fontSize: "0.68rem", color: "#94a3b8" }}>🫐 </span>
            <strong style={{ color: "#f1f5f9" }}>{inventory.berries}</strong>
          </div>
        </div>

        {/* Équipements actifs */}
        <div style={{ display: "flex", gap: "0.25rem" }}>
          {inventory.hasTorch && <span title="Torche allumée (vue 2 cases)">🔦</span>}
          {inventory.lantern && <span title="Lanterne Éternelle coupe-vent">🏮</span>}
          {inventory.stoneAxe && <span title="Hache en pierre (+bois)">🪓</span>}
          {inventory.ironPickaxe && <span title="Pioche en fer (+pierre/fer)">⛏️</span>}
          {inventory.woodenBridges > 0 && <span title={`${inventory.woodenBridges} pont(s) disponible(s)`}>🪵x{inventory.woodenBridges}</span>}
        </div>
      </div>
    </div>
  );
};
