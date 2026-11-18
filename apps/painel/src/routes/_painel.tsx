import { createFileRoute, Outlet } from "@tanstack/react-router";
import { Moldura } from "@/componentes/Moldura";

export const Route = createFileRoute("/_painel")({
  component: () => (
    <Moldura>
      <Outlet />
    </Moldura>
  ),
});
