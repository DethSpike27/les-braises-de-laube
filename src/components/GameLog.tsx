import React from "react";
import type { Language } from "../game/i18n";
import { translations } from "../game/i18n";
import type { TileData } from "../game/gameState";

interface GameLogProps {
  logs?: string[];
  lang?: Language;
  currentTile?: TileData;
  playerX?: number;
  playerY?: number;
  collectedJournals?: number[];
}

// Dictionnaire de traduction automatique pour les messages du journal d'expédition
const LOG_TRANSLATIONS_EN: Record<string, string> = {
  "Bienvenue dans « Les Braises de l'Aube ». La brume et le froid polaire enveloppent la vallée.":
    "Welcome to 'The Embers of Dawn'. The polar mist and bitter cold shroud the valley.",
  "Votre torche vous protège du froid et éclaire à 2 cases. Prenez garde aux bourrasques !":
    "Your torch shields you from the frost and reveals 2 tiles. Beware of sudden gusts of wind!",
  "Posez des feux de camp et cueillez des baies pour survivre jusqu'au Phare de l'Aube.":
    "Pitch campfires and forage sweet berries to survive until you reach the Beacon of Dawn.",
  "Une nouvelle expédition commence dans les brumes...":
    "A new expedition sets out into the frozen mist...",
  "Vous n'avez pas de torche : votre vision est limitée à 1 case. Trouvez vite du bois et des fibres pour en fabriquer une !":
    "You carry no torch: your vision is confined to 1 tile. Gather wood and fibers quickly to craft one!",
  "Posez des feux de camp et confectionnez raquettes et équipement pour survivre jusqu'au Phare de l'Aube.":
    "Pitch campfires and craft snowshoes and gear to survive until you reach the Beacon of Dawn.",
  "❄️ HYPOTHERMIE SÉVÈRE ! Vous grelottez, chaque pas coûte 3 Énergie ! Trouvez un feu vite !":
    "❄️ SEVERE HYPOTHERMIA! Shivering violently, each step drains 3 Energy! Find a fire immediately!",
  "🥶 Le froid glacial s'infiltre... Vos mouvements vous coûtent 2 Énergie.":
    "🥶 Biting frost seeps through... Your movements now cost 2 Energy.",
  "💨 Une violente bourrasque souffle et ÉTEINT votre torche ! Le froid pénètre et la brume se referme !":
    "💨 A howling gale blows out your torch! The cold cuts deep and the fog draws close!",
  "❄️🌪️ ALERTE BLIZZARD ! Une tempête glaciale féroce balaye la vallée ! Abritez-vous en forêt ou près d'un feu !":
    "❄️🌪️ BLIZZARD WARNING! A fierce polar tempest sweeps across the valley! Seek shelter in the pines or near a fire!",
  "🌤️ Le blizzard faiblit enfin... La tempête laisse place au calme givré de l'Aube.":
    "🌤️ The blizzard relents at last... The gale yields to the quiet frost of Dawn.",
  "⛺ Vous reprenez des forces au campement de départ (+5 Énergie, chaleur 100%) !":
    "⛺ You regain strength at the Base Camp (+5 Energy, 100% Warmth)!",
  "🔥 Vous rallumez votre torche auprès du feu de camp (+5 Énergie, chaleur 100%) !":
    "🔥 You relight your torch by the campfire (+5 Energy, 100% Warmth)!",
  "🔥📜 Vous rallumez votre torche au feu du Sanctuaire d'archives (Note déjà consignée). (+5 Énergie, chaleur 100%) !":
    "🔥📜 You relight your torch at the Sanctuary campfire (Note already transcribed). (+5 Energy, 100% Warmth)!",
  "🔥📜 Vous faites halte au feu de camp du Sanctuaire d'archives (Note déjà consignée). (+5 Énergie, chaleur 100%) !":
    "🔥📜 You halt at the Sanctuary campfire (Note already transcribed). (+5 Energy, 100% Warmth)!",
  "🔥📜 Vous vous reposez au feu du Sanctuaire d'archives (+15 Énergie, chaleur 100%). La note archivée est en sécurité dans votre sac.":
    "🔥📜 You rest by the Sanctuary fire (+15 Energy, 100% Warmth). The transcribed note remains safe in your pack.",
  "Cette zone a déjà été dépouillée de ses richesses naturelles.":
    "This area has already been stripped of its natural resources.",
  "Trop fatigué(e) pour récolter. Reposez-vous auprès d'un feu.":
    "Too exhausted to harvest. Rest by a warm fire.",
  "🌿 Vous cueillez des fruits et fibres d'herbes (+2 Baies, +2 Fibres).":
    "🌿 You harvest wild berries and tough plant fibers (+2 Berries, +2 Fibers).",
  "Rien de particulier à récolter ici.":
    "Nothing of particular interest to harvest here.",
  "🪵 Vous posez un pont de madriers au-dessus du courant impétueux. La voie est ouverte !":
    "🪵 You build a sturdy wooden bridge across the raging waters. The path is clear!",
  "L'eau glaciale est trop tumultueuse pour traverser ! Fabriquez un Pont en bois.":
    "The freezing water is too torrential to cross! Craft a Wooden Bridge.",
  "🌟 L'EMBRASEMENT DU PHARE ! Un faisceau d'or incandescent perce la nuit polaire !":
    "🌟 THE BEACON IS IGNITED! A radiant golden beam pierces the polar night!",
  "🕊️ Au loin, sur les crêtes et les vallons, mille feux frères s'illuminent en réponse.":
    "🕊️ Far across the ridges, a thousand beacon fires ignite in joyous salute.",
  "🔥 Vous dressez un feu de camp (+40 Énergie, chaleur 100%) et rallumez votre torche !":
    "🔥 You pitch a roaring campfire (+40 Energy, 100% Warmth) and relight your torch!",
  "🚩 Vous plantez une balise de signalisation ! Elle reste visible à travers le brouillard.":
    "🚩 You plant a signaling beacon! It remains visible through all fog.",
  "🪓 Vous forgez une Hache en pierre robuste. Le bois cède plus vite !":
    "🪓 You forge a sturdy Stone Axe. Timber yields are doubled!",
  "⛏️ Vous assemblez une Pioche en fer acérée. La roche et le fer n'ont plus de secret !":
    "⛏️ You assemble a sharp Iron Pickaxe. You can now unearth pure iron and double stone yields!",
  "🎿 Vous assemblez des Raquettes à neige. Vos pas dans la poudreuse vous coûtent bien moins d'efforts !":
    "🎿 You craft Snowshoes. Trudging through deep drifts takes much less effort!",
  "🧥 Vous revêtez le Manteau Polaire renforcé. La morsure du froid est atténuée de moitié !":
    "🧥 You don the reinforced Winter Cloak. Cold drain is cut in half!",
  "🔥 Vous embrasez la Torche de Braises alchimique. Le vent ne pourra plus jamais l'éteindre !":
    "🔥 You light the alchemical Ember Torch. Howling winds will never extinguish it!",
  "🪵 Vous charpentez un Pont en bois démontable, prêt pour la rivière.":
    "🪵 You frame a portable Wooden Bridge, ready for the river.",
  "🏮 Vous allumez la Lanterne Éternelle. Son éclat doré disperse les ombres !":
    "🏮 You kindle the Eternal Lantern. Its golden radiance banishes all shadows!",
  "🔦 Vous fabriquez une torche. Votre champ de vision s'élargit !":
    "🔦 You craft a torch. Your vision range expands!",
  "🔥 Vous vous reposez auprès des braises chaudes (+15 Énergie, chaleur 100%).":
    "🔥 You rest by the glowing embers (+15 Energy, 100% Warmth).",
  "🔥✨ LE PHARE DE L'AUBE EST EMBRASÉ ! Une colonne de flamme s'élance vers les nuages ! La brume s'évanouit et le givre cède la place au printemps !":
    "🔥✨ THE BEACON OF DAWN IS IGNITED! A column of fire leaps into the clouds! The mist vanishes and winter yields to spring!",
};

