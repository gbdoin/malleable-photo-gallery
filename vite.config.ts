import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  root: ".",
  build: {
    outDir: "dist",
  },
  resolve: {
    extensions: [".tsx", ".ts", ".jsx", ".js"],
  },
  esbuild: {
    // Handle .js imports resolving to .ts/.tsx files
    loader: "tsx",
  },
});
