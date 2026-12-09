import React, { useState } from "react";

interface IntroModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: "prologue" | "rules" | "resources";
}

export const IntroModal: React.FC<IntroModalProps> = ({ isOpen, onClose, defaultTab = "prologue" }) => {
  const [tab, setTab] = useState<"prologue" | "rules" | "resources">(defaultTab);

  React.useEffect(() => {
    if (isOpen) {
      setTab(defaultTab);
    }
  }, [isOpen, defaultTab]);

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
                Les Braises de l'Aube
              </h2>
              <p style={{ fontSize: "0.75rem", color: "#f59e0b" }}>
                Prologue narratif, guide & encyclopédie des ressources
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
              📖 Prologue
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
              🎮 Instructions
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
              🪵 Ressources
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
              <p style={{ marginBottom: "0.65rem" }}>
                « Il fut un temps où la vallée d'Aube-Céleste résonnait du martèlement des forges
                et du rire des enfants auprès des moulins. Puis survint l'Hiver Noir.
              </p>
              <p style={{ marginBottom: "0.65rem" }}>
                Un blizzard sans âge s'est engouffré par les goulets du nord, étouffant un à un
                les âtres des maisons et pétrifiant les eaux vives. Face au froid qui dévorait
                la pierre, les villageois n'ont eu d'autre choix que l'exode, fuyant vers les
                collines lointaines où nul givre ne peut les atteindre.
              </p>
              <p style={{ color: "#fbbf24", fontStyle: "italic", marginBottom: "#0.65rem" }}>
                Mais avant de partir, ils ont laissé un serment : ils veilleront chaque nuit
                sur les crêtes. Si le grand Phare au nord venait à se rallumer, ils sauraient
                que la terre s'est réchauffée.
              </p>
              <p>
                Vous êtes le dernier Veilleur. Vêtu d'un épais manteau et armé d'une torche
                vacillante, vous pénétrez dans la vallée endormie. Retrouvez les 4 fragments
                du journal d'exode égarés dans le blizzard, et ravivez le Phare de l'Aube. »
              </p>
            </div>

            <div
              style={{
                padding: "0.75rem 1rem",
                borderRadius: "0.5rem",
                background: "rgba(120, 53, 15, 0.25)",
                border: "1px solid rgba(245, 158, 11, 0.3)",
                fontSize: "0.8rem",
                color: "#cbd5e1",
                display: "flex",
                alignItems: "center",
                gap: "0.6rem",
              }}
            >
              <span style={{ fontSize: "1.2rem" }}>🎯</span>
              <div>
                <strong style={{ color: "#fef08a" }}>Votre Mission :</strong> Parcourez la grille 20x20,
                explorez le brouillard, récoltez des ressources pour survivre, assemblez les 4 fragments
                et montez au Phare (x:10, y:1).
              </div>
            </div>
          </div>
        )}

        {/* Onglet 2 : Instructions */}
        {tab === "rules" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", fontSize: "0.8rem" }}>
              <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid #334155", borderRadius: "0.5rem", padding: "0.75rem" }}>
                <div style={{ color: "#38bdf8", fontWeight: "bold", marginBottom: "0.35rem" }}>
                  🎮 Déplacements
                </div>
                <ul style={{ paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.25rem", color: "#cbd5e1" }}>
                  <li>Clavier : <strong>Flèches</strong> ou <strong>ZQSD / WASD</strong></li>
                  <li>Souris : <strong>Clic</strong> sur case adjacente</li>
                  <li>Chaque déplacement consomme 1 Énergie</li>
                </ul>
              </div>

              <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid #334155", borderRadius: "0.5rem", padding: "0.75rem" }}>
                <div style={{ color: "#34d399", fontWeight: "bold", marginBottom: "0.35rem" }}>
                  ⛏️ Récolte & Terres Gelées
                </div>
                <ul style={{ paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.25rem", color: "#cbd5e1" }}>
                  <li>Touche <strong>E</strong>, <strong>Espace</strong> ou clic sur soi (-2 Énergie)</li>
                  <li><strong>~30% des cases sont stériles</strong> (dévastées par le gel)</li>
                  <li>Les cases fertiles portent un éclat ou des fruits</li>
                  <li>Créez des outils pour doubler le rendement</li>
                </ul>
              </div>

              <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid #334155", borderRadius: "0.5rem", padding: "0.75rem" }}>
                <div style={{ color: "#fbbf24", fontWeight: "bold", marginBottom: "0.35rem" }}>
                  🌫️ Torche & Bourrasques
                </div>
                <ul style={{ paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.25rem", color: "#cbd5e1" }}>
                  <li>La torche offre +2 cases de vision mais <strong>peut s'éteindre sous le vent</strong></li>
                  <li>Rallumez-la sur un <strong>Feu de camp</strong> ou fabriquez-en une</li>
                  <li>La <strong>Lanterne Éternelle</strong> en fer résiste à tout blizzard</li>
                  <li>Plantez des <strong>Balises (🚩)</strong> visibles à travers la brume</li>
                </ul>
              </div>

              <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid #334155", borderRadius: "0.5rem", padding: "0.75rem" }}>
                <div style={{ color: "#f43f5e", fontWeight: "bold", marginBottom: "0.35rem" }}>
                  ❄️ Chaleur & Hypothermie
                </div>
                <ul style={{ paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.25rem", color: "#cbd5e1" }}>
                  <li>Le froid ronge votre chaleur (-3 Chaleur sur cases arides/ponts)</li>
                  <li><strong>Hypothermie (0% Chaleur)</strong> : coût en énergie doublé + dégâts de froid !</li>
                  <li>Les ruines abritent des <strong>Caches de vivres</strong> secrètes</li>
                  <li>Les feux restaurent 100% de Chaleur et +40 Énergie</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Onglet 3 : Guide des Ressources & Usages */}
        {tab === "resources" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", fontSize: "0.8rem" }}>
            <div style={{ padding: "0.5rem 0.75rem", background: "rgba(239, 68, 68, 0.15)", border: "1px solid rgba(239, 68, 68, 0.4)", borderRadius: "0.5rem", color: "#fca5a5" }}>
              ❄️ <strong>Attention au Gel :</strong> Environ 30% des cases sont des friches mortes (sans ressources exploitables). Observez bien le visuel des cases : les gisements fertiles brillent d'un point doré, blanc, bleu ou de baies rouges.
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid rgba(6, 78, 59, 0.6)", borderRadius: "0.5rem", padding: "0.65rem 0.85rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#34d399", fontWeight: "bold", marginBottom: "0.25rem" }}>
                <span>🪵 Bois (Forêts)</span>
              </div>
              <p style={{ color: "#cbd5e1", lineHeight: "1.4" }}>
                Essentiel pour ériger des <strong>Feux de camp</strong> (+40 Énergie), fabriquer des <strong>Ponts en bois</strong> pour franchir la rivière, et façonner les manches d'outils (Hache, Pioche, Torche).
              </p>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid rgba(71, 85, 105, 0.6)", borderRadius: "0.5rem", padding: "0.65rem 0.85rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#94a3b8", fontWeight: "bold", marginBottom: "0.25rem" }}>
                <span>🪨 Pierre (Roches & Ruines)</span>
              </div>
              <p style={{ color: "#cbd5e1", lineHeight: "1.4" }}>
                Sert à confectionner la <strong>Hache en pierre</strong> (qui double la récolte de bois !) et à consolider le cercle de protection des feux de camp.
              </p>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid rgba(59, 130, 246, 0.6)", borderRadius: "0.5rem", padding: "0.65rem 0.85rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#60a5fa", fontWeight: "bold", marginBottom: "0.25rem" }}>
                <span>⛏️ Fer (Ruines & Veines de Roche)</span>
              </div>
              <p style={{ color: "#cbd5e1", lineHeight: "1.4" }}>
                Permet de forger la <strong>Pioche en fer</strong> (double la pierre et extrait du fer pur) ainsi que la <strong>Lanterne Éternelle</strong> (vision 2 cases permanente).
              </p>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid rgba(217, 119, 6, 0.6)", borderRadius: "0.5rem", padding: "0.65rem 0.85rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#fbbf24", fontWeight: "bold", marginBottom: "0.25rem" }}>
                <span>🌾 Fibres & 🫐 Baies (Clairières)</span>
              </div>
              <p style={{ color: "#cbd5e1", lineHeight: "1.4" }}>
                Les <strong>Fibres</strong> servent de cordage pour tous les outils, ponts et mèches. Les <strong>Baies</strong> se dégustent en collation pour récupérer instantanément <strong>+15 Énergie</strong> sans feu.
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
          Entrer dans la Vallée
        </button>
      </div>
    </div>
  );
};
