import React from "react";

interface GameLogProps {
  logs: string[];
}

export const GameLog: React.FC<GameLogProps> = ({ logs }) => {
  return (
    <div
      style={{
        backgroundColor: "rgba(10, 14, 23, 0.9)",
        border: "1px solid rgba(217, 119, 6, 0.4)",
        borderRadius: "0.75rem",
        padding: "0.75rem 1rem",
        boxShadow: "0 4px 15px rgba(0, 0, 0, 0.5)",
        marginBottom: "0.85rem",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "0.35rem",
          paddingBottom: "0.25rem",
          borderBottom: "1px solid rgba(51, 65, 85, 0.6)",
        }}
      >
        <h4 style={{ fontSize: "0.75rem", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.05em", color: "#fbbf24", display: "flex", alignItems: "center", gap: "0.35rem" }}>
          <span>📜</span>
          <span>Journal de Bord de l'Expédition</span>
        </h4>
        <span style={{ fontSize: "0.65rem", color: "#94a3b8", fontFamily: "monospace" }}>Dernières observations</span>
      </div>

      <div
        style={{
          maxHeight: "95px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "0.25rem",
          fontSize: "0.8rem",
          fontFamily: "monospace",
        }}
      >
        {logs.map((log, idx) => (
          <div
            key={idx}
            style={{
              padding: "0.25rem 0.5rem",
              borderRadius: "0.25rem",
              color: idx === 0 ? "#fef08a" : "#94a3b8",
              backgroundColor: idx === 0 ? "rgba(120, 53, 15, 0.35)" : "transparent",
              lineHeight: "1.35",
              borderLeft: idx === 0 ? "3px solid #f59e0b" : "3px solid transparent",
            }}
          >
            {log}
          </div>
        ))}
      </div>
    </div>
  );
};
