import React from "react";
import type { Language } from "../game/i18n";
import { translations, FAINT_MYTHS } from "../game/i18n";

interface RescueModalProps {
  isOpen: boolean;
  lang?: Language;
  penaltySteps: number;
  loreIndex?: number;
  onRecover: () => void;
  onRestart: () => void;
}

export const RescueModal: React.FC<RescueModalProps> = ({
  isOpen,
  lang = "fr",
  penaltySteps,
  loreIndex = 0,
  onRecover,
  onRestart,
}) => {
  if (!isOpen) return null;

  const t = translations[lang];
  const mythList = FAINT_MYTHS[lang] || FAINT_MYTHS.fr;
  const myth = mythList[loreIndex % mythList.length] || mythList[0];

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 80,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        backgroundColor: "rgba(5, 10, 20, 0.92)",
        backdropFilter: "blur(8px)",
      }}
    >
      <div
        style={{
          backgroundColor: "#0d1322",
          border: "2px solid rgba(239, 68, 68, 0.7)",
          borderRadius: "1rem",
          maxWidth: "520px",
          width: "100%",
          padding: "1.75rem",
          boxShadow: "0 25px 50px -12px rgba(220, 38, 38, 0.35)",
          color: "#e2e8f0",
          display: "flex",
          flexDirection: "column",
          gap: "1.25rem",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: "3rem", lineHeight: 1 }}>{myth.icon}</div>

        <div>
          <h2
            style={{
              fontSize: "1.35rem",
              fontWeight: "bold",
              color: "#fca5a5",
              marginBottom: "0.25rem",
            }}
          >
            {myth.title}
          </h2>
          <div
            style={{
              fontSize: "0.85rem",
              color: "#94a3b8",
              fontStyle: "italic",
            }}
          >
            {myth.subtitle}
          </div>
        </div>

        <div
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.75)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            borderRadius: "0.75rem",
            padding: "1rem",
            fontSize: "0.88rem",
            lineHeight: 1.5,
            color: "#cbd5e1",
            textAlign: "left",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
          }}
        >
          <p>{t.faintDesc1}</p>
          <p style={{ color: "#fef08a" }}>{myth.desc}</p>

          <div
            style={{
              marginTop: "0.25rem",
              padding: "0.75rem",
              borderRadius: "0.5rem",
              backgroundColor: "rgba(239, 68, 68, 0.12)",
              border: "1px solid rgba(239, 68, 68, 0.4)",
              color: "#fecaca",
            }}
          >
            <div style={{ fontWeight: "bold", fontSize: "0.92rem", marginBottom: "0.2rem" }}>
              {t.faintPenalty}{" "}
              <span style={{ color: "#fbbf24", fontFamily: "monospace", fontSize: "1.1rem" }}>
                +{penaltySteps} {lang === "en" ? "moves" : "pas"}
              </span>
            </div>
            <div style={{ fontSize: "0.78rem", color: "#e2e8f0" }}>
              {t.faintPenaltyDesc}
            </div>
            <div style={{ fontSize: "0.78rem", color: "#86efac", marginTop: "0.35rem", fontWeight: "600" }}>
              ✨ {t.faintRecoverPrompt}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
            marginTop: "0.5rem",
          }}
        >
          <button
            onClick={onRecover}
            style={{
              padding: "0.75rem 1.25rem",
              borderRadius: "0.5rem",
              fontWeight: "bold",
              fontSize: "0.95rem",
              cursor: "pointer",
              border: "none",
              background: "linear-gradient(90deg, #f59e0b, #d97706)",
              color: "#0f172a",
              boxShadow: "0 4px 12px rgba(245, 158, 11, 0.3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
            }}
          >
            <span>⛺</span>
            <span>{t.faintResumeBtn}</span>
          </button>

          <button
            onClick={onRestart}
            style={{
              padding: "0.55rem 1rem",
              borderRadius: "0.5rem",
              fontWeight: "600",
              fontSize: "0.85rem",
              cursor: "pointer",
              border: "1px solid #475569",
              background: "transparent",
              color: "#94a3b8",
            }}
          >
            🔄 {t.faintRestartBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
