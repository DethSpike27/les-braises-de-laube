import { env } from "cloudflare:workers";
import type { GameState } from "./gameState";
import { createInitialGameState } from "./gameState";

export interface LeaderboardEntry {
  id: number;
  user_id?: string;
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
    } catch (e) {
      console.error("Error parsing game save JSON:", e);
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

export async function addLeaderboardScore(userId: string, playerName: string, moves: number): Promise<void> {
  await initDb();
  // Nettoyer le nom pour sécurité
  const cleanName = (playerName || "Voyageur").trim().slice(0, 30);
  await env.DB.prepare(`
    INSERT INTO leaderboard (user_id, player_name, moves, created_at)
    VALUES (?, ?, ?, ?)
  `).bind(userId, cleanName, moves, Date.now()).run();
}

export async function getTopScores(limit: number = 20): Promise<LeaderboardEntry[]> {
  await initDb();
  // Sécurité PII : On ne sélectionne PAS la colonne user_id (qui peut être un courriel)
  const { results } = await env.DB.prepare(`
    SELECT id, player_name, moves, created_at
    FROM leaderboard
    ORDER BY moves ASC, created_at ASC
    LIMIT ?
  `).bind(limit).all<LeaderboardEntry>();
  return results || [];
}

export function getUserIdFromRequest(request: Request): string {
  // Préférer l'identifiant sub stable platforme, puis le courriel ou le nom
  const user = request.headers.get("x-gizmos-sub") ||
               request.headers.get("x-gizmos-user") ||
               request.headers.get("x-gizmos-name") ||
               request.headers.get("cf-connecting-ip") ||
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

  // Si c'est une adresse IP (ex: "66.203.207.70" ou "127.0.0.1"), ne PAS utiliser le premier octet !
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(rawUser)) {
    return "Voyageur";
  }

  // Retirer le domaine de courriel si présent
  const localPart = rawUser.split("@")[0];

  // Séparer par point ou tiret bas
  const parts = localPart.split(/[._]/);
  const first = parts[0];

  if (!first || first.length < 2) return "Voyageur";

  // Mettre la première lettre en majuscule
  return first.charAt(0).toUpperCase() + first.slice(1);
}
