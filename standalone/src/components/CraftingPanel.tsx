import React, { useState } from "react";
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
  const [showObsolete, setShowObsolete] = useState(false);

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

  // Séparation des recettes pour optimiser l'espace :
  // 1. Recettes actives (fabricables ou en attente de ressources)
  // 2. Équipements permanents déjà acquis (affichés sous forme de mini-badges compacts)
  // 3. Recettes surclassées (regroupées dans un accordéon replié)
  const activeRecipes: Recipe[] = [];
  const ownedRecipes: Recipe[] = [];
  const obsoleteRecipes: Recipe[] = [];

  CRAFTING_RECIPES.forEach((recipe) => {
    if (isAlreadyOwned(recipe.id)) {
      ownedRecipes.push(recipe);
    } else if (isObsolete(recipe.id)) {
      obsoleteRecipes.push(recipe);
    } else {
      activeRecipes.push(recipe);
    }
  });

  return (
    <div
      style={{
        backgroundColor: "rgba(15, 23, 42, 0.9)",
        border: "1px solid #334155",
        borderRadius: "0.75rem",
        padding: "0.75rem 1rem",
        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.5)",
      }}
    >
      {/* En-tête compact avec récapitulatif */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "0.6rem",
          paddingBottom: "0.4rem",
          borderBottom: "1px solid #334155",
          flexWrap: "wrap",
          gap: "0.5rem",
        }}
      >
        <h3 style={{ fontSize: "0.9rem", fontWeight: "600", color: "#fef08a", display: "flex", alignItems: "center", gap: "0.4rem", margin: 0 }}>
          <span>🔨</span>
          <span>{t.craftingTitle}</span>
        </h3>

        {/* Mini-badges gris des équipements permanents déjà possédés */}
        {ownedRecipes.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.35rem" }}>
            <span style={{ fontSize: "0.7rem", color: "#64748b", marginRight: "0.1rem" }}>
              {lang === "fr" ? "Acquis :" : "Equipped:"}
            </span>
            {ownedRecipes.map((rec) => {
              const name = lang === "en" ? rec.nameEn : rec.name;
              const desc = lang === "en" ? rec.descriptionEn : rec.description;
              const durabilityText =
                rec.id === "stone_axe" && inventory.axeDurability !== undefined
                  ? ` (${inventory.axeDurability}/8)`
                  : rec.id === "iron_pickaxe" && inventory.pickaxeDurability !== undefined
                  ? ` (${inventory.pickaxeDurability}/8)`
                  : (rec.id === "lantern" || rec.id === "ember_torch") && inventory.torchFuel !== undefined
                  ? ` (${inventory.torchFuel}p)`
                  : "";

              return (
                <div
                  key={rec.id}
                  title={`${name} : ${desc}`}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.25rem",
                    padding: "0.15rem 0.45rem",
                    borderRadius: "0.35rem",
                    background: "rgba(30, 41, 59, 0.8)",
                    border: "1px solid rgba(71, 85, 105, 0.5)",
                    color: "#94a3b8",
                    fontSize: "0.7rem",
                    cursor: "help",
                  }}
                >
                  <span style={{ fontSize: "0.8rem" }}>{rec.icon}</span>
                  <span style={{ fontWeight: "500" }}>{name}{durabilityText}</span>
                  <span style={{ color: "#34d399", fontSize: "0.65rem", fontWeight: "bold" }}>✓</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Grille de cartes compactes à hauteur minimale */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "0.5rem",
        }}
      >
        {activeRecipes.map((recipe) => {
          const craftable = canCraft(recipe);
          const name = lang === "en" ? recipe.nameEn : recipe.name;
          const description = lang === "en" ? recipe.descriptionEn : recipe.description;

          return (
            <div
              key={recipe.id}
              style={{
                padding: "0.5rem 0.65rem",
                borderRadius: "0.5rem",
                border: "1px solid",
                borderColor: craftable ? "rgba(217, 119, 6, 0.5)" : "rgba(51, 65, 85, 0.6)",
                backgroundColor: craftable ? "rgba(30, 41, 59, 0.75)" : "rgba(15, 23, 42, 0.6)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "0.4rem",
                transition: "all 0.15s ease",
              }}
            >
              {/* Ligne 1 : Nom + Icône + Tooltip d'info */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontWeight: "600", fontSize: "0.82rem", color: "#f1f5f9", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <span style={{ fontSize: "0.95rem" }}>{recipe.icon}</span>
                  <span>{name}</span>
                </span>
                <span
                  title={description}
                  aria-label={description}
                  style={{
                    fontSize: "0.68rem",
                    color: "#94a3b8",
                    background: "rgba(51, 65, 85, 0.7)",
                    borderRadius: "50%",
                    width: "17px",
                    height: "17px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "help",
                    fontWeight: "bold",
                  }}
                >
                  ⓘ
                </span>
              </div>

              {/* Ligne 2 : Coûts en ressources & Bouton Fabriquer */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.4rem" }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem", fontSize: "0.74rem" }}>
                  {recipe.cost.wood && (
                    <span style={{ color: inventory.wood >= recipe.cost.wood ? "#cbd5e1" : "#f87171", fontWeight: "500" }}>
                      🪵 {recipe.cost.wood}
                    </span>
                  )}
                  {recipe.cost.stone && (
                    <span style={{ color: inventory.stone >= recipe.cost.stone ? "#cbd5e1" : "#f87171", fontWeight: "500" }}>
                      🪨 {recipe.cost.stone}
                    </span>
                  )}
                  {recipe.cost.iron && (
                    <span style={{ color: inventory.iron >= recipe.cost.iron ? "#cbd5e1" : "#f87171", fontWeight: "500" }}>
                      ⛏️ {recipe.cost.iron}
                    </span>
                  )}
                  {recipe.cost.fibers && (
                    <span style={{ color: inventory.fibers >= recipe.cost.fibers ? "#cbd5e1" : "#f87171", fontWeight: "500" }}>
                      🌾 {recipe.cost.fibers}
                    </span>
                  )}
                  {recipe.cost.berries && (
                    <span style={{ color: inventory.berries >= recipe.cost.berries ? "#cbd5e1" : "#f87171", fontWeight: "500" }}>
                      🫐 {recipe.cost.berries}
                    </span>
                  )}
                </div>

                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onCraft(recipe.id);
                  }}
                  tabIndex={-1}
                  disabled={!craftable || disabled}
                  title={craftable ? `${t.craftAction} ${name}` : description}
                  style={{
                    padding: "0.25rem 0.65rem",
                    borderRadius: "0.375rem",
                    fontSize: "0.75rem",
                    fontWeight: "600",
                    border: "none",
                    background: craftable ? "linear-gradient(90deg, #f59e0b, #d97706)" : "#1e293b",
                    color: craftable ? "#0f172a" : "#64748b",
                    cursor: craftable && !disabled ? "pointer" : "not-allowed",
                    boxShadow: craftable ? "0 1px 3px rgba(245, 158, 11, 0.3)" : "none",
                    whiteSpace: "nowrap",
                  }}
                >
                  {t.craftAction}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Accordéon repliable discret pour les recettes surclassées (Torches simples une fois la lanterne débloquée) */}
      {obsoleteRecipes.length > 0 && (
        <div style={{ marginTop: "0.5rem", paddingTop: "0.4rem", borderTop: "1px dashed rgba(51, 65, 85, 0.5)" }}>
          <button
            onClick={() => setShowObsolete(!showObsolete)}
            style={{
              background: "none",
              border: "none",
              color: "#64748b",
              fontSize: "0.7rem",
              cursor: "pointer",
              padding: "0.2rem 0",
              display: "flex",
              alignItems: "center",
              gap: "0.3rem",
            }}
          >
            <span>{showObsolete ? "▼" : "▶"}</span>
            <span>
              {lang === "fr"
                ? `${showObsolete ? "Masquer" : "Afficher"} les recettes surclassées (${obsoleteRecipes.length})`
                : `${showObsolete ? "Hide" : "Show"} outranked recipes (${obsoleteRecipes.length})`}
            </span>
          </button>

          {showObsolete && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "0.4rem",
                marginTop: "0.4rem",
              }}
            >
              {obsoleteRecipes.map((recipe) => {
                const name = lang === "en" ? recipe.nameEn : recipe.name;
                const description = lang === "en" ? recipe.descriptionEn : recipe.description;

                return (
                  <div
                    key={recipe.id}
                    title={description}
                    style={{
                      padding: "0.35rem 0.55rem",
                      borderRadius: "0.375rem",
                      background: "rgba(15, 23, 42, 0.4)",
                      border: "1px solid rgba(51, 65, 85, 0.3)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      opacity: 0.5,
                      fontSize: "0.72rem",
                      color: "#64748b",
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                      <span>{recipe.icon}</span>
                      <span>{name}</span>
                    </span>
                    <span style={{ fontSize: "0.62rem", background: "#1e293b", padding: "0.1rem 0.3rem", borderRadius: "0.2rem" }}>
                      {lang === "fr" ? "Surclassé" : "Outranked"}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
