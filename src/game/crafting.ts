export interface Recipe {
  id: string;
  name: string;
  description: string;
  icon: string;
  cost: {
    wood?: number;
    stone?: number;
    iron?: number;
    fibers?: number;
    berries?: number;
  };
  type: "item" | "action";
  actionEffect?: string;
}

export const CRAFTING_RECIPES: Recipe[] = [
  {
    id: "campfire",
    name: "Feu de Camp",
    description: "Établit un foyer chaleureux sur votre case. Restaure +40 d'Énergie et réchauffe le cœur.",
    icon: "🔥",
    cost: { wood: 4, stone: 2 },
    type: "action",
    actionEffect: "Restaure immédiatement 40 énergie et place un feu protecteur sur la case.",
  },
  {
    id: "stone_axe",
    name: "Hache en Pierre",
    description: "Multiplie par 2 le rendement de coupe du Bois dans les forêts.",
    icon: "🪓",
    cost: { wood: 3, stone: 5, fibers: 2 },
    type: "item",
  },
  {
    id: "iron_pickaxe",
    name: "Pioche en Fer",
    description: "Permet d'extraire efficacement du minerai de fer pur et double la pierre.",
    icon: "⛏️",
    cost: { wood: 4, iron: 3, fibers: 2 },
    type: "item",
  },
  {
    id: "wooden_bridge",
    name: "Pont en Bois",
    description: "Permet de franchir une case de rivière infranchissable en posant une passerelle solide.",
    icon: "🪵",
    cost: { wood: 6, fibers: 3 },
    type: "item",
  },
  {
    id: "lantern",
    name: "Lanterne Éternelle",
    description: "Une lanterne raffinée qui illumine une zone encore plus vaste et ne s'éteint jamais.",
    icon: "🏮",
    cost: { iron: 4, fibers: 4, wood: 2 },
    type: "item",
  },
  {
    id: "torch",
    name: "Torche Végétale",
    description: "Allonge la vue à 2 cases d'horizon si vous n'en avez plus.",
    icon: "🔦",
    cost: { wood: 2, fibers: 2 },
    type: "item",
  },
  {
    id: "berry_snack",
    name: "Collation de Baies",
    description: "Mangez une poignée de baies sauvages pour regagner +15 Énergie.",
    icon: "🫐",
    cost: { berries: 3 },
    type: "action",
  },
];
