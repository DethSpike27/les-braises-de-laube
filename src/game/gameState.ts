export type BiomeType =
  | "forest"      // Bois
  | "rock"        // Pierre
  | "clearing"    // Baies & Fibres
  | "ruins"       // Fer & Débris anciens
  | "river"       // Eau infranchissable sans Pont en bois
  | "ice_ford"    // Gué gelé naturel (franchissable à grands risques de froid/énergie)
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
  scavenged?: boolean; // A déjà été fouillée dans la neige (1 seule fois par case à vie)
}

export interface Inventory {
  wood: number;
  stone: number;
  iron: number;
  berries: number;
  fibers: number;
  stoneAxe: boolean;
  axeDurability?: number;  // Utilisations restantes de la hache en pierre (max 8)
  ironPickaxe: boolean;
  pickaxeDurability?: number; // Utilisations restantes de la pioche en fer (max 8)
  woodenBridges: number;
  lantern: boolean;
  hasTorch: boolean;
  snowshoes: boolean;      // Raquettes à neige (réduit le coût d'énergie des déplacements)
  winterCloak: boolean;    // Manteau polaire (réduit de 50% la perte de chaleur)
  emberTorch: boolean;     // Torche de braises (rayon de vision élargi et confort)
  torchFuel?: number;      // Carburant passif pour Torche de Braises & Lanterne (max 18 pas)
}

export interface JournalFragment {
  id: number;
  title: string;
  titleEn?: string;
  subtitle: string;
  subtitleEn?: string;
  author: string;
  date: string;
  dateEn?: string;
  locationName: string;
  locationNameEn?: string;
  text: string;
  textEn?: string;
  lore: string;
  loreEn?: string;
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
  isBlizzard?: boolean; // Événement météorologique blizzard actif
  blizzardTurnsLeft?: number; // Durée restante du blizzard en tours
  heardNotesNearby?: number[]; // IDs des fragments (1..4) dont le murmure a déjà été entendu pour ne pas répéter le son à chaque pas
  isFainted?: boolean; // Le joueur s'est évanoui (hypothermie + énergie à 0)
  faintPenaltySteps?: number; // Nombre de pas de pénalité de Manhattan calculés
  faintLoreIndex?: number; // Index de la légende mystique choisie aléatoirement (0..3)
}

export const MAP_SIZE = 20;
export const LIGHTHOUSE_POS = { x: 10, y: 1 };

