-- Contas a pagar (em aberto, parceladas e mensais), dízimo da família e recibo.

-- ===================================================================== família
create table public.familias (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  responsavel_id uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now()
);
alter table public.pessoas add constraint pessoas_familia foreign key (familia_id) references public.familias (id) on delete set null;
create index pessoas_familia_idx on public.pessoas (familia_id);
create index familias_igreja on public.familias (igreja_id);

-- ===================================================================== contas mensais
create table public.contas_fixas (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  descricao text not null check (length(trim(descricao)) > 0),
  detalhe text,
  dia smallint not null check (dia between 1 and 31),
  inicio date not null,
  fim date,
  categoria_id uuid references public.categorias (id) on delete restrict,
  centro_id uuid references public.centros_custo (id) on delete restrict,
  conta_id uuid references public.contas (id) on delete restrict,
  forma public.forma_pagamento,
  -- Até este valor, os próximos meses já nascem aprovados.
  valor_aprovado bigint,
  aprovado_por_id uuid references public.pessoas (id) on delete set null,
  criado_por_id uuid references public.pessoas (id) on delete set null,
  criado_em timestamptz not null default now()
);
create index contas_fixas_igreja on public.contas_fixas (igreja_id);

-- Cada reajuste vale de um dia em diante. O que venceu antes fica como estava.
create table public.contas_fixas_valores (
  conta_fixa_id uuid not null references public.contas_fixas (id) on delete cascade,
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  a_partir date not null,
  valor bigint not null check (valor > 0),
  primary key (conta_fixa_id, a_partir)
);

alter table public.lancamentos
  add column vencimento date,
  add column pago_em date,
  add column serie_id uuid,
  add column parcela smallint,
  add column total_parcelas smallint,
  add column conta_fixa_id uuid references public.contas_fixas (id) on delete restrict,
  add column competencia char(7),
  add column em_familia boolean not null default false,
  -- Quem era da família no dia: mudar a família depois não mexe no passado.
  add column familia_ids uuid[],
  add column familiares text[];
create unique index lancamentos_conta_do_mes on public.lancamentos (conta_fixa_id, competencia) where conta_fixa_id is not null;
create index lancamentos_serie on public.lancamentos (serie_id) where serie_id is not null;
create index lancamentos_familia_idx on public.lancamentos using gin (familia_ids);

alter table public.familias enable row level security;
alter table public.contas_fixas enable row level security;
alter table public.contas_fixas_valores enable row level security;
-- Só leitura: as mudanças passam pelas funções abaixo.
create policy familias_ler on public.familias for select to authenticated using (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'tesouraria', 'admin'));
create policy contas_fixas_ler on public.contas_fixas for select to authenticated using (public.tenho_papel(igreja_id, 'tesouraria', 'pastor', 'admin'));
create policy contas_fixas_valores_ler on public.contas_fixas_valores for select to authenticated using (public.tenho_papel(igreja_id, 'tesouraria', 'pastor', 'admin'));
revoke all on public.familias, public.contas_fixas, public.contas_fixas_valores from anon, authenticated;
grant select on public.familias, public.contas_fixas, public.contas_fixas_valores to authenticated;

drop policy lancamentos_ler on public.lancamentos;
create policy lancamentos_ler on public.lancamentos for select to authenticated using (
  public.tenho_papel(igreja_id, 'tesouraria', 'pastor', 'admin')
  or contribuinte_id = public.minha_pessoa(igreja_id)
  or public.minha_pessoa(igreja_id) = any (familia_ids)
  or criado_por_id = public.minha_pessoa(igreja_id)
  or reembolsar_para_id = public.minha_pessoa(igreja_id)
  or (evento_id is not null and tipo = 'saida' and public.tenho_papel(igreja_id, 'secretaria', 'equipe_evento'))
);

-- ===================================================================== gatilhos
create or replace function public.lancamentos_antes()
returns trigger language plpgsql set search_path = '' as $$
declare
  eu uuid;
