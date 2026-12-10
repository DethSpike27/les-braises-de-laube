import { env } from "cloudflare:workers";
import type { GameState } from "./gameState";
import { createInitialGameState } from "./gameState";

export interface LeaderboardEntry {
  id: number;
  player_name: string;
  moves: number;
  created_at: number;
}

let dbInitialized = false;

export async function initDb(): Promise<void> {
  if (dbInitialized) return;

  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS game_saves (
      user_id TEXT PRIMARY KEY,
      state_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `).run();

  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS leaderboard (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      player_name TEXT NOT NULL,
      moves INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    )
  `).run();

  // Index unique par user_id pour garantir 1 seul meilleur score par joueur
  try {
    await env.DB.prepare(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_leaderboard_user ON leaderboard(user_id)
    `).run();
  } catch (e) {
    // Si l'index échoue à cause d'anciens doublons, nettoyer les doublons puis recréer
    try {
      await env.DB.prepare(`
        DELETE FROM leaderboard
        WHERE id NOT IN (
          SELECT MIN(id) FROM leaderboard GROUP BY user_id
        )
      `).run();
      await env.DB.prepare(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_leaderboard_user ON leaderboard(user_id)
      `).run();
    } catch {
      // Ignorer si déjà existant
    }
  }

  dbInitialized = true;
}

export async function getGameSave(userId: string): Promise<GameState> {
  await initDb();
  const row = await env.DB.prepare(
    "SELECT state_json FROM game_saves WHERE user_id = ?"
  ).bind(userId).first<{ state_json: string }>();

  if (row && row.state_json) {
    try {
      const state = JSON.parse(row.state_json) as GameState;
      if (state.moveCount === undefined) {
        state.moveCount = state.dayTurn ? state.dayTurn - 1 : 0;
      }
      return state;
    } catch {
      // JSON corrompu
    }
  }

  // Si pas de sauvegarde, en créer une nouvelle
  const initial = createInitialGameState();
  await saveGameSave(userId, initial);
  return initial;
}

export async function saveGameSave(userId: string, state: GameState): Promise<void> {
  await initDb();
  await env.DB.prepare(`
    INSERT INTO game_saves (user_id, state_json, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      state_json = excluded.state_json,
      updated_at = excluded.updated_at
  `).bind(userId, JSON.stringify(state), Date.now()).run();
}

export async function addOrUpdateLeaderboardScore(userId: string, playerName: string, moves: number): Promise<void> {
  await initDb();
  const cleanName = (playerName || "Voyageur").trim().slice(0, 30);

  // Insérer ou mettre à jour si le nouveau score est meilleur (moins de déplacements)
  await env.DB.prepare(`
    INSERT INTO leaderboard (user_id, player_name, moves, created_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      moves = CASE WHEN excluded.moves < leaderboard.moves THEN excluded.moves ELSE leaderboard.moves END,
      player_name = excluded.player_name,
      created_at = CASE WHEN excluded.moves < leaderboard.moves THEN excluded.created_at ELSE leaderboard.created_at END
  `).bind(userId, cleanName, moves, Date.now()).run();

  // Plafonnement du tableau de score pour éviter toute croissance incontrôlée (max 100 entrées)
  await env.DB.prepare(`
    DELETE FROM leaderboard
    WHERE id NOT IN (
      SELECT id FROM leaderboard ORDER BY moves ASC, created_at ASC LIMIT 100
    )
  `).run();
}

export async function getTopScores(limit: number = 25): Promise<LeaderboardEntry[]> {
  await initDb();
  // Sécurité PII : On ne sélectionne PAS la colonne user_id (qui peut être un identifiant de travail)
  const { results } = await env.DB.prepare(`
    SELECT id, player_name, moves, created_at
    FROM leaderboard
    ORDER BY moves ASC, created_at ASC
    LIMIT ?
  `).bind(limit).all<LeaderboardEntry>();
  return results || [];
}

export function getUserIdFromRequest(request: Request): string {
  // Préférer l'identifiant sub stable attesté par Gizmos, puis l'utilisateur ou le nom
  // Suppression du fallback cf-connecting-ip non fiable
  const user = request.headers.get("x-gizmos-sub") ||
               request.headers.get("x-gizmos-user") ||
               request.headers.get("x-gizmos-name") ||
               "voyageur_anonyme";
  return user;
}

// Extrait le prénom à partir des en-têtes Gizmos (ex: "jean-pierre.dupont@telus.com" => "Jean-Pierre")
export function extractFirstName(rawUser: string, request?: Request): string {
  if (request) {
    const explicitName = request.headers.get("x-gizmos-name");
    if (explicitName && explicitName.trim() && explicitName.toLowerCase() !== "visitor") {
      return explicitName.trim();
    }
    const gizmosUser = request.headers.get("x-gizmos-user");
    if (gizmosUser && gizmosUser.includes("@")) {
      rawUser = gizmosUser;
    }
  }

  if (!rawUser) return "Voyageur";

  // Retirer le domaine de courriel si présent
  const localPart = rawUser.split("@")[0];

  // Séparer par point ou tiret bas
  const parts = localPart.split(/[._]/);
  const first = parts[0];

  if (!first || first.length < 2) return "Voyageur";

  // Mettre la première lettre en majuscule
  return first.charAt(0).toUpperCase() + first.slice(1);
}
