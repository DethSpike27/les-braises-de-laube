import React, { useState, useEffect } from "react";

interface SplashScreenProps {
  onFinish: () => void;
  lang?: "fr" | "en";
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish, lang = "fr" }) => {
  const [canClose, setCanClose] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(5);

  useEffect(() => {
    // Compte à rebours de 5 secondes
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setCanClose(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        backgroundColor: "#050811",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        cursor: canClose ? "pointer" : "default",
      }}
      onClick={() => {
        if (canClose) {
          onFinish();
        }
      }}
    >
      {/* Image de splash en haute résolution adaptée à l'écran */}
      <img
        src="./splash.jpeg"
        alt="Les Braises de l'Aube - The Embers of Dawn"
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
          maxWidth: "100vw",
          maxHeight: "100vh",
          userSelect: "none",
        }}
      />

      {/* Bouton de fermeture '✕' visible au bout de 5 secondes */}
      {canClose ? (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onFinish();
          }}
          style={{
            position: "absolute",
            top: "1.5rem",
            right: "1.5rem",
            width: "44px",
            height: "44px",
            borderRadius: "50%",
            backgroundColor: "rgba(15, 23, 42, 0.85)",
            border: "2px solid #f59e0b",
            color: "#fef08a",
            fontSize: "1.4rem",
            fontWeight: "bold",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            boxShadow: "0 0 20px rgba(245, 158, 11, 0.6)",
            transition: "all 0.2s ease-in-out",
            zIndex: 10000,
          }}
          title={lang === "en" ? "Enter the Valley" : "Entrer dans la Vallée"}
          aria-label="Fermer"
        >
          ✕
        </button>
      ) : (
        /* Indicateur discret pendant les 5 secondes obligatoires */
        <div
          style={{
            position: "absolute",
            bottom: "1.5rem",
            right: "1.5rem",
            padding: "0.4rem 0.8rem",
            backgroundColor: "rgba(15, 23, 42, 0.8)",
            border: "1px solid rgba(245, 158, 11, 0.4)",
            borderRadius: "999px",
            color: "#fbbf24",
            fontSize: "0.78rem",
            fontFamily: "monospace",
            display: "flex",
            alignItems: "center",
            gap: "0.4rem",
            boxShadow: "0 0 10px rgba(0, 0, 0, 0.6)",
          }}
        >
          <span>🔥</span>
          <span>{secondsRemaining}s</span>
        </div>
      )}
    </div>
  );
};
