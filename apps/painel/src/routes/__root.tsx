import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { type ReactNode, useEffect, useState } from "react";
import { ProvedorSessao } from "@/lib/sessao";
import { aplicarTema, SCRIPT_TEMA } from "@/lib/tema";
import estilos from "../styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "color-scheme", content: "light dark" },
      { title: "Painel · Videira Goianira" },
    ],
    links: [
      { rel: "stylesheet", href: estilos },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: Documento,
  component: () => <Outlet />,
});

function Documento({ children }: { children: ReactNode }) {
  const [cliente] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } } }));
  useEffect(() => {
    const ouvir = () => aplicarTema();
    const consultas = [matchMedia("(prefers-color-scheme: dark)"), matchMedia("(prefers-contrast: more)")];
    for (const c of consultas) c.addEventListener("change", ouvir);
    return () => {
      for (const c of consultas) c.removeEventListener("change", ouvir);
    };
  }, []);
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: script fixo que aplica o tema antes da página aparecer */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
        <HeadContent />
      </head>
      <body>
        <QueryClientProvider client={cliente}>
          <ProvedorSessao>{children}</ProvedorSessao>
        </QueryClientProvider>
        <Scripts />
      </body>
    </html>
  );
}
