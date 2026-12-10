import React, { useEffect, useState } from "react";

export interface ToastMessage {
  id: string;
  text: string;
  type: "info" | "success" | "warning" | "story";
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  return (
    <div
      style={{
        position: "fixed",
        top: "1rem",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
        width: "90%",
        maxWidth: "500px",
        pointerEvents: "none",
      }}
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={() => onDismiss(toast.id)} />
      ))}
    </div>
  );
};

const ToastItem: React.FC<{ toast: ToastMessage; onDismiss: () => void }> = ({ toast, onDismiss }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss();
    }, 4200);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  let bg = "#1e293b";
  let border = "#334155";
  let textColor = "#f1f5f9";
  let icon = "🔔";

  if (toast.type === "success") {
    bg = "rgba(6, 78, 59, 0.95)";
    border = "#10b981";
    textColor = "#d1fae5";
    icon = "✨";
  } else if (toast.type === "story") {
    bg = "rgba(120, 53, 15, 0.95)";
    border = "#f59e0b";
    textColor = "#fef3c7";
    icon = "📜";
  } else if (toast.type === "warning") {
    bg = "rgba(136, 19, 55, 0.95)";
    border = "#f43f5e";
    textColor = "#ffe4e6";
    icon = "⚠️";
  } else {
    bg = "rgba(15, 23, 42, 0.95)";
    border = "#38bdf8";
    textColor = "#e0f2fe";
    icon = "🧭";
  }

  return (
    <div
      style={{
        backgroundColor: bg,
        border: `1px solid ${border}`,
        color: textColor,
        padding: "0.65rem 1rem",
        borderRadius: "0.625rem",
        fontSize: "0.85rem",
        fontWeight: "500",
        boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "0.75rem",
        backdropFilter: "blur(6px)",
        pointerEvents: "auto",
        animation: "fadeIn 0.2s ease-out",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <span>{icon}</span>
        <span>{toast.text}</span>
      </div>
      <button
        onClick={onDismiss}
        style={{
          background: "transparent",
          border: "none",
          color: "inherit",
          opacity: 0.7,
          cursor: "pointer",
          fontSize: "0.9rem",
          padding: "0 0.25rem",
        }}
      >
        ✕
      </button>
    </div>
  );
};
