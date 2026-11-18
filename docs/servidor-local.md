# Rodar e testar no servidor local

Este guia põe o projeto para rodar no notebook Windows (WSL2 com Ubuntu), para testar antes de publicar. Funciona em dois modos:

- **Demonstração** (padrão): sem banco nenhum, com os dados de exemplo das telas. Serve para testar o fluxo e mostrar para a liderança.
- **Banco de verdade**: quando você escolher o servidor online (Supabase), três linhas no `.env` ligam o painel e o app nele. Veja a parte 4.

O que sobe:

| O quê | Endereço | Para quem |
| --- | --- | --- |
| Painel web | `http://localhost:3000` | Tesouraria, secretaria e pastores, no computador |
| App na versão web | `http://localhost:8090` | Testar o app do membro no navegador ou no celular |
| App no celular (Expo Go) | QR code no terminal | Testar o app de verdade, com câmera, vibração e abas nativas |

## 1. Preparar o notebook (uma vez)

No Ubuntu do WSL:

```sh
sudo apt update && sudo apt install -y git unzip curl
curl -fsSL https://bun.sh/install | bash            # Bun (feche e abra o terminal depois)
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt install -y nodejs                           # Node LTS, usado pelas ferramentas do Expo
```

Baixe o projeto, no branch desta fase:

```sh
git clone -b app-fase-1 https://github.com/MayconMN9/videira.git
cd videira
bun install
```

Se o repositório estiver privado, entre antes com `gh auth login` (GitHub CLI) ou use uma chave SSH (`git@github.com:MayconMN9/videira.git`).

Confira se está tudo certo:

```sh
bun run test        # regras e cálculos (dinheiro, Pix, Bíblia, aprovações)
bun run typecheck   # tipos do painel, do app e dos dados
```

## 2. Subir o servidor de teste

```sh
bun run servidor:preparar   # gera o painel e o app web (rode de novo depois de mudar o código ou o .env)
bun run servidor            # sobe os dois e mostra os endereços
```

No navegador do próprio Windows, `http://localhost:3000` (painel) e `http://localhost:8090` (app) já abrem.

**Na demonstração:**

- O relógio fica parado em quarta, 18/11/2026, 19h42, como nas telas desenhadas.
- Para entrar: na tela inicial, toque numa das pessoas de exemplo (Rafael é membro; Pr. Marcos é pastor; Ana é da tesouraria; Helena, da secretaria; Bruno, da equipe de eventos). Ou entre pelo celular, por exemplo (62) 9 9999-7735, com o código **123456**.
- Cada navegador guarda a sua cópia dos dados. Em Você › Recomeçar a demonstração, tudo volta ao início.

Para deixar ligado sem o terminal aberto, rode dentro do `tmux` (`sudo apt install tmux`, `tmux`, `bun run servidor`, e saia com Ctrl+B e depois D).

## 3. Abrir no celular

### 3a. Versão web, pela rede de casa ou pelo Tailscale

O WSL2, por padrão, fica numa rede interna do Windows: o celular não enxerga. No Windows 11 22H2 ou mais novo, ligue o modo espelhado:

1. No Windows, crie ou edite o arquivo `%UserProfile%\.wslconfig` com:

   ```ini
   [wsl2]
   networkingMode=mirrored
   ```

2. No PowerShell: `wsl --shutdown` e abra o Ubuntu de novo.
3. No PowerShell **como administrador**, libere só as portas do projeto no firewall do WSL:

   ```powershell
   New-NetFirewallHyperVRule -Name "Videira" -DisplayName "Videira (painel e app)" -Direction Inbound -VMCreatorId '{40E0AC32-46A5-438A-A0B2-2B479E8F2E90}' -Protocol TCP -LocalPorts 3000,8090
   ```

   Se o Windows perguntar sobre o firewall comum, permita em redes **privadas**.

4. Rode `bun run servidor`: ele mostra os endereços da rede. No celular, abra `http://IP-DO-NOTEBOOK:8090`. Com o Tailscale ligado no celular e no notebook, use o IP do Tailscale (100.x.y.z) e funciona de qualquer lugar.

Dica: no celular, "Adicionar à tela de início" deixa o app web com cara de app.

Limite da versão web: o navegador só libera a câmera em endereço seguro (https). Pelo `http://` da rede, o check-in por QR não abre a câmera; use "Buscar pelo nome", ou teste a câmera no Expo Go. Se quiser https pelo Tailscale, `tailscale serve` publica a porta 8090 com certificado dentro da sua rede.

### 3b. App de verdade, com o Expo Go

1. Instale o **Expo Go** no celular (App Store ou Play Store).
2. No computador onde você programa (o MacBook, na mesma rede Wi-Fi do celular), dentro da pasta do projeto:

   ```sh
   bun install
   bun run app
   ```

3. Aparece um QR code. No iPhone, leia com a Câmera; no Android, pelo próprio Expo Go.

