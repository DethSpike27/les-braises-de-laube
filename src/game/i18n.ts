export type Language = "fr" | "en";

export interface FaintMyth {
  icon: string;
  title: string;
  subtitle: string;
  desc: string;
  logText: string;
}

export const FAINT_MYTHS: { fr: FaintMyth[]; en: FaintMyth[] } = {
  fr: [
    {
      icon: "🦌✨",
      title: "L'Apparition du Grand Cerf de Givre",
      subtitle: "Le Guide Silencieux des Forêts",
      desc: "Dans la brume opaline, une silhouette aux bois lumineux se penche sur vous. Le souffle tiède du Grand Cerf de givre, messager des anciens dieux des bois, vous enveloppe et vous arrache au sommeil éternel, guidant votre corps transi jusqu'aux braises protectrices du Campement.",
      logText: "🦌✨ LE SOUFFLE DU GRAND CERF ! La bête mystique aux bois lumineux vous dépose au campement",
    },
    {
      icon: "🕯️📜",
      title: "L'Écho de l'Ancien Veilleur",
      subtitle: "Le Pacte des Parchemins Perdus",
      desc: "Une main spectrale, tiède comme de la cendre encore rougeoyante, se pose sur votre épaule. L'esprit de Maelen, l'ancien veilleur dont vous cherchez les fragments, murmure : « Ton heure n'est pas encore venue, porteur de flamme... » Un tourbillon d'étincelles dorées soulève votre corps et vous redépose auprès du feu.",
      logText: "🕯️✨ L'ESPRIT DE L'ANCIEN VEILLEUR ! L'ombre protectrice de Maelen vous ramène au feu de camp",
    },
    {
      icon: "🔥🌋",
      title: "L'Appel de la Flamme Primordiale",
      subtitle: "L'Ultime Braise Intérieure",
      desc: "Alors que le froid fige vos pensées, l'Ultime Braise scellée au fond de votre poitrine pulse d'un éclat aveuglant. Refusant de s'éteindre dans la glace, sa chaleur tellurique consume la gangue de givre et projette votre être en arrière, vous ramenant comme un aimant vers le foyer du campement de départ.",
      logText: "🔥✨ L'ULTIME BRAISE DU CŒUR ! L'énergie vitale primordiale vous propulse hors du givre jusqu'au camp",
    },
    {
      icon: "🦊❄️",
      title: "Le Renard aux Neuf Étincelles",
      subtitle: "Le Félis des Neiges Boréales",
      desc: "Une lueur rousse bondit à travers la tourmente. C'est le Renard aux Neuf Étincelles, créature légendaire dont la queue brosse le sol en laissant une traînée de flammèches chaleureuses. Fasciné par cette lueur vitale, votre corps rampe instinctivement à sa suite dans la neige jusqu'au refuge.",
      logText: "🦊✨ LE RENARD AUX NEUF ÉTINCELLES ! La créature boréale vous trace un sillage de braises jusqu'au refuge",
    },
  ],
  en: [
    {
      icon: "🦌✨",
      title: "Apparition of the Great Frost Stag",
      subtitle: "The Silent Forest Guide",
      desc: "Through the opaline mist, a colossal silhouette with luminous antlers bends over you. The warm breath of the Great Frost Stag, messenger of the ancient wood gods, dispels eternal slumber, guiding your shivering body back to the protective embers of the Base Camp.",
      logText: "🦌✨ BREATH OF THE FROST STAG! The mystical antlered guardian carries you to camp",
    },
    {
      icon: "🕯️📜",
      title: "Echo of the Ancient Watcher",
      subtitle: "The Covenant of the Lost Parchments",
      desc: "A spectral hand, warm as glowing ash, rests on your shoulder. The spirit of Maelen, the ancient watcher whose fragments you seek, whispers: 'Your time is not yet come, flamebearer...' A swirl of golden sparks lifts you and lays you down beside the hearth.",
      logText: "🕯️✨ ECHO OF THE ANCIENT WATCHER! Maelen's guardian spirit whisks you back to the hearth",
    },
    {
      icon: "🔥🌋",
      title: "The Primordial Ember Surge",
      subtitle: "The Deep Core Awakening",
      desc: "As deep frost numbs your very soul, the Primordial Ember sealed within your chest pulses with blinding radiance. Refusing to die in the ice, its telluric warmth melts the encroaching frost and pulls you backward like a beacon, directly into the comforting hearth of the Base Camp.",
      logText: "🔥✨ THE PRIMORDIAL EMBER! Inner magical heat thrusts you out of the snowdrifts to safety",
    },
    {
      icon: "🦊❄️",
      title: "The Nine-Spark Snow Fox",
      subtitle: "Boreal Legend of the Embers",
      desc: "A glowing russet figure darts through the howling gale. It is the mythical Nine-Spark Fox, whose bushy tail sweeps the drifts, leaving a trail of crackling embers. Entranced by this guiding glow, your body instinctively crawls in its wake all the way back to the shelter.",
      logText: "🦊✨ THE NINE-SPARK FOX! The boreal creature blazes a glowing trail straight to camp",
    },
  ],
};

