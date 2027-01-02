import React, { useEffect } from "react";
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
  // Échap ferme la popup : le joueur ne doit jamais être piégé devant une modale.
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLighting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLighting, onClose]);

  if (!isOpen) return null;
  const t = translations[lang];
  const closeLabel = lang === "en" ? "Close" : "Fermer";

  return (
    <div
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLighting) onClose();
      }}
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
        role="dialog"
        aria-modal="true"
        aria-label={t.lighthouseModalTitle}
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
        <button
          type="button"
          onClick={onClose}
          disabled={isLighting}
          aria-label={closeLabel}
          title={closeLabel}
          style={{
            position: "absolute",
            top: "0.6rem",
            right: "0.6rem",
            width: "2rem",
            height: "2rem",
            borderRadius: "9999px",
            border: "1px solid #475569",
            background: "rgba(15, 23, 42, 0.8)",
            color: "#e2e8f0",
            fontSize: "0.95rem",
            fontWeight: "bold",
            lineHeight: 1,
            cursor: isLighting ? "not-allowed" : "pointer",
          }}
        >
          ✕
        </button>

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

        <button
          type="button"
          onClick={onClose}
          disabled={isLighting}
          style={{
            alignSelf: "center",
            padding: "0.45rem 1.1rem",
            borderRadius: "0.5rem",
            border: "1px solid #475569",
            background: "transparent",
            color: "#94a3b8",
            fontWeight: "600",
            fontSize: "0.82rem",
            cursor: isLighting ? "not-allowed" : "pointer",
          }}
        >
          {closeLabel}
        </button>
      </div>
    </div>
  );
};
