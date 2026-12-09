import React from "react";
import { JOURNAL_FRAGMENTS } from "../game/gameState";

interface StoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  collectedJournals: number[];
  lighthouseLit: boolean;
  onLightLighthouse?: () => void;
  canLight?: boolean;
}

export const StoryModal: React.FC<StoryModalProps> = ({
  isOpen,
  onClose,
  collectedJournals,
  lighthouseLit,
  onLightLighthouse,
  canLight,
}) => {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        backdropFilter: "blur(4px)",
      }}
    >
      <div
        style={{
          backgroundColor: "#0f172a",
          border: "1px solid rgba(217, 119, 6, 0.4)",
          borderRadius: "1rem",
          maxWidth: "600px",
          width: "100%",
          padding: "1.5rem",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.75)",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid rgba(120, 53, 15, 0.5)",
            paddingBottom: "0.75rem",
            marginBottom: "1rem",
          }}
        >
          <div>
            <h2 style={{ fontSize: "1.1rem", fontWeight: "bold", color: "#fef08a" }}>
              📜 Chroniques de l'Exode
            </h2>
            <p style={{ fontSize: "0.75rem", color: "#f59e0b" }}>
              {collectedJournals.length} sur 4 fragments retrouvés
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              padding: "0.3rem 0.6rem",
              borderRadius: "0.375rem",
              background: "#1e293b",
              color: "#cbd5e1",
              border: "none",
              fontSize: "0.75rem",
              cursor: "pointer",
            }}
          >
            ✕ Fermer
          </button>
        </div>

        {/* Fragments list */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.25rem" }}>
          {Object.entries(JOURNAL_FRAGMENTS).map(([idStr, frag]) => {
            const id = Number(idStr);
            const found = collectedJournals.includes(id);

            return (
              <div
                key={id}
                style={{
                  padding: "0.75rem",
                  borderRadius: "0.5rem",
                  border: "1px solid",
                  borderColor: found ? "rgba(217, 119, 6, 0.5)" : "#1e293b",
                  backgroundColor: found ? "rgba(120, 53, 15, 0.2)" : "rgba(15, 23, 42, 0.6)",
                  opacity: found ? 1 : 0.6,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", marginBottom: "0.25rem" }}>
                  <strong style={{ color: found ? "#fef08a" : "#94a3b8" }}>
                    {found ? "✨" : "🔒"} Fragment #{id} — {found ? frag.title : "Témoignage égaré"}
                  </strong>
                  <span style={{ fontSize: "0.7rem", color: "#64748b", fontFamily: "monospace" }}>
                    {found ? frag.locationName : "???"}
                  </span>
                </div>
                <p style={{ fontSize: "0.8rem", color: "#e2e8f0", fontStyle: "italic", lineHeight: "1.4" }}>
                  {found ? frag.text : "« Une page déchirée repose quelque part dans le blizzard... »"}
                </p>
              </div>
            );
          })}
        </div>

        {/* Lighthouse ritual block */}
        <div
          style={{
            padding: "0.875rem",
            borderRadius: "0.5rem",
            background: "linear-gradient(90deg, rgba(120, 53, 15, 0.4), rgba(67, 56, 202, 0.2))",
            border: "1px solid rgba(217, 119, 6, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
          }}
        >
          <div>
            <h4 style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#fef08a" }}>
              🏮 Le Phare de l'Aube (x:10, y:1)
            </h4>
            <p style={{ fontSize: "0.75rem", color: "#cbd5e1" }}>
              {lighthouseLit
                ? "Le Phare brille d'un feu éternel. Tous les brouillards se sont dissipés !"
                : collectedJournals.length >= 4
                ? "Tous les fragments sont réunis ! Allez au Phare au nord pour libérer l'aurore."
                : `Rassemblez encore ${4 - collectedJournals.length} fragment(s) pour allumer le Phare.`}
            </p>
          </div>

          {canLight && !lighthouseLit && onLightLighthouse && (
            <button
              onClick={onLightLighthouse}
              style={{
                padding: "0.5rem 1rem",
                borderRadius: "0.5rem",
                background: "#f59e0b",
                color: "#0f172a",
                fontWeight: "bold",
                fontSize: "0.75rem",
                textTransform: "uppercase",
                border: "none",
                cursor: "pointer",
                whiteSpace: "nowrap",
                boxShadow: "0 0 10px rgba(245, 158, 11, 0.8)",
              }}
            >
              🔥 Allumer !
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
