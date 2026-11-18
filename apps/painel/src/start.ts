import { createStart } from "@tanstack/react-start";

// O painel guarda a sessão e os dados de demonstração no navegador: as telas rodam no cliente.
export const startInstance = createStart(() => ({ defaultSsr: false }));
