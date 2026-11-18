-- Videira Goianira — tabelas.
-- Dinheiro em centavos (bigint). Datas do calendário em date; momentos em timestamptz.
-- Toda tabela tem igreja_id: os dados de cada igreja ficam separados pelas políticas de linha (próxima migration).

create type public.papel as enum ('pastor', 'tesouraria', 'secretaria', 'lider_celula', 'equipe_evento', 'comunicacao', 'admin');
create type public.situacao_pessoa as enum ('membro', 'frequentador', 'visitante', 'inativo');
create type public.tipo_lancamento as enum ('entrada', 'saida', 'transferencia');
create type public.situacao_lancamento as enum ('aguardando_pagamento', 'para_aprovar', 'aprovado', 'pago', 'conciliado', 'recusado', 'cancelado');
create type public.forma_pagamento as enum ('pix', 'dinheiro', 'cartao', 'transferencia', 'boleto');
create type public.tipo_conta as enum ('banco', 'pix', 'caixa');
create type public.situacao_evento as enum ('rascunho', 'publicado', 'encerrado', 'cancelado');
create type public.situacao_inscricao as enum ('aguardando_pagamento', 'confirmada', 'cancelada', 'lista_espera');
create type public.autorizacao_responsavel as enum ('nao_precisa', 'pendente', 'autorizada');
create type public.tipo_aviso as enum ('informativo', 'importante', 'urgente');
create type public.publico_aviso as enum ('todos', 'celula', 'grupo');
create type public.tipo_agenda as enum ('culto', 'celulas', 'evento', 'curso');

create table public.igrejas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  nome_curto text not null,
  cidade text not null,
  uf char(2) not null,
  cnpj text not null,
  endereco text not null default '',
  chave_pix text not null,
  nome_recebedor_pix text not null,
  cidade_pix text not null,
  fuso text not null default 'America/Sao_Paulo',
  criado_em timestamptz not null default now()
);

create table public.celulas (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  nome text not null,
  publico text not null default 'Todos',
  dia_semana smallint not null check (dia_semana between 0 and 6),
  horario time not null,
  bairro text not null,
  -- Endereço da casa: só para quem é da célula (ver a função minha_celula e buscar_celulas).
  endereco text not null default '',
  whatsapp_grupo text,
  ativa boolean not null default true,
  criado_em timestamptz not null default now()
);

create table public.pessoas (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  usuario_id uuid references auth.users (id) on delete set null,
  nome text not null check (length(trim(nome)) > 0),
  -- Só dígitos, com DDI: 5562999997735 (igual ao campo phone do Supabase Auth).
  telefone text check (telefone ~ '^55[0-9]{10,11}$'),
  email text,
  nascimento date,
  bairro text,
  situacao public.situacao_pessoa not null default 'visitante',
  membro_desde date,
  etapa_trilha text,
  familia_id uuid,
  celula_id uuid references public.celulas (id) on delete set null,
  ultima_presenca timestamptz,
  contatado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (igreja_id, telefone),
  unique (igreja_id, usuario_id)
);
create index pessoas_igreja_situacao on public.pessoas (igreja_id, situacao);
create index pessoas_usuario on public.pessoas (usuario_id);
create index pessoas_celula on public.pessoas (celula_id);

create table public.papeis_pessoa (
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  papel public.papel not null,
  primary key (pessoa_id, papel)
);
create index papeis_pessoa_igreja on public.papeis_pessoa (igreja_id, papel);

create table public.preferencias (
  pessoa_id uuid primary key references public.pessoas (id) on delete cascade,
  diretorio boolean not null default true,
  aniversario boolean not null default false,
  fotos boolean not null default false,
  avisos_whatsapp boolean not null default false,
  avisos_push boolean not null default true,
  atualizado_em timestamptz not null default now()
);

-- Histórico de consentimentos: só cresce, nunca muda (LGPD: prova de quando a pessoa aceitou ou recusou).
create table public.consentimentos (
  id bigint generated always as identity primary key,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  finalidade text not null,
  aceito boolean not null,
  versao_termo text not null,
  registrado_em timestamptz not null default now()
);
create index consentimentos_pessoa on public.consentimentos (pessoa_id, registrado_em desc);