export interface Translations {
  gameTitle: string;
  gameSubtitle: string;
  langSelect: string;
  muteSound: string;
  unmuteSound: string;
  helpBtn: string;
  podiumBtn: string;
  journalBtn: string;
  epilogueBtn: string;
  restartBtn: string;
  restartConfirm: string;
  
  // Status panel
  energy: string;
  warmth: string;
  position: string;
  moves: string;
  stepsCount: string;
  notesCounter: string;
  gatherBtn: string;
  scavengeBtn: string;
  gatherShortcut: string;
  gatherEmptyTooltip: string;
  scavengeReadyTooltip: string;
  gatherReadyTooltip: string;
  lightLighthouseBtn: string;
  resourcesTitle: string;
  wood: string;
  stone: string;
  iron: string;
  fibers: string;
  berries: string;
  torchEquipped: string;
  lanternEquipped: string;
  axeEquipped: string;
  pickaxeEquipped: string;
  snowshoesEquipped: string;
  cloakEquipped: string;
  emberTorchEquipped: string;
  bridgesAvailable: string;
  restBtn: string;
  restTooltip: string;

  // Crafting
  craftingTitle: string;
  craftingSubtitle: string;
  craftOwned: string;
  craftAction: string;
  
  // Game Log
  logTitle: string;
  logSubtitle: string;
  
  // Controls
  questFinished: string;
  
  // Modals
  introTitle: string;
  introSubtitle: string;
  introStartBtn: string;
  podiumTitle: string;
  podiumSubtitle: string;
  podiumCurrentExpedition: string;
  podiumRankHeader: string;
  podiumMovesHeader: string;
  podiumClose: string;
  noScoresYet: string;
  loadingScores: string;
  
  lighthouseModalTitle: string;
  lighthouseModalSubtitle: string;
  lighthouseModalDesc1: string;
  lighthouseModalDesc2: string;
  lighthouseModalWaitBtn: string;
  lighthouseModalLightBtn: string;
  lighthouseModalLighting: string;
  
  epilogueTitle: string;
  epilogueSubtitle: string;
  epilogueStory1: string;
  epilogueStory2: string;
  epiloguePerformance: string;
  epilogueObjective: string;
  epiloguePlaceholder: string;
  epilogueSaveBtn: string;
  epilogueSavingBtn: string;
  epilogueSavedSuccessBtn: string;
  epilogueSuccessNotice: string;
  epilogueCloseBtn: string;
  
  storyTitle: string;
  storySubtitle: string;
  storyAllFound: string;
  storyMissing: string;
  storySelectNote: string;
  storyCloseBtn: string;
}

