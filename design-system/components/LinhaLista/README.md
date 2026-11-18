# LinhaLista

Linha de lista agrupada no padrão do iPhone, com ícone opcional, rótulo, valor e seta ou contador.

## Quando usar

- Atalhos do Início (Contribuir, Minha célula, Meus ingressos) e telas de Ajustes.
- Listas de membros, eventos e contribuições.

## O que você fornece

- Rótulo em `body`.
- À direita, no máximo um destes: valor curto (`vg-row-value`), contador (`vg-count`) ou só a seta (`vg-row-chevron`).
- Ícone à esquerda opcional, num quadrado de 30pt em `tint-soft` com o ícone em `tint`.

## Regras

- Grupo em `bg-elevated` com `radius-lg`; linhas separadas por `separator` de 0,5pt (1pt no alto contraste).
- Altura mínima `row-min-height`; a linha inteira é tocável, não só a seta.
- A seta usa `icon-subtle` e é decorativa; o VoiceOver lê o rótulo, o valor e "botão".
- Contador só para o que pede ação; contagens que não pedem ação vão como valor.