function translateLogMessage(log: string, lang: Language): string {
  if (lang !== "en") return log;

  // Remplacement direct exact si répertorié
  if (LOG_TRANSLATIONS_EN[log]) {
    return LOG_TRANSLATIONS_EN[log];
  }

  // Traductions des patterns dynamiques
  let translated = log;

  // Murmure de parchemin
  if (translated.includes("Le vent apporte un murmure de parchemin")) {
    translated = translated
      .replace("📜✨ Le vent apporte un murmure de parchemin vers", "📜✨ The wind carries a parchment whisper toward")
      .replace("l'Est", "the East")
      .replace("l'Ouest", "the West")
      .replace("le Nord", "the North")
      .replace("le Sud", "the South")
      .replace("tout près", "nearby")
      .replace("à ~", "around ")
      .replace("cases)...", "tiles away)...");
  }

  // Fragment de journal
  if (translated.includes("Fragment découvert :")) {
    translated = translated
      .replace("📜 Fragment découvert :", "📜 Fragment discovered:")
      .replace("à", "at")
      .replace("Le Murmure du Vent Glacé", "The Whisper of the Frost Wind")
      .replace("Vieux Puits Effondré", "Old Collapsed Well")
      .replace("L'Exode des Neiges", "The Great Snow Exodus")
      .replace("Sanctuaire de l'Orée", "Edge Sanctuary")
      .replace("La Promesse de l'Aube", "The Promise of Dawn")
      .replace("Refuge de l'Herboriste", "Herbalist's Shelter")
      .replace("L'Étincelle Gardienne", "The Guardian Spark")
      .replace("Cairn Ancestral", "Ancestral Cairn");
  }

  // Caches de survivants
  if (translated.includes("Cache de survivants trouvée")) {
    translated = translated.replace(
      "📦 Cache de survivants trouvée sous les pierres ! (+4 Baies de conserve, +3 Bois sec)",
      "📦 Survivor stash discovered beneath the rubble! (+4 Canned Berries, +3 Dry Wood)"
    );
  }
  if (translated.includes("Coffre scellé découvert")) {
    translated = translated.replace(
      "📦 Coffre scellé découvert dans les décombres ! (+2 Fer ouvré, +3 Fibres tressées)",
      "📦 Sealed chest unearthed in the ruins! (+2 Crafted Iron, +3 Woven Fibers)"
    );
  }
  if (translated.includes("Vestiges d'un abri")) {
    translated = translated.replace(
      "📦 Vestiges d'un abri : Vous récupérez un Pont en bois démonté prêt à l'emploi !",
      "📦 Shelter remains: You recover a disassembled Wooden Bridge ready to deploy!"
    );
  }

  // Bois
  if (translated.includes("Vous abattez du bois sec")) {
    translated = translated
      .replace("🌲 Vous abattez du bois sec", "🌲 You chop dry timber")
      .replace("Bois", "Wood");
  }

  // Roche / Fer
  if (translated.includes("Vous brisez la roche")) {
    translated = translated
      .replace("⛏️ Vous brisez la roche", "⛏️ You break apart the ore-rich rock")
      .replace("Pierre", "Stone")
      .replace("Fer", "Iron");
  }
  if (translated.includes("Vous ramassez de la pierre solide")) {
    translated = translated
      .replace("🪨 Vous ramassez de la pierre solide", "🪨 You gather solid stone")
      .replace("Pierre", "Stone");
  }

  // Ruines
  if (translated.includes("Vous fouillez les décombres anciens")) {
    translated = translated
      .replace("🏛️ Vous fouillez les décombres anciens", "🏛️ You search ancient ruins")
      .replace("Fer", "Iron")
      .replace("Pierre", "Stone");
  }

  // Phare
  if (translated.includes("Vous êtes au pied du grand Phare avec les 4 fragments")) {
    translated = "✨ You stand at the foot of the Beacon with all 4 fragments! You can ignite the flame of Dawn!";
  }
  if (translated.includes("Le Phare est gelé et silencieux. Il vous manque encore")) {
    translated = translated
      .replace("Le Phare est gelé et silencieux. Il vous manque encore", "The Beacon is frozen and silent. You still need")
      .replace("fragment(s) de journal pour comprendre le rituel.", "more journal fragment(s) to understand the ritual.");
  }

  // Artisanat
  if (translated.includes("Feu de camp allumé")) {
    translated = translated.replace(
      "🔥 Feu de camp allumé ! Vous vous réchauffez au coin des braises (+40 Énergie, Chaleur 100%, Torche rallumée).",
      "🔥 Campfire lit! The roaring blaze warms your weary body (+40 Energy, 100% Warmth, Torch relit)."
    );
  }
  if (translated.includes("Vous savourez les baies sauvages")) {
    translated = translated.replace(
      "🫐 Vous savourez les baies sauvages revigorantes (+25 Énergie, +15% Chaleur).",
      "🫐 You savor sweet wild berries (+25 Energy, +15% Warmth)."
    );
  }
  if (translated.includes("Vous allumez une nouvelle torche")) {
    translated = translated.replace(
      "🔦 Vous allumez une nouvelle torche végétale (+2 cases de vision, réconfort thermique).",
      "🔦 You craft and light a new torch (+2 vision range, shields against cold)."
    );
  }
  if (translated.includes("Hache en pierre confectionnée")) {
    translated = translated.replace(
      "🪓 Hache en pierre confectionnée ! La récolte de bois est désormais doublée.",
      "🪓 Stone Axe crafted! Wood harvesting is now doubled."
    );
  }
  if (translated.includes("Pioche en fer forgée")) {
    translated = translated.replace(
      "⛏️ Pioche en fer forgée ! Vous pouvez maintenant extraire du fer pur et doublez la pierre.",
      "⛏️ Iron Pickaxe forged! You can now extract pure iron ore and double stone yields."
    );
  }
  if (translated.includes("Lanterne Éternelle assemblée")) {
    translated = translated.replace(
      "🏮 Lanterne Éternelle assemblée ! Vision permanente à 2 cases, résistante aux vents violents.",
      "🏮 Eternal Lantern assembled! Permanent 2-tile sight range, impervious to violent gales."
    );
  }
  if (translated.includes("Pont en bois préparé")) {
    translated = translated.replace(
      "🪵 Pont en bois préparé ! Vous pouvez désormais traverser les rivières.",
      "🪵 Wooden Bridge prepared! You can now span and cross raging rivers."
    );
  }
  if (translated.includes("Balise de repère dressée")) {
    translated = translated.replace(
      "🚩 Balise de repère dressée ! Cette case restera visible à travers le brouillard.",
      "🚩 Signaling Beacon placed! This waypoint will remain visible through all fog."
    );
  }

  return translated;
}