export const translations: Record<Language, Translations> = {
  fr: {
    gameTitle: "Les Braises de l'Aube",
    gameSubtitle: "RPG d'exploration et de survie en vue de dessus · Sauvegarde Cloud SQL",
    langSelect: "Langue",
    muteSound: "Couper le son",
    unmuteSound: "Activer l'ambiance sonore",
    helpBtn: "Aide",
    podiumBtn: "Podium",
    journalBtn: "Journal",
    epilogueBtn: "Épilogue",
    restartBtn: "Recommencer",
    restartConfirm: "Êtes-vous sûr de vouloir recommencer l'aventure au début ? Toute la progression sera réinitialisée.",
    
    energy: "Énergie",
    warmth: "Chaleur",
    position: "Position",
    moves: "Déplacements",
    stepsCount: "pas",
    notesCounter: "Fragments",
    gatherBtn: "Récolter",
    scavengeBtn: "Fouiller la neige",
    gatherShortcut: "(E / Espace)",
    gatherEmptyTooltip: "Impossible de récolter ici (ou énergie insuffisante)",
    scavengeReadyTooltip: "AGONIE (0 Bois, Chaleur < 30%) : Gratter la neige durcie à mains nues (6 Énergie, -5% Chaleur)",
    gatherReadyTooltip: "Récolter les ressources de cette case (raccourci : E ou Espace)",
    lightLighthouseBtn: "🌟 Embraser le Phare !",
    resourcesTitle: "Ressources & Matériaux",
    wood: "Bois",
    stone: "Pierre",
    iron: "Fer",
    fibers: "Fibres",
    berries: "Baies",
    torchEquipped: "🔦 Torche (Vue +1, Chaleur)",
    lanternEquipped: "🏮 Lanterne Éternelle (Vue +2 coupe-vent)",
    axeEquipped: "🪓 Hache en pierre (Bois x2)",
    pickaxeEquipped: "⛏️ Pioche en fer (Fer & Pierre x2)",
    snowshoesEquipped: "🎿 Raquettes à neige (Énergie -50%)",
    cloakEquipped: "🧥 Manteau Polaire (Froid -50%)",
    emberTorchEquipped: "🔥 Torche de Braises (Coupe-vent + Vue)",
    bridgesAvailable: "🪵 Ponts disponibles",
    restBtn: "Se reposer au feu",
    restTooltip: "Restaure +15 Énergie et 100% de Chaleur auprès du feu",

    craftingTitle: "Atelier de Survie & Artisanat",
    craftingSubtitle: "Outils & Structures",
    craftOwned: "Possédé",
    craftAction: "Fabriquer",

    logTitle: "Journal de Bord de l'Expédition",
    logSubtitle: "Dernières observations",

    questFinished: "✨ L'embrasement du Phare a sauvé la contrée. Votre quête est achevée !",

    introTitle: "Bienvenue dans Les Braises de l'Aube",
    introSubtitle: "Guide de Survie & Objectifs",
    introStartBtn: "Commencer l'Expédition",
    podiumTitle: "Panthéon d'Aube-Céleste",
    podiumSubtitle: "Podium & Classement des Veilleurs (Ex-aequo regroupés)",
    podiumCurrentExpedition: "Votre expédition actuelle",
    podiumRankHeader: "RANG & JOUEURS EX-AEQUO",
    podiumMovesHeader: "DÉPLACEMENTS",
    podiumClose: "Fermer le Panthéon",
    noScoresYet: "Aucun score pour le moment. Terminez l'aventure en allumant le Phare pour entrer dans la légende !",
    loadingScores: "Chargement des registres...",

    lighthouseModalTitle: "Au Sommet du Phare d'Aube-Céleste",
    lighthouseModalSubtitle: "Le Rituel de la Flamme Ancienne",
    lighthouseModalDesc1: "Vous avez gravi les marches usées du Phare. Les 4 fragments de parchemin s'assemblent sous vos yeux, révélant la formule ancestrale qui réveillera le brasier éteint depuis des décennies.",
    lighthouseModalDesc2: "Le foyer n'attend plus que votre étincelle pour disperser définitivement l'Hiver Noir et sauver toute la contrée.",
    lighthouseModalWaitBtn: "Attendre un instant",
    lighthouseModalLightBtn: "Embraser le Phare de l'Aube !",
    lighthouseModalLighting: "Embrasement en cours...",

    epilogueTitle: "Le Réveil des Braises",
    epilogueSubtitle: "Épilogue & Hall des Veilleurs d'Aube-Céleste",
    epilogueStory1: "Sous vos doigts noircis par le charbon et la roche, la lentille d'obsidienne s'embrase soudain d'un éclat d'or pur. Une colonne de lumière colossale traverse les cieux d'encre, déchirant en lambeaux la brume séculaire qui emprisonnait la vallée.",
    epilogueStory2: "Au loin, sur les crêtes méridionales, les villageois ont vu votre signal. Mille feux de joie s'illuminent dans l'air glacé pour vous saluer. L'Hiver Noir s'achève !",
    epiloguePerformance: "Votre performance :",
    epilogueObjective: "(Objectif : le moins de pas possible !)",
    epiloguePlaceholder: "Votre prénom",
    epilogueSaveBtn: "Enregistrer mon score 🏆",
    epilogueSavingBtn: "Enregistrement...",
    epilogueSavedSuccessBtn: "✓ Score enregistré !",
    epilogueSuccessNotice: "Votre score est gravé dans le Panthéon ! Félicitations pour cet exploit.",
    epilogueCloseBtn: "Fermer l'Épilogue",

    storyTitle: "Chroniques de l'Aube Perdue",
    storySubtitle: "Fragments du Journal de l'Ancien Veilleur",
    storyAllFound: "Tous les fragments sont réunis ! Vous pouvez embraser le Phare !",
    storyMissing: "Fragments manquants pour réveiller le Phare",
    storySelectNote: "Sélectionnez un fragment pour lire son contenu.",
    storyCloseBtn: "Fermer le Journal",

    faintTitle: "Terrassé par le Froid & l'Épuisement",
    faintSubtitle: "L'Apparition du Grand Cerf de Givre",
    faintDesc1: "Vos jambes fléchissent dans la neige épaisse. Vos doigts gourds lâchent prise, et vos yeux se ferment tandis que la brume polaire se referme sur vous...",
    faintDesc2: "Dans la brume opaline, une silhouette aux bois lumineux se penche sur vous. Le souffle tiède du Grand Cerf de givre vous enveloppe et vous arrache au sommeil éternel, guidant votre corps transi jusqu'aux braises protectrices du Campement.",
    faintPenalty: "Pénalité de rapatriement :",
    faintPenaltyDesc: "pas ajoutés au compteur (distance exacte parcourue pour vous sauver).",
    faintRecoverPrompt: "Chaleur restaurée à 100% · Énergie restaurée à 30.",
    faintResumeBtn: "Reprendre au campement",
    faintRestartBtn: "Recommencer l'expédition",
  },
  en: {
    gameTitle: "The Embers of Dawn",
    gameSubtitle: "Top-down survival exploration RPG · Cloud SQL save state",
    langSelect: "Language",
    muteSound: "Mute sound",
    unmuteSound: "Unmute ambient sound",
    helpBtn: "Help",
    podiumBtn: "Leaderboard",
    journalBtn: "Journal",
    epilogueBtn: "Epilogue",
    restartBtn: "Restart",
    restartConfirm: "Are you sure you want to restart the expedition from the beginning? All progress will be reset.",

    energy: "Energy",
    warmth: "Warmth",
    position: "Position",
    moves: "Moves",
    stepsCount: "steps",
    notesCounter: "Fragments",
    gatherBtn: "Gather",
    scavengeBtn: "Scavenge Snow",
    gatherShortcut: "(E / Space)",
    gatherEmptyTooltip: "Cannot gather here (or insufficient energy)",
    scavengeReadyTooltip: "AGONY (0 Wood, Warmth < 30%) : Scrape frozen snow with bare hands (6 Energy, -5% Warmth)",
    gatherReadyTooltip: "Harvest resources on this tile (Shortcut: E or Space)",
    lightLighthouseBtn: "🌟 Light the Dawn Beacon!",
    resourcesTitle: "Resources & Materials",
    wood: "Wood",
    stone: "Stone",
    iron: "Iron",
    fibers: "Fibers",
    berries: "Berries",
    torchEquipped: "🔦 Torch (Sight +1, Warmth)",
    lanternEquipped: "🏮 Eternal Lantern (Sight +2, Windproof)",
    axeEquipped: "🪓 Stone Axe (Wood x2)",
    pickaxeEquipped: "⛏️ Iron Pickaxe (Iron & Stone x2)",
    snowshoesEquipped: "🎿 Snowshoes (Walk cost -50%)",
    cloakEquipped: "🧥 Winter Cloak (Cold drain -50%)",
    emberTorchEquipped: "🔥 Ember Torch (Windproof + Sight)",
    bridgesAvailable: "🪵 Bridges in bag",
    restBtn: "Rest by Fire",
    restTooltip: "Restores +15 Energy and 100% Warmth by the campfire",

    craftingTitle: "Survival Crafting Workshop",
    craftingSubtitle: "Tools & Deployables",
    craftOwned: "Crafted",
    craftAction: "Craft",

    logTitle: "Expedition Field Log",
    logSubtitle: "Recent events",

    questFinished: "✨ The Beacon flame shines bright! The land is saved. Your quest is complete!",

    introTitle: "Welcome to The Embers of Dawn",
    introSubtitle: "Survival Field Manual & Objectives",
    introStartBtn: "Embark on Expedition",
    podiumTitle: "Dawn-Celeste Hall of Fame",
    podiumSubtitle: "Podium & Rankings (Fewest Moves, Ties grouped)",
    podiumCurrentExpedition: "Your current expedition",
    podiumRankHeader: "RANK & TIED PLAYERS",
    podiumMovesHeader: "TOTAL MOVES",
    podiumClose: "Close Leaderboard",
    noScoresYet: "No scores recorded yet. Ignite the Lighthouse beacon to write your name in history!",
    loadingScores: "Retrieving chronicles...",

    lighthouseModalTitle: "At the Summit of Dawn-Celeste Beacon",
    lighthouseModalSubtitle: "The Ancient Flame Ritual",
    lighthouseModalDesc1: "You have ascended the weathered spiral steps of the Beacon. The 4 parchment fragments align perfectly, revealing the ancestral liturgy required to awaken the hearth that slept for decades.",
    lighthouseModalDesc2: "The brazier awaits only your spark to banish the Black Winter once and for all and save the frozen realm.",
    lighthouseModalWaitBtn: "Wait a moment",
    lighthouseModalLightBtn: "Ignite the Beacon of Dawn!",
    lighthouseModalLighting: "Igniting the hearth...",

    epilogueTitle: "The Awakening of the Embers",
    epilogueSubtitle: "Epilogue & Hall of the Dawn Watchers",
    epilogueStory1: "Under your soot-covered fingers, the obsidian lens bursts into a blinding pillar of golden light. A celestial column cleaves the pitch-black sky, tearing the centuries-old fog that imprisoned the valley to shreds.",
    epilogueStory2: "Across the southern mountain crests, the villagers spot your beacon. A thousand bonfires ignite through the freezing night in salute. The Black Winter is finally broken!",
    epiloguePerformance: "Your performance:",
    epilogueObjective: "(Objective: fewest moves possible!)",
    epiloguePlaceholder: "Your first name",
    epilogueSaveBtn: "Record my score 🏆",
    epilogueSavingBtn: "Recording...",
    epilogueSavedSuccessBtn: "✓ Score saved!",
    epilogueSuccessNotice: "Your feat is now carved into the Hall of Fame! Congratulations, Watcher.",
    epilogueCloseBtn: "Close Epilogue",

    storyTitle: "Chronicles of the Lost Dawn",
    storySubtitle: "Fragments of the Ancient Watcher's Journal",
    storyAllFound: "All fragments retrieved! You can now ignite the Beacon at the north!",
    storyMissing: "Fragments still required to awaken the Beacon",
    storySelectNote: "Select a fragment on the left to read its contents.",
    storyCloseBtn: "Close Journal",

    faintTitle: "Overcome by Cold & Exhaustion",
    faintSubtitle: "Apparition of the Great Frost Stag",
    faintDesc1: "Your limbs give way in the deep drift. Numb fingers lose their grip, and darkness takes you as the howling frost closes in...",
    faintDesc2: "Through the opaline mist, a colossal silhouette with luminous antlers bends over you. The warm breath of the Great Frost Stag dispels eternal slumber, guiding your shivering body back to the protective embers of the Base Camp.",
    faintPenalty: "Rescue penalty:",
    faintPenaltyDesc: "moves added to your tally (exact Manhattan distance back to camp).",
    faintRecoverPrompt: "Warmth restored to 100% · Energy restored to 30.",
    faintResumeBtn: "Wake up at camp",
    faintRestartBtn: "Restart expedition",
  },
};
