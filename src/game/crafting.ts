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
    description: "Établit un foyer chaleureux sur votre case. Restaure +40 d'Énergie, 100% de Chaleur et rallume votre torche.",
    icon: "🔥",
    cost: { wood: 4, stone: 2 },
    type: "action",
    actionEffect: "Restaure immédiatement 40 énergie et place un feu protecteur sur la case.",
  },
  {
    id: "beacon",
    name: "Balise de Signalisation",
    description: "Plante un piquet de repère brillant qui reste visible à travers tout le brouillard de guerre.",
    icon: "🚩",
    cost: { wood: 2, fibers: 1 },
    type: "action",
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
    description: "Lanterne d'obsidienne et fer. Ne s'éteint JAMAIS au vent, réduit le froid et offre une vision à 2 cases.",
    icon: "🏮",
    cost: { iron: 4, fibers: 4, wood: 2 },
    type: "item",
  },
  {
    id: "torch",
    name: "Torche Végétale",
    description: "Torche enflammée. Éclaire à 2 cases et protège du froid (perte -1% au lieu de -3%). Peut s'éteindre au vent.",
    icon: "🔦",
    cost: { wood: 2, fibers: 2 },
    type: "action",
  },
  {
    id: "berry_snack",
    name: "Collation de Baies",
    description: "Mangez une poignée de baies sauvages pour regagner +25 Énergie et +15% Chaleur.",
    icon: "🫐",
    cost: { berries: 3 },
    type: "action",
  },
];
