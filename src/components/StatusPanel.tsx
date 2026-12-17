import React from "react";
import type { Inventory } from "../game/gameState";
import type { Language } from "../game/i18n";
import { translations } from "../game/i18n";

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
  lang?: Language;
  onOpenStory: () => void;
  onGather: () => void;
  canGather: boolean;
  isScavenge?: boolean;
  onLightLighthouse?: () => void;
  canLightLighthouse?: boolean;
  isGathering?: boolean;
  onRest?: () => void;
  canRest?: boolean;
  isBlizzard?: boolean;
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
  lang = "fr",
  onOpenStory,
  onGather,
  canGather,
  isScavenge = false,
  onLightLighthouse,
  canLightLighthouse,
  isGathering,
  onRest,
  canRest = false,
  isBlizzard = false,
}) => {
  const t = translations[lang];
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
        gap: "0.85rem",
      }}
    >
      {/* Jauges Vitales */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
        {/* Énergie */}
        <div style={{ padding: "0.5rem 0.75rem", borderRadius: "0.5rem", background: "rgba(10, 14, 23, 0.6)", border: "1px solid #1e293b" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", fontWeight: "600", marginBottom: "0.35rem" }}>
            <span style={{ color: "#fbbf24" }}>⚡ {t.energy}</span>
            <span style={{ color: "#cbd5e1", fontFamily: "monospace" }}>{energy}/{maxEnergy}</span>
          </div>
          <div style={{ width: "100%", height: "7px", background: "#1e293b", borderRadius: "999px", overflow: "hidden" }}>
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
        <div style={{ padding: "0.5rem 0.75rem", borderRadius: "0.5rem", background: "rgba(10, 14, 23, 0.6)", border: "1px solid #1e293b" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", fontWeight: "600", marginBottom: "0.35rem" }}>
            <span style={{ color: "#f97316" }}>🔥 {t.warmth}</span>
            <span style={{ color: "#cbd5e1", fontFamily: "monospace" }}>{warmth}%</span>
          </div>
          <div style={{ width: "100%", height: "7px", background: "#1e293b", borderRadius: "999px", overflow: "hidden" }}>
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

      {/* Position & Déplacements & Notes */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0.55rem 0.85rem",
          borderRadius: "0.5rem",
          background: "rgba(120, 53, 15, 0.15)",
          border: "1px solid rgba(180, 83, 9, 0.3)",
          fontSize: "0.8rem",
        }}
      >
        <div style={{ display: "flex", gap: "1.25rem", alignItems: "center" }}>
          <div>{t.position}: <strong style={{ color: "#fef08a" }}>({playerX}, {playerY})</strong></div>
          <div>{t.moves}: <strong style={{ color: "#fbbf24", fontFamily: "monospace" }}>{moveCount} {t.stepsCount}</strong></div>
        </div>

        <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
          <button
            onClick={onOpenStory}
            style={{
              padding: "0.35rem 0.75rem",
              borderRadius: "0.375rem",
              background: "rgba(180, 83, 9, 0.4)",
              border: "1px solid #d97706",
              color: "#fef08a",
              fontWeight: "600",
              cursor: "pointer",
              fontSize: "0.78rem",
            }}
          >
            📜 {t.notesCounter} : {collectedCount} / 4
          </button>

          {canLightLighthouse ? (
            <button
              onClick={onLightLighthouse}
              className="animate-glow"
              style={{
                padding: "0.35rem 0.85rem",
                borderRadius: "0.375rem",
                background: "linear-gradient(90deg, #f59e0b, #eab308)",
                border: "none",
                color: "#0f172a",
                fontWeight: "bold",
                fontSize: "0.8rem",
                cursor: "pointer",
              }}
            >
              {t.lightLighthouseBtn}
            </button>
          ) : (
            <div style={{ display: "flex", gap: "0.4rem" }}>
              {canRest && onRest && (
                <button
                  onClick={onRest}
                  title={t.restTooltip}
                  style={{
                    padding: "0.35rem 0.75rem",
                    borderRadius: "0.375rem",
                    background: "rgba(234, 88, 12, 0.25)",
                    border: "1px solid #ea580c",
                    color: "#fed7aa",
                    fontWeight: "bold",
                    fontSize: "0.8rem",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  🔥 {t.restBtn}
                </button>
              )}
              <button
                onClick={(e) => {
                  e.currentTarget.blur();
                  onGather();
                }}
                tabIndex={-1}
                disabled={!canGather || isGathering}
                title={canGather ? (isScavenge ? t.scavengeReadyTooltip : t.gatherReadyTooltip) : t.gatherEmptyTooltip}
                style={{
                  padding: "0.35rem 0.85rem",
                  borderRadius: "0.375rem",
                  background: canGather ? (isScavenge ? "#0284c7" : "#059669") : "rgba(30, 41, 59, 0.6)",
                  border: canGather ? (isScavenge ? "1px solid #38bdf8" : "1px solid #10b981") : "1px solid #334155",
                  color: canGather ? "#fff" : "#64748b",
                  fontWeight: "bold",
                  fontSize: "0.8rem",
                  cursor: canGather && !isGathering ? "pointer" : "not-allowed",
                  transition: "all 0.15s ease",
                }}
              >
                {isScavenge ? `❄️ ${t.scavengeBtn}` : `⛏️ ${t.gatherBtn}`} {t.gatherShortcut}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Sacoche de ressources avec noms clairs et lisibles */}
      <div style={{ padding: "0.75rem", borderRadius: "0.5rem", background: "rgba(10, 14, 23, 0.6)", border: "1px solid #1e293b" }}>
        <div style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "#94a3b8", marginBottom: "0.5rem", fontWeight: "bold" }}>
          {t.resourcesTitle}
        </div>
        {/* 5 Cartes de ressources en ligne horizontale unique (Icône + Nom + Quantité côte à côte) */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
            gap: "0.4rem",
            width: "100%",
          }}
        >
          <div
            style={{
              padding: "0.4rem 0.5rem",
              borderRadius: "0.375rem",
              background: "#0f172a",
              border: "1px solid #1e293b",
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.3rem",
              minWidth: 0,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", minWidth: 0 }}>
              <span style={{ fontSize: "1.05rem", lineHeight: 1 }}>🪵</span>
              <span style={{ fontSize: "0.75rem", color: "#cbd5e1", fontWeight: "600", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {t.wood}
              </span>
            </div>
            <span style={{ fontWeight: "bold", fontSize: "0.95rem", color: "#fef08a", fontFamily: "monospace", flexShrink: 0 }}>
              {inventory.wood}
            </span>
          </div>

          <div
            style={{
              padding: "0.4rem 0.5rem",
              borderRadius: "0.375rem",
              background: "#0f172a",
              border: "1px solid #1e293b",
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.3rem",
              minWidth: 0,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", minWidth: 0 }}>
              <span style={{ fontSize: "1.05rem", lineHeight: 1 }}>🪨</span>
              <span style={{ fontSize: "0.75rem", color: "#cbd5e1", fontWeight: "600", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {t.stone}
              </span>
            </div>
            <span style={{ fontWeight: "bold", fontSize: "0.95rem", color: "#fef08a", fontFamily: "monospace", flexShrink: 0 }}>
              {inventory.stone}
            </span>
          </div>

          <div
            style={{
              padding: "0.4rem 0.5rem",
              borderRadius: "0.375rem",
              background: "#0f172a",
              border: "1px solid #1e293b",
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.3rem",
              minWidth: 0,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", minWidth: 0 }}>
              <span style={{ fontSize: "1.05rem", lineHeight: 1 }}>⛏️</span>
              <span style={{ fontSize: "0.75rem", color: "#cbd5e1", fontWeight: "600", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {t.iron}
              </span>
            </div>
            <span style={{ fontWeight: "bold", fontSize: "0.95rem", color: "#fef08a", fontFamily: "monospace", flexShrink: 0 }}>
              {inventory.iron}
            </span>
          </div>

          <div
            style={{
              padding: "0.4rem 0.5rem",
              borderRadius: "0.375rem",
              background: "#0f172a",
              border: "1px solid #1e293b",
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.3rem",
              minWidth: 0,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", minWidth: 0 }}>
              <span style={{ fontSize: "1.05rem", lineHeight: 1 }}>🌾</span>
              <span style={{ fontSize: "0.75rem", color: "#cbd5e1", fontWeight: "600", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {t.fibers}
              </span>
            </div>
            <span style={{ fontWeight: "bold", fontSize: "0.95rem", color: "#fef08a", fontFamily: "monospace", flexShrink: 0 }}>
              {inventory.fibers}
            </span>
          </div>

          <div
            style={{
              padding: "0.4rem 0.5rem",
              borderRadius: "0.375rem",
              background: "#0f172a",
              border: "1px solid #1e293b",
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.3rem",
              minWidth: 0,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", minWidth: 0 }}>
              <span style={{ fontSize: "1.05rem", lineHeight: 1 }}>🫐</span>
              <span style={{ fontSize: "0.75rem", color: "#cbd5e1", fontWeight: "600", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {t.berries}
              </span>
            </div>
            <span style={{ fontWeight: "bold", fontSize: "0.95rem", color: "#fef08a", fontFamily: "monospace", flexShrink: 0 }}>
              {inventory.berries}
            </span>
          </div>
        </div>

          {/* Équipements possédés */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.65rem", fontSize: "0.72rem" }}>
          {inventory.emberTorch ? (
            <span style={{ padding: "0.2rem 0.55rem", borderRadius: "999px", background: "rgba(234, 88, 12, 0.4)", border: "1px solid #f97316", color: "#fed7aa" }}>
              {t.emberTorchEquipped}
            </span>
          ) : inventory.hasTorch ? (
            <span style={{ padding: "0.2rem 0.55rem", borderRadius: "999px", background: "rgba(120, 53, 15, 0.4)", border: "1px solid #b45309", color: "#fde68a" }}>
              {t.torchEquipped}
            </span>
          ) : null}
          {inventory.lantern && (
            <span style={{ padding: "0.2rem 0.55rem", borderRadius: "999px", background: "rgba(161, 98, 7, 0.4)", border: "1px solid #eab308", color: "#fef08a" }}>
              {t.lanternEquipped}
            </span>
          )}
          {inventory.snowshoes && (
            <span style={{ padding: "0.2rem 0.55rem", borderRadius: "999px", background: "rgba(14, 116, 144, 0.4)", border: "1px solid #06b6d4", color: "#a5f3fc" }}>
              {t.snowshoesEquipped}
            </span>
          )}
          {inventory.winterCloak && (
            <span style={{ padding: "0.2rem 0.55rem", borderRadius: "999px", background: "rgba(126, 34, 206, 0.4)", border: "1px solid #a855f7", color: "#e9d5ff" }}>
              {t.cloakEquipped}
            </span>
          )}
          {inventory.stoneAxe && (
            <span style={{ padding: "0.2rem 0.55rem", borderRadius: "999px", background: "rgba(6, 78, 59, 0.4)", border: "1px solid #059669", color: "#6ee7b7" }}>
              {t.axeEquipped} ({inventory.axeDurability ?? 8}/8)
            </span>
          )}
          {inventory.ironPickaxe && (
            <span style={{ padding: "0.2rem 0.55rem", borderRadius: "999px", background: "rgba(30, 58, 138, 0.4)", border: "1px solid #3b82f6", color: "#93c5fd" }}>
              {t.pickaxeEquipped} ({inventory.pickaxeDurability ?? 8}/8)
            </span>
          )}
          {inventory.woodenBridges > 0 && (
            <span style={{ padding: "0.2rem 0.55rem", borderRadius: "999px", background: "rgba(68, 64, 60, 0.5)", border: "1px solid #78716c", color: "#d6d3d1" }}>
              {t.bridgesAvailable} : {inventory.woodenBridges}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