begin
  if not public.escrita_do_usuario() then
    return new;
  end if;
  eu := public.minha_pessoa(new.igreja_id);
  if new.pago_em is not null and new.pago_em > public.hoje_na_igreja(new.igreja_id) then
    raise exception 'O pagamento não pode ter data futura.';
  end if;
  if new.pago_em is not null and new.conta_id is null then
    raise exception 'Escolha de qual conta saiu o dinheiro.';
  end if;
  if tg_op = 'INSERT' then
    new.criado_por_id := eu;
    new.criado_em := now();
    new.aprovado_por_id := null;
    new.aprovado_em := null;
    new.estorno_de_id := null;
    new.estornado_em := null;
    new.recusa_motivo := null;
    new.txid := null;
    new.serie_id := null;
    new.parcela := null;
    new.total_parcelas := null;
    new.conta_fixa_id := null;
    new.competencia := null;
    -- Toda saída lançada pede aprovação de outra pessoa.
    if new.tipo = 'saida' then
      new.situacao := 'para_aprovar';
      new.vencimento := coalesce(new.vencimento, new.data);
      new.contribuinte_id := null;
      new.em_familia := false;
    else
      new.vencimento := null;
      new.pago_em := null;
      if new.situacao not in ('pago', 'conciliado') then
        new.situacao := 'pago';
      end if;
      if new.tipo = 'entrada' and new.contribuinte_id is null
         and exists (select 1 from public.categorias c where c.id = new.categoria_id and c.chave = 'dizimos') then
        raise exception 'Todo dízimo tem uma pessoa ou uma família. Escolha quem deu.';
      end if;
    end if;
    return new;
  end if;

  if old.estorno_de_id is not null then
    raise exception 'Estornos não se editam.';
  end if;
  if new.igreja_id <> old.igreja_id
     or new.criado_por_id is distinct from old.criado_por_id
     or new.criado_em is distinct from old.criado_em
     or new.aprovado_por_id is distinct from old.aprovado_por_id
     or new.aprovado_em is distinct from old.aprovado_em
     or new.estorno_de_id is distinct from old.estorno_de_id
     or new.estornado_em is distinct from old.estornado_em
     or new.recusa_motivo is distinct from old.recusa_motivo
     or new.txid is distinct from old.txid
     or (new.serie_id, new.parcela, new.total_parcelas, new.conta_fixa_id, new.competencia, new.em_familia, new.familia_ids, new.familiares)
        is distinct from (old.serie_id, old.parcela, old.total_parcelas, old.conta_fixa_id, old.competencia, old.em_familia, old.familia_ids, old.familiares) then
    raise exception 'Esses campos só mudam pelas funções da tesouraria (aprovar, recusar, estornar).';
  end if;

  if old.situacao in ('para_aprovar', 'aguardando_pagamento') then
    if new.situacao <> old.situacao then
      raise exception 'Use Aprovar ou Recusar.';
    end if;
    return new;
  end if;

  if (new.tipo, new.valor, new.data, new.descricao, new.detalhe, new.categoria_id, new.centro_id, new.conta_id,
      new.conta_destino_id, new.forma, new.contribuinte_id, new.evento_id, new.reembolsar_para_id, new.vencimento, new.pago_em)
     is distinct from
     (old.tipo, old.valor, old.data, old.descricao, old.detalhe, old.categoria_id, old.centro_id, old.conta_id,
      old.conta_destino_id, old.forma, old.contribuinte_id, old.evento_id, old.reembolsar_para_id, old.vencimento, old.pago_em) then
    raise exception 'Depois de aprovado, o lançamento não muda: corrija com um estorno.';
  end if;
  if new.situacao <> old.situacao and not (old.situacao = 'pago' and new.situacao = 'conciliado') then
    raise exception 'Use Marcar como paga. Direto na tabela, só se confere o que já foi pago.';
  end if;
  return new;
end $$;

