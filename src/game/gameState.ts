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
  hasBeacon?: boolean;
  hasCache?: boolean; // Cache / trésor oublié dans les ruines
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
}

export interface GameState {
  playerX: number;
  playerY: number;
  energy: number;
  maxEnergy: number;
  warmth: number; // Chaleur / Confort
  dayTurn: number;
  moveCount: number; // Nombre de déplacements effectués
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
    locationName: "Vieux Puits Effondré",
    text: "« Le vent du nord s'est levé sans crier gare. Une bourrasque si glaciale que l'eau du puits s'est solidifiée en quelques battements de cœur, brisant la poulie de chêne centenaire. Les anciens parlaient d'une malédiction séculaire, mais nul parmi nous n'y prêtait foi. Au crépuscule, les toits de chaume gémissaient sous le poids d'un givre noir. Nous avons barricadé les portes, allumé toutes les chandelles, mais le froid rampait sous les madriers. »",
    lore: "Observation : Maelen relate les premières heures de la tempête avant que les villageois ne se replient vers le sanctuaire.",
  },
  2: {
    id: 2,
    title: "L'Exode des Neiges",
    subtitle: "La rupture du conseil",
    author: "Dame Sylve, Aînée d'Aube-Céleste",
    date: "17ème jour des Moissons Gelées",
    locationName: "Sanctuaire de l'Orée",
    text: "« Les braises de nos foyers se sont éteintes les unes après les autres. Le charbon manquait, et les bûches refusaient de prendre dans cet air gorgé de givre. Le conseil s'est réuni une ultime fois dans le sanctuaire. Les mères serraient leurs nourrissons contre leurs manteaux de laine feutrée. C'est ici que nous avons pris la douloureuse décision : abandonner le berceau de nos ancêtres avant que le blizzard ne nous ensevelisse vivants. Nous avons laissé nos outils, nos récoltes, nos souvenirs... guidés par l'espoir d'atteindre les contreforts du sud. »",
    lore: "Observation : L'aînée du village a consigné le départ des familles vers les hauteurs méridionales.",
  },
  3: {
    id: 3,
    title: "La Promesse de l'Aube",
    subtitle: "Dernières herbes du réconfort",
    author: "Elina, Herboriste de la Clairière",
    date: "21ème jour des Moissons Gelées",
    locationName: "Refuge de l'Herboriste",
    text: "« Si une âme vivante lit un jour ces lignes maculées d'écorce : sachez que nous ne sommes pas morts. Les survivants campent de l'autre côté des crêtes méridionales, à l'abri des falaises. Mais nos regards ne quittent jamais l'horizon du nord. Chaque soir, nous guettons la silhouette sombre du grand Phare d'Aube-Céleste. Ravivez son faisceau protecteur ! Dès que nous verrons sa lumière d'or déchirer les nues, nous saurons que le maléfice s'est effondré et que notre terre bien-aimée peut de nouveau nous accueillir. »",
    lore: "Observation : Les exilés guettent depuis les sommets le signal lumineux du grand Phare.",
  },
  4: {
    id: 4,
    title: "L'Étincelle Gardienne",
    subtitle: "Le testament du Bâtisseur",
    author: "Garin, Maître des Mécanismes",
    date: "Nuit de la Grande Séparation",
    locationName: "Cairn Ancestral",
    text: "« Le Phare d'Aube-Céleste n'est pas une simple tour de pierre : il abrite le Cœur de Pyrite des premiers fondateurs. Même la pire tempête polaire ne saurait étouffer sa flamme originelle si le voyageur y dépose les quatre mémoires de l'exode. J'ai scellé le réflecteur d'obsidienne. Quiconque réunit nos quatre témoignages détient la clé du rituel. Montez au sommet du Phare (x:10, y:1), attisez le brasier et redonnez l'aube au monde ! »",
    lore: "Clé du Phare : Avec les 4 fragments complets, la lentille d'obsidienne au sommet (x:10, y:1) peut être embrasée.",
  },
};

