import React from "react";

interface IntroModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const IntroModal: React.FC<IntroModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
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
          border: "2px solid rgba(245, 158, 11, 0.6)",
          borderRadius: "1rem",
          maxWidth: "580px",
          width: "100%",
          padding: "1.75rem",
          boxShadow: "0 0 40px rgba(245, 158, 11, 0.25)",
          display: "flex",
          flexDirection: "column",
          gap: "1.1rem",
          color: "#f1f5f9",
        }}
      >
        {/* En-tête */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={{ fontSize: "2rem" }}>🔥</div>
          <div>
            <h2 style={{ fontSize: "1.25rem", fontWeight: "bold", color: "#fef08a" }}>
              Bienvenue dans Les Braises de l'Aube
            </h2>
            <p style={{ fontSize: "0.75rem", color: "#f59e0b" }}>
              Guide d'expédition & But du jeu
            </p>
          </div>
        </div>

        {/* But du jeu */}
        <div
          style={{
            backgroundColor: "rgba(120, 53, 15, 0.2)",
            border: "1px solid rgba(217, 119, 6, 0.4)",
            borderRadius: "0.625rem",
            padding: "0.875rem",
            fontSize: "0.85rem",
            lineHeight: "1.45",
          }}
        >
          <strong style={{ color: "#fef08a", display: "block", marginBottom: "0.25rem" }}>
            🎯 But du Jeu :
          </strong>
          Une tempête glaciale a forcé les villageois à fuir vers les collines bordières.
          Explorez les terres d'Aube-Céleste pour retrouver les <strong>4 Fragments de Journal</strong> d'exode dissimulés dans les brumes.
          Une fois réunis, atteignez le <strong>Grand Phare au nord (x:10, y:1)</strong> et allumez-le pour percer le blizzard et signaler aux exilés qu'ils peuvent enfin revenir !
        </div>

        {/* Instructions de jeu */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", fontSize: "0.8rem" }}>
          <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid #334155", borderRadius: "0.5rem", padding: "0.75rem" }}>
            <div style={{ color: "#38bdf8", fontWeight: "bold", marginBottom: "0.35rem" }}>
              🎮 Déplacements
            </div>
            <ul style={{ paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.25rem", color: "#cbd5e1" }}>
              <li>Clavier : <strong>Flèches</strong> ou <strong>ZQSD / WASD</strong></li>
              <li>Souris : <strong>Clic</strong> sur case adjacente</li>
              <li>Chaque pas consomme de l'Énergie</li>
            </ul>
          </div>

          <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid #334155", borderRadius: "0.5rem", padding: "0.75rem" }}>
            <div style={{ color: "#34d399", fontWeight: "bold", marginBottom: "0.35rem" }}>
              ⛏️ Récolte & Craft
            </div>
            <ul style={{ paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.25rem", color: "#cbd5e1" }}>
              <li>Touche <strong>E</strong>, <strong>Espace</strong> ou clic sur soi</li>
              <li>Bois, Pierre, Fer, Baies, Fibres</li>
              <li>Atelier pour outils & feux de camp</li>
            </ul>
          </div>

          <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid #334155", borderRadius: "0.5rem", padding: "0.75rem" }}>
            <div style={{ color: "#fbbf24", fontWeight: "bold", marginBottom: "0.35rem" }}>
              🌫️ Vision & Torche
            </div>
            <ul style={{ paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.25rem", color: "#cbd5e1" }}>
              <li>1 case de vue de base</li>
              <li><strong>2 cases</strong> avec torche / lanterne</li>
              <li>Phare révélant toute la carte</li>
            </ul>
          </div>

          <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid #334155", borderRadius: "0.5rem", padding: "0.75rem" }}>
            <div style={{ color: "#f43f5e", fontWeight: "bold", marginBottom: "0.35rem" }}>
              🌊 Obstacles & Rivière
            </div>
            <ul style={{ paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.25rem", color: "#cbd5e1" }}>
              <li>La rivière bloque le passage</li>
              <li>Fabriquez un <strong>Pont en bois</strong></li>
              <li>Les feux restaurent l'Énergie</li>
            </ul>
          </div>
        </div>

        {/* Bouton Commencer */}
        <button
          onClick={onClose}
          style={{
            marginTop: "0.25rem",
            padding: "0.75rem 1.25rem",
            borderRadius: "0.5rem",
            background: "linear-gradient(90deg, #f59e0b, #d97706)",
            color: "#0f172a",
            fontWeight: "bold",
            fontSize: "0.9rem",
            border: "none",
            cursor: "pointer",
            boxShadow: "0 0 15px rgba(245, 158, 11, 0.4)",
            textAlign: "center",
          }}
        >
          Entrer dans la Vallée
        </button>
      </div>
    </div>
  );
};
