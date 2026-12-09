import { env } from "cloudflare:workers";
import type { GameState } from "./gameState";
import { createInitialGameState } from "./gameState";

export async function initDb(): Promise<void> {
  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS game_saves (
      user_id TEXT PRIMARY KEY,
      state_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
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
      return JSON.parse(row.state_json) as GameState;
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

export function getUserIdFromRequest(request: Request): string {
  // Gizmos injecte x-gizmos-user ou x-gizmos-sub pour les utilisateurs connectés
  const user = request.headers.get("x-gizmos-user") ||
               request.headers.get("x-gizmos-sub") ||
               request.headers.get("cf-connecting-ip") ||
               "voyageur_anonyme";
  return user;
}