export const GameLog: React.FC<GameLogProps> = ({
  logs = [],
  lang = "fr",
  currentTile,
  playerX,
  playerY,
  collectedJournals = [],
}) => {
  const t = translations[lang];
  const safeLogs = Array.isArray(logs) ? logs : [];
  const isEn = lang === "en";

  // Description immersive de la case courante
  let tileDesc = "";
  if (currentTile) {
    const remaining = currentTile.resourceRemaining ?? 0;
    const isCollectedJournal = Boolean(currentTile.journalId && collectedJournals.includes(currentTile.journalId));

    if (currentTile.biome === "journal") {
      if (currentTile.hasCampfire) {
        tileDesc = isCollectedJournal
          ? (isEn ? "🔥📜 Campfire at Sanctuary · Note already recorded in your journal" : "🔥📜 Feu de camp & Sanctuaire · Note déjà consignée dans votre journal")
          : (isEn ? "🔥📜 Campfire at Sanctuary · Heat melts ice, revealing the parchment!" : "🔥📜 Feu de camp & Sanctuaire · La chaleur fait fondre la glace sur le parchemin !");
      } else {
        tileDesc = isCollectedJournal
          ? (isEn ? "📜 Ancient Chronicle Sanctuary · Archive transcribed in your notes" : "📜 Sanctuaire d'archives · Texte déchiffré et consigné")
          : (isEn ? "📜 Ancient Chronicle Sanctuary · Parchment under snow" : "📜 Sanctuaire d'archives · Parchemin sous le givre");
      }
    } else if (currentTile.hasCampfire) {
      tileDesc = isEn ? "🔥 Campfire Refuge · Heat radiates warmly" : "🔥 Refuge au feu de camp · La chaleur vous revigore";
    } else if (currentTile.biome === "lighthouse") {
      tileDesc = isEn ? "✨ Beacon of Dawn · Ancient stone titan" : "✨ Le Phare de l'Aube · Titan de pierre séculaire";
    } else if (currentTile.biome === "ice_ford") {
      tileDesc = isEn ? "🧊 Treacherous Frozen Ford · Thin cracking ice" : "🧊 Gué Gelé périlleux · Glace craquante fragile";
    } else if (currentTile.biome === "forest") {
      tileDesc = remaining > 0
        ? (isEn ? `🌲 Pine Forest · Rich timber available (${remaining})` : `🌲 Forêt de pins · Bois exploitable (${remaining})`)
        : (isEn ? "🌲 Stripped Forest · Barren frozen trees" : "🌲 Forêt dépouillée · Arbres nus et gelés");
    } else if (currentTile.biome === "rock") {
      tileDesc = remaining > 0
        ? (isEn ? `⛏️ Rocky Crag · Ore-rich stone & iron (${remaining})` : `⛏️ Éperon rocheux · Pierre et filons de fer (${remaining})`)
        : (isEn ? "🪨 Shattered Stone · Barren frozen bedrock" : "🪨 Roche stérile · Sol de pierre usé par le gel");
    } else if (currentTile.biome === "clearing") {
      tileDesc = remaining > 0
        ? (isEn ? `🫐 Clearing · Wildberries & tough fibers (${remaining})` : `🫐 Clairière · Baies sauvages et fibres (${remaining})`)
        : (isEn ? "🌾 Wintry Meadow · Withered frostbitten stalks" : "🌾 Friche d'hiver · Herbes sèches brûlées par le froid");
    } else if (currentTile.biome === "ruins") {
      tileDesc = remaining > 0
        ? (isEn ? `🏛️ Ancestral Ruins · Salvageable rubble (${remaining})` : `🏛️ Ruines ancestrales · Décombres fouillables (${remaining})`)
        : (isEn ? "🏛️ Desolate Ruins · Only wind whispers here" : "🏛️ Ruines désolées · Seul le vent y souffle");
    } else if (currentTile.biome === "bridge") {
      tileDesc = isEn ? "🪵 Wooden Bridge · River crossing" : "🪵 Pont en bois · Passage au-dessus des flots";
    } else if (currentTile.biome === "river") {
      tileDesc = isEn ? "🌊 Raging River · Icy torrential waters" : "🌊 Rivière tumultueuse · Courant d'eau glaciale";
    }
  }

  return (
    <div
      style={{
        backgroundColor: "rgba(10, 14, 23, 0.95)",
        border: "1px solid rgba(217, 119, 6, 0.45)",
        borderRadius: "0.75rem",
        padding: "0.75rem 1rem",
        boxShadow: "0 4px 15px rgba(0, 0, 0, 0.5)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "0.45rem",
          paddingBottom: "0.35rem",
          borderBottom: "1px solid rgba(51, 65, 85, 0.6)",
        }}
      >
        <span style={{ fontSize: "0.8rem", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.05em", color: "#fbbf24", display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <span>📜</span>
          <span>{t.logTitle}</span>
        </span>
        <span style={{ fontSize: "0.7rem", color: "#94a3b8", fontFamily: "monospace" }}>{t.logSubtitle}</span>
      </div>

      {/* Description de la case actuelle où se tient le joueur */}
      {tileDesc && (
        <div
          style={{
            padding: "0.3rem 0.6rem",
            marginBottom: "0.45rem",
            borderRadius: "0.375rem",
            background: "rgba(30, 41, 59, 0.65)",
            border: "1px solid rgba(71, 85, 105, 0.5)",
            fontSize: "0.76rem",
            color: "#e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            lineHeight: "1.3",
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
            <span style={{ color: "#38bdf8", fontWeight: "bold" }}>📍 {isEn ? "Position" : "Lieu"} :</span>
            <span>{tileDesc}</span>
          </span>
          {playerX !== undefined && playerY !== undefined && (
            <span style={{ color: "#94a3b8", fontFamily: "monospace", fontSize: "0.72rem" }}>
              ({playerX}, {playerY})
            </span>
          )}
        </div>
      )}

      <div
        style={{
          maxHeight: "100px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "0.35rem",
          fontSize: "0.82rem",
          paddingRight: "0.35rem",
        }}
      >
        {safeLogs.length === 0 ? (
          <div style={{ color: "#64748b", fontStyle: "italic", padding: "0.35rem" }}>
            {lang === "en" ? "No logs recorded yet." : "Aucune note consignée pour l'instant."}
          </div>
        ) : (
          safeLogs.map((rawLog, idx) => {
            const displayLog = translateLogMessage(rawLog, lang);
            return (
              <div
                key={idx}
                style={{
                  padding: "0.35rem 0.65rem",
                  borderRadius: "0.375rem",
                  color: idx === 0 ? "#fef08a" : "#cbd5e1",
                  backgroundColor: idx === 0 ? "rgba(120, 53, 15, 0.45)" : "rgba(15, 23, 42, 0.4)",
                  lineHeight: "1.45",
                  borderLeft: idx === 0 ? "3.5px solid #f59e0b" : "3.5px solid rgba(51, 65, 85, 0.4)",
                  wordBreak: "break-word",
                }}
              >
                {displayLog}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
