import React, { useEffect, useRef } from "react";

interface WeatherOverlayProps {
  isBlizzard?: boolean;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
}

export const WeatherOverlay: React.FC<WeatherOverlayProps> = ({
  isBlizzard = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || 600);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 600);

    const handleResize = () => {
      if (!canvas.parentElement) return;
      width = canvas.width = canvas.parentElement.clientWidth;
      height = canvas.height = canvas.parentElement.clientHeight;
    };

    window.addEventListener("resize", handleResize);

    // Uniquement des flocons de neige naturels pour l'ambiance polaire (aucune fausse étincelle dorée)
    const particleCount = isBlizzard ? 80 : 35;
    const snowflakes: Snowflake[] = [];

    for (let i = 0; i < particleCount; i++) {
      snowflakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * (isBlizzard ? 2.4 : 1.6) + 0.6,
        speedY: (Math.random() * 1.4 + 0.7) * (isBlizzard ? 2.5 : 1),
        speedX: (Math.random() * 0.8 - 0.4) + (isBlizzard ? -2.0 : -0.3),
        opacity: Math.random() * 0.5 + 0.2,
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Voile bleuté léger lors des blizzards
      if (isBlizzard) {
        ctx.fillStyle = "rgba(224, 242, 254, 0.08)";
        ctx.fillRect(0, 0, width, height);
      }

      // Dessiner les flocons
      snowflakes.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(240, 249, 255, ${p.opacity})`;
        ctx.fill();

        p.y += p.speedY;
        p.x += p.speedX;

        if (p.y > height) {
          p.y = -5;
          p.x = Math.random() * (width + 60);
        }
        if (p.x < -10) {
          p.x = width + 10;
        }
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [isBlizzard]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex: 15,
        borderRadius: "0.75rem",
      }}
    />
  );
};
