import React from "react";
import type { Language } from "../game/i18n";
import { translations } from "../game/i18n";

interface LighthouseModalProps {
  isOpen: boolean;
  lang?: Language;
  onClose: () => void;
  onLight: () => void;
  isLighting?: boolean;
}

export const LighthouseModal: React.FC<LighthouseModalProps> = ({
  isOpen,
  lang = "fr",
  onClose,
  onLight,
  isLighting = false,
}) => {
  if (!isOpen) return null;
  const t = translations[lang];

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 55,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        backgroundColor: "rgba(0, 0, 0, 0.85)",
        backdropFilter: "blur(6px)",
      }}
    >
      <div
        style={{
          backgroundColor: "#0d1322",
          border: "2px solid #fbbf24",
          borderRadius: "1rem",
          maxWidth: "520px",
          width: "100%",
          padding: "2rem 1.75rem",
          boxShadow: "0 10px 40px rgba(0, 0, 0, 0.8), 0 0 30px rgba(251, 191, 36, 0.25)",
          display: "flex",
          flexDirection: "column",
          gap: "1.2rem",
          textAlign: "center",
          position: "relative",
        }}
      >
        <div>
          <div style={{ fontSize: "3rem", marginBottom: "0.25rem" }}>🗼✨</div>
          <h2 style={{ fontSize: "1.35rem", fontWeight: "bold", color: "#fef08a" }}>
            {t.lighthouseModalTitle}
          </h2>
          <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "#f59e0b", fontWeight: "bold" }}>
            {t.lighthouseModalSubtitle}
          </div>
        </div>

        <div
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.8)",
            border: "1px solid rgba(245, 158, 11, 0.3)",
            borderRadius: "0.75rem",
            padding: "1rem",
            fontSize: "0.85rem",
            color: "#e2e8f0",
            lineHeight: "1.55",
            textAlign: "left",
          }}
        >
          <p style={{ marginBottom: "0.5rem" }}>
            {t.lighthouseModalDesc1}
          </p>
          <p style={{ color: "#fef08a", fontStyle: "italic" }}>
            {t.lighthouseModalDesc2}
          </p>
        </div>

        {/* Bouton unique franc et héroïque pour embraser le phare */}
        <div style={{ display: "flex", justifyContent: "center" }}>
          <button
            onClick={onLight}
            disabled={isLighting}
            style={{
              width: "100%",
              maxWidth: "340px",
              padding: "0.85rem 1.75rem",
              borderRadius: "0.6rem",
              background: "linear-gradient(90deg, #f59e0b, #eab308)",
              border: "none",
              color: "#0f172a",
              fontWeight: "bold",
              fontSize: "1rem",
              cursor: isLighting ? "not-allowed" : "pointer",
              boxShadow: "0 0 25px rgba(245, 158, 11, 0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
            }}
          >
            <span>🔥</span>
            <span>{isLighting ? t.lighthouseModalLighting : t.lighthouseModalLightBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
