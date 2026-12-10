import React from "react";
import type { BiomeType } from "../game/gameState";

interface TileIconProps {
  biome: BiomeType;
  isLitLighthouse?: boolean;
  hasCampfire?: boolean;
  hasBeacon?: boolean;
  hasPlayer?: boolean;
  isJournal?: boolean;
  journalFound?: boolean;
  remaining?: number;
}

export const TileIcon: React.FC<TileIconProps> = ({
  biome,
  isLitLighthouse,
  hasCampfire,
  hasBeacon,
  hasPlayer,
  isJournal,
  journalFound,
  remaining = 0,
}) => {
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {/* Base Biome Graphic */}
      {biome === "forest" && (
        <svg viewBox="0 0 32 32" style={{ width: "85%", height: "85%", color: remaining > 0 ? "#10b981" : "#475569" }}>
          {/* Arbre : vert éclatant si ressources, gris/terne dénudé si stérile/épuisé */}
          <path
            d="M16 3 L10 12 L13 12 L8 19 L12 19 L6 26 L14 26 L14 30 L18 30 L18 26 L26 26 L20 19 L24 19 L19 12 L22 12 Z"
            fill="currentColor"
            opacity={remaining > 0 ? 0.95 : 0.25}
          />
          {remaining > 0 ? (
            <>
              {/* Éclat d'or / bois ressource visible */}
              <circle cx="16" cy="14" r="2.2" fill="#fde047" />
              <circle cx="12" cy="21" r="1.6" fill="#f59e0b" />
              <circle cx="20" cy="21" r="1.6" fill="#f59e0b" />
            </>
          ) : (
            /* Croix / givre sur arbre mort/dépouillé */
            <path d="M12 15 L20 23 M20 15 L12 23" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
          )}
        </svg>
      )}

      {biome === "rock" && (
        <svg viewBox="0 0 32 32" style={{ width: "85%", height: "85%", color: remaining > 0 ? "#cbd5e1" : "#475569" }}>
          <polygon
            points="6,27 12,11 20,8 27,27"
            fill="currentColor"
            opacity={remaining > 0 ? 0.95 : 0.25}
          />
          <polygon
            points="12,11 20,8 18,27 11,27"
            fill={remaining > 0 ? "#94a3b8" : "#334155"}
            opacity={remaining > 0 ? 0.85 : 0.2}
          />
          {remaining > 0 ? (
            <>
              {/* Éclat scintillant de minerai blanc / fer argenté */}
              <polygon points="16,13 22,17 19,22" fill="#38bdf8" opacity="0.9" />
              <circle cx="14" cy="18" r="1.5" fill="#f8fafc" />
            </>
          ) : (
            <line x1="12" y1="18" x2="20" y2="24" stroke="#64748b" strokeWidth="1.5" opacity="0.4" />
          )}
        </svg>
      )}

      {biome === "clearing" && (
        <svg viewBox="0 0 32 32" style={{ width: "85%", height: "85%", color: remaining > 0 ? "#f59e0b" : "#475569" }}>
          <path
            d="M7 26 C7 20, 11 15, 16 14 C21 15, 25 20, 25 26"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
            opacity={remaining > 0 ? 0.9 : 0.25}
          />
          {remaining > 0 ? (
            <>
              {/* Baies rouges juteuses bien visibles */}
              <circle cx="11" cy="17" r="2.5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="0.5" />
              <circle cx="16" cy="11" r="2.5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="0.5" />
              <circle cx="21" cy="16" r="2.5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="0.5" />
            </>
          ) : (
            /* Herbe desséchée/blanchie */
            <line x1="11" y1="22" x2="21" y2="22" stroke="#64748b" strokeWidth="1.5" strokeDasharray="2 2" opacity="0.4" />
          )}
        </svg>
      )}

      {biome === "ruins" && (
        <svg viewBox="0 0 32 32" style={{ width: "85%", height: "85%", color: remaining > 0 ? "#e2e8f0" : "#475569" }}>
          <rect x="7" y="24" width="18" height="4" fill={remaining > 0 ? "#a8a29e" : "#44403c"} opacity={remaining > 0 ? 0.95 : 0.3} />
          <rect x="9" y="12" width="4" height="12" fill={remaining > 0 ? "#78716c" : "#292524"} opacity={remaining > 0 ? 0.95 : 0.3} />
          <rect x="19" y="17" width="4" height="7" fill={remaining > 0 ? "#78716c" : "#292524"} opacity={remaining > 0 ? 0.95 : 0.3} />
          <polygon points="7,10 15,10 11,6" fill={remaining > 0 ? "#a8a29e" : "#44403c"} opacity={remaining > 0 ? 0.95 : 0.3} />
          {remaining > 0 ? (
            /* Éclat d'artefact ou coffre scintillant */
            <>
              <circle cx="21" cy="14" r="2.2" fill="#c084fc" />
              <circle cx="11" cy="8" r="1.5" fill="#38bdf8" />
            </>
          ) : (
            <line x1="11" y1="16" x2="21" y2="20" stroke="#64748b" strokeWidth="1.5" opacity="0.4" />
          )}
        </svg>
      )}

      {biome === "river" && (
        <svg viewBox="0 0 32 32" style={{ width: "100%", height: "100%", color: "#06b6d4" }}>
          <path
            d="M0 12 Q8 8, 16 12 T32 12 L32 20 Q24 24, 16 20 T0 20 Z"
            fill="currentColor"
            opacity="0.85"
          />
          <path
            d="M0 15 Q8 12, 16 15 T32 15"
            stroke="#e0f2fe"
            strokeWidth="1.5"
            fill="none"
            opacity="0.6"
          />
        </svg>
      )}

      {biome === "bridge" && (
        <svg viewBox="0 0 32 32" style={{ width: "80%", height: "80%", color: "#b45309" }}>
          <rect x="3" y="10" width="26" height="12" rx="2" fill="#78350f" />
          <line x1="9" y1="10" x2="9" y2="22" stroke="#d97706" strokeWidth="2" />
          <line x1="16" y1="10" x2="16" y2="22" stroke="#d97706" strokeWidth="2" />
          <line x1="23" y1="10" x2="23" y2="22" stroke="#d97706" strokeWidth="2" />
        </svg>
      )}

      {biome === "journal" && (
        <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg
            viewBox="0 0 32 32"
            style={{
              width: "20px",
              height: "20px",
              color: journalFound ? "#fde68a" : "#fbbf24",
              transform: journalFound ? "scale(0.85)" : "scale(1)",
            }}
            className={!journalFound ? "animate-bounce-slow" : ""}
          >
            <path
              d="M7 6 C7 4.5, 8.5 3, 10 3 L23 3 C24.5 3, 26 4.5, 26 6 L26 26 C26 27.5, 24.5 29, 23 29 L10 29 C8.5 29, 7 27.5, 7 26 Z"
              fill="#fef3c7"
              stroke="#b45309"
              strokeWidth="1.5"
            />
            <line x1="11" y1="8" x2="22" y2="8" stroke="#d97706" strokeWidth="1.5" />
            <line x1="11" y1="13" x2="22" y2="13" stroke="#d97706" strokeWidth="1.5" />
            <line x1="11" y1="18" x2="18" y2="18" stroke="#d97706" strokeWidth="1.5" />
            <circle cx="21" cy="23" r="2.5" fill="#f59e0b" />
          </svg>
        </div>
      )}

      {biome === "lighthouse" && (
        <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg
            viewBox="0 0 32 32"
            style={{
              width: "24px",
              height: "24px",
              color: isLitLighthouse ? "#fbbf24" : "#94a3b8",
            }}
          >
            <polygon points="12,28 14,10 18,10 20,28" fill="#e2e8f0" stroke="#334155" strokeWidth="1" />
            <rect x="13.5" y="6" width="5" height="4" fill={isLitLighthouse ? "#fbbf24" : "#64748b"} />
            <polygon points="12,6 20,6 16,2" fill="#dc2626" />
            <line x1="13" y1="16" x2="19" y2="16" stroke="#dc2626" strokeWidth="2.5" />
            <line x1="12.5" y1="22" x2="19.5" y2="22" stroke="#dc2626" strokeWidth="2.5" />
          </svg>
        </div>
      )}

      {/* Feu de camp posé sur la case */}
      {hasCampfire && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
            zIndex: 10,
            fontSize: "12px",
            filter: "drop-shadow(0 0 6px #f59e0b)",
          }}
        >
          🔥
        </div>
      )}

      {/* Balise de repère */}
      {hasBeacon && !hasCampfire && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
            zIndex: 10,
            fontSize: "11px",
            filter: "drop-shadow(0 0 5px #ef4444)",
          }}
        >
          🚩
        </div>
      )}

      {/* Joueur */}
      {hasPlayer && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 20,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              width: "20px",
              height: "20px",
              borderRadius: "50%",
              background: "linear-gradient(135deg, #f59e0b, #d97706)",
              border: "2px solid #fef3c7",
              boxShadow: "0 0 10px rgba(245, 158, 11, 0.9)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "10px",
            }}
          >
            🧙
          </div>
        </div>
      )}
    </div>
  );
};
