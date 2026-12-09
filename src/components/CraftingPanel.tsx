import React from "react";
import { CRAFTING_RECIPES } from "../game/crafting";
import type { Recipe } from "../game/crafting";
import type { Inventory } from "../game/gameState";

interface CraftingPanelProps {
  inventory: Inventory;
  onCraft: (recipeId: string) => void;
  disabled?: boolean;
}

export const CraftingPanel: React.FC<CraftingPanelProps> = ({
  inventory,
  onCraft,
  disabled,
}) => {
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

    return true;
  };

  const isAlreadyOwned = (id: string) => {
    if (id === "stone_axe") return inventory.stoneAxe;
    if (id === "iron_pickaxe") return inventory.ironPickaxe;
    if (id === "lantern") return inventory.lantern;
    return false;
  };

  return (
    <div
      style={{
        backgroundColor: "rgba(15, 23, 42, 0.9)",
        border: "1px solid #334155",
        borderRadius: "0.5rem",
        padding: "0.5rem 0.65rem",
        boxShadow: "0 4px 10px rgba(0, 0, 0, 0.4)",
        display: "flex",
        flexDirection: "column",
        gap: "0.35rem",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingBottom: "0.2rem",
          borderBottom: "1px solid #334155",
        }}
      >
        <span style={{ fontSize: "0.75rem", fontWeight: "bold", color: "#fef08a", display: "flex", alignItems: "center", gap: "0.3rem" }}>
          <span>🔨</span>
          <span>Atelier de Survie & Artisanat</span>
        </span>
        <span style={{ fontSize: "0.65rem", color: "#94a3b8" }}>8 recettes</span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: "0.35rem",
        }}
      >
        {CRAFTING_RECIPES.map((recipe) => {
          const owned = isAlreadyOwned(recipe.id);
          const craftable = canCraft(recipe);

          return (
            <div
              key={recipe.id}
              style={{
                padding: "0.35rem 0.45rem",
                borderRadius: "0.35rem",
                border: "1px solid",
                borderColor: owned ? "rgba(6, 78, 59, 0.6)" : craftable ? "rgba(217, 119, 6, 0.5)" : "#1e293b",
                backgroundColor: owned ? "rgba(2, 44, 34, 0.25)" : craftable ? "rgba(30, 41, 59, 0.55)" : "rgba(10, 14, 23, 0.5)",
                opacity: owned ? 0.75 : craftable ? 1 : 0.65,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "0.25rem",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.2rem" }}>
                  <span
                    style={{
                      fontWeight: "bold",
                      fontSize: "0.72rem",
                      color: "#f1f5f9",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.2rem",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                    title={recipe.name}
                  >
                    <span>{recipe.icon}</span>
                    {recipe.name}
                  </span>
                  {owned && (
                    <span style={{ fontSize: "0.55rem", textTransform: "uppercase", fontWeight: "bold", color: "#34d399", background: "rgba(6, 78, 59, 0.8)", padding: "0.05rem 0.25rem", borderRadius: "0.2rem" }}>
                      Prêt
                    </span>
                  )}
                </div>
                <p
                  style={{
                    fontSize: "0.63rem",
                    color: "#94a3b8",
                    lineHeight: "1.2",
                    marginTop: "0.15rem",
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                  title={recipe.description}
                >
                  {recipe.description}
                </p>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingTop: "0.2rem",
                  borderTop: "1px solid rgba(51, 65, 85, 0.3)",
                  fontSize: "0.65rem",
                }}
              >
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.2rem", alignItems: "center" }}>
                  {recipe.cost.wood && (
                    <span style={{ color: inventory.wood >= recipe.cost.wood ? "#cbd5e1" : "#f87171" }}>
                      🪵{recipe.cost.wood}
                    </span>
                  )}
                  {recipe.cost.stone && (
                    <span style={{ color: inventory.stone >= recipe.cost.stone ? "#cbd5e1" : "#f87171" }}>
                      🪨{recipe.cost.stone}
                    </span>
                  )}
                  {recipe.cost.iron && (
                    <span style={{ color: inventory.iron >= recipe.cost.iron ? "#cbd5e1" : "#f87171" }}>
                      ⛏️{recipe.cost.iron}
                    </span>
                  )}
                  {recipe.cost.fibers && (
                    <span style={{ color: inventory.fibers >= recipe.cost.fibers ? "#cbd5e1" : "#f87171" }}>
                      🌾{recipe.cost.fibers}
                    </span>
                  )}
                  {recipe.cost.berries && (
                    <span style={{ color: inventory.berries >= recipe.cost.berries ? "#cbd5e1" : "#f87171" }}>
                      🫐{recipe.cost.berries}
                    </span>
                  )}
                </div>

                <button
                  onClick={() => onCraft(recipe.id)}
                  disabled={!craftable || owned || disabled}
                  style={{
                    padding: "0.15rem 0.45rem",
                    borderRadius: "0.25rem",
                    fontSize: "0.65rem",
                    fontWeight: "bold",
                    border: "none",
                    background: owned
                      ? "#334155"
                      : craftable
                      ? "linear-gradient(90deg, #f59e0b, #d97706)"
                      : "#1e293b",
                    color: craftable ? "#0f172a" : "#64748b",
                    cursor: craftable && !owned && !disabled ? "pointer" : "not-allowed",
                  }}
                >
                  {owned ? "Fait" : "Créer"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
