# Videira Goianira — app da igreja

Orientações de produto, UX e design do app da Igreja Videira Goianira: um aplicativo para membros e líderes (iPhone e Android) e um painel web para secretaria, tesouraria e pastores. O código ainda não começou. Este repositório guarda as decisões que ele deve seguir.

![Capa do Design System da Videira Goianira](design-system/previews/capa.png)

## O que tem aqui

| Caminho | O que é |
| --- | --- |
| [docs/analise-ux.md](docs/analise-ux.md) | Análise de UX e produto: os 10 módulos, papéis e permissões, navegação, regras da App Store, LGPD, Pix e Bíblia, tecnologia, fases e decisões em aberto |
| [design-system/](design-system/README.md) | Design System: cores em quatro temas, tipografia, espaços e raios, 10 componentes com guias, `tokens.css` pronto para a web e o guia iPhone ↔ Android ([plataformas.md](design-system/plataformas.md)) |
| [design-system/previews/](design-system/previews/componentes-claro-escuro.png) | Imagem de todos os componentes nos modos claro e escuro |

As versões vivas ficam no Claude, com edição e prévias interativas:

- [Análise de UX e produto (doc)](https://claude.ai/artifact/1tTBcRXNNKaKGsK4n5iFUX)
- [Design System](https://claude.ai/artifact/JZwnmAy8YWugftJt8DXCp7)

Esta é uma cópia de 18/11/2026. Quando algo mudar lá, atualize aqui também.

## Regras que valem para todo o código

1. Cinco abas fixas para todos: Início, Bíblia, Comunidade, Agenda e Você. Contribuir, Loja e Conversas são telas dentro delas, nunca abas novas.
2. Cor só por token, nunca hex nas telas. `design-system/tokens.json` é a fonte; `tokens.css` sai dele.
3. Texto com 4,5:1 de contraste ou mais em todos os temas (7:1 no alto contraste). Mudou um token, rode a conferência de contraste.
4. O que é do sistema fica do sistema: abas nativas (Liquid Glass no iPhone, Material no Android), folhas, menus de toque longo e compartilhar.
5. Dados separados por igreja desde o primeiro dia (políticas de linha no Supabase), para atender outras Videiras depois sem trocar o código.
6. Contribuição por Pix pago no app do banco, com nome e CNPJ da igreja visíveis e a nota antigolpe sempre na tela.
7. Bíblia só de versão licenciada (YouVersion Platform).
8. Conteúdo de membros só com moderação pronta: filtro, denúncia, bloqueio e contato publicado.
9. Consentimento claro na criação da conta e exclusão de conta dentro do app.

## Pilha recomendada

| Camada | Escolha |
| --- | --- |
| App iPhone e Android | React Native com Expo e Expo Router (abas nativas) |
| Painel web | TanStack Start, shadcn/ui e Tailwind |
| Servidor | Supabase: Postgres com políticas por igreja, login por telefone, Storage, Realtime e Edge Functions, em plano pago na produção |
| Pagamentos | Provedor brasileiro com Pix por cobrança e Pix Automático |
| Bíblia | YouVersion Platform |
| Notificações | Expo Notifications (APNs e FCM) |

## Ferramentas

Rode na raiz do repositório (só Python 3, sem dependências):

```sh
python3 design-system/ferramentas/gerar_tokens_css.py      # gera design-system/tokens.css a partir de tokens.json
python3 design-system/ferramentas/conferir_contraste.py    # confere os 343 pares de contraste; --atualizar reescreve o relatório
```

As prévias em `design-system/components/*/preview.html` rodam na página do Design System, que já carrega `tokens.css` e `bundle.css`. Aqui no GitHub, veja a imagem em `design-system/previews/`.

## Próximo passo

Fase 0 (fundação): projeto Expo, Supabase com dados por igreja, login sem senha, cadastro e papéis, e painel básico. As decisões que dependem da liderança estão no fim da análise; as cinco primeiras travam a Fase 1.
