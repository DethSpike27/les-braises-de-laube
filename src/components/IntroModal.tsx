import React, { useState } from "react";
import type { Language } from "../game/i18n";

interface IntroModalProps {
  isOpen: boolean;
  lang?: Language;
  onClose: () => void;
  defaultTab?: "prologue" | "rules" | "resources";
}

export const IntroModal: React.FC<IntroModalProps> = ({ isOpen, lang = "fr", onClose, defaultTab = "prologue" }) => {
  const [tab, setTab] = useState<"prologue" | "rules" | "resources">(defaultTab);

  React.useEffect(() => {
    if (isOpen) {
      setTab(defaultTab);
    }
  }, [isOpen, defaultTab]);

  if (!isOpen) return null;

  const isEn = lang === "en";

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
        backgroundColor: "rgba(0, 0, 0, 0.88)",
        backdropFilter: "blur(6px)",
      }}
    >
      <div
        style={{
          backgroundColor: "#0d1322",
          border: "2px solid rgba(245, 158, 11, 0.6)",
          borderRadius: "1rem",
          maxWidth: "680px",
          width: "100%",
          padding: "1.75rem",
          boxShadow: "0 0 50px rgba(245, 158, 11, 0.3)",
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
          color: "#f1f5f9",
          maxHeight: "92vh",
          overflowY: "auto",
        }}
      >
        {/* En-tête */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div style={{ fontSize: "2.2rem" }}>🔥</div>
            <div>
              <h2 style={{ fontSize: "1.3rem", fontWeight: "bold", color: "#fef08a" }}>
                {isEn ? "The Embers of Dawn" : "Les Braises de l'Aube"}
              </h2>
              <p style={{ fontSize: "0.75rem", color: "#f59e0b" }}>
                {isEn ? "Narrative prologue, manual & survival guide" : "Prologue narratif, guide & encyclopédie des ressources"}
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.35rem" }}>
            <button
              onClick={() => setTab("prologue")}
              style={{
                padding: "0.35rem 0.65rem",
                borderRadius: "0.375rem",
                fontSize: "0.75rem",
                fontWeight: "600",
                cursor: "pointer",
                border: "1px solid",
                borderColor: tab === "prologue" ? "#f59e0b" : "#334155",
                backgroundColor: tab === "prologue" ? "rgba(120, 53, 15, 0.5)" : "#1e293b",
                color: tab === "prologue" ? "#fef08a" : "#cbd5e1",
              }}
            >
              📖 {isEn ? "Prologue" : "Prologue"}
            </button>
            <button
              onClick={() => setTab("rules")}
              style={{
                padding: "0.35rem 0.65rem",
                borderRadius: "0.375rem",
                fontSize: "0.75rem",
                fontWeight: "600",
                cursor: "pointer",
                border: "1px solid",
                borderColor: tab === "rules" ? "#f59e0b" : "#334155",
                backgroundColor: tab === "rules" ? "rgba(120, 53, 15, 0.5)" : "#1e293b",
                color: tab === "rules" ? "#fef08a" : "#cbd5e1",
              }}
            >
              🎮 {isEn ? "Instructions" : "Instructions"}
            </button>
            <button
              onClick={() => setTab("resources")}
              style={{
                padding: "0.35rem 0.65rem",
                borderRadius: "0.375rem",
                fontSize: "0.75rem",
                fontWeight: "600",
                cursor: "pointer",
                border: "1px solid",
                borderColor: tab === "resources" ? "#f59e0b" : "#334155",
                backgroundColor: tab === "resources" ? "rgba(120, 53, 15, 0.5)" : "#1e293b",
                color: tab === "resources" ? "#fef08a" : "#cbd5e1",
              }}
            >
              🪵 {isEn ? "Resources" : "Ressources"}
            </button>
          </div>
        </div>

        {/* Onglet 1 : Prologue */}
        {tab === "prologue" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <div
              style={{
                backgroundColor: "#161311",
                border: "1px solid rgba(217, 119, 6, 0.4)",
                borderRadius: "0.75rem",
                padding: "1.2rem",
                fontSize: "0.88rem",
                color: "#fef3c7",
                fontFamily: "Georgia, serif",
                lineHeight: "1.65",
                boxShadow: "inset 0 0 20px rgba(0,0,0,0.7)",
              }}
            >
              {isEn ? (
                <>
                  <p style={{ marginBottom: "0.65rem" }}>
                    "There was a time when the valley of Dawn-Celeste echoed with the ringing of smithies
                    and the laughter of children beside the millponds. Then came the Black Winter.
                  </p>
                  <p style={{ marginBottom: "0.65rem" }}>
                    An ageless blizzard swept through the northern gorges, suffocating hearth after hearth
                    and petrifying rivers into solid ice. Fleeing the cold that bit into solid stone, the settlers
                    retreated south into the hills.
                  </p>
                  <p style={{ marginBottom: "0.65rem" }}>
                    At the northernmost tip of the valley stands the <strong>Beacon of Dawn</strong>: a colossal obsidian tower.
                    It is said that whoever rekindles its hearth with the 4 sacred liturgy fragments will banish the mist forever."
                  </p>
                </>
              ) : (
                <>
                  <p style={{ marginBottom: "0.65rem" }}>
                    « Il fut un temps où la vallée d'Aube-Céleste résonnait du martèlement des forges
                    et du rire des enfants auprès des moulins. Puis survint l'Hiver Noir.
                  </p>
                  <p style={{ marginBottom: "0.65rem" }}>
                    Un blizzard sans âge s'est engouffré par les goulets du nord, étouffant un à un
                    les âtres des maisons et pétrifiant les eaux vives. Face au froid qui dévorait
                    la pierre, les villageois n'ont eu d'autre choix que l'exode, fuyant vers les
                    crêtes rocheuses du sud.
                  </p>
                  <p style={{ marginBottom: "0.65rem" }}>
                    Au point le plus septentrional de la vallée s'élève encore le <strong>Phare de l'Aube</strong> :
                    un antique édifice d'obsidienne. Les légendes content que celui qui saura rassembler
                    les 4 fragments du parchemin liturgique et embraser son foyer dispersera à jamais la brume mortelle. »
                  </p>
                </>
              )}
            </div>
          </div>
        )}

        {/* Onglet 2 : Instructions */}
        {tab === "rules" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", fontSize: "0.85rem" }}>
            <div style={{ background: "rgba(15, 23, 42, 0.7)", border: "1px solid #1e293b", borderRadius: "0.5rem", padding: "0.75rem" }}>
              <strong style={{ color: "#fbbf24" }}>🎯 {isEn ? "Main Quest :" : "Votre But Ultime :"}</strong>
              <p style={{ color: "#cbd5e1", marginTop: "0.25rem", lineHeight: "1.4" }}>
                {isEn
                  ? "Explore the 20x20 valley, retrieve the 4 missing fragments (📜), cross the river with wooden bridges, and ignite the Lighthouse (🗼) in as few moves as possible!"
                  : "Explorez la vallée 20x20, retrouvez les 4 fragments (📜), traversez la rivière avec des ponts et embrasez le grand Phare (🗼) en un minimum de déplacements !"}
              </p>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.7)", border: "1px solid #1e293b", borderRadius: "0.5rem", padding: "0.75rem" }}>
              <strong style={{ color: "#f97316" }}>🔥 {isEn ? "Survival & Warmth :" : "Survie & Gestion du Froid :"}</strong>
              <p style={{ color: "#cbd5e1", marginTop: "0.25rem", lineHeight: "1.4" }}>
                {isEn
                  ? "Your flaming torch shields you from the cold and grants sight. If a gust blows it out, craft a new one or pitch a campfire (+40 Energy, 100% Warmth). Severe hypothermia costs 3 energy per step!"
                  : "Votre torche vous protège du froid et éclaire à 2 cases. Si le vent l'éteint, allumez un feu de camp (+40 Énergie, 100% Chaleur). L'hypothermie sévère vous coûte 3 énergie par pas !"}
              </p>
            </div>
          </div>
        )}

        {/* Onglet 3 : Ressources */}
        {tab === "resources" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", fontSize: "0.82rem" }}>
            <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid rgba(16, 185, 129, 0.6)", borderRadius: "0.5rem", padding: "0.65rem 0.85rem" }}>
              <div style={{ color: "#34d399", fontWeight: "bold", marginBottom: "0.25rem" }}>
                🪵 {isEn ? "Wood (Forests)" : "Bois (Forêts)"}
              </div>
              <p style={{ color: "#cbd5e1", lineHeight: "1.4" }}>
                {isEn
                  ? "Used to build Campfires, Bridges across the river, and tool handles."
                  : "Sert à dresser des Feux de camp, construire des Ponts pour traverser la rivière et fabriquer vos manches d'outils."}
              </p>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid rgba(148, 163, 184, 0.6)", borderRadius: "0.5rem", padding: "0.65rem 0.85rem" }}>
              <div style={{ color: "#cbd5e1", fontWeight: "bold", marginBottom: "0.25rem" }}>
                🪨 {isEn ? "Stone & Iron (Rocks & Ruins)" : "Pierre & Fer (Roches & Ruines)"}
              </div>
              <p style={{ color: "#cbd5e1", lineHeight: "1.4" }}>
                {isEn
                  ? "Craft the Stone Axe (wood x2), Iron Pickaxe, and the windproof Eternal Lantern."
                  : "Permet de fabriquer la Hache en pierre (bois x2), la Pioche en fer et la Lanterne Éternelle coupe-vent."}
              </p>
            </div>
          </div>
        )}

        {/* Bouton d'action */}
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
          {isEn ? "Enter the Valley" : "Entrer dans la Vallée"}
        </button>
      </div>
    </div>
  );
};
