import { createFileRoute } from "@tanstack/react-router";
import { getTopScores, addOrUpdateLeaderboardScore, getUserIdFromRequest, extractFirstName, getGameSave } from "../game/db";

// Rate limiting mémoire par utilisateur : 1 soumission toutes les 5 secondes
const lastSubmissionByUser: Record<string, number> = {};

export const Route = createFileRoute("/api/leaderboard")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const scores = await getTopScores(25);
          return new Response(JSON.stringify({ success: true, scores }), {
            headers: {
              "Content-Type": "application/json",
              // Cache privé restreint à l'utilisateur, pas de cache public partagé
              "Cache-Control": "private, no-cache, no-store, must-revalidate",
            },
          });
        } catch {
          return new Response(JSON.stringify({ success: false, error: "Impossible de récupérer le classement." }), {
            headers: { "Content-Type": "application/json" },
            status: 500,
          });
        }
      },
      POST: async ({ request }) => {
        try {
          const userId = getUserIdFromRequest(request);
          const now = Date.now();

          // Rate-limiting : pas plus d'un enregistrement toutes les 5 secondes par joueur
          if (lastSubmissionByUser[userId] && now - lastSubmissionByUser[userId] < 5000) {
            return new Response(JSON.stringify({ success: false, error: "Veuillez patienter avant de renvoyer votre score." }), {
              headers: { "Content-Type": "application/json" },
              status: 429,
            });
          }

          const body = await request.json() as { moves: number; customName?: string };
          const { moves, customName } = body;

          if (typeof moves !== "number" || moves <= 0) {
            return new Response(JSON.stringify({ success: false, error: "Nombre de déplacements invalide." }), {
              headers: { "Content-Type": "application/json" },
              status: 400,
            });
          }

          // Anti-triche et validation d'intégrité côté serveur :
          // Le joueur doit avoir une sauvegarde où le Phare est RÉELLEMENT allumé
          const state = await getGameSave(userId);
          if (!state.lighthouseLit) {
            return new Response(JSON.stringify({ success: false, error: "La quête n'a pas encore été accomplie : le Phare doit être allumé !" }), {
              headers: { "Content-Type": "application/json" },
              status: 403,
            });
          }

          // Le nombre de pas soumis ne peut pas être inférieur au nombre réel de pas calculé par le serveur
          const serverMoves = state.moveCount || (state.dayTurn ? state.dayTurn - 1 : 0);
          const validMoves = Math.max(moves, serverMoves);

          // Déterminer le prénom : nom personnalisé ou extrait du courriel Gizmos
          const playerName = customName && customName.trim().length > 0
            ? customName.trim().slice(0, 30)
            : extractFirstName(userId, request);

          await addOrUpdateLeaderboardScore(userId, playerName, validMoves);
          lastSubmissionByUser[userId] = now;

          const scores = await getTopScores(25);

          return new Response(JSON.stringify({ success: true, playerName, scores }), {
            headers: { "Content-Type": "application/json" },
          });
        } catch {
          return new Response(JSON.stringify({ success: false, error: "Impossible d'enregistrer le score." }), {
            headers: { "Content-Type": "application/json" },
            status: 500,
          });
        }
      },
    },
  },
});
