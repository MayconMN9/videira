# Chip

Pílula de escolha para filtrar listas ou escolher um tipo, como Dízimo, Oferta ou Campanha.

## Quando usar

- Filtros no topo de listas: Agenda (Todos, Jovens, Kids), Comunidade (Mural, Oração).
- Escolha de tipo dentro de folhas, como na folha Contribuir.
- Até cinco opções visíveis; mais que isso, use uma lista.

## O que você fornece

- Rótulos de uma ou duas palavras.
- O estado com `aria-pressed="true"` no chip escolhido. Em grupo de escolha única, marque só um.

## Regras

- Normal em `fill-control` com `label-primary`; escolhido em `tint-soft` com `tint`.
- Altura visual de 36pt, mas a área de toque chega a `touch-min` com o espaço em volta.
- `border-card` desenha a borda nos temas de alto contraste.