-- Dízimo da família: um valor só. Grava quem participa dele no dia.
create or replace function public.lancamentos_familia()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  p public.pessoas;
begin
  new.familia_ids := null;
  new.familiares := null;
  if new.contribuinte_id is not null then
    select * into p from public.pessoas x where x.id = new.contribuinte_id;
    if p.igreja_id is distinct from new.igreja_id then
      raise exception 'Pessoa não encontrada.';
    end if;
  end if;
  if new.em_familia then
    select array_agg(x.id order by x.nome), array_agg(x.nome order by x.nome) into new.familia_ids, new.familiares
    from public.pessoas x where p.familia_id is not null and x.familia_id = p.familia_id and x.id <> p.id;
    if new.familia_ids is null then
      raise exception 'A família ainda não está cadastrada. A secretaria faz isso na ficha da pessoa.';
    end if;
  end if;
  return new;
end $$;
create trigger lancamentos_familia before insert on public.lancamentos
for each row execute function public.lancamentos_familia();

create or replace function public.lancamentos_historico()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_autor uuid;
  v_nome text;
  v_acao text;
begin
  if current_setting('videira.semente', true) = 'sim' then
    return new;
  end if;
  v_autor := public.minha_pessoa(new.igreja_id);
  select p.nome into v_nome from public.pessoas p where p.id = v_autor;
  if tg_op = 'INSERT' then
    if new.conta_fixa_id is not null then
      v_autor := null;
      v_nome := 'Sistema';
    end if;
    v_acao := case
      when new.conta_fixa_id is not null then 'lançou a conta do mês'
      when new.estorno_de_id is not null then 'criou o estorno'
      when new.situacao = 'aguardando_pagamento' then 'gerou o Pix pelo app'
      when new.situacao = 'para_aprovar' then 'lançou e pediu aprovação'
      else 'criou' end;
  elsif new.valor is distinct from old.valor and new.conta_fixa_id is not null then
    v_acao := 'mudou o valor da conta mensal';
  elsif new.situacao is distinct from old.situacao then
    v_acao := case
      when new.situacao = 'aprovado' and old.situacao = 'pago' then 'voltou para em aberto'
      when new.situacao = 'aprovado' or (new.situacao = 'pago' and old.situacao = 'para_aprovar')
        then case when new.valor > 100000 then 'aprovou (acima de R$ 1.000,00)' else 'aprovou' end
      when new.situacao = 'recusado' then 'recusou' || coalesce(': ' || new.recusa_motivo, '')
      when new.situacao = 'pago' then 'marcou como paga'
      when new.situacao = 'conciliado' then case when old.situacao = 'aguardando_pagamento' then 'Pix confirmado' else 'conciliou com o extrato' end
      when new.situacao = 'cancelado' then 'cancelou'
      else 'mudou a situação' end;
  elsif new.estornado_em is not null and old.estornado_em is null then
    return new;
  elsif new.comprovante_caminho is distinct from old.comprovante_caminho then
    v_acao := 'anexou a nota';
  else
    v_acao := 'editou';
  end if;
  insert into public.historico (igreja_id, tabela, registro_id, acao, autor_id, autor_nome)
  values (new.igreja_id, 'lancamentos', new.id, v_acao, v_autor, coalesce(v_nome, 'Sistema'));
  return new;
end $$;

-- ===================================================================== contribuição, família e recibo
drop function public.contribuir(uuid, text, bigint, text);
create function public.contribuir(p_igreja uuid, p_categoria text, p_valor bigint, p_campanha text default null, p_em_familia boolean default false)
returns public.lancamentos language plpgsql security definer set search_path = '' as $$
declare
  pid uuid := public.minha_pessoa(p_igreja);
  chave_categoria text := case p_categoria when 'dizimo' then 'dizimos' when 'oferta' then 'ofertas' when 'campanha' then 'campanhas' end;
  l public.lancamentos;
