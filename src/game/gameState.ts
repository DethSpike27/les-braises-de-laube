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
  locationName: string;
  text: string;
  found: boolean;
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

export const JOURNAL_FRAGMENTS: Record<number, { title: string; locationName: string; text: string; x: number; y: number }> = {
  1: {
    title: "Le Murmure du Vent Glacé",
    locationName: "Vieux Puits Effondré (3, 4)",
    text: "« Le vent du nord s'est levé sans prévenir. Les anciens du village parlaient d'une tempête séculaire, mais personne n'y croyait. Les récoltes ont gelé en une nuit. Nous avons dû barricader les portes. »",
    x: 3,
    y: 4,
  },
  2: {
    title: "L'Exode des Neiges",
    locationName: "Sanctuaire de l'Orée (16, 5)",
    text: "« Les braises de nos foyers s'éteignaient l'une après l'autre. Le conseil a ordonné l'évacuation vers les contreforts sud. Nous avons laissé nos maisons, nos outils, nos souvenirs... guidés par l'espoir d'un abri. »",
    x: 16,
    y: 5,
  },
  3: {
    title: "La Promesse de l'Aube",
    locationName: "Maison de l'Herboriste (4, 16)",
    text: "« Si quelqu'un retrouve ces notes : sachez que nous ne sommes pas morts. Nous nous sommes réfugiés sur les collines bordières. Nous guetterons chaque nuit le sommet du grand phare. Ravivez-le, et nous saurons que la terre peut de nouveau nous accueillir. »",
    x: 4,
    y: 16,
  },
  4: {
    title: "L'Étincelle Gardienne",
    locationName: "Cairn Ancestral (15, 14)",
    text: "« Le Phare d'Aube-Céleste a été conçu pour résister au blizzard éternel. Il ne lui faut que la chaleur d'un cœur courageux et les 4 braises du souvenir. Allumez-le quand les temps seront venus ! »",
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

      // 4. Biomes variés
      const r = pseudoRandom(x, y);
      if (r < 0.35) {
        tiles[key] = {
          x,
          y,
          biome: "forest",
          resourceRemaining: 3,
        };
      } else if (r < 0.55) {
        tiles[key] = {
          x,
          y,
          biome: "clearing",
          resourceRemaining: 3,
        };
      } else if (r < 0.75) {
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
