import React from "react";

interface LighthouseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLight: () => void;
  isLighting?: boolean;
}

export const LighthouseModal: React.FC<LighthouseModalProps> = ({
  isOpen,
  onClose,
  onLight,
  isLighting = false,
}) => {
  if (!isOpen) return null;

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
          padding: "1.75rem",
          boxShadow: "0 0 45px rgba(251, 191, 36, 0.4)",
          display: "flex",
          flexDirection: "column",
          gap: "1.2rem",
          textAlign: "center",
          animation: "pulseGlow 2.5s ease-in-out infinite",
        }}
      >
        <div>
          <div style={{ fontSize: "3rem", marginBottom: "0.25rem" }}>🗼✨</div>
          <h2 style={{ fontSize: "1.35rem", fontWeight: "bold", color: "#fef08a" }}>
            Au Sommet du Phare d'Aube-Céleste
          </h2>
          <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "#f59e0b", fontWeight: "bold" }}>
            Le Rituel de la Flamme Ancienne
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
            Vous avez gravi les marches usées du Phare. Les <strong>4 fragments de parchemin</strong> s'assemblent sous vos yeux, révélant la formule ancestrale qui réveillera le brasier éteint depuis des décennies.
          </p>
          <p style={{ color: "#fef08a", fontStyle: "italic" }}>
            Le foyer n'attend plus que votre étincelle pour disperser définitivement l'Hiver Noir et sauver toute la contrée.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
          <button
            onClick={onClose}
            disabled={isLighting}
            style={{
              padding: "0.6rem 1.2rem",
              borderRadius: "0.5rem",
              background: "#1e293b",
              border: "1px solid #475569",
              color: "#cbd5e1",
              fontWeight: "600",
              fontSize: "0.85rem",
              cursor: isLighting ? "not-allowed" : "pointer",
            }}
          >
            Attendre un instant
          </button>

          <button
            onClick={onLight}
            disabled={isLighting}
            style={{
              padding: "0.65rem 1.5rem",
              borderRadius: "0.5rem",
              background: "linear-gradient(90deg, #f59e0b, #eab308)",
              border: "none",
              color: "#0f172a",
              fontWeight: "bold",
              fontSize: "0.95rem",
              cursor: isLighting ? "not-allowed" : "pointer",
              boxShadow: "0 0 20px rgba(245, 158, 11, 0.6)",
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
            }}
          >
            <span>🔥</span>
            <span>{isLighting ? "Embrasement en cours..." : "Embraser le Phare de l'Aube !"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
