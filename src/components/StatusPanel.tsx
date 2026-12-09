import React from "react";
import type { Inventory } from "../game/gameState";

interface StatusPanelProps {
  energy: number;
  maxEnergy: number;
  warmth: number;
  dayTurn: number;
  inventory: Inventory;
  collectedCount: number;
  playerX: number;
  playerY: number;
  onOpenStory: () => void;
  onGather: () => void;
  canGather: boolean;
  onLightLighthouse?: () => void;
  canLightLighthouse?: boolean;
  onReset: () => void;
  isGathering?: boolean;
}

export const StatusPanel: React.FC<StatusPanelProps> = ({
  energy,
  maxEnergy,
  warmth,
  dayTurn,
  inventory,
  collectedCount,
  playerX,
  playerY,
  onOpenStory,
  onGather,
  canGather,
  onLightLighthouse,
  canLightLighthouse,
  onReset,
  isGathering,
}) => {
  const energyPercent = Math.round((energy / maxEnergy) * 100);

  return (
    <div
      style={{
        backgroundColor: "rgba(15, 23, 42, 0.9)",
        border: "1px solid #334155",
        borderRadius: "0.75rem",
        padding: "1rem",
        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.5)",
        display: "flex",
        flexDirection: "column",
        gap: "0.875rem",
      }}
    >
      {/* Jauges Vitales */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.625rem" }}>
        {/* Énergie */}
        <div style={{ padding: "0.5rem 0.625rem", borderRadius: "0.5rem", background: "rgba(10, 14, 23, 0.6)", border: "1px solid #1e293b" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", fontWeight: "600", marginBottom: "0.35rem" }}>
            <span style={{ color: "#fbbf24" }}>⚡ Énergie</span>
            <span style={{ color: "#cbd5e1", fontFamily: "monospace" }}>{energy}/{maxEnergy}</span>
          </div>
          <div style={{ width: "100%", height: "6px", background: "#1e293b", borderRadius: "999px", overflow: "hidden" }}>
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
        <div style={{ padding: "0.5rem 0.625rem", borderRadius: "0.5rem", background: "rgba(10, 14, 23, 0.6)", border: "1px solid #1e293b" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", fontWeight: "600", marginBottom: "0.35rem" }}>
            <span style={{ color: "#f97316" }}>🔥 Chaleur</span>
            <span style={{ color: "#cbd5e1", fontFamily: "monospace" }}>{warmth}%</span>
          </div>
          <div style={{ width: "100%", height: "6px", background: "#1e293b", borderRadius: "999px", overflow: "hidden" }}>
            <div
              style={{
                width: `${warmth}%`,
                height: "100%",
                background: "#f97316",
                transition: "width 0.3s ease",
              }}
            />
          </div>
        </div>
      </div>

      {/* Position & Quête */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0.5rem 0.75rem",
          borderRadius: "0.5rem",
          background: "rgba(120, 53, 15, 0.15)",
          border: "1px solid rgba(180, 83, 9, 0.3)",
          fontSize: "0.75rem",
        }}
      >
        <div>
          <div>Position: <strong style={{ color: "#fef08a" }}>({playerX}, {playerY})</strong></div>
          <div style={{ fontSize: "0.7rem", color: "#94a3b8" }}>Tour #{dayTurn}</div>
        </div>
        <button
          onClick={onOpenStory}
          style={{
            padding: "0.35rem 0.65rem",
            borderRadius: "0.375rem",
            background: "rgba(180, 83, 9, 0.4)",
            border: "1px solid #d97706",
            color: "#fef08a",
            fontWeight: "600",
            cursor: "pointer",
            fontSize: "0.75rem",
          }}
        >
          📜 Fragments : {collectedCount} / 4
        </button>
      </div>

      {/* Sacoche de ressources */}
      <div style={{ padding: "0.625rem", borderRadius: "0.5rem", background: "rgba(10, 14, 23, 0.6)", border: "1px solid #1e293b" }}>
        <div style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "#94a3b8", marginBottom: "0.5rem", fontWeight: "bold" }}>
          Ressources & Outils
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "0.35rem", textAlign: "center" }}>
          <div style={{ padding: "0.35rem", borderRadius: "0.25rem", background: "#0f172a", border: "1px solid #1e293b" }}>
            <div style={{ fontSize: "1rem" }}>🪵</div>
            <div style={{ fontSize: "0.65rem", color: "#94a3b8" }}>Bois</div>
            <div style={{ fontWeight: "bold", fontSize: "0.85rem", color: "#f1f5f9" }}>{inventory.wood}</div>
          </div>
          <div style={{ padding: "0.35rem", borderRadius: "0.25rem", background: "#0f172a", border: "1px solid #1e293b" }}>
            <div style={{ fontSize: "1rem" }}>🪨</div>
            <div style={{ fontSize: "0.65rem", color: "#94a3b8" }}>Pierre</div>
            <div style={{ fontWeight: "bold", fontSize: "0.85rem", color: "#f1f5f9" }}>{inventory.stone}</div>
          </div>
          <div style={{ padding: "0.35rem", borderRadius: "0.25rem", background: "#0f172a", border: "1px solid #1e293b" }}>
            <div style={{ fontSize: "1rem" }}>⛏️</div>
            <div style={{ fontSize: "0.65rem", color: "#94a3b8" }}>Fer</div>
            <div style={{ fontWeight: "bold", fontSize: "0.85rem", color: "#f1f5f9" }}>{inventory.iron}</div>
          </div>
          <div style={{ padding: "0.35rem", borderRadius: "0.25rem", background: "#0f172a", border: "1px solid #1e293b" }}>
            <div style={{ fontSize: "1rem" }}>🫐</div>
            <div style={{ fontSize: "0.65rem", color: "#94a3b8" }}>Baies</div>
            <div style={{ fontWeight: "bold", fontSize: "0.85rem", color: "#f1f5f9" }}>{inventory.berries}</div>
          </div>
          <div style={{ padding: "0.35rem", borderRadius: "0.25rem", background: "#0f172a", border: "1px solid #1e293b" }}>
            <div style={{ fontSize: "1rem" }}>🌾</div>
            <div style={{ fontSize: "0.65rem", color: "#94a3b8" }}>Fibres</div>
            <div style={{ fontWeight: "bold", fontSize: "0.85rem", color: "#f1f5f9" }}>{inventory.fibers}</div>
          </div>
        </div>

        {/* Équipements */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginTop: "0.625rem", fontSize: "0.7rem" }}>
          {inventory.hasTorch && (
            <span style={{ padding: "0.2rem 0.5rem", borderRadius: "999px", background: "rgba(120, 53, 15, 0.4)", border: "1px solid #b45309", color: "#fde68a" }}>
              🔦 Torche (+1 vue)
            </span>
          )}
          {inventory.lantern && (
            <span style={{ padding: "0.2rem 0.5rem", borderRadius: "999px", background: "rgba(161, 98, 7, 0.4)", border: "1px solid #eab308", color: "#fef08a" }}>
              🏮 Lanterne (+2 vue)
            </span>
          )}
          {inventory.stoneAxe && (
            <span style={{ padding: "0.2rem 0.5rem", borderRadius: "999px", background: "rgba(6, 78, 59, 0.4)", border: "1px solid #059669", color: "#6ee7b7" }}>
              🪓 Hache en pierre (Bois x2)
            </span>
          )}
          {inventory.ironPickaxe && (
            <span style={{ padding: "0.2rem 0.5rem", borderRadius: "999px", background: "rgba(30, 58, 138, 0.4)", border: "1px solid #3b82f6", color: "#93c5fd" }}>
              ⛏️ Pioche en fer (Fer & Pierre x2)
            </span>
          )}
          {inventory.woodenBridges > 0 && (
            <span style={{ padding: "0.2rem 0.5rem", borderRadius: "999px", background: "rgba(68, 64, 60, 0.5)", border: "1px solid #78716c", color: "#d6d3d1" }}>
              🪵 Ponts : {inventory.woodenBridges}
            </span>
          )}
        </div>
      </div>

      {/* Bouton Récolter */}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        <button
          onClick={onGather}
          disabled={!canGather || isGathering}
          style={{
            padding: "0.625rem 1rem",
            borderRadius: "0.5rem",
            fontWeight: "bold",
            fontSize: "0.85rem",
            cursor: canGather && !isGathering ? "pointer" : "not-allowed",
            background: canGather ? "#059669" : "#334155",
            color: canGather ? "#ffffff" : "#64748b",
            border: "none",
            outline: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            boxShadow: canGather ? "0 4px 6px -1px rgba(5, 150, 105, 0.4)" : "none",
          }}
        >
          <span>⛏️</span>
          <span>Récolter la case (-2 Énergie)</span>
        </button>

        {canLightLighthouse && onLightLighthouse && (
          <button
            onClick={onLightLighthouse}
            style={{
              padding: "0.625rem 1rem",
              borderRadius: "0.5rem",
              fontWeight: "bold",
              fontSize: "0.85rem",
              cursor: "pointer",
              background: "linear-gradient(90deg, #f59e0b, #eab308, #f59e0b)",
              color: "#0f172a",
              border: "none",
              outline: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              boxShadow: "0 0 15px rgba(245, 158, 11, 0.7)",
            }}
          >
            <span>✨</span>
            <span>Allumer le Phare de l'Aube (Fin)</span>
          </button>
        )}

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "0.25rem" }}>
          <button
            onClick={onReset}
            style={{
              background: "rgba(239, 68, 68, 0.1)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              borderRadius: "0.375rem",
              padding: "0.3rem 0.6rem",
              color: "#fca5a5",
              fontSize: "0.75rem",
              fontWeight: "500",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "0.3rem",
            }}
          >
            <span>🔄</span>
            <span>Recommencer l'aventure</span>
          </button>
          <span style={{ fontSize: "0.7rem", color: "#64748b" }}>
            WASD / Flèches ou Clic
          </span>
        </div>
      </div>
    </div>
  );
};
