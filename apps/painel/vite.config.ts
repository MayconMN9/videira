import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // As variáveis do Supabase ficam em ../../.env (uma só para o painel e o app).
  envDir: "../..",
  envPrefix: ["VITE_"],
  plugins: [nitro(), tailwindcss(), tanstackStart(), viteReact()],
});
