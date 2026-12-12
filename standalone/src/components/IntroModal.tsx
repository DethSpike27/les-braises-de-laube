import React, { useState } from "react";
import type { Language } from "../game/i18n";
import { CRAFTING_RECIPES } from "../game/crafting";

interface IntroModalProps {
  isOpen: boolean;
  lang?: Language;
  onLanguageChange?: (lang: Language) => void;
  onClose: () => void;
  defaultTab?: "prologue" | "rules" | "crafting" | "resources";
  isLoading?: boolean;
}

export const IntroModal: React.FC<IntroModalProps> = ({
  isOpen,
  lang = "fr",
  onLanguageChange,
  onClose,
  defaultTab = "prologue",
  isLoading = false,
}) => {
  const [tab, setTab] = useState<"prologue" | "rules" | "crafting" | "resources">(defaultTab);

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
          maxWidth: "780px",
          width: "100%",
          padding: "1.5rem",
          boxShadow: "0 0 50px rgba(245, 158, 11, 0.35)",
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
            <div style={{ fontSize: "2.2rem", filter: "drop-shadow(0 0 10px rgba(245, 158, 11, 0.5))" }}>🔥</div>
            <div>
              <h2 style={{ fontSize: "1.3rem", fontWeight: "bold", color: "#fef08a", margin: 0 }}>
                {isEn ? "The Embers of Dawn" : "Les Braises de l'Aube"}
              </h2>
              <p style={{ fontSize: "0.76rem", color: "#f59e0b", margin: "0.15rem 0 0 0" }}>
                {isEn
                  ? "Narrative prologue, survival guide, crafting & resource compendium"
                  : "Prologue narratif, guide de survie, artisanat & encyclopédie des ressources"}
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            {/* Sélecteur de langue */}
            {onLanguageChange && (
              <div style={{ display: "flex", background: "#1e293b", border: "1px solid #475569", borderRadius: "0.375rem", overflow: "hidden", padding: "1px" }}>
                <button
                  onClick={() => onLanguageChange("fr")}
                  style={{
                    padding: "0.25rem 0.55rem",
                    fontSize: "0.75rem",
                    fontWeight: "bold",
                    border: "none",
                    background: lang === "fr" ? "linear-gradient(90deg, #f59e0b, #d97706)" : "transparent",
                    color: lang === "fr" ? "#0f172a" : "#cbd5e1",
                    cursor: "pointer",
                    borderRadius: "0.25rem",
                  }}
                >
                  Français
                </button>
                <button
                  onClick={() => onLanguageChange("en")}
                  style={{
                    padding: "0.25rem 0.55rem",
                    fontSize: "0.75rem",
                    fontWeight: "bold",
                    border: "none",
                    background: lang === "en" ? "linear-gradient(90deg, #f59e0b, #d97706)" : "transparent",
                    color: lang === "en" ? "#0f172a" : "#cbd5e1",
                    cursor: "pointer",
                    borderRadius: "0.25rem",
                  }}
                >
                  English
                </button>
              </div>
            )}

            {/* Onglets de navigation */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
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
                🎮 {isEn ? "Rules & Senses" : "Règles & Indices"}
              </button>
              <button
                onClick={() => setTab("crafting")}
                style={{
                  padding: "0.35rem 0.65rem",
                  borderRadius: "0.375rem",
                  fontSize: "0.75rem",
                  fontWeight: "600",
                  cursor: "pointer",
                  border: "1px solid",
                  borderColor: tab === "crafting" ? "#f59e0b" : "#334155",
                  backgroundColor: tab === "crafting" ? "rgba(120, 53, 15, 0.5)" : "#1e293b",
                  color: tab === "crafting" ? "#fef08a" : "#cbd5e1",
                }}
              >
                🔨 {isEn ? "Crafting & Gear" : "Artisanat & Équipements"}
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
        </div>

        {/* Onglet 1 : Prologue */}
        {tab === "prologue" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <div
              style={{
                backgroundColor: "#161311",
                border: "1px solid rgba(217, 119, 6, 0.4)",
                borderRadius: "0.75rem",
                padding: "1.15rem",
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
                    "There was an age when the valley of Dawn-Celeste echoed with the ringing of bronze smithies
                    and the laughter of children beside the millponds. Then came the Black Winter.
                  </p>
                  <p style={{ marginBottom: "0.65rem" }}>
                    An ageless blizzard swept through the northern gorges, suffocating hearth after hearth
                    and petrifying rivers into solid ice. Fleeing the cold that bit into solid stone, the settlers
                    retreated south into the hills beyond the reach of the frost.
                  </p>
                  <p style={{ color: "#fbbf24", fontStyle: "italic", marginBottom: "0.65rem" }}>
                    Yet before departing, they swore a sacred oath: every dusk they would keep watch from the mountain crests.
                    If the colossal Beacon at the northernmost border ever flared to life, they would know the land had awakened
                    and warmth had returned.
                  </p>
                  <p>
                    You are the last Watcher. Wrapped in thick wool and brandishing a flickering torch, you enter the frozen valley.
                    Retrieve the 4 scattered liturgical fragments of the exodus, and rekindle the Beacon of Dawn."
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
                    collines lointaines où nul givre ne peut les atteindre.
                  </p>
                  <p style={{ color: "#fbbf24", fontStyle: "italic", marginBottom: "0.65rem" }}>
                    Mais avant de partir, ils ont laissé un serment : ils veilleront chaque nuit
                    sur les crêtes. Si le grand Phare au nord venait à se rallumer, ils sauraient
                    que la terre s'est réchauffée.
                  </p>
                  <p>
                    Vous êtes le dernier Veilleur. Vêtu d'un épais manteau et armé d'une torche
                    vacillante, vous pénétrez dans la vallée endormie. Retrouvez les 4 fragments
                    du journal d'exode égarés dans le blizzard, et ravivez le Phare de l'Aube. »
                  </p>
                </>
              )}
            </div>

            {/* Savoirs d'Artisanat transmis par les Anciens */}
            <div
              style={{
                backgroundColor: "rgba(15, 23, 42, 0.75)",
                border: "1px solid rgba(217, 119, 6, 0.3)",
                borderRadius: "0.6rem",
                padding: "0.75rem 0.95rem",
                fontSize: "0.8rem",
                color: "#e2e8f0",
              }}
            >
              <div style={{ color: "#fbbf24", fontWeight: "bold", marginBottom: "0.4rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <span>📜</span>
                <span>{isEn ? "The Craftsmen's Legacy (Survival Wisdom) :" : "Le Savoir des Bâtisseurs (Conseils de survie des Anciens) :"}</span>
              </div>
              <p style={{ margin: "0 0 0.5rem 0", color: "#94a3b8", fontSize: "0.76rem" }}>
                {isEn
                  ? "Before abandoning their dwellings, the elders recorded the blueprints necessary to withstand the freezing valley :"
                  : "Avant d'abandonner leurs demeures, les bâtisseurs ont consigné les créations indispensables pour survivre dans la vallée :"}
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.45rem", fontSize: "0.76rem" }}>
                <div><strong>🪵 {isEn ? "Wooden Bridge:" : "Pont en bois :"}</strong> {isEn ? "Cross rivers safely or secure Frozen Fords." : "Traverse les rivières et sécurise les Gués Gelés."}</div>
                <div><strong>🧊 {isEn ? "Frozen Ford:" : "Gué Gelé :"}</strong> {isEn ? "Natural river crossing, but cracks cold (-35% Warmth, -8 Energy) without a bridge." : "Passage naturel sur la rivière, mais la glace cède (-35% Chaleur, -8 Énergie) sans pont."}</div>
                <div><strong>❄️ {isEn ? "Scavenge Snow:" : "Fouiller la neige :"}</strong> {isEn ? "On bare tiles, scrape frost (4 Energy) for emergency twigs or fibers." : "Sur case vide, fouillez le givre (4 Énergie) pour déterrer du bois ou des fibres."}</div>
                <div><strong>🏮 {isEn ? "Eternal Lantern:" : "Lanterne Éternelle :"}</strong> {isEn ? "Steady 2-tile sight, immune to gusts (burns 1 fuel/18 steps)." : "Vision assurée à 2 cases, insensible aux bourrasques (consomme 1 combustible/18 pas)."}</div>
              </div>
            </div>

            <div
              style={{
                padding: "0.65rem 0.9rem",
                borderRadius: "0.5rem",
                background: "rgba(120, 53, 15, 0.25)",
                border: "1px solid rgba(245, 158, 11, 0.3)",
                fontSize: "0.8rem",
                color: "#cbd5e1",
                display: "flex",
                alignItems: "center",
                gap: "0.65rem",
              }}
            >
              <span style={{ fontSize: "1.3rem" }}>🎯</span>
              <div>
                <strong style={{ color: "#fef08a" }}>
                  {isEn ? "Ultimate Goal :" : "Votre Mission :"}
                </strong>{" "}
                {isEn
                  ? "Explore the 20x20 valley, brave the fog, collect resources to survive, assemble the 4 journal fragments (📜) and ignite the Beacon at (x:10, y:1) in the fewest moves possible!"
                  : "Parcourez la grille 20x20, explorez le brouillard, récoltez des ressources pour survivre, assemblez les 4 fragments et montez au Phare (x:10, y:1) en un minimum de déplacements !"}
              </div>
            </div>
          </div>
        )}

        {/* Onglet 2 : Instructions & Règles complètes */}
        {tab === "rules" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem", fontSize: "0.8rem" }}>
              {/* Déplacements */}
              <div style={{ background: "rgba(15, 23, 42, 0.85)", border: "1px solid #334155", borderRadius: "0.5rem", padding: "0.75rem" }}>
                <div style={{ color: "#38bdf8", fontWeight: "bold", marginBottom: "0.35rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <span>🎮</span>
                  <span>{isEn ? "Movements & Controls" : "Déplacements & Contrôles"}</span>
                </div>
                <ul style={{ paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.25rem", color: "#cbd5e1", lineHeight: "1.35", margin: 0 }}>
                  <li>{isEn ? "Keyboard: " : "Clavier : "}<strong>{isEn ? "Arrow keys" : "Flèches"}</strong>, <strong>ZQSD / WASD</strong> {isEn ? "or Numpad" : "ou Pavé numérique"}</li>
                  <li><strong>🔢 {isEn ? "Numpad 8-Directions:" : "Pavé Numérique (8 directions) :"}</strong> <strong>8</strong>/<strong>2</strong>/<strong>4</strong>/<strong>6</strong> (orthogonaux), <strong>9</strong>/<strong>7</strong>/<strong>3</strong>/<strong>1</strong> (diagonales)</li>
                  <li>{isEn ? "Harvest shortcut: " : "Raccourci Récolte : "}<strong>5</strong> {isEn ? "on numpad," : "sur pavé numérique,"} <strong>E</strong> {isEn ? "or" : "ou"} <strong>{isEn ? "Space" : "Espace"}</strong></li>
                  <li>{isEn ? "Mouse: " : "Souris : "}<strong>{isEn ? "Click" : "Clic"}</strong> {isEn ? "on any adjacent tile (incl. diagonals)" : "sur une case adjacente (diagonales incluses)"}</li>
                  <li><strong>🎿 {isEn ? "Snowshoes:" : "Raquettes à neige :"}</strong> {isEn ? "Reduces walking energy cost by 50%!" : "Réduit le coût d'énergie des déplacements de 50% !"}</li>
                </ul>
              </div>

              {/* Récolte & Friches */}
              <div style={{ background: "rgba(15, 23, 42, 0.85)", border: "1px solid #334155", borderRadius: "0.5rem", padding: "0.75rem" }}>
                <div style={{ color: "#34d399", fontWeight: "bold", marginBottom: "0.35rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <span>⛏️</span>
                  <span>{isEn ? "Harvesting & Barren Tiles" : "Récolte & Terres Gelées"}</span>
                </div>
                <ul style={{ paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.25rem", color: "#cbd5e1", lineHeight: "1.35", margin: 0 }}>
                  <li>{isEn ? "Harvest key: " : "Récolte : Touche "}<strong>E</strong>, <strong>{isEn ? "Space" : "Espace"}</strong> {isEn ? "or the permanent Harvest button" : "ou le bouton Récolter"} (-2 {isEn ? "Energy" : "Énergie"})</li>
                  <li><strong>{isEn ? "~42% of tiles are barren" : "~42% des cases sont des friches mortes"}</strong> {isEn ? "(wasted by the frost)" : "(dévastées par le gel)"}</li>
                  <li>{isEn ? "Fertile tiles carry glittering ore or red wildberries" : "Les cases fertiles portent un éclat minéral ou des baies"}</li>
                  <li>{isEn ? "Craft tools (Axe, Pickaxe) to double resource yields" : "Fabriquez des outils (Hache, Pioche) pour doubler le rendement"}</li>
                </ul>
              </div>

              {/* Torche, Vision & Blizzards */}
              <div style={{ background: "rgba(15, 23, 42, 0.85)", border: "1px solid #334155", borderRadius: "0.5rem", padding: "0.75rem" }}>
                <div style={{ color: "#fbbf24", fontWeight: "bold", marginBottom: "0.35rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <span>🌪️</span>
                  <span>{isEn ? "Torch, Blizzard & Senses" : "Torche, Blizzard & Indices"}</span>
                </div>
                <ul style={{ paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.25rem", color: "#cbd5e1", lineHeight: "1.35", margin: 0 }}>
                  <li>{isEn ? "Your torch grants +2 vision range and thermal protection (-1% cold drain)" : "La torche offre +2 cases de vision et protège du froid (-1% de perte)"}</li>
                  <li><strong>🔥 {isEn ? "Ember Torch & Lantern:" : "Torche de Braises & Lanterne :"}</strong> {isEn ? "Never blow out in storms or wind gusts!" : "Ne s'éteignent JAMAIS sous les bourrasques de vent !"}</li>
                  <li><strong>❄️🌪️ {isEn ? "Periodic Blizzard:" : "Blizzard Périodique :"}</strong> {isEn ? "Violent storms strike every ~11 turns! Take shelter in pine forests or near campfires." : "Une tempête féroce éclate tous les ~11 tours ! Réfugiez-vous en forêt ou près d'un feu."}</li>
                  <li><strong>📜✨ {isEn ? "Journal Whispers:" : "Murmures de Journal :"}</strong> {isEn ? "When within 3 tiles of an uncollected note, sensory cues indicate its direction in the log!" : "À moins de 3 cases d'une note cachée, le vent vous murmure sa direction dans le journal de bord !"}</li>
                </ul>
              </div>

              {/* Froid & Hypothermie */}
              <div style={{ background: "rgba(15, 23, 42, 0.85)", border: "1px solid #334155", borderRadius: "0.5rem", padding: "0.75rem" }}>
                <div style={{ color: "#f43f5e", fontWeight: "bold", marginBottom: "0.35rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <span>❄️</span>
                  <span>{isEn ? "Cold, Warmth & Cloak" : "Chaleur, Froid & Manteau"}</span>
                </div>
                <ul style={{ paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.25rem", color: "#cbd5e1", lineHeight: "1.35", margin: 0 }}>
                  <li>{isEn ? "Base cold drain: -3% Warmth per step (-5% on barren tiles/bridges)" : "Perte de froid : -3% Chaleur par pas (-5% sur friches et ponts)"}</li>
                  <li><strong>🧥 {isEn ? "Winter Cloak:" : "Manteau Polaire :"}</strong> {isEn ? "Cuts all bodily heat loss in half (-50%)!" : "Divise toutes les pertes de chaleur corporelle de moitié (-50%) !"}</li>
                  <li><strong>{isEn ? "Hypothermia warnings:" : "Avertissement hypothermie :"}</strong> {isEn ? "<25% warmth costs 2 Energy/step; 0% warmth costs 3 Energy/step!" : "<25% chaleur coûte 2 Énergie/pas ; 0% chaleur coûte 3 Énergie/pas !"}</li>
                  <li>{isEn ? "Campfires restore +40 Energy, 100% Warmth and relight torches" : "Les feux de camp restaurent +40 Énergie, 100% Chaleur et permettent de se reposer"}</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Onglet 3 : Guide Complet de l'Artisanat & Équipements */}
        {tab === "crafting" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", fontSize: "0.8rem" }}>
            <div style={{ padding: "0.5rem 0.8rem", background: "rgba(217, 119, 6, 0.15)", border: "1px solid rgba(217, 119, 6, 0.4)", borderRadius: "0.5rem", color: "#fef08a", fontSize: "0.76rem" }}>
              🔨 <strong>{isEn ? "Crafting Mechanics :" : "Mécaniques d'Artisanat :"}</strong>{" "}
              {isEn
                ? "Items can be crafted directly in the Survival Atelier without any workbench. Permanent tools and outfits stay equipped indefinitely or have durability."
                : "Les objets se fabriquent instantanément depuis l'Atelier de Survie sans établi. Les équipements permanents et tenues restent actifs une fois acquis."}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "0.55rem" }}>
              {CRAFTING_RECIPES.map((recipe) => {
                const name = isEn ? recipe.nameEn : recipe.name;
                const desc = isEn ? recipe.descriptionEn : recipe.description;
                const costParts: string[] = [];
                if (recipe.cost.wood) costParts.push(`🪵 ${recipe.cost.wood}`);
                if (recipe.cost.stone) costParts.push(`🪨 ${recipe.cost.stone}`);
                if (recipe.cost.iron) costParts.push(`⛏️ ${recipe.cost.iron}`);
                if (recipe.cost.fibers) costParts.push(`🌾 ${recipe.cost.fibers}`);
                if (recipe.cost.berries) costParts.push(`🫐 ${recipe.cost.berries}`);

                return (
                  <div
                    key={recipe.id}
                    style={{
                      background: "rgba(15, 23, 42, 0.85)",
                      border: "1px solid rgba(51, 65, 85, 0.7)",
                      borderRadius: "0.5rem",
                      padding: "0.6rem 0.75rem",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "0.35rem",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.25rem" }}>
                        <span style={{ fontWeight: "bold", color: "#f1f5f9", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                          <span>{recipe.icon}</span>
                          <span>{name}</span>
                        </span>
                        <span style={{ fontSize: "0.68rem", color: "#fbbf24", background: "rgba(120, 53, 15, 0.4)", padding: "0.1rem 0.35rem", borderRadius: "0.25rem" }}>
                          {costParts.join(" ")}
                        </span>
                      </div>
                      <p style={{ margin: 0, color: "#94a3b8", fontSize: "0.74rem", lineHeight: "1.35" }}>
                        {desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Onglet 4 : Encyclopédie complète des ressources */}
        {tab === "resources" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", fontSize: "0.8rem" }}>
            <div style={{ padding: "0.5rem 0.8rem", background: "rgba(239, 68, 68, 0.15)", border: "1px solid rgba(239, 68, 68, 0.4)", borderRadius: "0.5rem", color: "#fca5a5", fontSize: "0.76rem" }}>
              ❄️ <strong>{isEn ? "Frost Warning :" : "Attention au Gel :"}</strong>{" "}
              {isEn
                ? "Roughly 42% of tiles are barren wastelands. Observe tile appearances closely: fertile deposits shine with glowing mineral sparks or ripe crimson berries."
                : "Environ 42% des cases sont des friches mortes (sans ressources exploitables). Observez bien le visuel des cases : les gisements fertiles brillent d'un éclat doré, blanc, bleu ou de baies rouges."}
            </div>

            {/* Bois */}
            <div style={{ background: "rgba(15, 23, 42, 0.85)", border: "1px solid rgba(6, 78, 59, 0.6)", borderRadius: "0.5rem", padding: "0.6rem 0.8rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#34d399", fontWeight: "bold", marginBottom: "0.2rem" }}>
                <span>🪵 {isEn ? "Wood (Forests)" : "Bois (Forêts)"}</span>
              </div>
              <p style={{ color: "#cbd5e1", lineHeight: "1.35", margin: 0 }}>
                {isEn
                  ? "Essential timber for building Campfires (+40 Energy, 100% Warmth), constructing Wooden Bridges to cross rivers, and carving handles for tools (Stone Axe, Iron Pickaxe, Torches)."
                  : "Essentiel pour ériger des Feux de camp (+40 Énergie, 100% Chaleur), fabriquer des Ponts en bois pour franchir la rivière, et façonner les manches d'outils (Hache, Pioche, Torche)."}
              </p>
            </div>

            {/* Pierre */}
            <div style={{ background: "rgba(15, 23, 42, 0.85)", border: "1px solid rgba(71, 85, 105, 0.6)", borderRadius: "0.5rem", padding: "0.6rem 0.8rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#94a3b8", fontWeight: "bold", marginBottom: "0.2rem" }}>
                <span>🪨 {isEn ? "Stone (Rocks & Ruins)" : "Pierre (Roches & Ruines)"}</span>
              </div>
              <p style={{ color: "#cbd5e1", lineHeight: "1.35", margin: 0 }}>
                {isEn
                  ? "Used to craft the Stone Axe (which permanently doubles wood chopping yield in forests) and to construct fire rings for protective campfires."
                  : "Sert à confectionner la Hache en pierre (qui double la récolte de bois dans les forêts !) et à consolider le cercle de protection des feux de camp."}
              </p>
            </div>

            {/* Fer */}
            <div style={{ background: "rgba(15, 23, 42, 0.85)", border: "1px solid rgba(59, 130, 246, 0.6)", borderRadius: "0.5rem", padding: "0.6rem 0.8rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#60a5fa", fontWeight: "bold", marginBottom: "0.2rem" }}>
                <span>⛏️ {isEn ? "Iron (Ruins & Deep Ore Veins)" : "Fer (Ruines & Veines de Roche)"}</span>
              </div>
              <p style={{ color: "#cbd5e1", lineHeight: "1.35", margin: 0 }}>
                {isEn
                  ? "Rare metal used to forge the Iron Pickaxe (doubles stone yields and extracts pure iron ore) as well as the windproof Eternal Lantern (permanent 3-tile sight unaffected by storms)."
                  : "Permet de forger la Pioche en fer (double la pierre et extrait du fer pur) ainsi que la Lanterne Éternelle (vision 3 cases permanente insensible aux tempêtes)."}
              </p>
            </div>

            {/* Fibres & Baies */}
            <div style={{ background: "rgba(15, 23, 42, 0.85)", border: "1px solid rgba(217, 119, 6, 0.6)", borderRadius: "0.5rem", padding: "0.6rem 0.8rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#fbbf24", fontWeight: "bold", marginBottom: "0.2rem" }}>
                <span>🌾 {isEn ? "Fibers & " : "Fibres & "}🫐 {isEn ? "Berries (Clearings)" : "Baies (Clairières)"}</span>
              </div>
              <p style={{ color: "#cbd5e1", lineHeight: "1.35", margin: 0 }}>
                {isEn
                  ? "Fibers serve as essential cords for binding bridges, tool heads, snowshoes, cloak and torches. Sweet wildberries can be eaten as a quick snack for +15 Energy and +5% Warmth (beware of eating frozen berries in a blizzard !)."
                  : "Les Fibres servent de cordage pour tous les outils, ponts, raquettes, manteau et torches. Les Baies se dégustent en collation pour récupérer +15 Énergie et +5% Chaleur (attention à ne pas manger de baies gelées en plein blizzard !)."}
              </p>
            </div>

            {/* Ruines & Caches de survivants */}
            <div style={{ background: "rgba(15, 23, 42, 0.85)", border: "1px solid rgba(168, 85, 247, 0.6)", borderRadius: "0.5rem", padding: "0.6rem 0.8rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#c084fc", fontWeight: "bold", marginBottom: "0.2rem" }}>
                <span>🏛️ {isEn ? "Ruins & Hidden Caches" : "Ruines & Caches de Survivants"}</span>
              </div>
              <p style={{ color: "#cbd5e1", lineHeight: "1.35", margin: 0 }}>
                {isEn
                  ? "The stone ruins of ancestral dwellings often conceal hidden survivor caches under the rubble: canned food, pre-crafted bridges, or refined iron forgotten during the great exodus."
                  : "Les ruines d'habitations dissimulent 50% du temps des caches secrètes abandonnées lors de l'exode : réserves de baies en conserve, ponts démontés prêts à l'emploi ou fer ouvré."}
              </p>
            </div>
          </div>
        )}

        {/* Bouton d'action */}
        <button
          onClick={onClose}
          disabled={isLoading}
          style={{
            marginTop: "0.25rem",
            padding: "0.75rem 1.25rem",
            borderRadius: "0.5rem",
            background: "linear-gradient(90deg, #f59e0b, #d97706)",
            color: "#0f172a",
            fontWeight: "bold",
            fontSize: "0.92rem",
            border: "none",
            cursor: isLoading ? "wait" : "pointer",
            boxShadow: "0 0 15px rgba(245, 158, 11, 0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
          }}
        >
          {isLoading ? (
            <span>{isEn ? "Loading map..." : "Génération de la vallée..."}</span>
          ) : (
            <>
              <span>🔥</span>
              <span>{isEn ? "Brave the Valley & Begin" : "Pénétrer dans la Vallée"}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
