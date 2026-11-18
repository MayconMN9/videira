# Selo

Selo curto de situação (pago, pendente, cancelado, novo) e o selo AO VIVO.

## Quando usar

- Situação de contribuição, inscrição, pedido da loja e presença.
- AO VIVO no cartão do culto transmitido naquele momento, e só nele.

## O que você fornece

- Uma ou duas palavras e o tipo: `vg-selo-sucesso`, `vg-selo-atencao`, `vg-selo-erro`, `vg-selo-info` ou `vg-selo-aovivo`.
- O ícone do tipo, sempre junto da palavra.

## Regras

- Sucesso em `status-success` sobre `tint-soft`; atenção, erro e informação na cor do status sobre o fundo suave do mesmo status.
- AO VIVO em `fill-magenta` com `label-on-magenta`, em caixa alta. É o único selo em caixa alta.
- Nunca use um selo como botão; se tocar faz algo, é um `Chip` ou um `Botao`.
- Nunca só a cor: ícone e palavra sempre aparecem juntos.
