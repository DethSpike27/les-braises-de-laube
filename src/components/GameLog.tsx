import React from "react";

interface GameLogProps {
  logs: string[];
}

export const GameLog: React.FC<GameLogProps> = ({ logs }) => {
  return (
    <div
      style={{
        backgroundColor: "rgba(15, 23, 42, 0.9)",
        border: "1px solid #334155",
        borderRadius: "0.75rem",
        padding: "0.875rem",
        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.5)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "0.5rem",
          paddingBottom: "0.35rem",
          borderBottom: "1px solid #334155",
        }}
      >
        <h4 style={{ fontSize: "0.75rem", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.05em", color: "#94a3b8", display: "flex", alignItems: "center", gap: "0.35rem" }}>
          <span>📜</span>
          <span>Journal de Bord</span>
        </h4>
        <span style={{ fontSize: "0.65rem", color: "#64748b", fontFamily: "monospace" }}>Événements récents</span>
      </div>

      <div
        style={{
          maxHeight: "140px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "0.25rem",
          fontSize: "0.75rem",
          fontFamily: "monospace",
        }}
      >
        {logs.map((log, idx) => (
          <div
            key={idx}
            style={{
              padding: "0.2rem 0.4rem",
              borderRadius: "0.25rem",
              color: idx === 0 ? "#fef08a" : "#94a3b8",
              backgroundColor: idx === 0 ? "rgba(120, 53, 15, 0.25)" : "transparent",
              lineHeight: "1.35",
            }}
          >
            {log}
          </div>
        ))}
      </div>
    </div>
  );
};
