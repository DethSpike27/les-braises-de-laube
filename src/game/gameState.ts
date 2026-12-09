export type BiomeType =
  | "forest"      // Bois
  | "rock"        // Pierre
  | "clearing"    // Baies & Fibres
  | "ruins"       // Fer & Débris anciens
  | "river"       // Eau infranchissable sans Pont en bois
  | "bridge"      // Pont construit
  | "lighthouse"  // Le Phare au nord (x:10, y:1)
  | "journal";    // Lieu spécial avec fragment de journal

export interface TileData {
  x: number;
  y: number;
  biome: BiomeType;
  resourceRemaining: number;
  journalId?: number; // 1, 2, 3, 4
  hasCampfire?: boolean;
}

export interface Inventory {
  wood: number;
  stone: number;
  iron: number;
  berries: number;
  fibers: number;
  stoneAxe: boolean;
  ironPickaxe: boolean;
  woodenBridges: number;
  lantern: boolean;
  hasTorch: boolean;
}

export interface JournalFragment {
  id: number;
  title: string;
  subtitle: string;
  author: string;
  date: string;
  locationName: string;
  text: string;
  lore: string;
  x: number;
  y: number;
}

export interface GameState {
  playerX: number;
  playerY: number;
  energy: number;
  maxEnergy: number;
  warmth: number; // Chaleur / Confort
  dayTurn: number;
  exploredTiles: string[]; // Set serialized: "x,y"
  collectedJournals: number[]; // [1, 2, 3, 4]
  lighthouseLit: boolean;
  tiles: Record<string, TileData>;
  inventory: Inventory;
  logs: string[];
}

export const MAP_SIZE = 20;
export const LIGHTHOUSE_POS = { x: 10, y: 1 };

export const JOURNAL_FRAGMENTS: Record<number, JournalFragment> = {
  1: {
    id: 1,
    title: "Le Murmure du Vent Glacé",
    subtitle: "Premier jour du grand givre",
    author: "Maelen, Veilleur du Puits",
    date: "14ème jour des Moissons Gelées",
    locationName: "Vieux Puits Effondré (x:3, y:4)",
    text: "« Le vent du nord s'est levé sans crier gare. Une bourrasque si glaciale que l'eau du puits s'est solidifiée en quelques battements de cœur, brisant la poulie de chêne centenaire. Les anciens parlaient d'une malédiction séculaire, mais nul parmi nous n'y prêtait foi. Au crépuscule, les toits de chaume gémissaient sous le poids d'un givre noir. Nous avons barricadé les portes, allumé toutes les chandelles, mais le froid rampait sous les madriers. »",
    lore: "Indice : Maelen note que les villageois ont d'abord cherché refuge près du Sanctuaire de l'est, là où le relief arrêtait le blizzard.",
    x: 3,
    y: 4,
  },
  2: {
    id: 2,
    title: "L'Exode des Neiges",
    subtitle: "La rupture du conseil",
    author: "Dame Sylve, Aînée d'Aube-Céleste",
    date: "17ème jour des Moissons Gelées",
    locationName: "Sanctuaire de l'Orée (x:16, y:5)",
    text: "« Les braises de nos foyers se sont éteintes les unes après les autres. Le charbon manquait, et les bûches refusaient de prendre dans cet air gorgé de givre. Le conseil s'est réuni une ultime fois dans le sanctuaire. Les mères serraient leurs nourrissons contre leurs manteaux de laine feutrée. C'est ici que nous avons pris la douloureuse décision : abandonner le berceau de nos ancêtres avant que le blizzard ne nous ensevelisse vivants. Nous avons laissé nos outils, nos récoltes, nos souvenirs... guidés par l'espoir d'atteindre les contreforts du sud. »",
    lore: "Indice : L'herboriste du village est partie en avant-garde vers le sud-ouest avec les herbes médicinales pour préparer l'étape de survie.",
    x: 16,
    y: 5,
  },
  3: {
    id: 3,
    title: "La Promesse de l'Aube",
    subtitle: "Dernières herbes du réconfort",
    author: "Elina, Herboriste de la Clairière",
    date: "21ème jour des Moissons Gelées",
    locationName: "Maison de l'Herboriste (x:4, y:16)",
    text: "« Si une âme vivante lit un jour ces lignes maculées d'écorce : sachez que nous ne sommes pas morts. Les survivants campent de l'autre côté des crêtes méridionales, à l'abri des falaises. Mais nos regards ne quittent jamais l'horizon du nord. Chaque soir, nous guettons la silhouette sombre du grand Phare d'Aube-Céleste. Ravivez son faisceau protecteur ! Dès que nous verrons sa lumière d'or déchirer les nues, nous saurons que le maléfice s'est effondré et que notre terre bien-aimée peut de nouveau nous accueillir. »",
    lore: "Indice : Le mécanisme d'allumage repose sur les anciennes runes d'ambre déposées au Cairn d'Ardoise au sud-est.",
    x: 4,
    y: 16,
  },
  4: {
    id: 4,
    title: "L'Étincelle Gardienne",
    subtitle: "Le testament du Bâtisseur",
    author: "Garin, Maître des Mécanismes",
    date: "Nuit de la Grande Séparation",
    locationName: "Cairn Ancestral (x:15, y:14)",
    text: "« Le Phare d'Aube-Céleste n'est pas une simple tour de pierre : il abrite le Cœur de Pyrite des premiers fondateurs. Même la pire tempête polaire ne saurait étouffer sa flamme originelle si le voyageur y dépose les quatre mémoires de l'exode. J'ai scellé le réflecteur d'obsidienne. Quiconque réunit nos quatre témoignages détient la clé du rituel. Montez au sommet du Phare (x:10, y:1), attisez le brasier et redonnez l'aube au monde ! »",
    lore: "Clé du Phare : Avec les 4 fragments complets, la lentille d'obsidienne au sommet (x:10, y:1) peut être embrasée.",
    x: 15,
    y: 14,
  },
};

