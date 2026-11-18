# Plataformas

O mesmo app com o jeito de cada sistema: o que é do sistema fica do sistema, e o resto é desenhado com estes tokens nos dois. Um px dos tokens vale 1 pt no iPhone e 1 dp no Android.

## Tokens no código

- **iPhone:** gere as cores a partir de `tokens.json` com `DynamicColorIOS` do React Native, preenchendo `light`, `dark`, `highContrastLight` e `highContrastDark`. O sistema troca o valor sozinho quando o tema ou o "Aumentar contraste" mudam.
- **Android:** gere o mesmo tema e escolha a variante com o tema do aparelho (`useColorScheme`) e o texto de alto contraste do Android.
- **Web (painel):** use o `tokens.css` deste sistema, com `data-theme` no `<html>` escolhido por `prefers-color-scheme` e `prefers-contrast: more`.

## Componentes

| Componente | iPhone (iOS 26+) | Android | Web |
| --- | --- | --- | --- |
| BarraAbas | Abas nativas do Expo Router, com Liquid Glass, que encolhem ao rolar | As mesmas abas nativas, como barra de navegação Material | `vg-tabbar`, só em protótipos e na versão web do app |
| FolhaContribuir | Folha nativa com alturas (média e grande) | Bottom sheet desenhada com `shadow-sheet` | `vg-sheet` sobre `scrim` |
| Botao | Desenhado com os tokens; o principal em `fill-primary` | Igual, com efeito de toque do Android | `vg-btn` |
| Chip | Desenhado com os tokens | Igual | `vg-chip` |
| CampoTexto | Campo do sistema com o teclado certo e preenchimento automático | Campo com o teclado certo e preenchimento automático | `vg-input` |
| LinhaLista | Lista agrupada com seta à direita | Lista sem seta, com efeito de toque | `vg-row` |
| CartaoAviso, CartaoVersiculo, Selo | Desenhados com os tokens | Iguais | `vg-aviso`, `vg-card`, `vg-selo` |
| LeitorBiblia | Literata via expo-font; menu de contexto nativo no toque longo | Literata via expo-font; menu no toque longo | `vg-leitor` |

## O que muda de um sistema para o outro

| Assunto | iPhone | Android |
| --- | --- | --- |
| Fonte da interface | SF Pro, com Texto Dinâmico | Roboto, com a escala de fonte do sistema |
| Ícones | SF Symbols (expo-symbols) | Material Symbols |
| Voltar | Gesto da borda e botão no topo | Botão ou gesto de voltar do sistema |
| Títulos | Título grande que encolhe ao rolar | Barra superior Material |
| Vibração | Sucesso, erro e seleção pelo expo-haptics | Os mesmos três, pelo expo-haptics |
| Profundidade | Liquid Glass do sistema, sem sombras nossas | `shadow-floating` e `shadow-sheet` no que for desenhado |
| Entrar | Código por SMS ou WhatsApp, "Entrar com a Apple" e chave-senha | Código por SMS ou WhatsApp, Google e chave-senha |

Os recursos do sistema (widgets, Carteira, Atividade ao Vivo, atalhos, calendário e mapas) e o par de cada um no Android estão na análise de UX do app.
