import { createFileRoute } from "@tanstack/react-router";
import { getTopScores, addLeaderboardScore, getUserIdFromRequest, extractFirstName } from "../game/db";

export const Route = createFileRoute("/api/leaderboard")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const scores = await getTopScores(20);
          return new Response(JSON.stringify({ success: true, scores }), {
            headers: { "Content-Type": "application/json" },
          });
        } catch (err: any) {
          console.error("GET leaderboard error:", err);
          return new Response(JSON.stringify({ success: false, error: "Impossible de récupérer le classement." }), {
            headers: { "Content-Type": "application/json" },
            status: 500,
          });
        }
      },
      POST: async ({ request }) => {
        try {
          const userId = getUserIdFromRequest(request);
          const body = await request.json() as { moves: number; customName?: string };
          const { moves, customName } = body;

          if (typeof moves !== "number" || moves <= 0) {
            return new Response(JSON.stringify({ success: false, error: "Nombre de déplacements invalide." }), {
              headers: { "Content-Type": "application/json" },
              status: 400,
            });
          }

          // Déterminer le prénom : nom personnalisé ou extrait du courriel Gizmos
          const playerName = customName && customName.trim().length > 0
            ? customName.trim().slice(0, 30)
            : extractFirstName(userId, request);

          await addLeaderboardScore(userId, playerName, moves);
          const scores = await getTopScores(20);

          return new Response(JSON.stringify({ success: true, playerName, scores }), {
            headers: { "Content-Type": "application/json" },
          });
        } catch (err: any) {
          console.error("POST leaderboard error:", err);
          return new Response(JSON.stringify({ success: false, error: "Impossible d'enregistrer le score." }), {
            headers: { "Content-Type": "application/json" },
            status: 500,
          });
        }
      },
    },
  },
});
