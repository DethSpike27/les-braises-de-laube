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
        borderRadius: "0.5rem",
        padding: "0.35rem 0.65rem",
        boxShadow: "0 2px 10px rgba(0, 0, 0, 0.4)",
        marginBottom: "0.4rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.2rem",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingBottom: "0.15rem",
          borderBottom: "1px solid rgba(51, 65, 85, 0.5)",
        }}
      >
        <span style={{ fontSize: "0.7rem", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.05em", color: "#fbbf24", display: "flex", alignItems: "center", gap: "0.3rem" }}>
          <span>📜</span>
          <span>Journal de Bord</span>
        </span>
        <span style={{ fontSize: "0.65rem", color: "#94a3b8", fontFamily: "monospace" }}>Dernières observations</span>
      </div>

      <div
        style={{
          maxHeight: "52px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "0.15rem",
          fontSize: "0.75rem",
          fontFamily: "monospace",
        }}
      >
        {logs.slice(0, 8).map((log, idx) => (
          <div
            key={idx}
            style={{
              padding: "0.15rem 0.4rem",
              borderRadius: "0.2rem",
              color: idx === 0 ? "#fef08a" : "#94a3b8",
              backgroundColor: idx === 0 ? "rgba(120, 53, 15, 0.35)" : "transparent",
              lineHeight: "1.25",
              borderLeft: idx === 0 ? "2.5px solid #f59e0b" : "2.5px solid transparent",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
            title={log}
          >
            {log}
          </div>
        ))}
      </div>
    </div>
  );
};
