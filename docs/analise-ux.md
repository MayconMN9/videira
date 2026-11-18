# App Videira Goianira — Análise de UX e Produto

18 de novembro de 2026 · Maycon Nascimento

> Cópia em Markdown do doc [App Videira Goianira — Análise de UX e Produto](https://claude.ai/artifact/1tTBcRXNNKaKGsK4n5iFUX), que é a versão de referência. Quando o doc mudar, atualize esta cópia.

## Resumo executivo

O app da Videira Goianira são duas peças: um aplicativo para membros e líderes (iPhone e Android) e um painel web para secretaria, tesouraria e pastores. Os 10 módulos pedidos cabem nessas duas peças sem sobrecarregar o celular.

As decisões que sustentam a análise:

- **A célula no centro.** A Videira é uma igreja em células, então o app gira em torno da célula (encontro, presença, visitantes, conversa), não só do culto.
- **Cinco abas:** Início, Bíblia, Comunidade, Agenda e Você. Dízimo, loja e chat entram como ações e telas dentro delas, nunca como mais abas.
- **Contribuição por Pix pago no app do banco** no lançamento. Isso respeita a regra da App Store para doações; cartão fica numa página web.
- **Financeiro completo no painel web.** No celular, o tesoureiro e o pastor veem resumo, aprovam despesas e fotografam notas.
- **Rede social e chat por último.** A Apple exige moderação para conteúdo de usuários, e os dois disputam espaço com o WhatsApp.
- **Bíblia com licença.** ARA, NAA e NVI têm donos; o caminho gratuito e legal é a YouVersion Platform.
- **Dados de membros são sensíveis pela LGPD**, porque revelam convicção religiosa. Pedem consentimento destacado e acesso por papel.
- **Cores do logo da Videira**, com versões ajustadas para leitura. As paletas clara, escura e de alto contraste passaram em 343 testes de contraste e já formam um Design System com componentes prontos.
- **Pronto para outras igrejas.** Cada igreja terá seus dados e suas cores separados, começando por Goianira.

Por onde começar:

1. Levar à liderança as decisões em aberto da última seção (quem vê valores de dízimo, nomes da hierarquia de células, uso da marca).
2. Construir a Fase 1: Início com avisos, Agenda com inscrição e ingresso, Bíblia, Contribuir via Pix, Minha célula e Perfil.
3. Testar com 10 a 15 membros reais, incluindo idosos e celulares Android simples, antes de abrir para a igreja toda.

## Contexto: de onde o app parte

O app nasce numa igreja em células, para um público de maioria Android, e sem código anterior que possa ser aproveitado.

### A Videira

A Videira se apresenta como igreja em células: a frase "Igreja em Células" vem sob o nome no logo ([logo](https://whatthelogo.com/logo/videira/205386)). A rede completou 25 anos em 2024 e reuniu cerca de 50 mil pessoas no Serra Dourada ([O Hoje](https://ohoje.com/2024/09/08/videira-celebra-25-anos-com-50-mil-fieis-no-serra-dourada/)). Goianira é uma igreja local dessa rede, e a célula, reunida nas casas, é a unidade básica de cuidado.

### O projeto anterior

O projeto antigo foi localizado, mas não tem nada aproveitável por enquanto:

- **Supabase "Videira":** criado em 10/07/2025 e pausado há mais de 400 dias. Não pode mais ser reativado; os dados só saem pelo download do backup no painel do Supabase.
- **GitHub MayconMN9/videira:** criado na mesma data e vazio, sem nenhum arquivo enviado.

Se o backup trouxer tabelas, elas serão comparadas com o modelo desta análise.

### O que outras Videiras já usam

Outras igrejas da rede usam apps de fornecedores genéricos, com o mesmo modelo para qualquer igreja.

| App | Igreja | Fornecedor | Plataforma | Sinais públicos |
| --- | --- | --- | --- | --- |
| [Videira Curitiba](https://apps.apple.com/br/app/id6744039353) | Curitiba (PR) | JOTIVA | Só iPhone | 4 avaliações; versão 1.0.0 em abril de 2025 |
| [Videira BR](https://appgoblin.info/apps/br.org.igrejavideiraembelfordroxo.appEK2808) | Belford Roxo (RJ) | Eklesia | Android | Lançado em outubro de 2023; atualizado em agosto de 2025 |

Um app próprio, centrado na célula e com acabamento de iPhone, pode depois ser oferecido a essas igrejas.

### Quem vai abrir o app

Em outubro de 2026, o Android tinha 73,76% do uso de celulares no Brasil, contra 26,23% do iOS ([StatCounter](https://gs.statcounter.com/os-market-share/mobile/brazil)). O iPhone é a régua de qualidade, mas três em cada quatro membros usarão Android. Todo fluxo deve ser testado nos dois, inclusive em aparelhos simples.

### Um alerta real

Em março de 2025, golpistas criaram uma vaquinha falsa de R$ 100 mil para o teto de um templo da Videira em Goiânia ([O Hoje](https://ohoje.com/2025/03/23/falsa-campanha-tenta-arrecadar-r-100-mil-para-reconstrucao-de-igreja-em-goiania/)). A igreja negou qualquer arrecadação online. Por isso o app precisa ser o canal oficial e verificável de contribuição.

## Princípios de UX

Nove princípios decidem os casos difíceis; quando dois conflitarem, vale o que vem primeiro na tabela.

| Princípio | Na prática |
| --- | --- |
| Confiança antes de tudo | Dinheiro e dados com transparência: nome e CNPJ de quem recebe, motivo de cada dado pedido, consentimento claro. |
| A célula no centro | Próximo encontro, presença e conversa da célula ficam a um toque, como o culto. |
| Menos toques no que é frequente | Ver aviso, contribuir, abrir ingresso, ler a Bíblia e confirmar presença: no máximo dois toques a partir do Início. |
| Acolher quem chega | Visitante usa sem conta (agenda, Bíblia, avisos públicos, achar célula). A conta só é pedida ao inscrever-se ou contribuir. |
| Para todas as idades | Texto dinâmico até os tamanhos de acessibilidade, alvos de toque de 44 pt, contraste AA e nada dito só por cor. |
| Conteúdo primeiro | Barra de abas flutuante que encolhe ao rolar; títulos grandes; controles discretos sobre o conteúdo. |
| Linguagem da igreja | "Minha célula", "Contribuir", "Pedidos de oração". Nunca "módulo", "cadastro" ou "transação" na tela do membro. |
| Respeito à atenção | Notificações por categoria, sem rolagem infinita e sem contadores de vaidade. O mural termina em "Você está em dia". |
| Nativo em cada sistema | Mesma marca nos dois; no iPhone, componentes do iOS, e no Android, os equivalentes Material. Tudo funciona com internet fraca. |

## Públicos e papéis

Dez papéis cobrem a igreja; uma pessoa pode ter vários, e cada tela mostra só o que o papel dela precisa.

### Personas de referência

São pessoas hipotéticas, para testar cada decisão de tela:

- **Dona Lúcia, 64 anos, membro antiga.** Android simples, letra grande. Quer avisos, Bíblia e contribuir sem medo de golpe.
- **Rafael, 27 anos, líder de célula.** iPhone. Quer fazer a chamada em segundos, acompanhar visitantes e falar com a célula.
- **Ana, 34 anos, tesoureira voluntária.** Notebook e celular. Quer fechar o caixa do culto, conferir os Pix e prestar contas sem planilha.
- **João, 19 anos, visitante.** Chegou pelo Instagram. Quer o horário do culto e uma célula perto de casa, sem criar conta.
- **Pastor da igreja local.** Quer a visão geral, aprovar o que é dele e falar com todos quando for urgente.

### Papéis e permissões

| Papel | O que vê | O que faz | Onde |
| --- | --- | --- | --- |
| Visitante (sem conta) | Agenda pública, Bíblia, avisos públicos, células por bairro e dia | Inscreve-se em evento aberto; pede para conhecer uma célula | App |
| Membro | Comunidade, sua célula, seus dados, suas contribuições, ingressos e cursos | Contribui, compra, comenta, pede oração | App |
| Líder de célula | Membros e visitantes da sua célula | Chamada, relatório, avisos à célula, modera a conversa da célula | App |
| Supervisor | Números das células que acompanha | Acompanha relatórios, apoia multiplicações | App e painel |
| Líder de ministério | Membros do ministério | Avisos e eventos do ministério | App e painel |
| Equipe de evento | Lista de inscritos do evento | Check-in por QR, inclusive sem internet | App (modo equipe) |
| Secretaria | Cadastro completo | Aprova cadastros, cria eventos e cursos, emite certificados | Painel |
| Tesouraria | Financeiro completo e contribuições nominais | Lança, confere, fecha o culto, presta contas | Painel; resumo no app |
| Pastor | Visão geral e relatórios | Aprova despesas, envia avisos urgentes, define regras | App e painel |
| Moderação | Denúncias da comunidade e do chat | Oculta conteúdo, bloqueia usuários, responde quem denunciou | Painel; fila no app |

Três regras valem para todos os papéis:

- **Valor de dízimo é da tesouraria.** Por padrão, só ela vê quanto cada pessoa deu; líderes veem participação, nunca valores. A liderança pode ampliar isso para o pastor.
- **Papel vale por igreja.** A mesma pessoa pode ser membro em Goianira e líder em outra Videira, sem misturar dados.
- **Menores de 18 anos ficam vinculados a um responsável.** Não recebem mensagem direta de adultos fora da família.

## Arquitetura e navegação

O membro navega por cinco abas fixas; secretaria, tesouraria e pastores fazem o trabalho pesado no painel web; os dois usam o mesmo servidor.

```mermaid
flowchart TB
  app["App do membro e do líder<br/>iPhone e Android<br/>Início · Bíblia · Comunidade · Agenda · Você"]
  web["Painel web<br/>secretaria, tesouraria, pastores e moderação<br/>Membros · Financeiro · Eventos · Cursos · Loja · Avisos"]
  srv["Servidor · Supabase<br/>Banco por igreja, com dados isolados por regras<br/>Login sem senha: SMS, WhatsApp e Apple<br/>Arquivos e mídia: fotos, PDFs e áudios<br/>Funções do servidor: Pix confirmado e avisos"]
  ext["Serviços externos<br/>Provedor Pix: cobranças<br/>YouVersion: texto bíblico<br/>APNs e FCM: notificações<br/>WhatsApp oficial: disparos"]
  app -- "dados e login" --> srv
  web -- "gestão" --> srv
  srv --> ext
```

| Aba | O que tem |
| --- | --- |
| Início | Avisos fixados, próximo culto, contribuir, versículo do dia |
| Bíblia | Leitor e busca, plano de leitura, desafio do dia, quiz da pregação |
| Comunidade | Minha célula, achar célula, mural e oração, conversas |
| Agenda | Cultos e eventos, ingresso com QR, cursos, check-in da equipe |
| Você | Carteirinha, contribuições, pedidos da loja, ajustes e conta |

Ferramentas de líder aparecem dentro das telas, sem abas extras.

O app e o painel nunca falam direto com os serviços externos: o servidor confirma o Pix, busca o texto bíblico e dispara as notificações.

**Regras de navegação**

- **Contribuir, Loja e Conversas não são abas.** A Apple orienta usar abas para navegar, não para ações, e evitar a aba "Mais" ([Apple](https://developer.apple.com/design/human-interface-guidelines/tab-bars.md)).
- **As abas nunca somem nem mudam por papel.** O líder encontra "Fazer chamada" na célula, "Check-in" no evento e "Novo aviso" no Início.
- **A barra flutua e encolhe ao rolar.** Tocar na aba atual volta ao topo.
- **Busca dentro de cada aba** (Bíblia, Agenda, Comunidade), sem aba de busca separada.
- **Folhas para tarefas curtas** (Contribuir, filtros, inscrição) e telas empilhadas para conteúdo (evento, curso, célula).
- **Todo conteúdo tem link próprio.** Aviso, evento, versículo e ingresso abrem direto na tela certa quando compartilhados pelo WhatsApp.
- **Contador vermelho só para o crítico:** conversas não lidas e aviso urgente.

**Visitante sem conta** vê Início, Bíblia, Agenda e "Achar célula". Comunidade e Você mostram um convite claro para entrar, nunca uma tela vazia.

**Painel web:** menu lateral com Membros e células, Financeiro, Eventos, Cursos, Loja, Avisos, Moderação e Ajustes da igreja (marca, cores e papéis). Feito para computador, mas funciona no tablet.

## Módulo 1 — Membros e células

Este módulo é a base de todos os outros: quem é quem, a que célula pertence e em que etapa da caminhada está.

**No app**

- **Perfil e carteirinha digital:** foto, nome, igreja, célula, situação e um QR. Pode ir para a Carteira do iPhone e do Android.
- **Família:** cônjuge e filhos vinculados. Os pais inscrevem os filhos em eventos e acompanham o que eles fazem no app.
- **Minha célula:** próximo encontro (dia, hora, bairro), líder e anfitrião, confirmar presença, estudo da semana e conversa da célula.
- **Encontrar uma célula:** lista e mapa por bairro, dia e público (jovens, casais, mulheres). O endereço exato só aparece depois que o líder aceita o pedido.
- **Para o líder:** chamada, visitantes a acompanhar, relatório do encontro e histórico de frequência.

**No painel**

- Cadastro completo, importação da planilha atual da igreja e junção de duplicados pelo celular.
- Estrutura com nomes configuráveis, por exemplo Rede › Supervisão › Célula, porque cada Videira pode usar termos próprios.
- Situações configuráveis (visitante, frequentador, membro) e etapas da trilha de crescimento.
- Relatórios de frequência, crescimento por célula e conversão de visitantes em membros.

**Fluxo: do visitante à célula**

1. O visitante lê o QR "Primeira vez aqui?" na entrada ou no telão.
2. Informa nome e WhatsApp em menos de um minuto, sem criar senha.
3. Recebe boas-vindas com o horário de uma célula perto de casa.
4. Um líder é designado e recebe a tarefa de fazer contato no prazo que a igreja definir.
5. Cada passo muda a situação: novo, contatado, visitou a célula, integrado.
6. O supervisor vê em que passo as pessoas param e age ali.

**Decisões de UX**

- **Chamada em uma tela:** nomes grandes, um toque marca presença com vibração leve, e "Adicionar visitante" fica no rodapé. Funciona sem internet e sincroniza depois.
- **Cadastro aos poucos:** para entrar bastam nome e celular. Os outros dados são pedidos quando fazem sentido, como a data de nascimento ao se inscrever no evento de jovens.
- **Entrada sem senha:** código por SMS ou WhatsApp; no iPhone, também "Entrar com a Apple" e chave-senha.
- **O membro atualiza os próprios dados.** Batismo e membresia só mudam pela secretaria.
- **Aniversários** aparecem para a célula apenas se a pessoa permitir.

**Cuidados**

- Endereço de casa e de anfitriões nunca fica público; a lista mostra só o bairro.
- O consentimento de dados acontece na criação da conta (veja Regras externas e riscos).
- A exclusão da conta fica dentro do app, como a App Store exige. O que a contabilidade precisa guardar fica sem o nome da pessoa.

**Fases:** perfil, família, minha célula, achar célula e QR do visitante na Fase 1. Chamada, relatório, consolidação e trilha na Fase 2. Carteira digital e mapa depois.

## Módulo 2 — Avisos importantes

Cada aviso chega só a quem precisa, com o nível de urgência certo, e sai da tela quando perde a validade.

| Nível | Exemplo | Como chega | Quem envia |
| --- | --- | --- | --- |
| Urgente | Culto cancelado, mudança de local | Notificação sensível ao tempo e topo do Início | Pastor |
| Importante | Prazo de inscrição, Santa Ceia | Notificação comum e topo do Início | Pastor, secretaria, líderes de ministério |
| Informativo | Novidades, fotos do culto | Só no Início e no mural, sem notificação | Secretaria e ministérios |

O público pode ser a igreja toda, só membros, só líderes, uma célula, um ministério, uma faixa etária ou os pais das crianças.

**No app**

- Até três avisos fixados no topo do Início, em cartões com ícone e palavra do nível, nunca só cor.
- Botão de ação no próprio aviso: Inscrever-se, Confirmar presença ou Como chegar.
- Lista completa em Avisos, com arquivados e busca.
- Em Ajustes, o membro escolhe as categorias que quer receber. "Urgentes da igreja" já vem ligado, com a explicação do porquê.

**Para quem envia** (painel e app)

- Editor com prévia do aviso no celular, em modo claro e escuro.
- Estimativa de quantas pessoas serão alcançadas antes de enviar.
- Agendamento, data de validade e aprovação do pastor para urgentes.
- Relatório de leitura: quantos abriram e quantos tocaram na ação.

**Decisões de UX**

- **A permissão de notificação é pedida na hora certa.** O pedido vem depois de um ganho claro, como ao se inscrever num evento: "Quer ser avisado se o horário mudar?". O iPhone só pergunta uma vez.
- **Urgente é raro.** O sistema avisa quem envia quando a igreja passa do limite combinado por semana.
- **Texto que cabe na notificação:** título curto e o essencial em duas linhas. O detalhe fica no app.
- **WhatsApp é complemento.** Disparo em massa só pela API oficial do WhatsApp Business (veja Regras externas e riscos).

**Fases:** níveis, públicos, notificação, topo do Início e validade na Fase 1. Leitura, agendamento e aprovação na Fase 2. WhatsApp oficial depois.

## Módulo 3 — Dízimos e ofertas

Contribuir deve levar menos de 30 segundos e não deixar dúvida sobre quem recebe. No lançamento, isso se faz com Pix pago no app do banco.

### Por que Pix fora do app no começo

- A App Store só permite arrecadar doações dentro do app para entidades aprovadas pela Apple. As demais devem coletar fora do app, "como via Safari ou SMS" ([diretriz 3.2.2(iv)](https://developer.apple.com/app-store/review/guidelines/)).
- Entidade aprovada pode arrecadar no app desde que ofereça Apple Pay ([diretriz 3.2.1(vi)](https://developer.apple.com/app-store/review/guidelines/)). Fora dos EUA, a aprovação passa pela Benevity e exige o Apple Developer Program ([Stripe](https://stripe.com/en-br/resources/more/apple-pay-for-nonprofits)).
- O Pix copia-e-cola é pago no app do banco, fora do nosso app. É o caminho mais seguro para começar; confirme com uma consulta ao App Review antes do envio.
- Cartão de crédito fica numa página web segura, aberta no navegador. Apple Pay dentro do app só depois da aprovação, se a Benevity atender igrejas do Brasil.

### O fluxo de contribuir

1. O membro toca "Contribuir" no Início. Abre uma folha sobre a tela atual, sem perder o contexto.
2. Escolhe Dízimo, Oferta ou uma campanha oficial, como a de uma construção.
3. Digita o valor num teclado numérico grande, com centavos automáticos. Dízimo não sugere valores; oferta tem atalhos.
4. Confere quem recebe: nome da igreja e CNPJ, com a frase "Confira este nome no app do seu banco".
5. Toca "Copiar código Pix", o botão principal. O QR fica como opção para pagar por outro aparelho.
6. Paga no banco e volta: a tela mostra "Recebido" quando o banco confirma, com vibração de sucesso e recibo no histórico.

Cada contribuição gera um Pix com identificador próprio. Assim a igreja sabe quem deu e para quê, sem pedir comprovante.

### Dízimo automático

O Pix Automático deixa o membro autorizar no banco um valor máximo, e os débitos acontecem sozinhos. Ele já movimentou R$ 3,5 bilhões em 9,5 milhões de transações no segundo trimestre de 2026 ([Finsiders](https://finsidersbrasil.com.br/giro-noticias/pix-automatico-cresce-no-1o-semestre-de-2026-diz-bc/)). Depende de o provedor de pagamentos da igreja oferecer o recurso. Quem preferir recebe um lembrete mensal no dia que escolher.

### Contribuições no culto

- **Fechamento do culto** no painel: contagem feita por duas pessoas, envelopes identificados, ofertas anônimas e foto do depósito.
- O envelope identificado aparece no histórico do membro, junto com os Pix.
- Maquininha e transferências entram como lançamentos, com a mesma identificação.

### Histórico do membro

Em Você › Minhas contribuições: lista por mês, total do ano, filtro por tipo e recibo de cada contribuição. Só o próprio membro e a tesouraria veem esses valores.

### Confiança e antigolpe

- A chave Pix é sempre o CNPJ da igreja, nunca uma chave pessoal.
- Campanha só existe se criada no painel. O app mostra o selo "Campanha oficial" e, se a igreja quiser, a meta e o arrecadado.
- Uma nota fixa em Contribuir diz que a igreja nunca pede dinheiro por mensagem particular ou vaquinha.
- Nada de pressão: sem lembretes insistentes, sem ranking, sem mostrar quem deu. A linguagem é de gratidão, não de cobrança.

**Fases:** Pix com identificador, histórico, recibo e campanhas na Fase 1. Fechamento do culto, envelopes e Pix Automático na Fase 2. Cartão via web e Apple Pay depois.

## Módulo 4 — Financeiro

O financeiro completo mora no painel web; no celular, tesoureiro e pastor veem o resumo, aprovam despesas e fotografam notas.

**No painel**

- **Contas:** bancos, caixa e o provedor do Pix, cada um com saldo próprio.
- **Plano de contas da igreja,** editável. Receitas: dízimos, ofertas, campanhas, eventos, loja, doações. Despesas: pessoal, manutenção, consumo, missões, ação social, eventos.
- **Centros de custo:** ministérios, eventos e campanhas, para saber quanto cada frente custa.
- **Contas a pagar e a receber,** recorrentes ou não, sempre com anexo da nota ou recibo.
- **Conciliação:** Pix e boletos entram sozinhos pelo provedor; o extrato do banco importado casa o resto.
- **Aprovação em duas etapas:** quem lança não aprova, e valores acima do limite definido pedem o pastor.
- **Orçamento anual** por centro de custo, com previsto e realizado lado a lado.
- **Relatórios:** fluxo de caixa, resultado do mês, por centro de custo e por campanha. Prestação de contas em PDF e planilha para o contador.
- **Histórico de auditoria:** quem fez o quê e quando. Nada se apaga; corrige-se com estorno.

**No app** (tesouraria e pastor)

- **Resumo do mês:** entradas, saídas, saldo por conta e contas que vencem nos próximos dias.
- **Aprovar despesas:** valor, fornecedor, centro de custo e foto da nota. Desliza para aprovar ou recusa com motivo.
- **Lançar despesa pela câmera:** foto da nota, categoria e envio para aprovação.
- **Alertas:** conta vencendo, saldo baixo, campanha que bateu a meta.

**Decisões de UX**

- Valores sempre com R$ e separadores brasileiros. Saída leva sinal de menos e cor, nunca só cor.
- Valor alto pede confirmação com o número repetido por extenso na tela.
- Gráficos usam a paleta de dados validada para daltonismo (veja Cores), com legenda e tabela ao lado.
- Transparência opcional para membros: totais das campanhas e do mês, nunca valores de pessoas.

**Fases:** contas, plano de contas, lançamentos, conciliação do Pix, aprovação e resumo no app na Fase 2. Orçamento, relatórios completos e prestação de contas na Fase 3.

## Módulo 5 — Eventos, ingressos e gastos

Cada evento reúne três lados no mesmo lugar: a inscrição do membro, o check-in da equipe e as contas do evento.

**Para o membro**

- Agenda com cultos, eventos e cursos, com o próximo em destaque.
- Página do evento: capa, data, local com "Como chegar", vagas restantes, preço por lote e quem pode ir.
- Inscrição em até três toques: escolher o ingresso, conferir os dados já preenchidos, pagar ou confirmar.
- A família inteira na mesma inscrição, com os filhos já vinculados.
- Ingresso com QR que abre sem internet, mais "Adicionar à Carteira" e "Adicionar ao Calendário".
- Lembrete na véspera e no dia, com o local. Lista de espera quando lota.

Evento presencial é serviço usado fora do app. Por isso pode ser cobrado com Pix ou cartão, sem a compra dentro do app da Apple ([diretriz 3.1.3(e)](https://developer.apple.com/app-store/review/guidelines/)).

**Para a equipe** (modo equipe no app)

- Leitor contínuo: aponta e passa. Verde com vibração é entrada válida; vermelho mostra o motivo, como "já usado às 19h02".
- Funciona sem internet: a lista é baixada antes e sincroniza depois.
- Busca por nome para quem esqueceu o celular e contador ao vivo de entradas.
- Vários porteiros ao mesmo tempo, sem entrada duplicada.

**Gastos do evento** (painel)

- Orçamento por categoria: local, alimentação, material, transporte e convidados.
- Despesas lançadas no centro de custo do evento, com a nota anexada.
- Resultado: ingressos e patrocínios menos despesas, previsto contra realizado.
- Relatório final com inscritos, presentes, comparecimento e resultado financeiro.

**Cuidados**

- Alergia, restrição alimentar ou remédio (comuns em acampamentos) são dados de saúde, ou seja, sensíveis. Só se pede quando necessário, com consentimento, e se apaga após o evento.
- Menor de idade só se inscreve com autorização do responsável, dada no app.

**Fases:** agenda, inscrição gratuita e paga, ingresso com QR e check-in na Fase 1. Lotes, cupons, lista de espera e gastos do evento na Fase 2. Carteira e acompanhamento ao vivo do evento na tela de bloqueio depois.

## Módulo 6 — Cursos e certificados

Os cursos organizam a caminhada do membro, da primeira visita à liderança, e terminam num certificado que qualquer pessoa pode verificar.

**Dois formatos**

- **Presencial:** matrícula, turmas e horários, chamada na sala, material de apoio e avaliação.
- **Online:** aulas em vídeo, áudio ou texto, um quiz no fim de cada aula e progresso salvo. Dá para baixar e assistir sem internet.

**Trilha de crescimento**

As etapas são configuráveis e seguem uma ordem, como integração, batismo, discipulado e formação de líderes. Cada etapa concluída libera a próxima. O líder da célula vê em que etapa cada pessoa está e sabe quem convidar para a turma seguinte.

**Certificado**

- Emitido sozinho quando o aluno cumpre os critérios do curso, como presença mínima e nota.
- PDF com nome, curso, carga horária, data, assinatura do responsável e um QR de verificação.
- O QR abre uma página pública que confirma se o certificado é autêntico, sem mostrar outros dados.
- Fica em Você › Meus certificados, para baixar ou compartilhar como imagem.

**Cobrança**

- Curso presencial é serviço usado fora do app: Pix ou cartão, sem comissão da Apple ([diretriz 3.1.3(e)](https://developer.apple.com/app-store/review/guidelines/)).
- Curso online pago é conteúdo digital. No Brasil, desde 18/06/2026, pode usar a compra da Apple, um meio alternativo ao lado dela ou um link para site, todos com comissão ([Apple](https://www.apple.com/br/newsroom/2026/06/apple-announces-changes-to-ios-in-brazil/)).
- As taxas anunciadas: 10% ou 21% mais 5% de processamento na compra da Apple, e 15% ou 10% na venda por site. Para menores de 18 anos não há link para site, e o meio alternativo exige controle dos pais.
- Recomendação: cursos online gratuitos no começo. Cobrar só se houver procura, e por turma presencial quando possível.

**Decisões de UX**

- Um cartão "Continuar" no Início quando há aula em andamento.
- Vídeo com legendas e controle de velocidade. O áudio continua com a tela bloqueada, como um podcast.
- Chamada da turma por um QR projetado que muda a cada 30 segundos, para que uma foto dele não valha depois.
- Anel de progresso por curso e por etapa da trilha.

**Fases:** cursos presenciais, matrícula, chamada, trilha e certificado verificável na Fase 2. Cursos online com quiz e uso sem internet na Fase 3.

## Módulo 7 — Loja

A loja vende produtos físicos com retirada na igreja. Isso evita frete e permite cobrar com Pix ou cartão, pois bens físicos ficam fora da compra da Apple ([diretriz 3.1.3(e)](https://developer.apple.com/app-store/review/guidelines/)).

**No app**

- Vitrine por categoria: livros, camisetas, materiais de célula, kits de evento e produtos de campanha.
- Produto com fotos, tamanho e cor, e estoque visível quando está acabando.
- Carrinho e pagamento por Pix, no mesmo fluxo de Contribuir.
- Retirada na igreja: aviso "Pronto para retirar" e um QR mostrado no balcão.
- Pré-venda para camiseta de evento, com prazo de pedido e data de entrega.
- O kit do evento pode ser escolhido na própria inscrição, como o tamanho da camiseta do acampamento.
- Meus pedidos em Você, com a situação de cada um.

**No painel**

- Produtos, variações, preços e estoque, com entrada de mercadoria.
- Pedidos por situação: pago, separado, retirado.
- Relatório de vendas, com a receita indo direto para o financeiro.

**Decisões de UX**

- Poucos produtos e fotos grandes valem mais que um catálogo cheio.
- O balcão confere a retirada lendo o QR com o mesmo leitor do check-in de eventos.
- Esgotado não some da vitrine: aparece como "Esgotado", com opção de ser avisado na reposição.

**Fases:** catálogo, Pix, retirada, pré-venda e estoque na Fase 3. Frete e cartão depois, se houver procura.

## Módulo 8 — Comunidade (rede social)

A comunidade é o mural da igreja, não uma rede social aberta: o conteúdo oficial vem primeiro, e os membros participam com moderação.

**O que tem**

- **Mural:** publicações da igreja e dos ministérios, álbuns de fotos de cultos e eventos, testemunhos aprovados.
- **Pedidos de oração:** o membro escolhe quem vê (igreja toda, só a célula ou só os pastores) e pode ficar anônimo para a igreja.
- **"Estou orando":** um toque avisa o autor que alguém ora por ele. O autor pode marcar "Respondido" e contar o testemunho.
- **Reações da casa,** como "Amém" e "Orando", no lugar de curtidas.
- **Comentários** ligados ou desligados por publicação.
- **Aniversários da semana,** só de quem permitiu.

**Moderação obrigatória**

Apps com conteúdo de usuários precisam de filtro do que é ofensivo, denúncia com resposta rápida, bloqueio de usuários e contato publicado ([diretriz 1.2](https://developer.apple.com/app-store/review/guidelines/)). Por isso:

- O texto e as imagens passam por um filtro automático antes de aparecer.
- "Denunciar" e "Bloquear" ficam no menu de toda publicação, comentário e perfil.
- As primeiras publicações de um membro novo esperam aprovação.
- A fila de moderação fica no painel e no app dos moderadores, com prazo de resposta definido pela igreja.
- O contato da igreja aparece em Você › Ajuda.

**Decisões de UX**

- **Sem rolagem infinita.** O mural mostra os últimos dias e termina em "Você está em dia".
- **Sem placar de popularidade.** O único contador visível é o de pessoas orando.
- **Fotos com respeito:** crianças só com autorização, e qualquer pessoa pode pedir "remover minha foto".
- **Menores protegidos:** perfil de menor não aparece para adultos de fora da sua célula ou ministério.

**Fases:** mural só com publicações oficiais na Fase 2; sem conteúdo de membros, ele não depende da moderação. Pedidos de oração, comentários e testemunhos na Fase 3, com a moderação pronta antes.

## Módulo 9 — Chat

O chat existe para o que o WhatsApp não faz bem: conversas presas à célula, ao ministério e ao evento, com regras de proteção. Ele fica em Comunidade › Conversas, num balão no topo com contador.

**Tipos de conversa**

- **Célula:** um grupo criado sozinho para cada célula. Quem entra ou sai da célula entra ou sai do grupo, e o líder modera.
- **Ministério e equipe de evento:** grupos que se arquivam quando o evento termina.
- **Canal do líder:** só o líder escreve; os demais leem e reagem.
- **Fale com a pastoral:** conversa privada com a equipe pastoral, com fila e responsável.
- **Mensagem direta entre adultos:** opcional, e cada pessoa pode desligar.

**Recursos**

Texto, foto, áudio, responder, reagir, mencionar, fixar mensagem, silenciar conversa e apagar a própria mensagem. Denúncia e bloqueio ficam no menu de cada mensagem, como pede a [diretriz 1.2](https://developer.apple.com/app-store/review/guidelines/).

**Proteção**

- Menor de idade não troca mensagem direta com adulto de fora da família.
- Grupo com menores tem sempre ao menos dois líderes adultos.
- Moderadores só abrem conversas denunciadas, e o histórico fica guardado pelo prazo que a igreja definir.

**Por que vem depois**

Chat em tempo real custa caro: servidor, mídia, moderação e suporte. E os grupos de WhatsApp das células já existem. No começo, a tela da célula ganha só o botão "Abrir grupo no WhatsApp".

**Fases:** botão do grupo de WhatsApp na Fase 1. Chat da célula e "Fale com a pastoral" na Fase 3. Ministérios, eventos e mensagem direta depois.

## Módulo 10 — Bíblia e quiz

A Bíblia é o motivo diário para abrir o app; o quiz transforma a leitura e a pregação em assunto da célula.

### O texto precisa de licença

| Caminho | O que oferece | Atenção |
| --- | --- | --- |
| [YouVersion Platform](https://learnofchrist.com/resources/youversion-platform-services) | API e SDK gratuitos, inclusive para React Native (Expo); mais de mil versões | Cada versão tem licença própria para guardar, citar e território; não autoriza treinar IA |
| [api.bible](https://www.biblica.com/?p=17437) | Licença Express da Biblica sem royalties | Vale para app não comercial e sem recursos de IA; a plataforma pode cobrar taxa |
| Licença direta com a SBB | ARA, ARC e NTLH têm direitos da Sociedade Bíblica do Brasil | Distribuir sem autorização não é permitido ([relato no fórum OpenLP](https://discuss.openlp.org/d/1747-almeida-revista-e-atualizada)) |

Antes de construir, confirme quais versões em português a chave do app libera e se elas podem ficar no aparelho para uso sem internet. Se o app virar produto vendido a igrejas, confirme também se segue "não comercial".

### O leitor

- Fonte serifada, tamanho ajustável e temas Claro, Sépia e Escuro, independentes do tema do celular.
- Navegação rápida por grade de livros e capítulos, e busca por palavra ou referência, como "Jo 3.16".
- Toque longo no versículo: copiar, marcar em cinco cores, anotar ou compartilhar como imagem com a marca da igreja.
- Planos de leitura com lembrete no horário escolhido, inclusive o plano do mês da igreja.
- Versículo do dia no Início e num widget da tela inicial.
- Pregação do domingo: as referências do sermão abrem direto no leitor, com espaço para anotações.
- Áudio quando a versão licenciada tiver.

### O quiz

- **Desafio do dia:** de 3 a 5 perguntas, uma vez por dia, com sequência de dias. Perder a sequência não pune; o app só convida a recomeçar.
- **Quiz da pregação:** perguntas sobre a mensagem do domingo, liberadas depois do culto.
- **Por livro e tema,** em três níveis.
- **Quiz ao vivo na célula:** o líder projeta e todos respondem no celular.
- **Ranking só dentro da célula, e opcional.** Nada de placar da igreja toda.
- **Toda resposta ensina:** explicação curta e a referência, que abre no leitor.

As perguntas são escritas pela liderança. IA pode sugerir rascunhos, sempre revisados por uma pessoa, e nunca a partir de texto de versão cuja licença proíba IA.

**Fases:** leitor, versões licenciadas, busca, marcadores e versículo do dia na Fase 1. Planos, desafio do dia, quiz da pregação e widget na Fase 2. Quiz ao vivo e áudio depois.

## Cores: paletas clara e escura

As cores saem do logo da Videira: verde para ações, magenta para destaques e grafite para texto. Cada cor tem versão clara, escura e de alto contraste, e os 343 pares testados nos quatro temas passaram.

![Tela Início do app nos modos claro e escuro, com a paleta Videira aplicada](img/telas-claro-escuro.png)

A tela Início com os tokens aplicados, nos modos claro e escuro. O conteúdo é fictício, só para mostrar as cores em uso.

### Origem no logo

Verde #009846, magenta #B5298C, grafite #2B2A29 e cinza-ardósia #556C6B ([logo](https://whatthelogo.com/logo/videira/205386)). Os códigos vêm de fonte pública; confirme com o manual de marca da igreja antes de fechar.

### As decisões

- **O verde do logo não serve para texto.** Ele tem 3,76:1 sobre o branco, e texto pede 4,5:1. Fica para logo, ilustração e títulos grandes.
- **Verde acessível para ações:** #007434 no claro (5,92:1 no branco) e #44BF6A no escuro (8,91:1 no preto). É o mesmo verde, um tom abaixo ou acima.
- **Botão principal com texto branco nos dois modos,** como no iPhone. No escuro, o fundo #00873D dá 4,63:1 ao texto branco.
- **Neutros com a claridade dos cinzas do iOS** e um toque do cinza-ardósia do logo, para o app parecer nativo e ainda da Videira.
- **Magenta só para destaque:** ao vivo, versículo do dia, campanhas e conquistas do quiz. Nunca para erro nem para botões.
- **Estados sempre com ícone e palavra:** sucesso, atenção, erro e informação.
- **Alto contraste:** quem ativa "Aumentar contraste" no iPhone recebe versões com 7:1 ou mais.

### Tokens principais

| Token | Uso | Claro | Escuro |
| --- | --- | --- | --- |
| `bg-base` | Fundo de telas simples, como o leitor | #FFFFFF | #000000 |
| `bg-grouped` | Fundo de listas agrupadas e do Início | #EFF4F4 | #000000 |
| `bg-elevated` | Cartões, listas e folhas | #FFFFFF | #1A1D1D |
| `bg-elevated-2` | Campos e blocos dentro de cartões | #EFF4F4 | #2A2D2D |
| `label-primary` | Texto principal | #2B2A29 | #F1F4F4 |
| `label-secondary` | Texto de apoio | #465B5A | #A4B6B5 |
| `label-tertiary` | Placeholder e dicas | #556C6B | #889897 |
| `icon-subtle` | Setas e ícones sem texto ao lado | #7E8D8C | #6E7A79 |
| `tint` | Links, ícones ativos, aba selecionada | #007434 | #44BF6A |
| `fill-primary` | Botão principal, texto branco | #007434 | #00873D |
| `tint-soft` | Botão secundário e chips | #E3F0E9 | #223D2C |
| `accent-magenta` | Destaques | #B5298C | #FC6FCC |
| `fill-magenta` | Selo "AO VIVO", texto branco | #B5298C | #C63C9B |
| `status-warning` | Atenção | #975D00 | #E79000 |
| `status-danger` | Erro (texto e ícone) | #CA2425 | #FF7C70 |
| `status-info` | Informação | #006BC2 | #59A9FF |
| `separator` | Linhas entre itens | #C8CDCD | #353939 |

A lista completa, com escalas de tons, fundos suaves, alto contraste, tipografia e dez componentes com prévia ao vivo, está no [Design System da Videira Goianira](https://claude.ai/artifact/JZwnmAy8YWugftJt8DXCp7) (cópia neste repositório: [design-system](../design-system/README.md)).

### Leitura da Bíblia

| Tema | Fundo | Texto | Contraste |
| --- | --- | --- | --- |
| Claro | #FFFFFF | #2B2A29 | 14,33:1 |
| Sépia | #F7EFE0 | #3F3324 | 10,75:1 |
| Escuro | #0D1010 | #DADFDF | 14,20:1 |

Os marcadores de versículo têm cinco cores por tema, e o texto sobre eles mantém pelo menos 4,5:1.

### Gráficos

Seis cores em ordem fixa: verde, magenta, azul, âmbar, violeta e água. No claro: #009846, #B5298C, #2279DB, #A76C00, #7F61D5, #008F8F. No escuro: #23A653, #D94EAC, #388CF0, #BE7C00, #9074E9, #00A0A0. A ordem foi validada por simulação de daltonismo nos dois modos; uma sétima categoria vira "Outros".

### Como foi verificado

Um script calculou o contraste WCAG de 343 pares nos quatro temas (claro, escuro e os dois de alto contraste): texto com 4,5:1 ou mais, bordas e ícones com 3:1 ou mais, alto contraste com 7:1 ou mais. Nenhum falhou.

## Tipografia, ícones, movimento e recursos do iPhone

O app usa a fonte e os ícones do sistema para parecer nativo, e reserva uma fonte serifada para a leitura e os momentos de marca.

### Tipografia

- **Interface:** fonte do sistema, SF Pro no iPhone e Roboto no Android, sempre com Texto Dinâmico.
- **Leitura e marca:** serifa Literata, de licença aberta, na Bíblia, no versículo do dia e em títulos especiais. Ela conversa com a serifa do logo.

| Estilo | Tamanho / entrelinha (pt) | Peso no app | Uso |
| --- | --- | --- | --- |
| Título grande | 34 / 41 | Negrito | Topo de cada aba |
| Título 1 | 28 / 34 | Negrito | Telas de detalhe |
| Título 2 | 22 / 28 | Negrito | Seções |
| Título 3 | 20 / 25 | Seminegrito | Cartões de destaque |
| Destaque | 17 / 22 | Seminegrito | Nomes em listas e botões |
| Corpo | 17 / 22 | Regular | Texto |
| Chamada | 16 / 21 | Regular | Texto auxiliar em cartões |
| Subtítulo | 15 / 20 | Regular | Metadados |
| Rodapé | 13 / 18 | Regular | Datas e legendas |
| Legenda | 12 / 16 | Regular | Selos |
| Leitura bíblica | 19 / 30 | Literata Regular | Texto bíblico, ajustável |

Os tamanhos são os do iPhone no tamanho de letra padrão. Todos crescem até os tamanhos de acessibilidade, e linhas viram colunas quando a letra fica grande.

### Ícones

| Aba | iPhone (SF Symbols) | Android (Material Symbols) |
| --- | --- | --- |
| Início | house.fill | home |
| Bíblia | book.closed.fill | menu\_book |
| Comunidade | person.3.fill | groups |
| Agenda | calendar | calendar\_month |
| Você | person.crop.circle.fill | account\_circle |

A Apple recomenda símbolos preenchidos na barra de abas e rótulos de uma palavra ([Apple](https://developer.apple.com/design/human-interface-guidelines/tab-bars.md)). O ícone do app usa o símbolo das três folhas do logo, preparado em camadas para as aparências clara, escura e tingida do iOS.

### Movimento e vibração

- Transições do próprio sistema: empurrar, folha e zoom. Nada de animação longa feita à mão.
- "Reduzir movimento" e "Reduzir transparência" são respeitados em todas as telas.
- Vibração em só três momentos: sucesso (Pix recebido, entrada válida), erro (ingresso inválido) e seleção (marcar presença).

### Liquid Glass no iOS 27

No iOS 27, cada pessoa ajusta o Liquid Glass de "ultra claro" a "totalmente tingido" ([Cult of Mac](https://www.cultofmac.com/news/liquid-glass-changes-ios-27-macos-27)). Por isso o app não desenha vidro próprio: usa as barras e botões do sistema, e o conteúdo é testado nos dois extremos.

### Acessibilidade

- VoiceOver: todo botão tem nome falado, toda imagem tem descrição, e a ordem de leitura segue a tela.
- Alvos de toque de 44 × 44 pt ou mais.
- Nada é dito só por cor; sempre ícone e palavra.
- Vídeos com legenda; áudios de curso com transcrição quando houver.
- Antes de cada versão, as telas principais são testadas com a maior letra e com o VoiceOver ligado.

### Recursos nativos e o equivalente no Android

| Recurso do iPhone | Uso no app | No Android |
| --- | --- | --- |
| Barra de abas flutuante | Cinco abas que encolhem ao rolar | Barra de navegação Material |
| Folhas com alturas | Contribuir, filtros, detalhes rápidos | Bottom sheet |
| Menu de toque longo | Versículo, aviso, evento | Menu de toque longo |
| Widgets | Versículo do dia, próximo culto ou evento | Widgets |
| Carteira | Ingresso e carteirinha | Google Carteira |
| Atividade ao Vivo e Ilha Dinâmica | Culto ao vivo agora; dia do evento | Notificação fixa |
| Notificação sensível ao tempo | Só avisos urgentes | Canal de alta prioridade |
| Entrar com a Apple e chave-senha | Entrada rápida e privada | Google e chave-senha |
| Atalhos e Siri | "Abrir meu ingresso", "Versículo do dia" | Atalhos do app |
| Calendário e Mapas | Adicionar evento; Como chegar | Os mesmos |

## Regras externas e riscos

Os maiores riscos não são técnicos: são regras da App Store, a LGPD e a confiança dos membros. Cada um já tem resposta no desenho.

| Risco | O que diz a regra | Resposta no app |
| --- | --- | --- |
| Doações na App Store | Sem aprovação da Apple, doação é coletada fora do app ([3.2.2(iv)](https://developer.apple.com/app-store/review/guidelines/)) | Pix pago no app do banco; consulta ao App Review antes do envio |
| Conteúdo de membros | Filtro, denúncia, bloqueio e contato publicado ([1.2](https://developer.apple.com/app-store/review/guidelines/)) | Moderação pronta antes de abrir mural e chat aos membros |
| Exclusão de conta | Quem cria conta no app precisa poder excluí-la no app ([5.1.1(v)](https://developer.apple.com/app-store/review/guidelines/)) | "Excluir conta" em Você › Ajustes |
| Login social | Login do Google exige uma alternativa equivalente com foco em privacidade ([4.8](https://developer.apple.com/app-store/review/guidelines/)) | "Entrar com a Apple" ao lado do Google |
| Vendas digitais no Brasil | Cursos online pagos têm comissão; menores não recebem link de compra ([Apple](https://www.apple.com/br/newsroom/2026/06/apple-announces-changes-to-ios-in-brazil/)) | Cursos online gratuitos no começo |
| Dado religioso | Lista de membros já é dado sensível ([Migalhas](https://www.migalhas.com.br/depeso/339566/a-profissionalizacao-para-a-protecao-das-comunidades-religiosas)); base indicada: consentimento específico e destacado ([Confidata](https://confidata.com.br/blog/lgpd-associacoes-ongs-terceiro-setor)) | Tela de consentimento clara, acesso por papel, só os dados necessários |
| Dados de crianças | Consentimento de pais ou responsáveis; o ECA Digital (Lei 15.211/2025) reforça isso desde março de 2026 ([Confidata](https://confidata.com.br/blog/lgpd-associacoes-ongs-terceiro-setor)) | Perfil do menor ligado ao responsável, que autoriza no app |
| Licença da Bíblia | Versões têm donos e regras de uso | YouVersion Platform ou licença direta (veja o Módulo 10) |
| WhatsApp não oficial | Uso em escala expõe o número a banimento permanente ([Clint](https://www.useclint.com/blog/riscos-whatsapp-nao-oficial-2026/)) | Disparos só pela API oficial do WhatsApp Business |
| Golpes com o nome da igreja | Já houve vaquinha falsa com o nome da Videira, em 2025 | Canal oficial, CNPJ visível e aviso fixo em Contribuir |
| Banco pausado | O Supabase pausa projetos gratuitos após 7 dias de pouca atividade ([Supabase](https://supabase.com/docs/guides/platform/free-project-pausing)) | Produção em plano pago e backups próprios |

Três riscos dependem de pessoas, não de regras:

- **Uso da marca:** o logo da Videira é marca registrada. O uso no app precisa de autorização da liderança da rede.
- **Adesão:** app que ninguém instala não serve. Lançamento célula por célula, com QR no culto e entrada sem senha.
- **Voluntários:** moderação e tesouraria dependem de pessoas. Papéis claros, filas com prazo e mais de uma pessoa por função.

Esta análise não substitui orientação jurídica: a parte de LGPD deve passar por um advogado antes do lançamento.

## Tecnologia recomendada

A pilha recomendada aproveita o que já se usa em outros projetos (React, TypeScript, Supabase) e entrega componentes nativos de verdade no iPhone e no Android.

| Camada | Escolha | Por quê |
| --- | --- | --- |
| App iPhone e Android | React Native com Expo e Expo Router | As abas nativas usam o Liquid Glass no iOS 26+ e as abas Material no Android ([Expo](https://docs.expo.dev/router/advanced/native-tabs/)) |
| Painel web | TanStack Start, shadcn/ui e Tailwind | Mesma base e componentes já conhecidos |
| Servidor e banco | Supabase: Postgres, Auth, Storage, Realtime e Edge Functions | Dados separados por igreja com políticas de linha; login por telefone; tempo real para o chat |
| Pagamentos | Provedor brasileiro com Pix por cobrança, aviso automático de pagamento e Pix Automático | Compare taxas e confirme o Pix Automático antes de escolher |
| Bíblia | YouVersion Platform | Tem SDK para React Native com Expo ([análise](https://learnofchrist.com/resources/youversion-platform-services)) |
| Notificações | Expo Notifications (APNs e FCM) | Um envio para os dois sistemas, com categorias |
| WhatsApp | API oficial do WhatsApp Business para disparos | Evita o banimento do número da igreja |

**Três limites técnicos que confirmam o desenho**

- As abas nativas do Expo aceitam no máximo cinco no Android e não podem ser adicionadas ou removidas em tempo de uso ([Expo](https://docs.expo.dev/router/advanced/native-tabs/)). Por isso todos veem as mesmas cinco abas, e as ferramentas de líder aparecem dentro das telas.
- Com FlatList, "voltar ao topo" e "encolher ao rolar" não funcionam nas abas nativas ([Expo](https://docs.expo.dev/router/advanced/native-tabs/)). As listas principais precisam ser testadas com isso em mente.
- Produção fica em plano pago do Supabase, com backups próprios, para nunca repetir a pausa do projeto antigo.

**Uma igreja agora, várias depois**

- Toda tabela tem o identificador da igreja, e as políticas do banco isolam os dados de cada uma.
- As cores vêm dos tokens de cada igreja, carregados pelo app. Trocar de igreja não exige outro código.
- A App Store recusa apps feitos de modelo comercial, a menos que o próprio dono do conteúdo publique. A alternativa aceita é um único app que reúna todos os clientes, com escolha na entrada ([diretriz 4.2.6](https://developer.apple.com/app-store/review/guidelines/)).
- Na prática: a Videira Goianira publica em conta própria de organização na Apple e no Google. Para várias igrejas, o caminho é um app único com escolha da igreja, ou cada igreja publicando o seu.

**FlowCore**

O CRM do FlowCore pode cuidar do contato com visitantes na consolidação. Como ele usa uma API não oficial do WhatsApp, use um número dedicado e volume baixo; avisos para a igreja toda vão pela API oficial.

## Fases de entrega e métricas

A entrega vem em quatro fases, e cada uma só começa quando a anterior cumpre um critério de uso, não uma data.

| Fase | Foco | O que entra | Para passar à próxima |
| --- | --- | --- | --- |
| 0 | Fundação | Design System, login sem senha, cadastro e papéis, dados por igreja, painel básico | **Piloto:** teste com 10 a 15 membros reais |
| 1 | Lançamento | Início e avisos, eventos e ingressos, Bíblia e busca, contribuir com Pix, minha célula | **Adoção:** metade das células usando o app |
| 2 | Cuidado e gestão | Chamada e relatório, consolidação, financeiro, cursos e certificados, mural oficial e quiz | **Moderação:** regras e moderadores prontos antes |
| 3 | Comunidade | Pedidos de oração, comentários, chat da célula, loja, cursos online | — |

Depois: Carteira, Atividade ao Vivo, quiz ao vivo, mensagens diretas e outras Videiras.

A Fase 1 coloca no ar o que todo membro usa toda semana. Mural com membros e chat esperam a moderação estar pronta.

### Métricas de sucesso

São pontos de partida; ajuste as metas depois dos primeiros 60 dias com números reais.

| Métrica | Meta sugerida | Como medir |
| --- | --- | --- |
| Membros ativos no mês | 60% dos membros até o 3º mês | Contas ativas dividido pelos membros do cadastro |
| Avisos importantes abertos em 24 h | 70% | Aberturas dividido pelos destinatários |
| Tempo para contribuir | Menos de 30 s | Do toque em Contribuir até copiar o código Pix |
| Células com chamada na semana | 80% a partir da Fase 2 | Células com chamada dividido pelas células ativas |
| Visitantes contatados no prazo | 90% | Contatos no prazo dividido pelos visitantes novos |
| Check-in no evento | Menos de 3 s por pessoa | Da leitura do QR até a confirmação |
| Sessões sem travamento | 99,5% ou mais | Relatórios de falha das lojas |
| Nota nas lojas | 4,7 ou mais | App Store e Google Play |

## Decisões em aberto para a liderança

Doze decisões são da igreja, não do desenvolvedor; as cinco primeiras travam a Fase 1.

- [ ] Autorização para usar o nome e o logo da Videira no app, e o manual de marca oficial para confirmar as cores.
- [ ] CNPJ e conta da igreja para o Pix, e a escolha do provedor de pagamentos.
- [ ] Conta de organização da igreja na Apple e no Google Play, em nome da igreja.
- [ ] Quais versões da Bíblia a igreja quer, e se aceita as que a YouVersion Platform liberar.
- [ ] Quem vê valores individuais de dízimo: só a tesouraria ou também o pastor titular.
- [ ] Nomes usados na Videira Goianira para a hierarquia das células e para as etapas da trilha de crescimento.
- [ ] Quem cuida da consolidação e em quanto tempo o visitante deve ser contatado.
- [ ] Quem pode enviar avisos urgentes e quantos por semana.
- [ ] Regras da comunidade (o que se pode publicar) e quem modera.
- [ ] Política para fotos de crianças e para dados de menores.
- [ ] Se haverá cursos ou eventos pagos no primeiro ano.
- [ ] Um advogado ou encarregado de dados para revisar a parte de LGPD antes do lançamento.

## Fontes

Páginas consultadas em 18/11/2026.

- [Logo da Videira e suas cores](https://whatthelogo.com/logo/videira/205386) — WhatTheLogo
- [Videira celebra 25 anos com 50 mil fiéis no Serra Dourada](https://ohoje.com/2024/09/08/videira-celebra-25-anos-com-50-mil-fieis-no-serra-dourada/) — O Hoje
- [Falsa campanha tenta arrecadar R$ 100 mil para reconstrução de igreja](https://ohoje.com/2025/03/23/falsa-campanha-tenta-arrecadar-r-100-mil-para-reconstrucao-de-igreja-em-goiania/) — O Hoje
- [Videira Curitiba](https://apps.apple.com/br/app/id6744039353) — App Store
- [Videira BR](https://appgoblin.info/apps/br.org.igrejavideiraembelfordroxo.appEK2808) — AppGoblin
- [Sistemas operacionais móveis no Brasil](https://gs.statcounter.com/os-market-share/mobile/brazil) — StatCounter
- [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) — Apple
- [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars.md) — Apple Human Interface Guidelines
- [Apple anuncia mudanças no iOS no Brasil](https://www.apple.com/br/newsroom/2026/06/apple-announces-changes-to-ios-in-brazil/) — Apple Newsroom, 18/06/2026
- [Liquid Glass changes in iOS 27](https://www.cultofmac.com/news/liquid-glass-changes-ios-27-macos-27) — Cult of Mac
- [Apple Pay for nonprofits](https://stripe.com/en-br/resources/more/apple-pay-for-nonprofits) — Stripe
- [Pix Automático cresce no 1º semestre de 2026](https://finsidersbrasil.com.br/giro-noticias/pix-automatico-cresce-no-1o-semestre-de-2026-diz-bc/) — Finsiders Brasil
- [YouVersion Platform Services](https://learnofchrist.com/resources/youversion-platform-services) — Learn of Christ
- [Licenciamento de traduções](https://www.biblica.com/?p=17437) — Biblica
- [Almeida Revista e Atualizada](https://discuss.openlp.org/d/1747-almeida-revista-e-atualizada) — Fórum OpenLP
- [A profissionalização para a proteção das comunidades religiosas](https://www.migalhas.com.br/depeso/339566/a-profissionalizacao-para-a-protecao-das-comunidades-religiosas) — Migalhas
- [LGPD para associações, ONGs e terceiro setor](https://confidata.com.br/blog/lgpd-associacoes-ongs-terceiro-setor) — Confidata
- [Riscos do WhatsApp não oficial em 2026](https://www.useclint.com/blog/riscos-whatsapp-nao-oficial-2026/) — Clint
- [Project Pausing](https://supabase.com/docs/guides/platform/free-project-pausing) — Supabase
- [Native tabs](https://docs.expo.dev/router/advanced/native-tabs/) — Expo