create table public.celula_lideres (
  celula_id uuid not null references public.celulas (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  primary key (celula_id, pessoa_id)
);
create index celula_lideres_pessoa on public.celula_lideres (pessoa_id);

create table public.encontros (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  celula_id uuid not null references public.celulas (id) on delete cascade,
  data date not null,
  horario time not null,
  local text,
  estudo_titulo text,
  estudo_resumo text,
  chamada_feita_em timestamptz,
  chamada_por uuid references public.pessoas (id) on delete set null,
  unique (celula_id, data)
);

create table public.presencas (
  encontro_id uuid not null references public.encontros (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  confirmou boolean not null default false,
  -- null: a chamada ainda não foi feita.
  presente boolean,
  visitante boolean not null default false,
  primary key (encontro_id, pessoa_id)
);
create index presencas_pessoa on public.presencas (pessoa_id);

create table public.pedidos_celula (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  celula_id uuid not null references public.celulas (id) on delete cascade,
  pessoa_id uuid references public.pessoas (id) on delete set null,
  nome text not null,
  telefone text not null,
  situacao text not null default 'novo' check (situacao in ('novo', 'aceito', 'recusado')),
  criado_em timestamptz not null default now()
);

create table public.contas (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  nome text not null,
  tipo public.tipo_conta not null,
  saldo_inicial bigint not null default 0,
  ativa boolean not null default true
);

create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  nome text not null,
  tipo text not null check (tipo in ('entrada', 'saida')),
  -- Chave fixa usada pelo app (dizimos, ofertas, campanhas, eventos): o nome pode mudar à vontade.
  chave text,
  unique (igreja_id, chave)
);

create table public.centros_custo (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  nome text not null,
  ativo boolean not null default true,
  chave text,
  unique (igreja_id, chave)
);

create table public.orcamentos (
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  mes char(7) not null check (mes ~ '^[0-9]{4}-[0-9]{2}$'),
  categoria_id uuid not null references public.categorias (id) on delete cascade,
  previsto bigint not null check (previsto >= 0),
  primary key (igreja_id, mes, categoria_id)
);

create table public.eventos (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  titulo text not null check (length(trim(titulo)) > 0),
  publico text not null default 'Toda a igreja',
  descricao text not null default '',
  inicio timestamptz not null,
  fim timestamptz not null,
  local text not null default '',
  observacao_chegada text,
  idade_min integer,
  idade_max integer,
  vagas integer check (vagas > 0),
  inscricoes_ate date,
  exige_inscricao boolean not null default true,
  situacao public.situacao_evento not null default 'rascunho',
  mostrar_na_agenda boolean not null default true,
  centro_id uuid references public.centros_custo (id) on delete set null,
  lista_espera boolean not null default false,
  aceita_pix boolean not null default true,
  aceita_cartao boolean not null default false,
  perguntas jsonb not null default '[]',
  orcamento jsonb not null default '[]',
  presentes_contados integer,
  criado_por_id uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (fim >= inicio)
);
create index eventos_igreja_inicio on public.eventos (igreja_id, inicio);

-- O endereço do evento aparece só para quem se inscreveu (e para a equipe): tabela à parte, com política própria.
create table public.eventos_enderecos (
  evento_id uuid primary key references public.eventos (id) on delete cascade,
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  endereco text not null
);

create table public.evento_lotes (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references public.eventos (id) on delete cascade,
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  nome text not null,
  preco bigint not null check (preco >= 0),
  vale_ate date,
  ordem smallint not null default 1
);

create table public.inscricoes (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  evento_id uuid not null references public.eventos (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  nome text not null,
  idade integer,
  valor bigint not null default 0,
  situacao public.situacao_inscricao not null,
  autorizacao public.autorizacao_responsavel not null default 'nao_precisa',
  autorizado_por text,
  -- Respostas comuns (como o tamanho da camiseta). Dados de saúde ficam em inscricao_saude.
  respostas jsonb not null default '{}',
  codigo text not null unique,
  check_in_em timestamptz,
  check_in_por uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now(),
  pago_em timestamptz
);
create unique index inscricoes_uma_por_pessoa on public.inscricoes (evento_id, pessoa_id) where situacao <> 'cancelada';
create index inscricoes_pessoa on public.inscricoes (pessoa_id);

-- Alergias e restrições: dado de saúde, só para a equipe do evento, apagado depois do evento.
create table public.inscricao_saude (
  inscricao_id uuid primary key references public.inscricoes (id) on delete cascade,
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  texto text not null,
  consentido_em timestamptz not null default now()
);

create table public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  tipo public.tipo_lancamento not null,
  valor bigint not null check (valor > 0),
  data date not null,
  descricao text not null check (length(trim(descricao)) > 0),
  detalhe text,
  categoria_id uuid references public.categorias (id) on delete restrict,
  centro_id uuid references public.centros_custo (id) on delete restrict,
  conta_id uuid references public.contas (id) on delete restrict,
  conta_destino_id uuid references public.contas (id) on delete restrict,
  situacao public.situacao_lancamento not null,
  forma public.forma_pagamento,
  comprovante_nome text,
  comprovante_caminho text,
  comprovante_tamanho bigint,
  contribuinte_id uuid references public.pessoas (id) on delete set null,
  evento_id uuid references public.eventos (id) on delete set null,
  reembolsar_para_id uuid references public.pessoas (id) on delete set null,
  estorno_de_id uuid unique references public.lancamentos (id) on delete restrict,
  estornado_em timestamptz,
  criado_por_id uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now(),
  aprovado_por_id uuid references public.pessoas (id) on delete set null,
  aprovado_em timestamptz,
  recusa_motivo text,
  txid text unique,
  rubrica text,
  check (tipo <> 'transferencia' or (conta_id is not null and conta_destino_id is not null and conta_id <> conta_destino_id))
);
create index lancamentos_igreja_data on public.lancamentos (igreja_id, data desc);
create index lancamentos_situacao on public.lancamentos (igreja_id, situacao);
create index lancamentos_contribuinte on public.lancamentos (contribuinte_id);
create index lancamentos_evento on public.lancamentos (evento_id);

-- Tudo o que acontece com um lançamento: quem fez, o quê e quando. Nada se apaga.
create table public.historico (
  id bigint generated always as identity primary key,
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  tabela text not null,
  registro_id uuid not null,
  acao text not null,
  autor_id uuid references public.pessoas (id) on delete set null,
  autor_nome text not null default 'Sistema',
  em timestamptz not null default now(),
  dados jsonb
);
create index historico_registro on public.historico (registro_id, em);

create table public.avisos (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  tipo public.tipo_aviso not null default 'informativo',
  titulo text not null check (length(trim(titulo)) > 0),
  texto text not null check (length(trim(texto)) > 0),
  publico public.publico_aviso not null default 'todos',
  celula_id uuid references public.celulas (id) on delete cascade,
  grupo text,
  evento_id uuid references public.eventos (id) on delete set null,
  autor_id uuid references public.pessoas (id) on delete set null,
  autor_nome text not null default '',
  origem text,
  publicado_em timestamptz not null default now(),
  expira_em timestamptz,
  criado_em timestamptz not null default now(),
  check (publico <> 'celula' or celula_id is not null),
  check (publico <> 'grupo' or grupo is not null)
);
create index avisos_igreja_publicado on public.avisos (igreja_id, publicado_em desc);

create table public.avisos_lidos (
  aviso_id uuid not null references public.avisos (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  lido_em timestamptz not null default now(),
  primary key (aviso_id, pessoa_id)
);

create table public.agenda (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  tipo public.tipo_agenda not null default 'culto',
  titulo text not null,
  inicio timestamptz not null,
  fim timestamptz,
  local text not null default '',
  observacao text
);
create index agenda_igreja_inicio on public.agenda (igreja_id, inicio);

create table public.versiculos_do_dia (
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  data date not null,
  referencia text not null,
  texto text not null,
  versao text not null,
  capitulo text not null,
  primary key (igreja_id, data)
);

create table public.marcadores (
  id uuid primary key default gen_random_uuid(),
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  referencia text not null,
  texto text not null default '',
  cor text not null default 'amarelo' check (cor in ('amarelo', 'verde', 'azul', 'rosa', 'laranja')),
  criado_em timestamptz not null default now(),
  unique (pessoa_id, referencia)
);

create table public.push_tokens (
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  token text not null,
  plataforma text not null check (plataforma in ('ios', 'android', 'web')),
  atualizado_em timestamptz not null default now(),
  primary key (pessoa_id, token)
);