export function generateInitialMap(): Record<string, TileData> {
  const tiles: Record<string, TileData> = {};

  // Deterministic seeded procedural generator for reproducible lovely map
  function pseudoRandom(x: number, y: number, seed: number = 42) {
    const val = Math.sin(x * 12.9898 + y * 78.233 + seed * 137.5) * 43758.5453;
    return val - Math.floor(val);
  }

  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      const key = `${x},${y}`;

      // 1. Phare
      if (x === LIGHTHOUSE_POS.x && y === LIGHTHOUSE_POS.y) {
        tiles[key] = {
          x,
          y,
          biome: "lighthouse",
          resourceRemaining: 0,
        };
        continue;
      }

      // 2. Journal fragments
      let isJournal = false;
      for (const [idStr, frag] of Object.entries(JOURNAL_FRAGMENTS)) {
        const id = Number(idStr);
        if (frag.x === x && frag.y === y) {
          tiles[key] = {
            x,
            y,
            biome: "journal",
            resourceRemaining: 1,
            journalId: id,
          };
          isJournal = true;
          break;
        }
      }
      if (isJournal) continue;

      // 3. Rivière sinueuse traversant la carte d'ouest en est vers y: 8-11
      const riverCenter = 9 + Math.sin(x * 0.45) * 2.2;
      const distToRiver = Math.abs(y - riverCenter);
      if (distToRiver < 0.75) {
        tiles[key] = {
          x,
          y,
          biome: "river",
          resourceRemaining: 0,
        };
        continue;
      }

      // 4. Biomes variés équilibrés (Forêts 40%, Clairières 28%, Roches 22%, Ruines rares et précieuses 10%)
      const r = pseudoRandom(x, y);
      if (r < 0.40) {
        tiles[key] = {
          x,
          y,
          biome: "forest",
          resourceRemaining: 3,
        };
      } else if (r < 0.68) {
        tiles[key] = {
          x,
          y,
          biome: "clearing",
          resourceRemaining: 3,
        };
      } else if (r < 0.90) {
        tiles[key] = {
          x,
          y,
          biome: "rock",
          resourceRemaining: 3,
        };
      } else {
        tiles[key] = {
          x,
          y,
          biome: "ruins",
          resourceRemaining: 2,
        };
      }
    }
  }

  // S'assurer que la case de départ (10, 18) est une clairière sécurisée avec un feu de camp initial
  tiles["10,18"] = {
    x: 10,
    y: 18,
    biome: "clearing",
    resourceRemaining: 2,
    hasCampfire: true,
  };

  return tiles;
}

export function createInitialGameState(): GameState {
  const startX = 10;
  const startY = 18;
  const tiles = generateInitialMap();

  // Initial exploration autour de (10, 18)
  const explored = new Set<string>();
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = startX + dx;
      const ny = startY + dy;
      if (nx >= 0 && nx < MAP_SIZE && ny >= 0 && ny < MAP_SIZE) {
        explored.add(`${nx},${ny}`);
      }
    }
  }

  return {
    playerX: startX,
    playerY: startY,
    energy: 100,
    maxEnergy: 100,
    warmth: 100,
    dayTurn: 1,
    exploredTiles: Array.from(explored),
    collectedJournals: [],
    lighthouseLit: false,
    tiles,
    inventory: {
      wood: 8,
      stone: 4,
      iron: 0,
      berries: 5,
      fibers: 3,
      stoneAxe: false,
      ironPickaxe: false,
      woodenBridges: 1,
      lantern: false,
      hasTorch: true, // Équipée par défaut pour voir à 2 cases !
    },
    logs: [
      "Bienvenue dans « Les Braises de l'Aube ». La brume et le froid enveloppent la vallée.",
      "Votre torche vacille doucement (portée de vision +2 cases).",
      "Retrouvez les 4 fragments du journal et ravivez le Phare de l'Aube au nord.",
    ],
  };
}
