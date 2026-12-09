import React from "react";

interface EpilogueModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EpilogueModal: React.FC<EpilogueModalProps> = ({ isOpen, onClose }) => {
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
          backgroundColor: "#0b101b",
          border: "2px solid #f59e0b",
          borderRadius: "1rem",
          maxWidth: "550px",
          width: "100%",
          padding: "1.75rem",
          boxShadow: "0 0 50px rgba(245, 158, 11, 0.3)",
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
        }}
      >
        <div style={{ fontSize: "2.5rem" }}>🌅</div>

        <h2 style={{ fontSize: "1.35rem", fontWeight: "bold", color: "#fef08a" }}>
          Le Réveil des Braises
        </h2>

        <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "#f59e0b", fontWeight: "bold" }}>
          Épilogue des Braises de l'Aube
        </div>

        <div
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            border: "1px solid rgba(217, 119, 6, 0.3)",
            borderRadius: "0.75rem",
            padding: "1rem",
            fontSize: "0.85rem",
            color: "#e2e8f0",
            lineHeight: "1.5",
            textAlign: "left",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
          }}
        >
          <p>
            Le vieux mécanisme de bronze gémit une dernière fois avant de céder.
            Sous vos doigts noircis par le charbon et la roche, la lentille d'obsidienne
            s'embrase soudain d'un éclat d'or pur.
          </p>
          <p>
            Une colonne de lumière colossale traverse les cieux d'encre, déchirant
            en lambeaux la brume séculaire qui emprisonnait la vallée. Le brouillard fuit,
            dévoilant les forêts endormies, les rivières chantantes et les ruines séchées.
          </p>
          <p style={{ color: "#fef08a", fontStyle: "italic" }}>
            Puis, dans le silence retrouvé du petit matin, un premier éclat scintille au sommet
            de la crête méridionale. Un feu de joie. Puis un deuxième. Puis des dizaines...
          </p>
          <p>
            Les villageois réfugiés sur les collines ont vu votre signal. Leurs propres flammes
            dansent dans l'air glacé pour vous saluer. L'hiver s'achève. Le village peut renaître.
          </p>
        </div>

        <button
          onClick={onClose}
          style={{
            padding: "0.6rem 1.25rem",
            borderRadius: "0.5rem",
            background: "linear-gradient(90deg, #f59e0b, #d97706)",
            color: "#0f172a",
            fontWeight: "bold",
            fontSize: "0.85rem",
            border: "none",
            cursor: "pointer",
            boxShadow: "0 0 15px rgba(245, 158, 11, 0.5)",
          }}
        >
          Contempler la Vallée Libérée
        </button>
      </div>
    </div>
  );
};
