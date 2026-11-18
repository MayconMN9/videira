# Botao

Botão em pílula para ações, em quatro variantes: principal, tinted, simples e destrutivo.

## Quando usar

- **Principal** (`vg-btn vg-btn-primary`): a ação para a qual a tela existe, como "Copiar código Pix" ou "Inscrever-se". No máximo um por tela.
- **Tinted** (`vg-btn vg-btn-tinted`): ação secundária ao lado da principal, como "Como chegar".
- **Simples** (`vg-btn vg-btn-plain`): ações de baixo peso em barras e cartões, como "Ver todos".
- **Destrutivo** (`vg-btn vg-btn-danger`): só para o que não volta atrás, como "Excluir conta", sempre depois de uma confirmação.
- **Largura cheia** (`vg-btn-block`): o botão principal no rodapé de folhas e formulários.

## O que você fornece

- O rótulo, com verbo no início e em caixa de frase: "Confirmar presença", não "CONFIRMAR".
- Um ícone opcional antes do rótulo, de 20pt, com `aria-hidden="true"`.
- `disabled` quando a ação ainda não pode acontecer; explique o motivo perto do botão.

## Regras

- Altura mínima `touch-min` (44pt); o principal de largura cheia usa `button-height`.
- Texto sempre em `label-on-primary` ou `label-on-danger` sobre o preenchimento, nunca branco fixo: no escuro de alto contraste o texto é escuro.
- Pressionado usa `fill-primary-pressed`. Foco de teclado usa `focus-ring`.
- Nunca dois botões principais lado a lado. Nunca botão destrutivo como ação principal de uma tela.
