# Videira Goianira — app da igreja

App da Igreja Videira Goianira: o **app do membro** (iPhone, Android e navegador), o **painel web** da secretaria, da tesouraria e dos pastores, e o **banco** com as regras de acesso. Tudo roda em modo demonstração, com dados de exemplo, até ligar no servidor online.

![Telas do app: Início, Bíblia, Comunidade, Pix, aprovar despesas e chamada da célula](docs/img/app-telas.png)

## Para testar agora

```sh
bun install
bun run servidor:preparar   # gera o painel e o app web
bun run servidor            # painel em :3000 e app em :8090
```

Na demonstração, entre como uma das pessoas de exemplo (membro, pastor, tesouraria, secretaria ou equipe de eventos) ou pelo celular (62) 9 9999-7735 com o código **123456**. O passo a passo completo, com o notebook Windows (WSL2), o celular e o Supabase, está em **[docs/servidor-local.md](docs/servidor-local.md)**.

## O que tem aqui

| Caminho | O que é |
| --- | --- |
| `apps/app` | App do membro em Expo (React Native) com Expo Router: abas nativas, Pix, ingressos com QR, Bíblia, célula e a área da liderança |
| `apps/painel` | Painel web em TanStack Start: visão geral, lançamentos, eventos e check-in, membros, relatórios e avisos |
| `packages/dados` | O que o app e o painel compartilham: tipos, regras (quem aprova o quê), cálculos, formatação em português, Pix copia e cola, Bíblia, e as duas fontes de dados (demonstração e Supabase) |
| `packages/artes` | Ilustrações próprias para avisos e eventos (fonte em `fonte/gerar.py`) |
| `packages/tokens` | Cores, tipografia e medidas do Design System, geradas de `design-system/tokens.json` |
| `supabase` | Banco: tabelas, regras de acesso por igreja (RLS), funções, dados de exemplo, testes e o cadastro da primeira igreja |
| `scripts/servidor.ts` | Servidor de teste: painel e app web juntos, prontos para abrir no celular |
| [docs/analise-ux.md](docs/analise-ux.md) | Análise de UX e produto: módulos, papéis, navegação, lojas, LGPD, Pix, Bíblia e fases |
| [design-system/](design-system/README.md) | Design System: cores em quatro temas, tipografia, componentes e o guia iPhone ↔ Android |

## O que o app já faz

**Membro:** entrar pelo celular sem senha, com consentimento (LGPD); Início com o aviso que importa, próximo culto, versículo do dia e a célula; avisos com lido/não lido; Bíblia com livros, capítulos, tamanho de letra, fundo sépia e marcadores; célula com confirmação de presença e grupo no WhatsApp; encontrar uma célula (com ou sem conta); agenda; eventos com inscrição, Pix e ingresso em QR; contribuir por Pix com o nome e o CNPJ da igreja e a nota antigolpe; dízimo da família (um valor só); minhas contribuições com recibo em PDF; privacidade, cópia dos dados e exclusão da conta.

**Liderança (pelo papel de cada um):** resumo da tesouraria; contas a pagar com lembrete de vencimento e marcar como paga; aprovar ou recusar despesas (quem lança não aprova; acima de R$ 1.000,00 só pastor); pedir despesa com foto da nota; chamada da célula com faltas seguidas e visitantes; enviar aviso (urgente só pastor); check-in de eventos pela câmera ou pelo nome.

**Painel:** tudo da tesouraria (lançar em aberto ou já paga, parcelar, contas de todo mês com reajuste, aprovar, estornar sem apagar, conciliar, notas), eventos com orçamento, inscritos, pagamentos e check-in, membros e papéis, relatórios em PDF e planilha para o contador, e avisos.

Ainda falta para publicar (detalhes no guia): Bíblia completa (YouVersion), confirmação automática do Pix pelo provedor, SMS/WhatsApp do código, notificações push, editor de agenda e o envio às lojas.

## Comandos

| Comando | O que faz |
| --- | --- |
| `bun run app` | App no Expo Go (QR code no terminal) |
| `bun run app:web` | App no navegador, em modo de desenvolvimento |
| `bun run painel` | Painel em modo de desenvolvimento, em `:3000` |
| `bun run servidor:preparar` e `bun run servidor` | Servidor de teste com o painel e o app web |
| `bun run publicar:teste` | Gera a pasta `publicar/` (app em `/`, painel em `/painel/`) para hospedagem gratuita, só com dados de exemplo |
| `bun run test` | Testes das regras, cálculos, Pix e Bíblia |
| `bun run test:banco` | Testes das regras de acesso no Postgres (cada papel) |
| `bun run typecheck` | Confere os tipos do app, do painel e dos dados |
| `bun run seed` | Gera `supabase/seed.sql` a partir dos dados de exemplo |
| `bun run tokens` | Gera os tokens do Design System para o código |

Para ligar no banco de verdade, copie `.env.exemplo` para `.env` e `apps/app/.env.exemplo` para `apps/app/.env`. Sem esses arquivos, tudo roda na demonstração.

## Regras que valem para todo o código

1. Cinco abas fixas para todos: Início, Bíblia, Comunidade, Agenda e Você. Contribuir, Loja e Conversas são telas dentro delas, nunca abas novas.
2. Cor só por token, nunca hex nas telas. `design-system/tokens.json` é a fonte; `tokens.css` e `packages/tokens` saem dele.
3. Texto com 4,5:1 de contraste ou mais em todos os temas (7:1 no alto contraste). Mudou um token, rode a conferência de contraste.
4. O que é do sistema fica do sistema: abas nativas (Liquid Glass no iPhone, Material no Android), folhas, menus de toque longo e compartilhar.
5. Dados separados por igreja desde o primeiro dia (políticas de linha no Supabase), para atender outras Videiras depois sem trocar o código.
6. Contribuição por Pix pago no app do banco, com nome e CNPJ da igreja visíveis e a nota antigolpe sempre na tela.
7. Bíblia só de versão licenciada (YouVersion Platform).
8. Conteúdo de membros só com moderação pronta: filtro, denúncia, bloqueio e contato publicado.
9. Consentimento claro na criação da conta e exclusão de conta dentro do app.
10. Dinheiro sempre em centavos inteiros; lançamento aprovado não muda (a correção é um estorno); nada se apaga.

## Design System

As versões vivas ficam no Claude, com edição e prévias interativas: [Análise de UX e produto](https://claude.ai/artifact/1tTBcRXNNKaKGsK4n5iFUX) e [Design System](https://claude.ai/artifact/JZwnmAy8YWugftJt8DXCp7). As cópias aqui são de 18/11/2026.

```sh
python3 design-system/ferramentas/gerar_tokens_css.py      # gera design-system/tokens.css a partir de tokens.json
python3 design-system/ferramentas/conferir_contraste.py    # confere os pares de contraste; --atualizar reescreve o relatório
```