export function generateInitialMap(): Record<string, TileData> {
  const tiles: Record<string, TileData> = {};

  // Graine aléatoire différente à chaque nouvelle expédition
  const seed = Math.random() * 10000;

  function pseudoRandom(x: number, y: number) {
    const val = Math.sin(x * 12.9898 + y * 78.233 + seed * 137.5) * 43758.5453;
    return val - Math.floor(val);
  }

  // 1. Rivière procédurale dynamique qui serpente différemment à chaque partie :
  // Déterminer aléatoirement la trajectoire moyenne (vers y=7..11), l'amplitude et la fréquence
  const riverBaseY = 7 + Math.floor(pseudoRandom(seed, 1) * 5); // Entre y=7 et y=11
  const riverFreq = 0.25 + pseudoRandom(seed, 2) * 0.35; // Fréquence des méandres
  const riverAmp = 1.2 + pseudoRandom(seed, 3) * 2.2; // Amplitude de la vague
  const riverPhase = pseudoRandom(seed, 4) * Math.PI * 2;

  const isRiver = (x: number, y: number) => {
    const riverCenter = riverBaseY + Math.sin(x * riverFreq + riverPhase) * riverAmp;
    return Math.abs(y - riverCenter) < 0.72;
  };

  // 2. Sélection aléatoire des 4 fragments de journal :
  // Ils peuvent apparaître n'importe où sur la carte (deux notes peuvent être dans la même zone/sphère !)
  // mais à au moins 6 cases de distance du camp de base (10, 18) pour valoriser l'exploration.
  const journalPositions: Record<number, { x: number; y: number }> = {};
  const chosenPosKeys = new Set<string>();

  for (let id = 1; id <= 4; id++) {
    let placed = false;
    for (let attempts = 0; attempts < 200; attempts++) {
      const rx = Math.floor(Math.random() * 18) + 1; // 1..18
      const ry = Math.floor(Math.random() * 18) + 1; // 1..18
      const key = `${rx},${ry}`;

      // Éviter le phare, le point de départ (10, 18), la rivière et une case déjà prise
      if (rx === LIGHTHOUSE_POS.x && ry === LIGHTHOUSE_POS.y) continue;
      if (rx === 10 && ry === 18) continue;
      if (isRiver(rx, ry)) continue;
      if (chosenPosKeys.has(key)) continue;

      // Distance minimale de 6 cases (distance Manhattan) du point de départ (10, 18)
      const distFromStart = Math.abs(rx - 10) + Math.abs(ry - 18);
      if (distFromStart < 6) continue;

      journalPositions[id] = { x: rx, y: ry };
      chosenPosKeys.add(key);
      placed = true;
      break;
    }

    if (!placed) {
      const fallbackX = 2 + (id * 4);
      const fallbackY = id < 3 ? 4 : 10;
      journalPositions[id] = { x: fallbackX, y: fallbackY };
      chosenPosKeys.add(`${fallbackX},${fallbackY}`);
    }
  }

  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      const key = `${x},${y}`;

      // A. Phare
      if (x === LIGHTHOUSE_POS.x && y === LIGHTHOUSE_POS.y) {
        tiles[key] = {
          x,
          y,
          biome: "lighthouse",
          resourceRemaining: 0,
        };
        continue;
      }

      // B. Fragments de Journal (placés aléatoirement aux positions choisies)
      let isJournalTile = false;
      for (const [idStr, pos] of Object.entries(journalPositions)) {
        const id = Number(idStr);
        if (pos.x === x && pos.y === y) {
          tiles[key] = {
            x,
            y,
            biome: "journal",
            resourceRemaining: 1,
            journalId: id,
          };
          isJournalTile = true;
          break;
        }
      }
      if (isJournalTile) continue;

      // C. Rivière
      if (isRiver(x, y)) {
        tiles[key] = {
          x,
          y,
          biome: "river",
          resourceRemaining: 0,
        };
        continue;
      }

      // D. Biomes variés équilibrés avec ~30% de terres gelées / stériles (0 ressource)
      const r = pseudoRandom(x, y);
      const fertilityRoll = pseudoRandom(x + 7, y + 13);
      const isBarren = fertilityRoll < 0.30; // 30% de cases arides sans ressources

      if (r < 0.40) {
        tiles[key] = {
          x,
          y,
          biome: "forest",
          resourceRemaining: isBarren ? 0 : 3,
        };
      } else if (r < 0.68) {
        tiles[key] = {
          x,
          y,
          biome: "clearing",
          resourceRemaining: isBarren ? 0 : 3,
        };
      } else if (r < 0.90) {
        tiles[key] = {
          x,
          y,
          biome: "rock",
          resourceRemaining: isBarren ? 0 : 3,
        };
      } else {
        // Ruines : 50% de chance d'abriter une cache secrète de survivants
        const hasCache = pseudoRandom(x + 23, y + 31) < 0.50;
        tiles[key] = {
          x,
          y,
          biome: "ruins",
          resourceRemaining: isBarren ? 0 : 2,
          hasCache,
        };
      }
    }
  }

  // Case de départ sécurisée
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
    energy: 50,
    maxEnergy: 50,
    warmth: 100,
    dayTurn: 1,
    moveCount: 0,
    exploredTiles: Array.from(explored),
    collectedJournals: [],
    lighthouseLit: false,
    tiles,
    inventory: {
      wood: 6,
      stone: 3,
      iron: 0,
      berries: 4,
      fibers: 2,
      stoneAxe: false,
      ironPickaxe: false,
      woodenBridges: 1,
      lantern: false,
      hasTorch: true, // Équipée par défaut pour voir à 2 cases et réchauffer !
    },
    logs: [
      "Bienvenue dans « Les Braises de l'Aube ». La brume et le froid polaire enveloppent la vallée.",
      "Votre torche vous protège du froid et éclaire à 2 cases. Prenez garde aux bourrasques !",
      "Posez des feux de camp et cueillez des baies pour survivre jusqu'au Phare de l'Aube.",
    ],
  };
}
