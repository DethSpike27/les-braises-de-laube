import React from "react";
import type { Language } from "../game/i18n";
import { translations } from "../game/i18n";

interface GameLogProps {
  logs: string[];
  lang?: Language;
}

export const GameLog: React.FC<GameLogProps> = ({ logs, lang = "fr" }) => {
  const t = translations[lang];

  return (
    <div
      style={{
        backgroundColor: "rgba(10, 14, 23, 0.95)",
        border: "1px solid rgba(217, 119, 6, 0.45)",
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
          marginBottom: "0.45rem",
          paddingBottom: "0.35rem",
          borderBottom: "1px solid rgba(51, 65, 85, 0.6)",
        }}
      >
        <span style={{ fontSize: "0.8rem", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.05em", color: "#fbbf24", display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <span>📜</span>
          <span>{t.logTitle}</span>
        </span>
        <span style={{ fontSize: "0.7rem", color: "#94a3b8", fontFamily: "monospace" }}>{t.logSubtitle}</span>
      </div>

      <div
        style={{
          maxHeight: "110px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "0.35rem",
          fontSize: "0.82rem",
          paddingRight: "0.35rem",
        }}
      >
        {logs.map((log, idx) => (
          <div
            key={idx}
            style={{
              padding: "0.35rem 0.65rem",
              borderRadius: "0.375rem",
              color: idx === 0 ? "#fef08a" : "#cbd5e1",
              backgroundColor: idx === 0 ? "rgba(120, 53, 15, 0.45)" : "rgba(15, 23, 42, 0.4)",
              lineHeight: "1.45",
              borderLeft: idx === 0 ? "3.5px solid #f59e0b" : "3.5px solid rgba(51, 65, 85, 0.4)",
              wordBreak: "break-word",
            }}
          >
            {log}
          </div>
        ))}
      </div>
    </div>
  );
};
