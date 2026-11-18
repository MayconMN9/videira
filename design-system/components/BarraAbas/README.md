# BarraAbas

As cinco abas do app: Início, Bíblia, Comunidade, Agenda e Você.

## Quando usar

- Em todas as telas principais. Só some quando uma folha ou tela modal cobre o conteúdo.
- No app, use as abas nativas do Expo Router: Liquid Glass no iPhone e barra de navegação Material no Android. Esta versão desenhada serve a protótipos e à versão web do app, com os mesmos ícones, nomes e ordem.

## O que você fornece

- As cinco abas, nesta ordem e com estes nomes. Elas não mudam por papel nem por igreja.
- `aria-current="page"` na aba aberta.
- Contador vermelho do sistema só para conversas não lidas e aviso urgente.

## Regras

- Ícones preenchidos: `house.fill`, `book.closed.fill`, `person.3.fill`, `calendar` e `person.crop.circle.fill` no iPhone; `home`, `menu_book`, `groups`, `calendar_month` e `account_circle` no Android.
- Aba aberta em `tint`, demais em `label-secondary`, rótulo de uma palavra.
- Tocar na aba aberta volta ao topo. No iPhone, a barra encolhe ao rolar.
- Nunca uma sexta aba e nunca aba "Mais". Contribuir, Loja e Conversas são telas dentro das abas.
