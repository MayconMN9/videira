Verde para agir, magenta para destacar, Literata para ler.

Este é o sistema visual do app da Videira Goianira: as cores da marca sobre superfícies neutras, a fonte do sistema na interface e a serifa Literata na leitura bíblica. Ele segue o jeito do iPhone (iOS 26 em diante) e tem um par para cada peça no Android (veja "Plataformas"). Os temas Claro e Escuro acompanham o celular; os de alto contraste entram quando a pessoa liga "Aumentar contraste".

## Voz e conteúdo

- Fale como alguém da igreja que recebe bem: "você", frases curtas, verbo no início. "Confirmar presença", "Ver todos", "Copiar código Pix".
- Use caixa de frase em tudo, inclusive botões e títulos. Caixa alta só no rótulo "Versículo do dia" e no selo "Ao vivo".
- Escreva datas, horas e valores no padrão brasileiro: "Sexta, 20h", "15 de março", "19h02", "R$ 150,00".
- Agradeça, nunca cobre: "Obrigado pela sua oferta", e não "Você ainda não dizimou este mês".
- No erro, diga como resolver: "Faltam números. Use DDD e os 9 dígitos." Nunca "Erro 422" nem "Dados inválidos".
- Não use emoji na interface. Ícones fazem esse papel.

## Cor