export const JOURNAL_FRAGMENTS: Record<number, JournalFragment> = {
  1: {
    id: 1,
    title: "Le Murmure du Vent Glacé",
    titleEn: "The Whisper of the Frost Wind",
    subtitle: "Premier jour du grand givre",
    subtitleEn: "First Day of the Great Frost",
    author: "Maelen, Veilleur du Puits",
    date: "14ème jour des Moissons Gelées",
    dateEn: "14th Day of Frozen Harvests",
    locationName: "Vieux Puits Effondré",
    locationNameEn: "Old Collapsed Well",
    text: "« Le vent du nord s'est levé sans crier gare. Une bourrasque si glaciale que l'eau du puits s'est solidifiée en quelques battements de cœur, brisant la poulie de chêne centenaire. Les anciens parlaient d'une malédiction séculaire, mais nul parmi nous n'y prêtait foi. Au crépuscule, les toits de chaume gémissaient sous le poids d'un givre noir. Nous avons barricadé les portes, allumé toutes les chandelles, mais le froid rampait sous les madriers. »",
    textEn: "\"The northern wind arose without warning. A gale so freezing that the well water turned to solid ice in a few heartbeats, shattering the centuries-old oak pulley. The elders whispered of an ancient curse, yet none of us believed it. By dusk, the thatched roofs groaned under the burden of black rime. We barred the heavy doors and lit every tallow candle, but the chill seeped inexorably under the floorboards.\"",
    lore: "Observation : Maelen relate les premières heures de la tempête avant que les villageois ne se replient vers le sanctuaire.",
    loreEn: "Field Note: Maelen records the first terrifying hours of the blizzard before the settlers retreated toward the sanctuary.",
  },
  2: {
    id: 2,
    title: "L'Exode des Neiges",
    titleEn: "The Great Snow Exodus",
    subtitle: "La rupture du conseil",
    subtitleEn: "The Breaking of the Council",
    author: "Dame Sylve, Aînée d'Aube-Céleste",
    date: "17ème jour des Moissons Gelées",
    dateEn: "17th Day of Frozen Harvests",
    locationName: "Sanctuaire de l'Orée",
    locationNameEn: "Edge Sanctuary",
    text: "« Les braises de nos foyers se sont éteintes les unes après les autres. Le charbon manquait, et les bûches refusaient de prendre dans cet air gorgé de givre. Le conseil s'est réuni une ultime fois dans le sanctuaire. Les mères serraient leurs nourrissons contre leurs manteaux de laine feutrée. C'est ici que nous avons pris la douloureuse décision : abandonner le berceau de nos ancêtres avant que le blizzard ne nous ensevelisse vivants. Nous avons laissé nos outils, nos récoltes, nos souvenirs... guidés par l'espoir d'atteindre les contreforts du sud. »",
    textEn: "\"The embers of our hearths died out one by one. Coal grew scarce, and damp logs refused to catch in air choked with frost. The council gathered one final time within the sanctuary. Mothers clutched their babes tight against heavy felt coats. Here we made the agonizing choice: abandon the cradle of our forebears before the blizzard buried us alive. We left our tools, our harvested grain, our memories... clinging to the hope of reaching the southern foothills.\"",
    lore: "Observation : L'aînée du village a consigné le départ des familles vers les hauteurs méridionales.",
    loreEn: "Field Note: The village elder chronicled the exodus of families retreating toward the southern heights.",
  },
  3: {
    id: 3,
    title: "La Promesse de l'Aube",
    titleEn: "The Promise of Dawn",
    subtitle: "Dernières herbes du réconfort",
    subtitleEn: "Last Herbs of Comfort",
    author: "Elina, Herboriste de la Clairière",
    date: "21ème jour des Moissons Gelées",
    dateEn: "21st Day of Frozen Harvests",
    locationName: "Refuge de l'Herboriste",
    locationNameEn: "Herbalist's Shelter",
    text: "« Si une âme vivante lit un jour ces lignes maculées d'écorce : sachez que nous ne sommes pas morts. Les survivants campent de l'autre côté des crêtes méridionales, à l'abri des falaises. Mais nos regards ne quittent jamais l'horizon du nord. Chaque soir, nous guettons la silhouette sombre du grand Phare d'Aube-Céleste. Ravivez son faisceau protecteur ! Dès que nous verrons sa lumière d'or déchirer les nues, nous saurons que le maléfice s'est effondré et que notre terre bien-aimée peut de nouveau nous accueillir. »",
    textEn: "\"If any living soul ever reads these bark-stained lines: know that we have not perished. The survivors hold camp beyond the southern ridge, sheltered behind sheer cliff walls. Yet our eyes never abandon the northern horizon. Every twilight, we scan the dark silhouette of the great Beacon of Dawn-Celeste. Rekindle its protective beam! The moment we see its golden beam cleave the black clouds, we will know the curse is broken and our beloved valley can welcome us home.\"",
    lore: "Observation : Les exilés guettent depuis les sommets le signal lumineux du grand Phare.",
    loreEn: "Field Note: The exiles watch the northern horizon from the mountain peaks for the Beacon's signal.",
  },
  4: {
    id: 4,
    title: "L'Étincelle Gardienne",
    titleEn: "The Guardian Spark",
    subtitle: "Le testament du Bâtisseur",
    subtitleEn: "Testament of the Master Builder",
    author: "Garin, Maître des Mécanismes",
    date: "Nuit de la Grande Séparation",
    dateEn: "Night of the Great Parting",
    locationName: "Cairn Ancestral",
    locationNameEn: "Ancestral Cairn",
    text: "« Le Phare d'Aube-Céleste n'est pas une simple tour de pierre : il abrite le Cœur de Pyrite des premiers fondateurs. Même la pire tempête polaire ne saurait étouffer sa flamme originelle si le voyageur y dépose les quatre mémoires de l'exode. J'ai scellé le réflecteur d'obsidienne. Quiconque réunit nos quatre témoignages détient la clé du rituel. Montez au sommet du Phare (x:10, y:1), attisez le brasier et redonnez l'aube au monde ! »",
    textEn: "\"The Beacon of Dawn-Celeste is no mere masonry tower: within rests the Pyrite Hearth of the founders. Not even the fiercest polar tempest can smother its primal fire, if only a traveler presents the four memories of our exodus. I sealed the obsidian prism lens. Whoever reassembles our four testimonies holds the ritual key. Ascend to the summit (x:10, y:1), kindle the brazier, and restore dawn to this world!\"",
    lore: "Clé du Phare : Avec les 4 fragments complets, la lentille d'obsidienne au sommet (x:10, y:1) peut être embrasée.",
    loreEn: "Beacon Key: With all 4 fragments united, the obsidian lens atop the Beacon (x:10, y:1) can be ignited.",
  },
};

