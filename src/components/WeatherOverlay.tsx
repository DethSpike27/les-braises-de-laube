import React, { useEffect, useRef } from "react";

interface WeatherOverlayProps {
  isBlizzard?: boolean;
  hasTorchOrCampfire?: boolean;
}

interface Particle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
  isEmber?: boolean;
}

export const WeatherOverlay: React.FC<WeatherOverlayProps> = ({
  isBlizzard = false,
  hasTorchOrCampfire = true,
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

    // Initialiser les particules (flocons de neige + braises chaudes)
    const particleCount = isBlizzard ? 90 : 45;
    const particles: Particle[] = [];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * (isBlizzard ? 2.5 : 1.8) + 0.8,
        speedY: (Math.random() * 1.5 + 0.8) * (isBlizzard ? 2.8 : 1),
        speedX: (Math.random() * 1 - 0.5) + (isBlizzard ? -2.2 : -0.4),
        opacity: Math.random() * 0.6 + 0.2,
      });
    }

    // Braises ardentes si le joueur porte une torche ou est près d'un feu
    const emberCount = hasTorchOrCampfire ? 12 : 0;
    const embers: Particle[] = [];
    for (let i = 0; i < emberCount; i++) {
      embers.push({
        x: width * 0.45 + (Math.random() * 60 - 30),
        y: height * 0.5 + (Math.random() * 60 - 30),
        radius: Math.random() * 1.6 + 0.6,
        speedY: -(Math.random() * 1.2 + 0.5),
        speedX: Math.random() * 1.2 - 0.6,
        opacity: Math.random() * 0.8 + 0.2,
        isEmber: true,
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Teinte d'ambiance de blizzard si tempête active
      if (isBlizzard) {
        ctx.fillStyle = "rgba(224, 242, 254, 0.08)";
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Dessiner les flocons
      ctx.fillStyle = "#ffffff";
      particles.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(240, 249, 255, ${p.opacity})`;
        ctx.fill();

        p.y += p.speedY;
        p.x += p.speedX;

        if (p.y > height) {
          p.y = -5;
          p.x = Math.random() * (width + 100);
        }
        if (p.x < -10) {
          p.x = width + 10;
        }
      });

      // 3. Dessiner les braises dorées
      embers.forEach((e) => {
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(251, 191, 36, ${e.opacity})`;
        ctx.shadowColor = "#f59e0b";
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0;

        e.y += e.speedY;
        e.x += e.speedX;
        e.opacity -= 0.008;

        if (e.y < height * 0.2 || e.opacity <= 0) {
          e.x = width * 0.45 + (Math.random() * 70 - 35);
          e.y = height * 0.52 + (Math.random() * 40 - 20);
          e.opacity = Math.random() * 0.8 + 0.2;
        }
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [isBlizzard, hasTorchOrCampfire]);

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