- Verde é a cor de ação. Use `tint` em texto e ícones que respondem ao toque, e `fill-primary` no botão principal. O verde do logo (`brand-verde`, #009846) fica para áreas de marca e gráficos: como texto sobre branco ele dá 3,76:1 e não passa.
- Magenta é acento, não ação: `accent-magenta` no rótulo do versículo do dia e nas conquistas do quiz, `fill-magenta` no selo "Ao vivo" e em destaques de campanha. Nunca em botões nem para erro.
- Monte as telas em camadas: `bg-grouped` atrás de tudo, `bg-elevated` em cartões, listas e folhas, `bg-elevated-2` dentro deles (campos, bloco do Pix). Telas simples, como o leitor, usam `bg-base`.
- Texto em quatro níveis: `label-primary` para o principal, `label-secondary` para apoio, `label-tertiary` para placeholders e dicas, `label-disabled` só em controle desabilitado. Ícone sem texto ao lado usa `icon-subtle`.
- Estados com `status-success`, `status-warning`, `status-danger` e `status-info`, cada um com o fundo `-soft`. Sempre com ícone e palavra: cor sozinha não diz nada.
- Divisórias em `separator`; borda de campo em `border-control`. `border-card` é transparente nos temas normais e vira borda nos de alto contraste: ponha em todo cartão.
- Nunca escreva hex nas telas. Use o token e deixe o tema trocar o valor.
- O contraste foi conferido por script em 343 pares nos quatro temas: texto com 4,5:1 ou mais, bordas e ícones com 3:1, alto contraste com 7:1.

## Tipografia

- Interface na fonte do sistema (`--font-sans`): SF Pro no iPhone e Roboto no Android. No app, use os estilos de texto do sistema para ganhar o Texto Dinâmico; os tamanhos daqui são o padrão do iPhone.
- Leitura e marca em Literata (`--font-serif`): texto bíblico em `reading-body`, capítulo em `reading-chapter`, versículo em destaque em `verse-feature`. Nunca em botões, listas ou formulários.
- Um `large-title` por aba, no topo. Seções em `title-2`, cartões de destaque em `title-3`.
- Peso 600 em nomes de lista e botões (`headline`); 700 só em títulos e valores.
- Valores, horários e contadores com algarismos tabulares.
- Toda tela precisa funcionar na maior letra de acessibilidade: linhas viram colunas e nada é cortado.
- Literata está em `fonts/` (licença OFL 1.1, em `licenses/Literata-OFL.txt`); no app, carregue com expo-font. SF Pro e Roboto são do sistema e não vão no pacote.

## Espaço, forma e profundidade

- Grade de 4: de `space-1` a `space-12`. Margem lateral `space-4` no iPhone e `space-5` em telas largas; `space-6` entre seções.
- Formas suaves: `radius-pill` em botões, chips e barra de abas; `radius-lg` em cartões e listas; `radius-md` em campos e blocos internos; `radius-xl` em folhas. Cantos concêntricos: raio interno = raio externo menos o padding.
- Toque mínimo de `touch-min` (44pt). Botão principal de largura cheia com `button-height`; linha de lista com `row-min-height`.
- A profundidade vem da superfície, não da sombra: cartão em `bg-elevated` sobre `bg-grouped`. Use `shadow-floating` e `shadow-sheet` só no que nós desenhamos (Android e web); no iPhone, o sistema desenha o Liquid Glass.
- Não desenhe vidro próprio. Use as barras, folhas e botões do sistema e teste com o ajuste do Liquid Glass nos dois extremos, de "ultra claro" a "totalmente tingido".

## Movimento e vibração

- Só transições do sistema: empurrar, folha e zoom.
- Respeite "Reduzir movimento" e "Reduzir transparência" em todas as telas.
- Vibre em três momentos apenas: sucesso (Pix recebido, entrada válida), erro (ingresso inválido) e seleção (marcar presença).

## Ícones

- SF Symbols no iPhone e Material Symbols no Android. Nada de pacote de ícones próprio.
- Preenchidos na barra de abas, contornados no conteúdo; 20pt em botões e linhas, 25pt na barra desenhada.
- Ícone acompanha uma palavra. Sozinho, só em ações universais (fechar, compartilhar), e sempre com nome para o VoiceOver.
- Abas: Início `house.fill` / `home`, Bíblia `book.closed.fill` / `menu_book`, Comunidade `person.3.fill` / `groups`, Agenda `calendar` / `calendar_month`, Você `person.crop.circle.fill` / `account_circle`.

## Marca e logo

- O logo não está neste sistema: os arquivos oficiais ainda não chegaram. Até lá, escreva "Videira Goianira" em texto e não desenhe nem imite o símbolo das três folhas.
- As cores saíram do logo público: verde #009846 e magenta #B5298C, com grafite #2B2A29 e ardósia #556C6B. Confirme com o manual de marca da Videira antes do lançamento.
- Ícone do app e tela de abertura usam só os arquivos oficiais.

## Leitura bíblica

- O leitor tem temas próprios (Claro, Sépia e Escuro), independentes do tema do celular: `reading-bg`, `reading-text` e `reading-verse`, ou os `reading-sepia-*`.
- Marcações em cinco cores: `highlight-amarelo`, `highlight-verde`, `highlight-azul`, `highlight-rosa` e `highlight-laranja`, com versões para o escuro e o sépia. O texto por cima mantém 4,5:1.
- Nada flutua sobre o texto.
- O texto vem de uma versão licenciada; mostre o crédito que a licença pedir.

## Gráficos

- Seis cores em ordem fixa: `chart-1` verde, `chart-2` magenta, `chart-3` azul, `chart-4` âmbar, `chart-5` violeta e `chart-6` água. A sétima categoria vira "Outros".
- A cor segue a categoria, não a posição: um filtro nunca repinta as séries que ficam.
- Textos do gráfico usam os tokens de texto, nunca a cor da série. Com duas séries ou mais, sempre há legenda.
- Um eixo só. Valores com R$ e vírgula decimal.
- A ordem foi validada com simulação de daltonismo nos dois modos.

## Acessibilidade

- Todo texto com 4,5:1 ou mais sobre o fundo em que aparece, em todos os temas; nos de alto contraste, 7:1.
- Nada é dito só por cor: estado sempre com ícone e palavra.
- Todo controle tem nome para o VoiceOver e o TalkBack, e a ordem de leitura segue a tela.
- Foco de teclado sempre visível, com `focus-ring` (painel web e iPad com teclado).
- Antes de cada versão, teste as telas principais com a maior letra e com o VoiceOver ligado.

## Componentes

- Na web, as classes têm o prefixo `vg-` e estão em `components/bundle.css`. No app, cada componente vira um componente React Native com os mesmos tokens; "Plataformas" mostra o par de cada um no iPhone e no Android.
- Botao, Chip, CartaoAviso, CartaoVersiculo, LinhaLista, Selo, CampoTexto, BarraAbas, FolhaContribuir e LeitorBiblia.
