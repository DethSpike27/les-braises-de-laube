import React, { useState } from "react";
import { JOURNAL_FRAGMENTS } from "../game/gameState";
import type { JournalFragment } from "../game/gameState";

interface StoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  collectedJournals: number[];
  lighthouseLit: boolean;
  initialFragmentId?: number;
  onLightLighthouse?: () => void;
  canLight?: boolean;
}

export const StoryModal: React.FC<StoryModalProps> = ({
  isOpen,
  onClose,
  collectedJournals,
  lighthouseLit,
  initialFragmentId,
  onLightLighthouse,
  canLight,
}) => {
  const [selectedFragmentId, setSelectedFragmentId] = useState<number>(initialFragmentId || 1);

  React.useEffect(() => {
    if (initialFragmentId) {
      setSelectedFragmentId(initialFragmentId);
    } else if (collectedJournals.length > 0) {
      setSelectedFragmentId(collectedJournals[collectedJournals.length - 1]);
    }
  }, [initialFragmentId, isOpen]);

  if (!isOpen) return null;

  const currentFrag: JournalFragment = JOURNAL_FRAGMENTS[selectedFragmentId];
  const isFound = collectedJournals.includes(selectedFragmentId);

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
        backgroundColor: "rgba(0, 0, 0, 0.85)",
        backdropFilter: "blur(6px)",
      }}
    >
      <div
        style={{
          backgroundColor: "#0d1322",
          border: "1px solid rgba(217, 119, 6, 0.5)",
          borderRadius: "1rem",
          maxWidth: "760px",
          width: "100%",
          padding: "1.5rem",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.85)",
          maxHeight: "92vh",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "1.2rem",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid rgba(120, 53, 15, 0.6)",
            paddingBottom: "0.75rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <span style={{ fontSize: "1.8rem" }}>📜</span>
            <div>
              <h2 style={{ fontSize: "1.2rem", fontWeight: "bold", color: "#fef08a" }}>
                Chroniques de l'Exode · Les Écrits d'Aube-Céleste
              </h2>
              <p style={{ fontSize: "0.75rem", color: "#f59e0b" }}>
                {collectedJournals.length} sur 4 fragments découverts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              padding: "0.35rem 0.75rem",
              borderRadius: "0.375rem",
              background: "#1e293b",
              color: "#cbd5e1",
              border: "1px solid #334155",
              fontSize: "0.8rem",
              cursor: "pointer",
            }}
          >
            ✕ Fermer
          </button>
        </div>

        {/* Vue narrative : Sélection des onglets de fragments */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.5rem" }}>
          {[1, 2, 3, 4].map((id) => {
            const found = collectedJournals.includes(id);
            const isSelected = selectedFragmentId === id;
            return (
              <button
                key={id}
                onClick={() => setSelectedFragmentId(id)}
                style={{
                  padding: "0.6rem 0.4rem",
                  borderRadius: "0.5rem",
                  border: isSelected ? "2px solid #f59e0b" : "1px solid #334155",
                  backgroundColor: isSelected
                    ? "rgba(120, 53, 15, 0.4)"
                    : found
                    ? "rgba(15, 23, 42, 0.7)"
                    : "rgba(10, 14, 23, 0.5)",
                  color: isSelected ? "#fef08a" : found ? "#cbd5e1" : "#64748b",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "0.2rem",
                  transition: "all 0.15s ease",
                }}
              >
                <span style={{ fontSize: "1.1rem" }}>{found ? "📜" : "🔒"}</span>
                <span style={{ fontSize: "0.75rem", fontWeight: "bold" }}>Note #{id}</span>
                <span style={{ fontSize: "0.65rem", color: found ? "#34d399" : "#64748b" }}>
                  {found ? "Trouvée" : "Scellée"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Détail du fragment sélectionné (Parchemin manuscrit) */}
        <div
          style={{
            backgroundColor: isFound ? "#1a1614" : "#0f172a",
            border: isFound ? "1px solid #b45309" : "1px dashed #334155",
            borderRadius: "0.75rem",
            padding: "1.25rem",
            boxShadow: "inset 0 0 25px rgba(0,0,0,0.6)",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
          }}
        >
          {isFound ? (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "1px solid rgba(217, 119, 6, 0.3)", paddingBottom: "0.5rem" }}>
                <div>
                  <h3 style={{ fontSize: "1.05rem", fontWeight: "bold", color: "#fef08a" }}>
                    {currentFrag.title}
                  </h3>
                  <div style={{ fontSize: "0.75rem", color: "#f59e0b", fontStyle: "italic" }}>
                    « {currentFrag.subtitle} »
                  </div>
                </div>
                <div style={{ textAlign: "right", fontSize: "0.7rem", color: "#94a3b8", fontFamily: "monospace" }}>
                  <div>Auteur : <strong style={{ color: "#e2e8f0" }}>{currentFrag.author}</strong></div>
                  <div>Date : {currentFrag.date}</div>
                  <div style={{ color: "#fbbf24" }}>Lieu : {currentFrag.locationName}</div>
                </div>
              </div>

              {/* Texte narratif */}
              <div
                style={{
                  fontSize: "0.9rem",
                  color: "#fef3c7",
                  fontFamily: "Georgia, serif",
                  lineHeight: "1.6",
                  padding: "0.5rem 0",
                  whiteSpace: "pre-line",
                }}
              >
                {currentFrag.text}
              </div>

              {/* Indice / Lore */}
              <div
                style={{
                  padding: "0.5rem 0.75rem",
                  borderRadius: "0.375rem",
                  background: "rgba(120, 53, 15, 0.25)",
                  borderLeft: "3px solid #f59e0b",
                  fontSize: "0.75rem",
                  color: "#fed7aa",
                }}
              >
                <strong>Observation :</strong> {currentFrag.lore}
              </div>
            </>
          ) : (
            <div style={{ textAlign: "center", padding: "2rem 1rem", color: "#64748b" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: "0.5rem", opacity: 0.5 }}>🔒</div>
              <h4 style={{ fontSize: "1rem", color: "#94a3b8", marginBottom: "0.25rem" }}>
                Fragment #{selectedFragmentId} non encore découvert
              </h4>
              <p style={{ fontSize: "0.8rem", maxWidth: "400px", margin: "0 auto", lineHeight: "1.4" }}>
                Ce feuillet d'archive a été éparpillé par la tempête de neige.
                Explorez la carte et dissipez le brouillard de guerre pour retrouver cette page d'histoire.
              </p>
            </div>
          )}
        </div>

        {/* Section Rituel du Phare */}
        <div
          style={{
            padding: "1rem",
            borderRadius: "0.75rem",
            background: "linear-gradient(90deg, rgba(120, 53, 15, 0.35), rgba(30, 27, 75, 0.3))",
            border: "1px solid rgba(217, 119, 6, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
          }}
        >
          <div>
            <h4 style={{ fontSize: "0.9rem", fontWeight: "bold", color: "#fef08a", display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <span>🏮</span> Le Phare d'Aube-Céleste (x:10, y:1)
            </h4>
            <p style={{ fontSize: "0.75rem", color: "#cbd5e1", marginTop: "0.2rem" }}>
              {lighthouseLit
                ? "✨ La flamme de l'Aube brille éternellement. Tout le brouillard s'est levé !"
                : collectedJournals.length >= 4
                ? "🌟 Les 4 mémoires sont en votre possession ! Montez au Phare au nord pour embraser le faisceau."
                : `Rassemblez les ${4 - collectedJournals.length} fragment(s) manquant(s) pour déverrouiller la lentille d'obsidienne.`}
            </p>
          </div>

          {canLight && !lighthouseLit && onLightLighthouse && (
            <button
              onClick={onLightLighthouse}
              style={{
                padding: "0.6rem 1.25rem",
                borderRadius: "0.5rem",
                background: "linear-gradient(90deg, #f59e0b, #eab308)",
                color: "#0f172a",
                fontWeight: "bold",
                fontSize: "0.8rem",
                textTransform: "uppercase",
                border: "none",
                cursor: "pointer",
                whiteSpace: "nowrap",
                boxShadow: "0 0 15px rgba(245, 158, 11, 0.8)",
              }}
            >
              🔥 Allumer le Phare !
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
