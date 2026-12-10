import React from "react";
import { CRAFTING_RECIPES } from "../game/crafting";
import type { Recipe } from "../game/crafting";
import type { Inventory } from "../game/gameState";
import type { Language } from "../game/i18n";
import { translations } from "../game/i18n";

interface CraftingPanelProps {
  inventory: Inventory;
  lang?: Language;
  onCraft: (recipeId: string) => void;
  disabled?: boolean;
}

export const CraftingPanel: React.FC<CraftingPanelProps> = ({
  inventory,
  lang = "fr",
  onCraft,
  disabled,
}) => {
  const t = translations[lang];

  const canCraft = (recipe: Recipe) => {
    const cost = recipe.cost;
    if (cost.wood && inventory.wood < cost.wood) return false;
    if (cost.stone && inventory.stone < cost.stone) return false;
    if (cost.iron && inventory.iron < cost.iron) return false;
    if (cost.fibers && inventory.fibers < cost.fibers) return false;
    if (cost.berries && inventory.berries < cost.berries) return false;

    if (recipe.id === "stone_axe" && inventory.stoneAxe) return false;
    if (recipe.id === "iron_pickaxe" && inventory.ironPickaxe) return false;
    if (recipe.id === "lantern" && inventory.lantern) return false;
    if (recipe.id === "snowshoes" && inventory.snowshoes) return false;
    if (recipe.id === "winter_cloak" && inventory.winterCloak) return false;
    if (recipe.id === "ember_torch" && (inventory.emberTorch || inventory.lantern)) return false;
    if (recipe.id === "torch" && (inventory.emberTorch || inventory.lantern)) return false;

    return true;
  };

  const isAlreadyOwned = (id: string) => {
    if (id === "stone_axe") return inventory.stoneAxe;
    if (id === "iron_pickaxe") return inventory.ironPickaxe;
    if (id === "lantern") return inventory.lantern;
    if (id === "snowshoes") return inventory.snowshoes;
    if (id === "winter_cloak") return inventory.winterCloak;
    if (id === "ember_torch") return inventory.emberTorch;
    return false;
  };

  const isObsolete = (id: string) => {
    if (id === "ember_torch" && inventory.lantern) return true;
    if (id === "torch" && (inventory.emberTorch || inventory.lantern)) return true;
    return false;
  };

  return (
    <div
      style={{
        backgroundColor: "rgba(15, 23, 42, 0.9)",
        border: "1px solid #334155",
        borderRadius: "0.75rem",
        padding: "1rem",
        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.5)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "0.75rem",
          paddingBottom: "0.5rem",
          borderBottom: "1px solid #334155",
        }}
      >
        <h3 style={{ fontSize: "0.95rem", fontWeight: "600", color: "#fef08a", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span>🔨</span>
          <span>{t.craftingTitle}</span>
        </h3>
        <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>{t.craftingSubtitle}</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "0.75rem" }}>
        {CRAFTING_RECIPES.map((recipe) => {
          const owned = isAlreadyOwned(recipe.id);
          const obsolete = isObsolete(recipe.id);
          const craftable = canCraft(recipe) && !obsolete;
          const name = lang === "en" ? recipe.nameEn : recipe.name;
          const description = lang === "en" ? recipe.descriptionEn : recipe.description;

          return (
            <div
              key={recipe.id}
              style={{
                padding: "0.75rem",
                borderRadius: "0.5rem",
                border: "1px solid",
                borderColor: owned ? "rgba(6, 78, 59, 0.5)" : obsolete ? "rgba(71, 85, 105, 0.3)" : craftable ? "rgba(217, 119, 6, 0.4)" : "#1e293b",
                backgroundColor: owned ? "rgba(2, 44, 34, 0.3)" : obsolete ? "rgba(15, 23, 42, 0.4)" : craftable ? "rgba(30, 41, 59, 0.6)" : "rgba(10, 14, 23, 0.6)",
                opacity: owned ? 0.75 : obsolete ? 0.4 : craftable ? 1 : 0.65,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "0.5rem",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.25rem" }}>
                  <span style={{ fontWeight: "600", fontSize: "0.85rem", color: obsolete ? "#64748b" : "#f1f5f9", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                    <span>{recipe.icon}</span>
                    {name}
                  </span>
                  {owned ? (
                    <span style={{ fontSize: "0.65rem", textTransform: "uppercase", fontWeight: "bold", color: "#34d399", background: "rgba(6, 78, 59, 0.8)", padding: "0.1rem 0.35rem", borderRadius: "0.25rem" }}>
                      {t.craftOwned}
                    </span>
                  ) : obsolete ? (
                    <span style={{ fontSize: "0.62rem", textTransform: "uppercase", fontWeight: "bold", color: "#94a3b8", background: "rgba(30, 41, 59, 0.9)", border: "1px solid #475569", padding: "0.1rem 0.35rem", borderRadius: "0.25rem" }}>
                      {lang === "fr" ? "Surclassé" : "Outranked"}
                    </span>
                  ) : null}
                </div>
                <p style={{ fontSize: "0.75rem", color: obsolete ? "#475569" : "#94a3b8", lineHeight: "1.35" }}>
                  {description}
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "0.5rem", borderTop: "1px solid rgba(51, 65, 85, 0.4)", fontSize: "0.75rem" }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                  {recipe.cost.wood && (
                    <span style={{ color: inventory.wood >= recipe.cost.wood ? "#cbd5e1" : "#f87171" }}>
                      🪵 {recipe.cost.wood}
                    </span>
                  )}
                  {recipe.cost.stone && (
                    <span style={{ color: inventory.stone >= recipe.cost.stone ? "#cbd5e1" : "#f87171" }}>
                      🪨 {recipe.cost.stone}
                    </span>
                  )}
                  {recipe.cost.iron && (
                    <span style={{ color: inventory.iron >= recipe.cost.iron ? "#cbd5e1" : "#f87171" }}>
                      ⛏️ {recipe.cost.iron}
                    </span>
                  )}
                  {recipe.cost.fibers && (
                    <span style={{ color: inventory.fibers >= recipe.cost.fibers ? "#cbd5e1" : "#f87171" }}>
                      🌾 {recipe.cost.fibers}
                    </span>
                  )}
                  {recipe.cost.berries && (
                    <span style={{ color: inventory.berries >= recipe.cost.berries ? "#cbd5e1" : "#f87171" }}>
                      🫐 {recipe.cost.berries}
                    </span>
                  )}
                </div>

                <button
                  onClick={() => onCraft(recipe.id)}
                  disabled={!craftable || owned || obsolete || disabled}
                  style={{
                    padding: "0.3rem 0.75rem",
                    borderRadius: "0.375rem",
                    fontSize: "0.75rem",
                    fontWeight: "600",
                    border: "none",
                    background: owned
                      ? "#334155"
                      : obsolete
                      ? "#1e293b"
                      : craftable
                      ? "linear-gradient(90deg, #f59e0b, #d97706)"
                      : "#1e293b",
                    color: obsolete ? "#475569" : craftable ? "#0f172a" : "#64748b",
                    cursor: craftable && !owned && !obsolete && !disabled ? "pointer" : "not-allowed",
                  }}
                >
                  {owned ? t.craftOwned : obsolete ? (lang === "fr" ? "Inutile" : "Obsolete") : t.craftAction}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
