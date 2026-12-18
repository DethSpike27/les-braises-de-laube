import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { App } from "../../standalone/src/App";

export const Route = createFileRoute("/")({
  component: GamePage,
});

function GamePage() {
  return <App />;
}
