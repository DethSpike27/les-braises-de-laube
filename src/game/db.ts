import { env } from "cloudflare:workers";
import type { GameState } from "./gameState";
import { createInitialGameState } from "./gameState";

export interface LeaderboardEntry {
  id: number;
  user_id: string;
  player_name: string;
  moves: number;
  created_at: number;
}

export async function initDb(): Promise<void> {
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
  await env.DB.prepare(`
    INSERT INTO leaderboard (user_id, player_name, moves, created_at)
    VALUES (?, ?, ?, ?)
  `).bind(userId, playerName, moves, Date.now()).run();
}

export async function getTopScores(limit: number = 10): Promise<LeaderboardEntry[]> {
  await initDb();
  const { results } = await env.DB.prepare(`
    SELECT id, user_id, player_name, moves, created_at
    FROM leaderboard
    ORDER BY moves ASC, created_at ASC
    LIMIT ?
  `).bind(limit).all<LeaderboardEntry>();
  return results || [];
}

export function getUserIdFromRequest(request: Request): string {
  const user = request.headers.get("x-gizmos-user") ||
               request.headers.get("x-gizmos-sub") ||
               request.headers.get("cf-connecting-ip") ||
               "voyageur_anonyme";
  return user;
}

// Extrait le prénom à partir de l'en-tête de courriel Gizmos (ex: "jean-pierre.dupont@telus.com" => "Jean-Pierre")
export function extractFirstName(rawUser: string): string {
  if (!rawUser) return "Voyageur";

  // Retirer le domaine de courriel si présent
  const localPart = rawUser.split("@")[0];

  // Si format "prenom.nom", "prenom_nom" ou "prenom-nom"
  const parts = localPart.split(/[._]/);
  const first = parts[0] || localPart;

  // Capitaliser la première lettre
  return first.charAt(0).toUpperCase() + first.slice(1);
}
