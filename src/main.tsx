import React from "react";
import { createRoot } from "react-dom/client";
import { BuilderDemo } from "../demo/BuilderDemo";

const container = document.getElementById("root");
if (!container) {
  console.error("Root container not found");
} else {
  const root = createRoot(container);
  root.render(
    <React.StrictMode>
      <BuilderDemo />
    </React.StrictMode>
  );
}
