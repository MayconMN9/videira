# LeitorBiblia

Texto bíblico em Literata grande, com número de versículo, marcações e três temas de leitura próprios.

## Quando usar

- Na aba Bíblia, nas referências da pregação e ao abrir um versículo compartilhado.

## O que você fornece

- O texto da versão licenciada, com livro, capítulo e números de versículo. O texto deste exemplo é ilustrativo.
- O tema de leitura que a pessoa escolheu: Claro, Sépia ou Escuro. Ele não depende do tema do celular. Ponha `data-theme="light"` ou `data-theme="dark"` no contêiner do leitor, ou a classe `vg-leitor-sepia`. Com "Aumentar contraste" ligado, use `light-hc` e `dark-hc`.
- O tamanho de letra escolhido. O padrão é 19pt, e ele cresce com o Texto Dinâmico.

## Regras

- Corpo no estilo `reading-body` (19/30), livro e capítulo em `reading-chapter`. Fundo `reading-bg`, texto `reading-text` e número do versículo `reading-verse`; no Sépia, os tokens `reading-sepia-*`.
- Marcações nas cinco cores `highlight-*` (no Sépia, `highlight-sepia-*`). O texto por cima continua em `reading-text`, com 4,5:1 ou mais.
- Toque longo no versículo abre Copiar, Marcar, Anotar e Compartilhar.
- Nada sobre o texto: sem anúncios, contadores ou botões flutuantes. A barra de abas encolhe enquanto a pessoa lê.
- No fim do capítulo, mostre o nome da versão e o aviso de direitos que a licença pedir.