begin
  if pid is null then
    raise exception 'Entre na sua conta para contribuir.';
  end if;
  if chave_categoria is null then
    raise exception 'Escolha dízimo, oferta ou campanha.';
  end if;
  if p_valor is null or p_valor < 100 then
    raise exception 'O valor mínimo é R$ 1,00.';
  end if;
  insert into public.lancamentos (igreja_id, tipo, valor, data, descricao, detalhe, categoria_id, centro_id, conta_id,
                                  situacao, forma, contribuinte_id, criado_por_id, txid, em_familia)
  values (
    p_igreja, 'entrada', p_valor, public.hoje_na_igreja(p_igreja),
    case p_categoria when 'dizimo' then 'Dízimo' when 'oferta' then 'Oferta' else coalesce(nullif(trim(p_campanha), ''), 'Campanha') end,
    'Pelo app',
    (select c.id from public.categorias c where c.igreja_id = p_igreja and c.chave = chave_categoria),
    (select c.id from public.centros_custo c where c.igreja_id = p_igreja and c.chave = case when p_categoria = 'campanha' then 'missoes' else 'igreja' end),
    (select c.id from public.contas c where c.igreja_id = p_igreja and c.tipo = 'pix' and c.ativa order by c.nome limit 1),
    'aguardando_pagamento', 'pix', pid, pid, public.gerar_txid(), p_categoria = 'dizimo' and coalesce(p_em_familia, false)
  )
  returning * into l;
  return l;
end $$;

-- Só devolve o nome a quem já pode ver a contribuição.
create function public.nome_no_recibo(p_lancamento uuid)
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  l public.lancamentos;
  eu uuid;
begin
  select * into l from public.lancamentos where id = p_lancamento;
  eu := public.minha_pessoa(l.igreja_id);
  if eu is null or not (l.contribuinte_id = eu or coalesce(eu = any (l.familia_ids), false) or public.tenho_papel(l.igreja_id, 'tesouraria', 'pastor', 'admin')) then
    raise exception 'Contribuição não encontrada.';
  end if;
  return (select p.nome from public.pessoas p where p.id = l.contribuinte_id);
end $$;

