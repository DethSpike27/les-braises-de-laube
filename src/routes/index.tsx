import { createFileRoute } from "@tanstack/react-router";
import React, { useEffect, useState } from "react";

const GITHUB_PAGES_URL = "https://dethspike27.github.io/les-braises-de-laube/";

export const Route = createFileRoute("/")({
  component: RedirectScreen,
});

function RedirectScreen() {
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          window.location.href = GITHUB_PAGES_URL;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#070a10",
        color: "#f1f5f9",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "1.5rem",
        textAlign: "center",
        fontFamily: "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: "580px",
          width: "100%",
          background: "linear-gradient(135deg, rgba(30, 27, 24, 0.85) 0%, rgba(15, 23, 42, 0.95) 100%)",
          border: "1px solid rgba(245, 158, 11, 0.35)",
          borderRadius: "1rem",
          padding: "2.5rem 2rem",
          boxShadow: "0 20px 40px rgba(0, 0, 0, 0.8), 0 0 30px rgba(245, 158, 11, 0.15)",
        }}
      >
        <div style={{ fontSize: "3rem", marginBottom: "0.75rem" }}>🔥</div>

        <h1
          style={{
            fontSize: "1.75rem",
            fontWeight: 800,
            letterSpacing: "0.05em",
            color: "#fef08a",
            margin: "0 0 0.25rem 0",
            textTransform: "uppercase",
          }}
        >
          Les Braises de l'Aube
        </h1>
        <div style={{ fontSize: "1rem", color: "#d97706", fontWeight: 600, marginBottom: "1.5rem", fontStyle: "italic" }}>
          The Embers of Dawn
        </div>

        {/* Message FR */}
        <div style={{ marginBottom: "1.25rem", padding: "0.75rem 1rem", background: "rgba(15, 23, 42, 0.6)", borderRadius: "0.5rem", borderLeft: "3px solid #f59e0b", textAlign: "left" }}>
          <p style={{ color: "#e2e8f0", fontSize: "0.92rem", lineHeight: 1.5, margin: 0 }}>
            🇫🇷 Cette version Gizmos n'est plus active. Le jeu officiel continue d'être hébergé et mis à jour sur GitHub Pages.
          </p>
        </div>

        {/* Message EN */}
        <div style={{ marginBottom: "1.75rem", padding: "0.75rem 1rem", background: "rgba(15, 23, 42, 0.6)", borderRadius: "0.5rem", borderLeft: "3px solid #38bdf8", textAlign: "left" }}>
          <p style={{ color: "#e2e8f0", fontSize: "0.92rem", lineHeight: 1.5, margin: 0 }}>
            🇬🇧 This Gizmos version is no longer active. The official game continues to be hosted and updated on GitHub Pages.
          </p>
        </div>

        <a
          href={GITHUB_PAGES_URL}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            padding: "0.85rem 1.75rem",
            borderRadius: "0.5rem",
            background: "linear-gradient(90deg, #f59e0b, #d97706)",
            color: "#0f172a",
            fontWeight: 700,
            fontSize: "1rem",
            textDecoration: "none",
            boxShadow: "0 0 15px rgba(245, 158, 11, 0.4)",
            transition: "transform 0.15s ease",
          }}
        >
          <span>Jouer / Play on GitHub Pages</span>
          <span>➜</span>
        </a>

        <div style={{ marginTop: "1.5rem", fontSize: "0.85rem", color: "#64748b", lineHeight: 1.5 }}>
          <div>Redirection automatique dans <strong style={{ color: "#f59e0b" }}>{countdown}</strong> seconde{countdown > 1 ? "s" : ""}...</div>
          <div style={{ fontSize: "0.8rem", color: "#475569" }}>Automatic redirect in <strong style={{ color: "#f59e0b" }}>{countdown}</strong> second{countdown > 1 ? "s" : ""}...</div>
        </div>
      </div>
    </div>
  );
}
