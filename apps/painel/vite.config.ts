import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

// PAINEL_ESTATICO=1 gera só arquivos (sem servidor), para hospedagem gratuita, no caminho /painel/.
const estatico = process.env.PAINEL_ESTATICO === "1";

export default defineConfig({
  base: estatico ? "/painel/" : "/",
  resolve: { tsconfigPaths: true },
  // As variáveis do Supabase ficam em ../../.env (uma só para o painel e o app).
  envDir: "../..",
  envPrefix: ["VITE_"],
  plugins: [...(estatico ? [] : [nitro()]), tailwindcss(), tanstackStart(estatico ? { spa: { enabled: true }, router: { basepath: "/painel" } } : {}), viteReact()],
});
