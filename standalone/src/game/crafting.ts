import type { Language } from "./i18n";

export interface Recipe {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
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
    nameEn: "Campfire",
    description: "Établit un foyer chaleureux sur votre case. Restaure +40 d'Énergie, 100% de Chaleur et rallume votre torche.",
    descriptionEn: "Builds a roaring fire on your tile. Restores +40 Energy, 100% Warmth and relights your torch.",
    icon: "🔥",
    cost: { wood: 4, stone: 2 },
    type: "action",
    actionEffect: "Restaure immédiatement 40 énergie et place un feu protecteur sur la case.",
  },
  {
    id: "beacon",
    name: "Balise de Signalisation",
    nameEn: "Signaling Beacon",
    description: "Plante un piquet de repère brillant qui reste visible à travers tout le brouillard de guerre.",
    descriptionEn: "Places a glowing waypoint marker that stays revealed through all fog of war.",
    icon: "🚩",
    cost: { wood: 2, fibers: 1 },
    type: "action",
  },
  {
    id: "stone_axe",
    name: "Hache en Pierre",
    nameEn: "Stone Axe",
    description: "Multiplie par 2 le rendement de coupe du Bois dans les forêts.",
    descriptionEn: "Doubles wood harvested from forest tiles.",
    icon: "🪓",
    cost: { wood: 3, stone: 5, fibers: 2 },
    type: "item",
  },
  {
    id: "iron_pickaxe",
    name: "Pioche en Fer",
    nameEn: "Iron Pickaxe",
    description: "Permet d'extraire efficacement du minerai de fer pur et double la pierre.",
    descriptionEn: "Extracts pure iron ore efficiently and doubles stone yield.",
    icon: "⛏️",
    cost: { wood: 4, iron: 3, fibers: 2 },
    type: "item",
  },
  {
    id: "snowshoes",
    name: "Raquettes à Neige",
    nameEn: "Snowshoes",
    description: "Équipement en bois courbé et fibres. Réduit le coût d'énergie des déplacements dans la poudreuse de 50%.",
    descriptionEn: "Curved wood and tough fibers. Cuts energy spent walking through deep snow by 50%.",
    icon: "🎿",
    cost: { wood: 4, fibers: 3 },
    type: "item",
  },
  {
    id: "winter_cloak",
    name: "Manteau Polaire",
    nameEn: "Winter Cloak",
    description: "Lourd manteau doublé de fibres épaisses. Divise par deux la déperdition de chaleur corporelle.",
    descriptionEn: "Heavy winter garment woven with thick fibers. Cuts bodily heat loss in half.",
    icon: "🧥",
    cost: { fibers: 5, wood: 2 },
    type: "item",
  },
  {
    id: "ember_torch",
    name: "Torche de Braises",
    nameEn: "Ember Torch",
    description: "Torche à braises pérennes (vision 2 cases, très résistante au vent). Consomme automatiquement 1 combustible (Fibre ou Bois) tous les 18 pas.",
    descriptionEn: "Alchemical torch (2-tile sight, high wind resistance). Passively consumes 1 fuel (Fiber or Wood) every 18 steps.",
    icon: "🔥",
    cost: { wood: 5, stone: 3, fibers: 4, iron: 1 },
    type: "item",
  },
  {
    id: "wooden_bridge",
    name: "Pont en Bois",
    nameEn: "Wooden Bridge",
    description: "Permet de franchir une case de rivière infranchissable en posant une passerelle solide.",
    descriptionEn: "Allows crossing an impassable river tile by placing a sturdy walkway.",
    icon: "🪵",
    cost: { wood: 6, fibers: 3 },
    type: "item",
  },
  {
    id: "lantern",
    name: "Lanterne Éternelle",
    nameEn: "Eternal Lantern",
    description: "Chef-d'œuvre de fer forgé. Vision permanente à 2 cases, insensible aux bourrasques. Consomme 1 combustible (Fibre ou Bois) tous les 18 pas.",
    descriptionEn: "Forged iron masterpiece. Steady 2-tile sight, fully immune to wind gusts. Passively consumes 1 fuel (Fiber or Wood) every 18 steps.",
    icon: "🏮",
    cost: { iron: 4, fibers: 4, wood: 2 },
    type: "item",
  },
  {
    id: "torch",
    name: "Torche Végétale",
    nameEn: "Handcrafted Torch",
    description: "Torche enflammée. Éclaire à 2 cases et protège du froid (perte -1% au lieu de -3%). Peut s'éteindre au vent.",
    descriptionEn: "Flaming torch. Illuminates 2 tiles and shields against cold (-1% drain). May blow out in gusts.",
    icon: "🔦",
    cost: { wood: 2, fibers: 2 },
    type: "action",
  },
  {
    id: "berry_snack",
    name: "Collation de Baies",
    nameEn: "Wildberry Snack",
    description: "Mangez une poignée de baies sauvages (+15 Énergie, +5% Chaleur). ATTENTION : en plein blizzard, les baies gelées refroidissent le corps (-10% Chaleur) !",
    descriptionEn: "Eat wild berries (+15 Energy, +5% Warmth). WARNING: in a blizzard, frozen berries chill your core (-10% Warmth)!",
    icon: "🫐",
    cost: { berries: 3 },
    type: "action",
  },
];