export function generateInitialMap(): Record<string, TileData> {
  const tiles: Record<string, TileData> = {};

  const seed = Math.random() * 10000;

  function pseudoRandom(x: number, y: number) {
    const val = Math.sin(x * 12.9898 + y * 78.233 + seed * 137.5) * 43758.5453;
    return val - Math.floor(val);
  }

  // 1. Rivière procédurale dynamique
  const riverBaseY = 7 + Math.floor(pseudoRandom(seed, 1) * 5); // Entre y=7 et y=11
  const riverFreq = 0.25 + pseudoRandom(seed, 2) * 0.35; // Fréquence des méandres
  const riverAmp = 1.2 + pseudoRandom(seed, 3) * 2.2; // Amplitude de la vague
  const riverPhase = pseudoRandom(seed, 4) * Math.PI * 2;

  const isRiver = (x: number, y: number) => {
    const riverCenter = riverBaseY + Math.sin(x * riverFreq + riverPhase) * riverAmp;
    return Math.abs(y - riverCenter) < 0.72;
  };

  // 2. Sélection aléatoire des 4 fragments de journal :
  // Les notes peuvent apparaître n'importe où sur la carte (y compris dans le même secteur),
  // mais une distance minimale stricte de 6 cases (Manhattan) est imposée entre chaque note pour ne jamais les avoir l'une à côté de l'autre !
  const journalPositions: Record<number, { x: number; y: number }> = {};
  const chosenPosKeys = new Set<string>();

  for (let id = 1; id <= 4; id++) {
    let placed = false;

    for (let attempts = 0; attempts < 400; attempts++) {
      const rx = Math.floor(Math.random() * 18) + 1; // 1..18
      const ry = Math.floor(Math.random() * 18) + 1; // 1..18
      const key = `${rx},${ry}`;

      if (rx === LIGHTHOUSE_POS.x && ry === LIGHTHOUSE_POS.y) continue;
      if (rx === 10 && ry === 18) continue;
      if (isRiver(rx, ry)) continue;
      if (chosenPosKeys.has(key)) continue;

      // Éviter d'être collé au camp de départ
      const distFromStart = Math.abs(rx - 10) + Math.abs(ry - 18);
      if (distFromStart < 4) continue;

      // Distance minimale stricte de 6 cases entre TOUTES les notes (jamais côte à côte)
      let tooClose = false;
      for (const existingPos of Object.values(journalPositions)) {
        const dist = Math.abs(rx - existingPos.x) + Math.abs(ry - existingPos.y);
        if (dist < 6) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      journalPositions[id] = { x: rx, y: ry };
      chosenPosKeys.add(key);
      placed = true;
      break;
    }

    if (!placed) {
      const fallbacks = [
        { x: 15, y: 14 },
        { x: 5, y: 13 },
        { x: 15, y: 4 },
        { x: 5, y: 5 },
      ];
      const pos = fallbacks[id - 1];
      journalPositions[id] = pos;
      chosenPosKeys.add(`${pos.x},${pos.y}`);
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

      // B. Fragments de Journal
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

      // C. Rivière & Gué gelé naturel
      if (isRiver(x, y)) {
        // Gué gelé naturel : 1 à 2 passages de glace craquante générés sur la rivière
        // Déterminé de manière procédurale et stable pour ce monde
        const isFord = (x === 6 || x === 14) && pseudoRandom(x + 91, y + 17) < 0.65;
        tiles[key] = {
          x,
          y,
          biome: isFord ? "ice_ford" : "river",
          resourceRemaining: 0,
        };
        continue;
      }

      // D. Biomes variés avec Gradient Nord / Sud :
      // - Zone Sud (y: 15 à 19, départ) : 34% aride (ressources généreuses pour démarrer)
      // - Zone Centrale (y: 7 à 14) : 48% aride (ressources modérées)
      // - Zone Nord (y: 0 à 6, Toundra du Phare) : 64% aride (désert de glace impitoyable)
      const r = pseudoRandom(x, y);
      const fertilityRoll = pseudoRandom(x + 7, y + 13);
      const barrenThreshold = y >= 15 ? 0.34 : y >= 7 ? 0.48 : 0.64;
      const isBarren = fertilityRoll < barrenThreshold;

      if (r < 0.40) {
        tiles[key] = {
          x,
          y,
          biome: "forest",
          resourceRemaining: isBarren ? 0 : 2, // 2 récoltes par forêt
        };
      } else if (r < 0.68) {
        tiles[key] = {
          x,
          y,
          biome: "clearing",
          resourceRemaining: isBarren ? 0 : 2, // 2 récoltes de baies/fibres
        };
      } else if (r < 0.90) {
        tiles[key] = {
          x,
          y,
          biome: "rock",
          resourceRemaining: isBarren ? 0 : 2, // 2 récoltes de pierre/fer
        };
      } else {
        const hasCache = pseudoRandom(x + 23, y + 31) < 0.40; // 40% de caches au lieu de 50%
        tiles[key] = {
          x,
          y,
          biome: "ruins",
          resourceRemaining: isBarren ? 0 : 1,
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
    energy: 25,
    maxEnergy: 50,
    warmth: 50,
    dayTurn: 1,
    moveCount: 0,
    exploredTiles: Array.from(explored),
    collectedJournals: [],
    lighthouseLit: false,
    tiles,
    inventory: {
      wood: 2,
      stone: 1,
      iron: 0,
      berries: 3,
      fibers: 1,
      stoneAxe: false,
      ironPickaxe: false,
      woodenBridges: 1,
      lantern: false,
      hasTorch: false,
      snowshoes: false,
      winterCloak: false,
      emberTorch: false,
      torchFuel: undefined,
    },
    logs: [
      "Bienvenue dans « Les Braises de l'Aube ». La brume et le froid polaire enveloppent la vallée.",
      "Vous n'avez pas de torche : votre vision est limitée à 1 case. Trouvez vite du bois et des fibres pour en fabriquer une !",
      "Posez des feux de camp et confectionnez raquettes et équipement pour survivre jusqu'au Phare de l'Aube.",
    ],
    isBlizzard: false,
    blizzardTurnsLeft: 0,
  };
}
