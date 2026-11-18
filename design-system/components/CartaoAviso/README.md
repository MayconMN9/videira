# CartaoAviso

Cartão de aviso da igreja em três níveis, urgente, importante e informativo, fixado no topo do Início.

## Quando usar

- **Urgente** (`vg-aviso vg-aviso-urgente`): culto cancelado, mudança de local. Só o pastor envia.
- **Importante** (`vg-aviso vg-aviso-importante`): prazo de inscrição, Santa Ceia, reunião de líderes.
- **Informativo** (`vg-aviso vg-aviso-info`): novidades sem prazo.
- No máximo três cartões no topo do Início; os demais ficam na lista Avisos.

## O que você fornece

- Nível, título curto e uma ou duas linhas de texto.
- Até duas ações (`vg-btn`), como "Inscrever-se" ou "Como chegar".
- A validade: o cartão some sozinho quando o aviso vence.

## Regras

- O nível aparece sempre como ícone mais palavra no topo do cartão ("Urgente", "Importante", "Novidade"), nunca só pela cor.
- Título em `headline` e texto em `subheadline`, ambos em `label-primary` sobre o fundo suave.
- Fundo: `status-danger-soft`, `status-warning-soft` ou `bg-elevated`; a palavra do nível em `status-danger`, `status-warning` ou `status-info`.
- Não use o cartão para propaganda de produto da loja; isso é conteúdo do mural.