create function public.ver_familia(p_igreja uuid, p_pessoa uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  eu uuid := public.minha_pessoa(p_igreja);
  alvo uuid := coalesce(p_pessoa, eu);
  f public.familias;
begin
  if eu is null then
    raise exception 'Entre na sua conta para continuar.';
  end if;
  if alvo <> eu and not public.tenho_papel(p_igreja, 'secretaria', 'pastor', 'tesouraria', 'admin') then
    raise exception 'Só a liderança vê a família de outra pessoa.';
  end if;
  select x.* into f from public.familias x join public.pessoas p on p.familia_id = x.id where p.id = alvo and x.igreja_id = p_igreja;
  if not found then
    return null;
  end if;
  return jsonb_build_object('id', f.id, 'responsavel_id', f.responsavel_id,
    'pessoas', (select jsonb_agg(jsonb_build_object('id', p.id, 'nome', p.nome) order by p.nome) from public.pessoas p where p.familia_id = f.id));
end $$;

create function public.salvar_familia(p_responsavel uuid, p_pessoas uuid[])
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.pessoas;
  fid uuid;
  outros uuid[];
  ocupado text;
begin
  select * into r from public.pessoas where id = p_responsavel for update;
  if not found or not public.tenho_papel(r.igreja_id, 'secretaria', 'pastor', 'admin') then
    raise exception 'Só a secretaria e os pastores mudam a família.';
  end if;
  fid := r.familia_id;
  select coalesce(array_agg(distinct x), '{}') into outros from unnest(p_pessoas) x where x <> r.id;
  if (select count(*) from public.pessoas p where p.id = any (outros) and p.igreja_id = r.igreja_id) <> cardinality(outros) then
    raise exception 'Pessoa não encontrada.';
  end if;
  select p.nome into ocupado from public.pessoas p where p.id = any (outros) and p.familia_id is not null and p.familia_id is distinct from fid limit 1;
  if ocupado is not null then
    raise exception '% já está em outra família.', ocupado;
  end if;
  if cardinality(outros) = 0 then
    delete from public.familias where id = fid;
    return;
  end if;
  if fid is null then
    insert into public.familias (igreja_id, responsavel_id) values (r.igreja_id, r.id) returning id into fid;
  else
    update public.familias set responsavel_id = r.id where id = fid;
    update public.pessoas set familia_id = null where familia_id = fid and id <> r.id and not (id = any (outros));
  end if;
  update public.pessoas set familia_id = fid where id = r.id or id = any (outros);
end $$;

-- ===================================================================== contas a pagar
create function public.valor_da_conta(p_conta uuid, p_data date)
returns bigint language sql stable security definer set search_path = '' as $$
  select v.valor from public.contas_fixas_valores v where v.conta_fixa_id = p_conta
  order by (v.a_partir <= p_data) desc, case when v.a_partir <= p_data then v.a_partir end desc, v.a_partir limit 1;
$$;

-- Lança as contas mensais deste mês e do próximo. Rodar de novo não repete.
create function public.gerar_contas_do_mes(p_igreja uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  hoje date := public.hoje_na_igreja(p_igreja);
begin
  if not public.tenho_papel(p_igreja, 'tesouraria', 'pastor', 'admin') then
    raise exception 'As contas são da tesouraria e dos pastores.';
  end if;
  insert into public.lancamentos (igreja_id, tipo, valor, data, vencimento, descricao, detalhe, categoria_id, centro_id, conta_id, forma,
                                  situacao, criado_por_id, aprovado_por_id, aprovado_em, conta_fixa_id, competencia)
  select c.igreja_id, 'saida', v.valor, d.dia, d.dia, c.descricao, c.detalhe, c.categoria_id, c.centro_id, c.conta_id, c.forma,
         case when v.ok then 'aprovado' else 'para_aprovar' end::public.situacao_lancamento, c.criado_por_id,
         case when v.ok then c.aprovado_por_id end, case when v.ok then now() end, c.id, to_char(d.dia, 'YYYY-MM')
  from public.contas_fixas c
  cross join lateral generate_series(date_trunc('month', c.inicio), date_trunc('month', hoje) + interval '1 month', interval '1 month') m
  cross join lateral (select (m + (least(c.dia, extract(day from m + interval '1 month' - interval '1 day')::int) - 1) * interval '1 day')::date as dia) d
  cross join lateral (select x.valor, coalesce(x.valor <= c.valor_aprovado, false) as ok from (select public.valor_da_conta(c.id, d.dia) as valor) x) v
  where c.igreja_id = p_igreja and d.dia >= c.inicio and (c.fim is null or d.dia <= c.fim)
  on conflict (conta_fixa_id, competencia) where conta_fixa_id is not null do nothing;
end $$;

create function public.conferir_conta(p_igreja uuid, p_valor bigint, p_vencimento date, p_descricao text)
returns void language plpgsql stable set search_path = '' as $$
begin
  if not public.tenho_papel(p_igreja, 'tesouraria', 'admin') then
    raise exception 'Só a tesouraria faz lançamentos.';
  end if;
  if p_valor is null or p_valor <= 0 then
    raise exception 'Informe um valor maior que zero.';
  end if;
  if p_vencimento is null then
    raise exception 'Informe o vencimento.';
  end if;
  if coalesce(trim(p_descricao), '') = '' then
    raise exception 'Escreva a descrição.';
  end if;
end $$;

create function public.lancar_parcelado(
  p_igreja uuid, p_valor bigint, p_vencimento date, p_descricao text, p_parcelas integer, p_detalhe text default null,
  p_categoria uuid default null, p_centro uuid default null, p_conta uuid default null, p_forma public.forma_pagamento default null)
returns setof public.lancamentos language plpgsql security definer set search_path = '' as $$
declare
  serie uuid := gen_random_uuid();
begin
  perform public.conferir_conta(p_igreja, p_valor, p_vencimento, p_descricao);
  if p_parcelas is null or p_parcelas not between 2 and 60 then
    raise exception 'Escolha de 2 a 60 parcelas.';
  end if;
  if p_valor < p_parcelas then
    raise exception 'O valor é pequeno demais para tantas parcelas.';
  end if;
  return query
  insert into public.lancamentos (igreja_id, tipo, valor, data, vencimento, descricao, detalhe, categoria_id, centro_id, conta_id, forma,
                                  situacao, criado_por_id, serie_id, parcela, total_parcelas)
  select p_igreja, 'saida', p_valor / p_parcelas + case when n = 1 then p_valor % p_parcelas else 0 end,
         (p_vencimento + (n - 1) * interval '1 month')::date, (p_vencimento + (n - 1) * interval '1 month')::date,
         trim(p_descricao), nullif(trim(p_detalhe), ''), p_categoria, p_centro, p_conta, p_forma, 'para_aprovar', public.minha_pessoa(p_igreja), serie, n, p_parcelas
  from generate_series(1, p_parcelas) n
  returning *;
end $$;

create function public.criar_conta_fixa(
  p_igreja uuid, p_valor bigint, p_vencimento date, p_descricao text, p_detalhe text default null,
  p_categoria uuid default null, p_centro uuid default null, p_conta uuid default null, p_forma public.forma_pagamento default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  novo uuid;
begin
  perform public.conferir_conta(p_igreja, p_valor, p_vencimento, p_descricao);
  if p_vencimento < public.hoje_na_igreja(p_igreja) - 31 then
    raise exception 'O primeiro vencimento pode ser no máximo um mês atrás.';
  end if;
  insert into public.contas_fixas (igreja_id, descricao, detalhe, dia, inicio, categoria_id, centro_id, conta_id, forma, criado_por_id)
  values (p_igreja, trim(p_descricao), nullif(trim(p_detalhe), ''), extract(day from p_vencimento), p_vencimento, p_categoria, p_centro, p_conta, p_forma, public.minha_pessoa(p_igreja))
  returning id into novo;
  insert into public.contas_fixas_valores (conta_fixa_id, igreja_id, a_partir, valor) values (novo, p_igreja, p_vencimento, p_valor);
  perform public.gerar_contas_do_mes(p_igreja);
  return novo;
end $$;

create function public.reajustar_conta_fixa(p_id uuid, p_valor bigint, p_a_partir date)
returns void language plpgsql security definer set search_path = '' as $$
declare
  c public.contas_fixas;
  eu uuid;
  ok boolean;
begin
  select * into c from public.contas_fixas where id = p_id for update;
  if not found or not public.tenho_papel(c.igreja_id, 'tesouraria', 'admin') then
    raise exception 'Só a tesouraria reajusta uma conta.';
  end if;
  if p_valor is null or p_valor <= 0 then
    raise exception 'Informe o novo valor.';
  end if;
  if p_a_partir is null or p_a_partir < c.inicio then
    raise exception 'O reajuste não pode começar antes da primeira conta.';
  end if;
  perform public.gerar_contas_do_mes(c.igreja_id);
  eu := public.minha_pessoa(c.igreja_id);
  ok := coalesce(p_valor <= c.valor_aprovado, false);
  delete from public.contas_fixas_valores where conta_fixa_id = p_id and a_partir >= p_a_partir;
  insert into public.contas_fixas_valores (conta_fixa_id, igreja_id, a_partir, valor) values (p_id, c.igreja_id, p_a_partir, p_valor);
  update public.contas_fixas set criado_por_id = eu where id = p_id;
  update public.lancamentos l set valor = p_valor, criado_por_id = eu,
    situacao = case when ok then 'aprovado' else 'para_aprovar' end::public.situacao_lancamento,
    aprovado_por_id = case when ok then c.aprovado_por_id end, aprovado_em = case when ok then coalesce(l.aprovado_em, now()) end
  where l.conta_fixa_id = p_id and l.situacao in ('para_aprovar', 'aprovado') and l.pago_em is null and l.estornado_em is null and l.vencimento >= p_a_partir;
end $$;

create function public.encerrar_conta_fixa(p_id uuid, p_ultimo date)
returns void language plpgsql security definer set search_path = '' as $$
declare
  c public.contas_fixas;
begin
  select * into c from public.contas_fixas where id = p_id for update;
  if not found or not public.tenho_papel(c.igreja_id, 'tesouraria', 'admin') then
    raise exception 'Só a tesouraria encerra uma conta.';
  end if;
  if p_ultimo is null then
    raise exception 'Informe o último dia.';
  end if;
  update public.contas_fixas set fim = p_ultimo where id = p_id;
  update public.lancamentos set situacao = 'cancelado'
  where conta_fixa_id = p_id and situacao in ('para_aprovar', 'aprovado') and pago_em is null and estornado_em is null and vencimento > p_ultimo;
end $$;

create function public.marcar_paga(p_id uuid, p_data date, p_conta uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  l public.lancamentos;
  conta uuid;
begin
  select * into l from public.lancamentos where id = p_id for update;
  if not found or not public.tenho_papel(l.igreja_id, 'tesouraria', 'admin') then
    raise exception 'Só a tesouraria marca como paga.';
  end if;
  if l.situacao = 'para_aprovar' then
    raise exception 'Esta despesa ainda espera aprovação.';
  end if;
  if l.tipo <> 'saida' or l.situacao <> 'aprovado' or l.estornado_em is not null then
    raise exception 'Esta conta não está em aberto.';
  end if;
  if p_data is null or p_data > public.hoje_na_igreja(l.igreja_id) then
    raise exception 'O pagamento não pode ter data futura.';
  end if;
  select c.id into conta from public.contas c where c.id = coalesce(p_conta, l.conta_id) and c.igreja_id = l.igreja_id;
  if conta is null then
    raise exception 'Escolha de qual conta saiu o dinheiro.';
  end if;
  update public.lancamentos set situacao = 'pago', vencimento = coalesce(vencimento, data), pago_em = p_data, data = p_data, conta_id = conta where id = p_id;
end $$;

create function public.reabrir_conta(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  l public.lancamentos;
begin
  select * into l from public.lancamentos where id = p_id for update;
  if not found or not public.tenho_papel(l.igreja_id, 'tesouraria', 'admin') then
    raise exception 'Só a tesouraria volta uma conta para em aberto.';
  end if;
  if l.tipo <> 'saida' or l.situacao <> 'pago' or l.estorno_de_id is not null or l.estornado_em is not null then
    raise exception 'Só volta para em aberto a conta paga que ainda não foi conferida.';
  end if;
  update public.lancamentos set situacao = 'aprovado', pago_em = null, data = coalesce(vencimento, data) where id = p_id;
end $$;

-- Aprovar vale para todas as parcelas e, nas contas mensais, para os próximos meses até este valor.
create or replace function public.aprovar_lancamento(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  l public.lancamentos;
  eu uuid;
  total bigint;
begin
  select * into l from public.lancamentos where id = p_id for update;
  if not found then
    raise exception 'Lançamento não encontrado.';
  end if;
  eu := public.minha_pessoa(l.igreja_id);
  if eu is null or not public.tenho_papel(l.igreja_id, 'pastor', 'tesouraria') then
    raise exception 'Só a tesouraria ou um pastor aprova despesas.';
  end if;
  if l.situacao <> 'para_aprovar' then
    raise exception 'Este lançamento não está esperando aprovação.';
  end if;
  if l.criado_por_id = eu then
    raise exception 'Quem lança não aprova. Outra pessoa da liderança precisa aprovar.';
  end if;
  -- Dividir a compra em parcelas não escapa do limite do pastor.
  total := case when l.serie_id is null then l.valor else (select sum(x.valor) from public.lancamentos x where x.serie_id = l.serie_id and x.igreja_id = l.igreja_id) end;
  if total > 100000 and not public.tenho_papel(l.igreja_id, 'pastor') then
    raise exception 'Despesas acima de R$ 1.000,00 precisam de um pastor.';
  end if;
  update public.lancamentos x set situacao = case when x.pago_em is null then 'aprovado' else 'pago' end::public.situacao_lancamento,
    data = coalesce(x.pago_em, x.data), aprovado_por_id = eu, aprovado_em = now()
  where x.igreja_id = l.igreja_id and x.situacao = 'para_aprovar'
    and (x.id = p_id or x.serie_id = l.serie_id or (x.conta_fixa_id = l.conta_fixa_id and x.valor <= l.valor));
  update public.contas_fixas set valor_aprovado = l.valor, aprovado_por_id = eu where id = l.conta_fixa_id;
end $$;

create or replace function public.recusar_lancamento(p_id uuid, p_motivo text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  l public.lancamentos;
  c public.contas_fixas;
  eu uuid;
begin
  select * into l from public.lancamentos where id = p_id for update;
  if not found then
    raise exception 'Lançamento não encontrado.';
  end if;
  eu := public.minha_pessoa(l.igreja_id);
  if eu is null or not public.tenho_papel(l.igreja_id, 'pastor', 'tesouraria') then
    raise exception 'Só a tesouraria ou um pastor recusa despesas.';
  end if;
  if l.situacao <> 'para_aprovar' then
    raise exception 'Este lançamento não está esperando aprovação.';
  end if;
  if l.criado_por_id = eu then
    raise exception 'Quem lança não aprova nem recusa.';
  end if;
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'Diga o motivo, para quem pediu entender.';
  end if;
  select * into c from public.contas_fixas where id = l.conta_fixa_id for update;
  if c.valor_aprovado is not null then
    -- Recusou só o reajuste: a conta continua, com o valor que já estava aprovado.
    delete from public.contas_fixas_valores where conta_fixa_id = c.id and valor > c.valor_aprovado;
    insert into public.historico (igreja_id, tabela, registro_id, acao, autor_id, autor_nome)
    values (l.igreja_id, 'lancamentos', l.id, 'recusou o reajuste: ' || trim(p_motivo), eu, (select p.nome from public.pessoas p where p.id = eu));
    update public.lancamentos x set valor = public.valor_da_conta(c.id, x.vencimento), situacao = 'aprovado', aprovado_por_id = c.aprovado_por_id, aprovado_em = now()
    where x.conta_fixa_id = c.id and x.situacao = 'para_aprovar';
    return;
  end if;
  update public.contas_fixas set fim = greatest(inicio, public.hoje_na_igreja(l.igreja_id)) where id = c.id;
  update public.lancamentos x set situacao = 'recusado', recusa_motivo = trim(p_motivo)
  where x.igreja_id = l.igreja_id and x.situacao = 'para_aprovar' and (x.id = p_id or x.serie_id = l.serie_id or x.conta_fixa_id = l.conta_fixa_id);
end $$;

-- Só quem entrou na conta chama estas funções. As internas não ficam expostas.
revoke execute on function public.contribuir(uuid, text, bigint, text, boolean), public.nome_no_recibo(uuid), public.ver_familia(uuid, uuid), public.salvar_familia(uuid, uuid[]),
  public.valor_da_conta(uuid, date), public.gerar_contas_do_mes(uuid), public.conferir_conta(uuid, bigint, date, text),
  public.lancar_parcelado(uuid, bigint, date, text, integer, text, uuid, uuid, uuid, public.forma_pagamento),
  public.criar_conta_fixa(uuid, bigint, date, text, text, uuid, uuid, uuid, public.forma_pagamento),
  public.reajustar_conta_fixa(uuid, bigint, date), public.encerrar_conta_fixa(uuid, date), public.marcar_paga(uuid, date, uuid), public.reabrir_conta(uuid),
  public.lancamentos_familia() from public, anon, authenticated;
grant execute on function public.contribuir(uuid, text, bigint, text, boolean), public.nome_no_recibo(uuid), public.ver_familia(uuid, uuid), public.salvar_familia(uuid, uuid[]),
  public.gerar_contas_do_mes(uuid),
  public.lancar_parcelado(uuid, bigint, date, text, integer, text, uuid, uuid, uuid, public.forma_pagamento),
  public.criar_conta_fixa(uuid, bigint, date, text, text, uuid, uuid, uuid, public.forma_pagamento),
  public.reajustar_conta_fixa(uuid, bigint, date), public.encerrar_conta_fixa(uuid, date), public.marcar_paga(uuid, date, uuid), public.reabrir_conta(uuid) to authenticated;