Se o celular não conectar (rede diferente, WSL, Wi-Fi de visitantes), use o túnel: `bun run app -- --tunnel`.

O app no Expo Go usa a mesma demonstração (dados guardados no próprio celular) ou o banco de verdade, se o `apps/app/.env` estiver preenchido.

## 4. Ligar no banco de verdade (quando escolher o servidor online)

O projeto foi feito para o **Supabase**: banco Postgres, login por celular, arquivos e as regras de acesso já escritas em `supabase/migrations`. Duas formas:

- **Supabase na nuvem** (mais simples): crie o projeto em supabase.com, na região de São Paulo. O plano gratuito serve para testar; para a igreja usar de verdade, o plano pago tem backup diário.
- **Supabase no seu próprio servidor (VPS com Docker)**: mais barato em alguns casos, mas você cuida de backup, atualização e e-mail/SMS.

Passo a passo (nuvem):

1. **Criar o projeto** e anotar a senha do banco.
2. **Aplicar o banco** (tabelas, regras, funções e a pasta de comprovantes). O `--remote` manda para o projeto ligado; sem ele, a CLI usa o Supabase local:

   ```sh
   npx supabase login
   npx supabase link --project-ref SEU_PROJECT_REF
   npx supabase db push --remote                  # igreja de verdade
   npx supabase db push --remote --include-seed   # ou: com os dados de exemplo, só para testar
   ```

3. **Igreja de verdade:** abra `supabase/primeira-igreja.sql`, troque os valores marcados com `<...>` (CNPJ, chave Pix, nome e celular do pastor) e rode uma vez no SQL Editor. No fim aparece "Igreja criada: id". Com os dados de exemplo, a igreja já existe e o id é `670e295f-3378-523c-8cd2-f024727353c4`. Não misture os dois num projeto de produção.
4. **Login pelo celular:** em Authentication, ligue o provedor **Phone** e escolha o serviço de SMS (Twilio também manda pelo WhatsApp). Para testar sem pagar SMS, cadastre números de teste com código fixo, por exemplo `5562999997735=123456`.
5. **Ligar o painel e o app:** copie `.env.exemplo` para `.env` (raiz) e `apps/app/.env.exemplo` para `apps/app/.env`, e preencha a URL do projeto, a chave **publishable** e o id da igreja.
6. Rode de novo `bun run servidor:preparar` e `bun run servidor`; no Expo Go, reinicie o `bun run app`.

Nunca coloque a chave secreta (`service_role` ou `sb_secret_...`) nos arquivos `.env` do painel ou do app: ela daria acesso total ao banco.

As regras de acesso foram testadas num Postgres local, simulando cada papel: `bun run test:banco` (precisa de um Postgres 16 rodando; veja `supabase/testes/rodar.sh`).

### Supabase no próprio notebook (opcional)

Para testar o login de verdade sem pagar nada, dá para rodar o Supabase inteiro no notebook, com Docker Desktop (com a integração do WSL ligada):

```sh
npx supabase start    # sobe banco, login, arquivos e o Studio, já com as tabelas e os dados de exemplo
```

Ele mostra a URL (`http://127.0.0.1:54321`) e a chave publishable para pôr nos `.env`. As pessoas de exemplo entram com o código 123456, sem SMS (está em `supabase/config.toml`). Para o celular alcançar, libere também a porta 54321 no firewall do WSL e use o IP do notebook no lugar de `127.0.0.1`.

## 5. O que ainda falta para publicar

| Item | Situação |
| --- | --- |
| Bíblia completa | O app já pede o capítulo ao servidor (Edge Function `biblia`). Falta a chave da YouVersion Platform e criar a função. Na demonstração, só Salmo 23, João 15 e Filipenses 4 têm texto. |
| Confirmação automática do Pix | Hoje a tesouraria confirma no painel (conciliar o lançamento; nas inscrições, "confirmar pagamento"). Com um provedor de Pix (PSP), o aviso do banco chama `confirmar_pix(txid)` e tudo confirma sozinho. |
| Código por SMS ou WhatsApp | Conta no Twilio (ou outro provedor aceito pelo Supabase), com custo por mensagem. |
| Notificações no celular | Os avisos aparecem dentro do app. O envio de push (Expo Notifications) é o próximo passo. |
| Agenda fixa | Os cultos fixos entram pelo `primeira-igreja.sql`. O editor de agenda no painel ainda não existe. |
| Lojas da Apple e do Google | Conta de desenvolvedor nas duas lojas, build com EAS (`eas build`), política de privacidade publicada num site. A exclusão de conta dentro do app já existe. |
| Endereço do painel | Um domínio com https (por exemplo, `painel.videiragoianira.org.br`) quando sair do servidor de teste. |
| Ícone | O ícone atual é provisório (folha no verde da Videira). Troque pelo logo em `apps/app/assets/images`. |
