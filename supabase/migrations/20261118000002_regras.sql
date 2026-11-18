-- Videira Goianira — regras de acesso (RLS), gatilhos e funções do servidor.
-- As mesmas regras estão em packages/dados/src/regras.ts para o app e o painel mostrarem só o que cada um pode fazer.
-- Quem lança não aprova; acima de R$ 1.000,00 só pastor; aprovado não muda (corrige com estorno); nada se apaga.

-- ===================================================================== funções de apoio

create or replace function public.minha_pessoa(p_igreja uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select p.id from public.pessoas p where p.igreja_id = p_igreja and p.usuario_id = (select auth.uid());
$$;

create or replace function public.sou_membro(p_igreja uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pessoas p where p.igreja_id = p_igreja and p.usuario_id = (select auth.uid()));
$$;

create or replace function public.tenho_papel(p_igreja uuid, variadic p_papeis public.papel[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.papeis_pessoa pp join public.pessoas p on p.id = pp.pessoa_id
    where pp.igreja_id = p_igreja and p.usuario_id = (select auth.uid()) and pp.papel = any (p_papeis)
  );
$$;

create or replace function public.tenho_algum_papel(p_igreja uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.papeis_pessoa pp join public.pessoas p on p.id = pp.pessoa_id
    where pp.igreja_id = p_igreja and p.usuario_id = (select auth.uid())
  );
$$;

create or replace function public.lidero_celula(p_celula uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.celula_lideres cl join public.pessoas p on p.id = cl.pessoa_id
    where cl.celula_id = p_celula and p.usuario_id = (select auth.uid())
  );
$$;

create or replace function public.minha_celula_id(p_igreja uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select p.celula_id from public.pessoas p where p.igreja_id = p_igreja and p.usuario_id = (select auth.uid());
$$;

create or replace function public.hoje_na_igreja(p_igreja uuid)
returns date language sql stable security definer set search_path = '' as $$
  select (now() at time zone coalesce((select i.fuso from public.igrejas i where i.id = p_igreja), 'America/Sao_Paulo'))::date;
$$;

-- Público de um aviso de grupo: Jovens (15 a 29 anos), Liderança (tem papel) ou o público da célula.
create or replace function public.no_grupo(p_igreja uuid, p_grupo text)
returns boolean language sql stable security definer set search_path = '' as $$
  select case p_grupo
    when 'Jovens' then exists (
      select 1 from public.pessoas p where p.igreja_id = p_igreja and p.usuario_id = (select auth.uid())
        and p.nascimento is not null and extract(year from age(public.hoje_na_igreja(p_igreja), p.nascimento)) between 15 and 29)
    when 'Liderança' then public.tenho_algum_papel(p_igreja)
    else exists (
      select 1 from public.pessoas p join public.celulas c on c.id = p.celula_id
      where p.igreja_id = p_igreja and p.usuario_id = (select auth.uid()) and c.publico = p_grupo)
  end;
$$;

create or replace function public.gerar_txid()
returns text language sql volatile set search_path = '' as $$
  select 'VG' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 20));
$$;

create or replace function public.gerar_codigo_ingresso()
returns text language plpgsql volatile set search_path = '' as $$
declare
  alfabeto constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_codigo text;
begin
  loop
    v_codigo := 'VG-';
    for n in 1..4 loop v_codigo := v_codigo || substr(alfabeto, 1 + floor(random() * length(alfabeto))::int, 1); end loop;
    v_codigo := v_codigo || '-';
    for n in 1..2 loop v_codigo := v_codigo || substr(alfabeto, 1 + floor(random() * length(alfabeto))::int, 1); end loop;
    exit when not exists (select 1 from public.inscricoes x where x.codigo = v_codigo);
  end loop;
  return v_codigo;
end $$;

-- Escritas que vêm direto do app (papel authenticated) passam pelas regras dos gatilhos.
-- As funções do servidor (security definer) e o seed conferem as regras por conta própria.
create or replace function public.escrita_do_usuario()
returns boolean language sql stable set search_path = '' as $$
  select current_user in ('authenticated', 'anon');
$$;

-- ===================================================================== gatilhos

create or replace function public.pessoas_protege_campos()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  if public.escrita_do_usuario() and not public.tenho_papel(old.igreja_id, 'secretaria', 'pastor', 'admin') then
    -- A própria pessoa muda só nome, e-mail, nascimento e bairro. O resto é da secretaria.
    new.igreja_id := old.igreja_id;
    new.usuario_id := old.usuario_id;
    new.telefone := old.telefone;
    new.situacao := old.situacao;
    new.membro_desde := old.membro_desde;
    new.etapa_trilha := old.etapa_trilha;
    new.celula_id := old.celula_id;
    new.familia_id := old.familia_id;
    new.contatado_em := old.contatado_em;
    new.ultima_presenca := old.ultima_presenca;
  end if;
  return new;
end $$;

create trigger pessoas_protege_campos before update on public.pessoas
for each row execute function public.pessoas_protege_campos();

create or replace function public.lancamentos_antes()
returns trigger language plpgsql set search_path = '' as $$
declare
  eu uuid;
begin
  if not public.escrita_do_usuario() then
    return new;
  end if;
  eu := public.minha_pessoa(new.igreja_id);
  if tg_op = 'INSERT' then
    new.criado_por_id := eu;
    new.criado_em := now();
    new.aprovado_por_id := null;
    new.aprovado_em := null;
    new.estorno_de_id := null;
    new.estornado_em := null;
    new.recusa_motivo := null;
    -- Toda saída lançada pede aprovação de outra pessoa.
    if new.tipo = 'saida' then
      new.situacao := 'para_aprovar';
    elsif new.situacao not in ('pago', 'conciliado') then
      new.situacao := 'pago';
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
     or new.txid is distinct from old.txid then
    raise exception 'Esses campos só mudam pelas funções da tesouraria (aprovar, recusar, estornar).';
  end if;

  if old.situacao in ('para_aprovar', 'aguardando_pagamento') then
    if new.situacao <> old.situacao then
      raise exception 'Use Aprovar ou Recusar.';
    end if;
    return new;
  end if;

  if (new.tipo, new.valor, new.data, new.descricao, new.detalhe, new.categoria_id, new.centro_id, new.conta_id,
      new.conta_destino_id, new.forma, new.contribuinte_id, new.evento_id, new.reembolsar_para_id)
     is distinct from
     (old.tipo, old.valor, old.data, old.descricao, old.detalhe, old.categoria_id, old.centro_id, old.conta_id,
      old.conta_destino_id, old.forma, old.contribuinte_id, old.evento_id, old.reembolsar_para_id) then
    raise exception 'Depois de aprovado, o lançamento não muda: corrija com um estorno.';
  end if;
  if new.situacao <> old.situacao and not (
       (old.situacao = 'aprovado' and new.situacao = 'pago')
    or (old.situacao = 'pago' and new.situacao = 'conciliado')) then
    raise exception 'Mudança de situação não permitida: aprovado → pago → conciliado.';
  end if;
  return new;
end $$;

create trigger lancamentos_antes before insert or update on public.lancamentos
for each row execute function public.lancamentos_antes();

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
    v_acao := case
      when new.estorno_de_id is not null then 'criou o estorno'
      when new.situacao = 'aguardando_pagamento' then 'gerou o Pix pelo app'
      when new.situacao = 'para_aprovar' then 'lançou e pediu aprovação'
      else 'criou' end;
  elsif new.situacao is distinct from old.situacao then
    v_acao := case new.situacao
      when 'aprovado' then case when new.valor > 100000 then 'aprovou (acima de R$ 1.000,00)' else 'aprovou' end
      when 'recusado' then 'recusou' || coalesce(': ' || new.recusa_motivo, '')
      when 'pago' then 'marcou como pago'
      when 'conciliado' then case when old.situacao = 'aguardando_pagamento' then 'Pix confirmado' else 'conciliou com o extrato' end
      when 'cancelado' then 'cancelou'
      else 'mudou a situação' end;
  elsif new.estornado_em is not null and old.estornado_em is null then
    -- O estorno registra o motivo pela função estornar_lancamento.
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

create trigger lancamentos_historico after insert or update on public.lancamentos
for each row execute function public.lancamentos_historico();

create or replace function public.avisos_autor()
returns trigger language plpgsql set search_path = '' as $$
begin
  if public.escrita_do_usuario() then
    new.autor_id := public.minha_pessoa(new.igreja_id);
    select p.nome into new.autor_nome from public.pessoas p where p.id = new.autor_id;
    new.criado_em := now();
    if new.publicado_em is null or new.publicado_em < now() then
      new.publicado_em := now();
    end if;
  end if;
  return new;
end $$;

create trigger avisos_autor before insert on public.avisos
for each row execute function public.avisos_autor();

-- ===================================================================== políticas de linha (RLS)

alter table public.igrejas enable row level security;
alter table public.pessoas enable row level security;
alter table public.papeis_pessoa enable row level security;
alter table public.preferencias enable row level security;
alter table public.consentimentos enable row level security;
alter table public.celulas enable row level security;
alter table public.celula_lideres enable row level security;
alter table public.encontros enable row level security;
alter table public.presencas enable row level security;
alter table public.pedidos_celula enable row level security;
alter table public.contas enable row level security;
alter table public.categorias enable row level security;
alter table public.centros_custo enable row level security;
alter table public.orcamentos enable row level security;
alter table public.eventos enable row level security;
alter table public.eventos_enderecos enable row level security;
alter table public.evento_lotes enable row level security;
alter table public.inscricoes enable row level security;
alter table public.inscricao_saude enable row level security;
alter table public.lancamentos enable row level security;
alter table public.historico enable row level security;
alter table public.avisos enable row level security;
alter table public.avisos_lidos enable row level security;
alter table public.agenda enable row level security;
alter table public.versiculos_do_dia enable row level security;
alter table public.marcadores enable row level security;
alter table public.push_tokens enable row level security;

-- Igreja: nome, CNPJ e chave Pix são públicos (aparecem na tela de contribuir).
create policy igrejas_ler on public.igrejas for select to anon, authenticated using (true);
create policy igrejas_alterar on public.igrejas for update to authenticated
  using (public.tenho_papel(id, 'admin', 'pastor')) with check (public.tenho_papel(id, 'admin', 'pastor'));

-- Pessoas: cada um vê a si; secretaria, pastores e tesouraria veem o cadastro; o líder vê a sua célula.
create policy pessoas_ler on public.pessoas for select to authenticated using (
  usuario_id = (select auth.uid())
  or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'tesouraria', 'admin')
  or (celula_id is not null and public.lidero_celula(celula_id))
);
create policy pessoas_cadastrar on public.pessoas for insert to authenticated
  with check (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin'));
create policy pessoas_alterar on public.pessoas for update to authenticated
  using (usuario_id = (select auth.uid()) or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin'))
  with check (usuario_id = (select auth.uid()) or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin'));

create policy papeis_ler on public.papeis_pessoa for select to authenticated using (
  pessoa_id = public.minha_pessoa(igreja_id) or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin')
);
create policy papeis_dar on public.papeis_pessoa for insert to authenticated with check (public.tenho_papel(igreja_id, 'pastor', 'admin'));
create policy papeis_tirar on public.papeis_pessoa for delete to authenticated using (public.tenho_papel(igreja_id, 'pastor', 'admin'));

create policy preferencias_minhas on public.preferencias for all to authenticated
  using (pessoa_id in (select p.id from public.pessoas p where p.usuario_id = (select auth.uid())))
  with check (pessoa_id in (select p.id from public.pessoas p where p.usuario_id = (select auth.uid())));

create policy consentimentos_ler on public.consentimentos for select to authenticated using (pessoa_id = public.minha_pessoa(igreja_id));
create policy consentimentos_registrar on public.consentimentos for insert to authenticated with check (pessoa_id = public.minha_pessoa(igreja_id));

-- Células: cada membro vê a sua; as outras aparecem pela função buscar_celulas, sem o endereço.
create policy celulas_ler on public.celulas for select to authenticated using (
  id = public.minha_celula_id(igreja_id) or public.lidero_celula(id) or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin')
);
create policy celulas_criar on public.celulas for insert to authenticated with check (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin'));
create policy celulas_alterar on public.celulas for update to authenticated
  using (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin')) with check (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin'));

create policy lideres_ler on public.celula_lideres for select to authenticated using (public.sou_membro(igreja_id));
create policy lideres_dar on public.celula_lideres for insert to authenticated with check (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin'));
create policy lideres_tirar on public.celula_lideres for delete to authenticated using (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin'));

create policy encontros_ler on public.encontros for select to authenticated using (
  celula_id = public.minha_celula_id(igreja_id) or public.lidero_celula(celula_id) or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin')
);
create policy encontros_criar on public.encontros for insert to authenticated
  with check (public.lidero_celula(celula_id) or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin'));
create policy encontros_alterar on public.encontros for update to authenticated
  using (public.lidero_celula(celula_id) or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin'))
  with check (public.lidero_celula(celula_id) or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin'));

create policy presencas_ler on public.presencas for select to authenticated using (
  pessoa_id = public.minha_pessoa(igreja_id)
  or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin')
  or exists (select 1 from public.encontros e where e.id = presencas.encontro_id and public.lidero_celula(e.celula_id))
);

create policy pedidos_ler on public.pedidos_celula for select to authenticated
  using (public.lidero_celula(celula_id) or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin'));
create policy pedidos_responder on public.pedidos_celula for update to authenticated
  using (public.lidero_celula(celula_id) or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin'))
  with check (public.lidero_celula(celula_id) or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin'));

-- Tesouraria
create policy contas_ler on public.contas for select to authenticated using (public.tenho_papel(igreja_id, 'tesouraria', 'pastor', 'admin'));
create policy contas_criar on public.contas for insert to authenticated with check (public.tenho_papel(igreja_id, 'tesouraria', 'admin'));
create policy contas_alterar on public.contas for update to authenticated
  using (public.tenho_papel(igreja_id, 'tesouraria', 'admin')) with check (public.tenho_papel(igreja_id, 'tesouraria', 'admin'));

create policy categorias_ler on public.categorias for select to authenticated using (public.tenho_algum_papel(igreja_id));
create policy categorias_criar on public.categorias for insert to authenticated with check (public.tenho_papel(igreja_id, 'tesouraria', 'admin'));
create policy categorias_alterar on public.categorias for update to authenticated
  using (public.tenho_papel(igreja_id, 'tesouraria', 'admin')) with check (public.tenho_papel(igreja_id, 'tesouraria', 'admin'));

create policy centros_ler on public.centros_custo for select to authenticated using (public.tenho_algum_papel(igreja_id));
create policy centros_criar on public.centros_custo for insert to authenticated with check (public.tenho_papel(igreja_id, 'tesouraria', 'admin'));
create policy centros_alterar on public.centros_custo for update to authenticated
  using (public.tenho_papel(igreja_id, 'tesouraria', 'admin')) with check (public.tenho_papel(igreja_id, 'tesouraria', 'admin'));

create policy orcamentos_ler on public.orcamentos for select to authenticated using (public.tenho_papel(igreja_id, 'tesouraria', 'pastor', 'admin'));
create policy orcamentos_criar on public.orcamentos for insert to authenticated with check (public.tenho_papel(igreja_id, 'tesouraria', 'admin'));
create policy orcamentos_alterar on public.orcamentos for update to authenticated
  using (public.tenho_papel(igreja_id, 'tesouraria', 'admin')) with check (public.tenho_papel(igreja_id, 'tesouraria', 'admin'));

create policy lancamentos_ler on public.lancamentos for select to authenticated using (
  public.tenho_papel(igreja_id, 'tesouraria', 'pastor', 'admin')
  or contribuinte_id = public.minha_pessoa(igreja_id)
  or criado_por_id = public.minha_pessoa(igreja_id)
  or reembolsar_para_id = public.minha_pessoa(igreja_id)
  or (evento_id is not null and tipo = 'saida' and public.tenho_papel(igreja_id, 'secretaria', 'equipe_evento'))
);
create policy lancamentos_criar on public.lancamentos for insert to authenticated with check (public.tenho_papel(igreja_id, 'tesouraria', 'admin'));
create policy lancamentos_alterar on public.lancamentos for update to authenticated
  using (public.tenho_papel(igreja_id, 'tesouraria', 'admin')) with check (public.tenho_papel(igreja_id, 'tesouraria', 'admin'));
-- Sem política de delete: lançamento não se apaga.

create policy historico_ler on public.historico for select to authenticated using (public.tenho_papel(igreja_id, 'tesouraria', 'pastor', 'admin'));

-- Eventos: os publicados são públicos; rascunhos e encerrados, só para a equipe.
create policy eventos_ler on public.eventos for select to anon, authenticated using (
  (situacao = 'publicado' and mostrar_na_agenda)
  or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'equipe_evento', 'tesouraria', 'admin')
  or exists (select 1 from public.inscricoes i where i.evento_id = eventos.id and i.pessoa_id = public.minha_pessoa(eventos.igreja_id))
);
create policy eventos_criar on public.eventos for insert to authenticated with check (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'equipe_evento', 'admin'));
create policy eventos_alterar on public.eventos for update to authenticated
  using (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'equipe_evento', 'admin'))
  with check (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'equipe_evento', 'admin'));

create policy enderecos_ler on public.eventos_enderecos for select to authenticated using (
  public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'equipe_evento', 'admin')
  or exists (select 1 from public.inscricoes i where i.evento_id = eventos_enderecos.evento_id and i.pessoa_id = public.minha_pessoa(igreja_id) and i.situacao <> 'cancelada')
);
create policy enderecos_gravar on public.eventos_enderecos for all to authenticated
  using (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'equipe_evento', 'admin'))
  with check (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'equipe_evento', 'admin'));

create policy lotes_ler on public.evento_lotes for select to anon, authenticated using (
  exists (select 1 from public.eventos e where e.id = evento_lotes.evento_id and e.situacao = 'publicado')
  or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'equipe_evento', 'tesouraria', 'admin')
);
create policy lotes_gravar on public.evento_lotes for all to authenticated
  using (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'equipe_evento', 'admin'))
  with check (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'equipe_evento', 'admin'));

create policy inscricoes_ler on public.inscricoes for select to authenticated using (
  pessoa_id = public.minha_pessoa(igreja_id) or public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'equipe_evento', 'tesouraria', 'admin')
);
create policy inscricoes_alterar on public.inscricoes for update to authenticated
  using (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'equipe_evento', 'admin'))
  with check (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'equipe_evento', 'admin'));

create policy saude_ler on public.inscricao_saude for select to authenticated using (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'equipe_evento', 'admin'));

-- Avisos: cada um vê os da igreja, os da sua célula e os do seu grupo. Urgente só sai de pastor.
create policy avisos_ler on public.avisos for select to authenticated using (
  public.sou_membro(igreja_id) and (
    publico = 'todos'
    or (publico = 'celula' and (celula_id = public.minha_celula_id(igreja_id) or public.lidero_celula(celula_id)))
    or (publico = 'grupo' and public.no_grupo(igreja_id, grupo))
    or public.tenho_papel(igreja_id, 'pastor', 'secretaria', 'comunicacao', 'admin')
  )
);
create policy avisos_enviar on public.avisos for insert to authenticated with check (
  (tipo <> 'urgente' or public.tenho_papel(igreja_id, 'pastor'))
  and (
    (publico = 'celula' and (public.lidero_celula(celula_id) or public.tenho_papel(igreja_id, 'pastor', 'secretaria')))
    or (publico <> 'celula' and public.tenho_papel(igreja_id, 'pastor', 'secretaria', 'comunicacao', 'admin'))
  )
);

create policy lidos_meus on public.avisos_lidos for select to authenticated using (pessoa_id = public.minha_pessoa(igreja_id));

create policy agenda_ler on public.agenda for select to anon, authenticated using (true);
create policy agenda_gravar on public.agenda for all to authenticated
  using (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin')) with check (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'admin'));

create policy versiculos_ler on public.versiculos_do_dia for select to anon, authenticated using (true);
create policy versiculos_gravar on public.versiculos_do_dia for all to authenticated
  using (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'comunicacao', 'admin'))
  with check (public.tenho_papel(igreja_id, 'secretaria', 'pastor', 'comunicacao', 'admin'));

create policy marcadores_meus on public.marcadores for all to authenticated
  using (pessoa_id = public.minha_pessoa(igreja_id)) with check (pessoa_id = public.minha_pessoa(igreja_id));

create policy push_meus on public.push_tokens for all to authenticated
  using (pessoa_id in (select p.id from public.pessoas p where p.usuario_id = (select auth.uid())))
  with check (pessoa_id in (select p.id from public.pessoas p where p.usuario_id = (select auth.uid())));

-- ===================================================================== funções: conta e LGPD

create or replace function public.preferencias_padrao()
returns jsonb language sql immutable set search_path = '' as $$
  select '{"diretorio": true, "aniversario": false, "fotos": false, "avisosWhatsapp": false, "avisosPush": true}'::jsonb;
$$;

-- Depois do código: liga a conta à pessoa já cadastrada pelo celular confirmado.
create or replace function public.vincular_conta(p_igreja uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  tel text := nullif(regexp_replace(coalesce((select auth.jwt()) ->> 'phone', ''), '[^0-9]', '', 'g'), '');
  pid uuid;
  pnome text;
  aceitou boolean;
begin
  if uid is null then
    raise exception 'Entre na sua conta para continuar.';
  end if;
  select p.id, p.nome into pid, pnome from public.pessoas p where p.igreja_id = p_igreja and p.usuario_id = uid;
  if pid is null and tel is not null then
    update public.pessoas p set usuario_id = uid
    where p.igreja_id = p_igreja and p.telefone = tel and p.usuario_id is null
    returning p.id, p.nome into pid, pnome;
  end if;
  if pid is null then
    select p.nome into pnome from public.pessoas p where p.igreja_id = p_igreja and p.telefone = tel;
    return jsonb_build_object('pessoa_id', null, 'nome', pnome, 'precisa_consentimento', true);
  end if;
  select c.aceito into aceitou from public.consentimentos c
  where c.pessoa_id = pid and c.finalidade = 'conta' order by c.registrado_em desc, c.id desc limit 1;
  return jsonb_build_object('pessoa_id', pid, 'nome', pnome, 'precisa_consentimento', not coalesce(aceitou, false));
end $$;

create or replace function public.concluir_cadastro(p_igreja uuid, p_nome text, p_preferencias jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  tel text := nullif(regexp_replace(coalesce((select auth.jwt()) ->> 'phone', ''), '[^0-9]', '', 'g'), '');
  pid uuid;
  prefs jsonb := public.preferencias_padrao() || coalesce(p_preferencias, '{}');
begin
  if uid is null then
    raise exception 'Entre na sua conta para continuar.';
  end if;
  select p.id into pid from public.pessoas p where p.igreja_id = p_igreja and p.usuario_id = uid;
  if pid is null then
    if coalesce(trim(p_nome), '') = '' then
      raise exception 'Diga o seu nome.';
    end if;
    insert into public.pessoas (igreja_id, usuario_id, nome, telefone, situacao, etapa_trilha)
    values (p_igreja, uid, trim(p_nome), tel, 'frequentador', 'Integração')
    returning id into pid;
  end if;
  insert into public.preferencias (pessoa_id, diretorio, aniversario, fotos, avisos_whatsapp, avisos_push)
  values (pid, (prefs ->> 'diretorio')::boolean, (prefs ->> 'aniversario')::boolean, (prefs ->> 'fotos')::boolean,
          (prefs ->> 'avisosWhatsapp')::boolean, (prefs ->> 'avisosPush')::boolean)
  on conflict (pessoa_id) do update set
    diretorio = excluded.diretorio, aniversario = excluded.aniversario, fotos = excluded.fotos,
    avisos_whatsapp = excluded.avisos_whatsapp, avisos_push = excluded.avisos_push, atualizado_em = now();
  insert into public.consentimentos (pessoa_id, igreja_id, finalidade, aceito, versao_termo)
  select pid, p_igreja, 'conta', true, '2026-11'
  union all
  select pid, p_igreja, k, v::boolean, '2026-11' from jsonb_each_text(prefs) as x (k, v);
  return pid;
end $$;

create or replace function public.salvar_preferencias(p_igreja uuid, p_preferencias jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  pid uuid := public.minha_pessoa(p_igreja);
  antes jsonb;
  prefs jsonb;
begin
  if pid is null then
    raise exception 'Entre na sua conta para continuar.';
  end if;
  select jsonb_build_object('diretorio', diretorio, 'aniversario', aniversario, 'fotos', fotos, 'avisosWhatsapp', avisos_whatsapp, 'avisosPush', avisos_push)
  into antes from public.preferencias where pessoa_id = pid;
  antes := coalesce(antes, public.preferencias_padrao());
  prefs := antes || coalesce(p_preferencias, '{}');
  insert into public.preferencias (pessoa_id, diretorio, aniversario, fotos, avisos_whatsapp, avisos_push)
  values (pid, (prefs ->> 'diretorio')::boolean, (prefs ->> 'aniversario')::boolean, (prefs ->> 'fotos')::boolean,
          (prefs ->> 'avisosWhatsapp')::boolean, (prefs ->> 'avisosPush')::boolean)
  on conflict (pessoa_id) do update set
    diretorio = excluded.diretorio, aniversario = excluded.aniversario, fotos = excluded.fotos,
    avisos_whatsapp = excluded.avisos_whatsapp, avisos_push = excluded.avisos_push, atualizado_em = now();
  insert into public.consentimentos (pessoa_id, igreja_id, finalidade, aceito, versao_termo)
  select pid, p_igreja, n.key, n.value::boolean, '2026-11'
  from jsonb_each_text(prefs) n
  where n.value is distinct from (antes ->> n.key);
end $$;

create or replace function public.exportar_meus_dados(p_igreja uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  pid uuid := public.minha_pessoa(p_igreja);
begin
  if pid is null then
    raise exception 'Entre na sua conta para continuar.';
  end if;
  return jsonb_build_object(
    'geradoEm', now(),
    'igreja', (select i.nome from public.igrejas i where i.id = p_igreja),
    'pessoa', (select to_jsonb(p) - 'usuario_id' from public.pessoas p where p.id = pid),
    'papeis', (select coalesce(jsonb_agg(pp.papel), '[]') from public.papeis_pessoa pp where pp.pessoa_id = pid),
    'preferencias', (select to_jsonb(pr) from public.preferencias pr where pr.pessoa_id = pid),
    'consentimentos', (select coalesce(jsonb_agg(to_jsonb(c) order by c.registrado_em), '[]') from public.consentimentos c where c.pessoa_id = pid),
    'contribuicoes', (select coalesce(jsonb_agg(jsonb_build_object('data', l.data, 'descricao', l.descricao, 'valor_centavos', l.valor, 'situacao', l.situacao) order by l.data), '[]')
                      from public.lancamentos l where l.contribuinte_id = pid),
    'inscricoes', (select coalesce(jsonb_agg(to_jsonb(i) order by i.criado_em), '[]') from public.inscricoes i where i.pessoa_id = pid),
    'presencas', (select coalesce(jsonb_agg(jsonb_build_object('data', e.data, 'presente', pr.presente)), '[]')
                  from public.presencas pr join public.encontros e on e.id = pr.encontro_id where pr.pessoa_id = pid),
    'marcadores', (select coalesce(jsonb_agg(to_jsonb(m)), '[]') from public.marcadores m where m.pessoa_id = pid)
  );
end $$;

-- Exclusão da conta pelo próprio app (App Store 5.1.1). O que a lei manda guardar
-- (contribuições, para a contabilidade) fica com a tesouraria, sem os dados de contato.
create or replace function public.excluir_minha_conta(p_igreja uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  pid uuid := public.minha_pessoa(p_igreja);
begin
  if pid is null then
    raise exception 'Entre na sua conta para continuar.';
  end if;
  insert into public.consentimentos (pessoa_id, igreja_id, finalidade, aceito, versao_termo)
  values (pid, p_igreja, 'conta', false, '2026-11');
  delete from public.preferencias where pessoa_id = pid;
  delete from public.marcadores where pessoa_id = pid;
  delete from public.push_tokens where pessoa_id = pid;
  delete from public.papeis_pessoa where pessoa_id = pid;
  delete from public.celula_lideres where pessoa_id = pid;
  update public.pessoas set usuario_id = null, telefone = null, email = null, nascimento = null, bairro = null,
    situacao = 'inativo', celula_id = null, atualizado_em = now()
  where id = pid;
  delete from auth.users where id = uid;
end $$;

-- ===================================================================== funções: contribuição e tesouraria

create or replace function public.contribuir(p_igreja uuid, p_categoria text, p_valor bigint, p_campanha text default null)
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
                                  situacao, forma, contribuinte_id, criado_por_id, txid)
  values (
    p_igreja, 'entrada', p_valor, public.hoje_na_igreja(p_igreja),
    case p_categoria when 'dizimo' then 'Dízimo' when 'oferta' then 'Oferta' else coalesce(nullif(trim(p_campanha), ''), 'Campanha') end,
    'Pelo app',
    (select c.id from public.categorias c where c.igreja_id = p_igreja and c.chave = chave_categoria),
    (select c.id from public.centros_custo c where c.igreja_id = p_igreja and c.chave = case when p_categoria = 'campanha' then 'missoes' else 'igreja' end),
    (select c.id from public.contas c where c.igreja_id = p_igreja and c.tipo = 'pix' and c.ativa order by c.nome limit 1),
    'aguardando_pagamento', 'pix', pid, pid, public.gerar_txid()
  )
  returning * into l;
  return l;
end $$;

-- Chamada pelo webhook do provedor do Pix (Edge Function com a chave de serviço) ou pela tesouraria, ao conferir o extrato.
create or replace function public.confirmar_pix(p_txid text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  l public.lancamentos;
begin
  select * into l from public.lancamentos where txid = p_txid for update;
  if not found then
    raise exception 'Pix não encontrado.';
  end if;
  -- Dentro de uma função security definer, current_user é o dono: quem chamou vem do JWT.
  if coalesce((select auth.jwt()) ->> 'role', '') <> 'service_role'
     and not public.tenho_papel(l.igreja_id, 'tesouraria', 'admin') then
    raise exception 'Só a tesouraria confirma um Pix.';
  end if;
  if l.situacao = 'aguardando_pagamento' then
    update public.lancamentos set situacao = 'conciliado' where id = l.id;
  end if;
end $$;

create or replace function public.aprovar_lancamento(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  l public.lancamentos;
  eu uuid;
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
  if l.valor > 100000 and not public.tenho_papel(l.igreja_id, 'pastor') then
    raise exception 'Despesas acima de R$ 1.000,00 precisam de um pastor.';
  end if;
  update public.lancamentos set situacao = 'aprovado', aprovado_por_id = eu, aprovado_em = now() where id = p_id;
end $$;

create or replace function public.recusar_lancamento(p_id uuid, p_motivo text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  l public.lancamentos;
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
  update public.lancamentos set situacao = 'recusado', recusa_motivo = trim(p_motivo) where id = p_id;
end $$;

create or replace function public.pedir_despesa(
  p_igreja uuid, p_valor bigint, p_data date, p_descricao text, p_detalhe text, p_categoria uuid, p_centro uuid,
  p_quem_pagou text, p_comprovante_nome text default null, p_comprovante_caminho text default null, p_comprovante_tamanho bigint default null
)
returns public.lancamentos language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := public.minha_pessoa(p_igreja);
  l public.lancamentos;
begin
  if eu is null or not public.tenho_algum_papel(p_igreja) then
    raise exception 'Pedidos de despesa são para quem tem um papel na liderança.';
  end if;
  if p_valor is null or p_valor <= 0 then
    raise exception 'Informe o valor.';
  end if;
  if coalesce(trim(p_descricao), '') = '' then
    raise exception 'Diga o que foi comprado.';
  end if;
  if p_quem_pagou not in ('igreja', 'eu') then
    raise exception 'Diga quem pagou.';
  end if;
  insert into public.lancamentos (igreja_id, tipo, valor, data, descricao, detalhe, categoria_id, centro_id, conta_id, situacao, forma,
                                  comprovante_nome, comprovante_caminho, comprovante_tamanho, reembolsar_para_id, criado_por_id)
  values (p_igreja, 'saida', p_valor, coalesce(p_data, public.hoje_na_igreja(p_igreja)), trim(p_descricao), nullif(trim(p_detalhe), ''),
          p_categoria, p_centro,
          case when p_quem_pagou = 'igreja' then (select c.id from public.contas c where c.igreja_id = p_igreja and c.tipo = 'banco' and c.ativa order by c.nome limit 1) end,
          'para_aprovar', case when p_quem_pagou = 'igreja' then 'transferencia' else 'pix' end::public.forma_pagamento,
          p_comprovante_nome, p_comprovante_caminho, p_comprovante_tamanho,
          case when p_quem_pagou = 'eu' then eu end, eu)
  returning * into l;
  return l;
end $$;

create or replace function public.estornar_lancamento(p_id uuid, p_motivo text)
returns public.lancamentos language plpgsql security definer set search_path = '' as $$
declare
  o public.lancamentos;
  novo public.lancamentos;
  eu uuid;
begin
  select * into o from public.lancamentos where id = p_id for update;
  if not found then
    raise exception 'Lançamento não encontrado.';
  end if;
  eu := public.minha_pessoa(o.igreja_id);
  if not public.tenho_papel(o.igreja_id, 'tesouraria', 'pastor', 'admin') then
    raise exception 'Só a tesouraria ou um pastor estorna.';
  end if;
  if o.estorno_de_id is not null then
    raise exception 'Não se estorna um estorno.';
  end if;
  if o.estornado_em is not null then
    raise exception 'Este lançamento já foi estornado.';
  end if;
  if o.situacao not in ('aprovado', 'pago', 'conciliado') then
    raise exception 'Só se estorna o que já foi aprovado.';
  end if;
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'Diga o motivo do estorno.';
  end if;
  insert into public.lancamentos (igreja_id, tipo, valor, data, descricao, detalhe, categoria_id, centro_id, conta_id, conta_destino_id,
                                  situacao, forma, contribuinte_id, evento_id, estorno_de_id, criado_por_id, aprovado_por_id, aprovado_em, rubrica)
  values (o.igreja_id,
          case o.tipo when 'entrada' then 'saida' when 'saida' then 'entrada' else 'transferencia' end::public.tipo_lancamento,
          o.valor, public.hoje_na_igreja(o.igreja_id), 'Estorno: ' || o.descricao, trim(p_motivo), o.categoria_id, o.centro_id,
          case when o.tipo = 'transferencia' then o.conta_destino_id else o.conta_id end,
          case when o.tipo = 'transferencia' then o.conta_id end,
          'conciliado', o.forma, o.contribuinte_id, o.evento_id, o.id, eu, eu, now(), o.rubrica)
  returning * into novo;
  update public.lancamentos set estornado_em = now() where id = o.id;
  insert into public.historico (igreja_id, tabela, registro_id, acao, autor_id, autor_nome)
  values (o.igreja_id, 'lancamentos', o.id, 'estornou: ' || trim(p_motivo), eu, coalesce((select p.nome from public.pessoas p where p.id = eu), 'Sistema'));
  return novo;
end $$;

-- ===================================================================== funções: eventos

create or replace function public.inscrever_evento(p_evento uuid, p_respostas jsonb default '{}')
returns public.inscricoes language plpgsql security definer set search_path = '' as $$
declare
  e public.eventos;
  p public.pessoas;
  hoje date;
  anos integer;
  ocupadas integer;
  preco bigint := 0;
  sit public.situacao_inscricao;
  sensiveis text[];
  resp jsonb := coalesce(p_respostas, '{}');
  i public.inscricoes;
begin
  select * into e from public.eventos where id = p_evento for update;
  if not found or e.situacao <> 'publicado' then
    raise exception 'As inscrições deste evento não estão abertas.';
  end if;
  select * into p from public.pessoas where igreja_id = e.igreja_id and usuario_id = (select auth.uid());
  if not found then
    raise exception 'Entre na sua conta para se inscrever.';
  end if;
  hoje := public.hoje_na_igreja(e.igreja_id);
  if e.inscricoes_ate is not null and hoje > e.inscricoes_ate then
    raise exception 'As inscrições já encerraram.';
  end if;
  if exists (select 1 from public.inscricoes x where x.evento_id = e.id and x.pessoa_id = p.id and x.situacao <> 'cancelada') then
    raise exception 'Você já está inscrito.';
  end if;
  if p.nascimento is not null then
    anos := extract(year from age(hoje, p.nascimento))::integer;
    if (e.idade_min is not null and anos < e.idade_min) or (e.idade_max is not null and anos > e.idade_max) then
      raise exception 'Este evento é para quem tem de % a % anos.', e.idade_min, e.idade_max;
    end if;
  end if;
  select count(*) into ocupadas from public.inscricoes x where x.evento_id = e.id and x.situacao in ('confirmada', 'aguardando_pagamento');
  select l.preco into preco from public.evento_lotes l
  where l.evento_id = e.id and (l.vale_ate is null or l.vale_ate >= hoje)
  order by l.ordem, l.vale_ate nulls last limit 1;
  preco := coalesce(preco, 0);
  if e.vagas is not null and ocupadas >= e.vagas then
    if not e.lista_espera then
      raise exception 'As vagas acabaram.';
    end if;
    sit := 'lista_espera';
  elsif preco > 0 then
    sit := 'aguardando_pagamento';
  else
    sit := 'confirmada';
  end if;
  select coalesce(array_agg(q ->> 'id'), '{}') into sensiveis
  from jsonb_array_elements(e.perguntas) q where coalesce((q ->> 'sensivel')::boolean, false);
  insert into public.inscricoes (igreja_id, evento_id, pessoa_id, nome, idade, valor, situacao, autorizacao, respostas, codigo)
  values (e.igreja_id, e.id, p.id, p.nome, anos, preco, sit,
          case when anos is not null and anos < 18 then 'pendente' else 'nao_precisa' end::public.autorizacao_responsavel,
          resp - sensiveis, public.gerar_codigo_ingresso())
  returning * into i;
  insert into public.inscricao_saude (inscricao_id, igreja_id, texto)
  select i.id, e.igreja_id, string_agg(r.value, ' · ')
  from jsonb_each_text(resp) r where r.key = any (sensiveis) and trim(r.value) <> ''
  having count(*) > 0;
  return i;
end $$;

create or replace function public.fazer_check_in(p_evento uuid, p_codigo text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  i public.inscricoes;
  e public.eventos;
begin
  select * into e from public.eventos where id = p_evento;
  if not found then
    raise exception 'Evento não encontrado.';
  end if;
  if not public.tenho_papel(e.igreja_id, 'equipe_evento', 'secretaria', 'pastor', 'admin') then
    raise exception 'O check-in é da equipe do evento.';
  end if;
  select * into i from public.inscricoes x
  where x.evento_id = p_evento and (x.codigo = upper(trim(p_codigo)) or x.id::text = trim(p_codigo)) for update;
  if not found then
    return jsonb_build_object('ok', false, 'mensagem', 'Ingresso não encontrado neste evento.', 'inscricao_id', null);
  end if;
  if i.situacao <> 'confirmada' then
    return jsonb_build_object('ok', false, 'mensagem', 'Pagamento ainda não confirmado.', 'inscricao_id', i.id);
  end if;
  if i.autorizacao = 'pendente' then
    return jsonb_build_object('ok', false, 'mensagem', 'Falta a autorização do responsável.', 'inscricao_id', i.id);
  end if;
  if i.check_in_em is not null then
    return jsonb_build_object('ok', false, 'mensagem', 'Este ingresso já entrou.', 'inscricao_id', i.id);
  end if;
  update public.inscricoes set check_in_em = now(), check_in_por = public.minha_pessoa(e.igreja_id) where id = i.id;
  return jsonb_build_object('ok', true, 'mensagem', 'Entrada válida', 'inscricao_id', i.id);
end $$;

create or replace function public.desfazer_check_in(p_inscricao uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  ig uuid;
begin
  select igreja_id into ig from public.inscricoes where id = p_inscricao;
  if ig is null or not public.tenho_papel(ig, 'equipe_evento', 'secretaria', 'pastor', 'admin') then
    raise exception 'O check-in é da equipe do evento.';
  end if;
  update public.inscricoes set check_in_em = null, check_in_por = null where id = p_inscricao;
end $$;

-- ===================================================================== funções: células

create or replace function public.celula_json(c public.celulas, p_com_endereco boolean)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', c.id, 'igreja_id', c.igreja_id, 'nome', c.nome, 'publico', c.publico, 'dia_semana', c.dia_semana,
    'horario', to_char(c.horario, 'HH24:MI'), 'bairro', c.bairro,
    'endereco', case when p_com_endereco then c.endereco end,
    'whatsapp_grupo', case when p_com_endereco then c.whatsapp_grupo end,
    'lideres', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'nome', p.nome) order by p.nome), '[]')
                from public.celula_lideres cl join public.pessoas p on p.id = cl.pessoa_id where cl.celula_id = c.id),
    'total_membros', (select count(*) from public.pessoas p where p.celula_id = c.id)
  );
$$;

create or replace function public.minha_celula(p_igreja uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  pid uuid := public.minha_pessoa(p_igreja);
  c public.celulas;
  e public.encontros;
begin
  select cel.* into c from public.celulas cel join public.pessoas p on p.celula_id = cel.id where p.id = pid;
  if not found then
    return null;
  end if;
  select * into e from public.encontros x
  where x.celula_id = c.id and x.chamada_feita_em is null
    and (x.data + x.horario) at time zone (select i.fuso from public.igrejas i where i.id = p_igreja) >= now()
  order by x.data limit 1;
  return jsonb_build_object(
    'celula', public.celula_json(c, true),
    'proximo', case when e.id is null then null else jsonb_build_object(
      'id', e.id, 'celula_id', e.celula_id, 'data', e.data, 'horario', to_char(e.horario, 'HH24:MI'), 'local', e.local,
      'estudo_titulo', e.estudo_titulo, 'estudo_resumo', e.estudo_resumo,
      'confirmados', (select count(*) from public.presencas pr where pr.encontro_id = e.id and pr.confirmou),
      'eu_confirmei', exists (select 1 from public.presencas pr where pr.encontro_id = e.id and pr.pessoa_id = pid and pr.confirmou),
      'chamada_feita', e.chamada_feita_em is not null) end
  );
end $$;

-- Para quem procura uma célula, sem o endereço da casa.
create or replace function public.buscar_celulas(p_igreja uuid, p_bairro text default null, p_publico text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public.celula_json(c, c.id = public.minha_celula_id(p_igreja) or public.lidero_celula(c.id)) order by c.nome), '[]')
  from public.celulas c
  where c.igreja_id = p_igreja and c.ativa
    and (coalesce(p_bairro, '') = '' or c.bairro ilike '%' || p_bairro || '%')
    and (coalesce(p_publico, '') in ('', 'Todas') or c.publico = p_publico);
$$;

create or replace function public.quero_conhecer_celula(p_celula uuid, p_nome text default null, p_telefone text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  ig uuid;
  p public.pessoas;
  tel text := nullif(regexp_replace(coalesce(p_telefone, ''), '[^0-9]', '', 'g'), '');
begin
  select igreja_id into ig from public.celulas where id = p_celula and ativa;
  if ig is null then
    raise exception 'Célula não encontrada.';
  end if;
  select * into p from public.pessoas where igreja_id = ig and usuario_id = (select auth.uid());
  if tel is not null and length(tel) in (10, 11) then
    tel := '55' || tel;
  end if;
  if p.id is null and (coalesce(trim(p_nome), '') = '' or tel is null) then
    raise exception 'Deixe o seu nome e WhatsApp para o líder falar com você.';
  end if;
  insert into public.pedidos_celula (igreja_id, celula_id, pessoa_id, nome, telefone)
  values (ig, p_celula, p.id, coalesce(p.nome, trim(p_nome)), coalesce(p.telefone, tel));
end $$;

create or replace function public.registrar_visitante(p_igreja uuid, p_nome text, p_telefone text, p_aceita boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  tel text := regexp_replace(coalesce(p_telefone, ''), '[^0-9]', '', 'g');
begin
  if coalesce(trim(p_nome), '') = '' then
    raise exception 'Diga o seu nome.';
  end if;
  if length(tel) in (10, 11) then
    tel := '55' || tel;
  end if;
  if tel !~ '^55[0-9]{10,11}$' then
    raise exception 'Confira o número do WhatsApp, com DDD.';
  end if;
  if not coalesce(p_aceita, false) then
    raise exception 'Para receber as boas-vindas, marque que aceita o contato pelo WhatsApp.';
  end if;
  insert into public.pessoas (igreja_id, nome, telefone, situacao, etapa_trilha, ultima_presenca)
  values (p_igreja, trim(p_nome), tel, 'visitante', 'Primeira visita', now())
  on conflict (igreja_id, telefone) do nothing;
end $$;

create or replace function public.confirmar_presenca(p_encontro uuid, p_vou boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  e public.encontros;
  pid uuid;
begin
  select * into e from public.encontros where id = p_encontro;
  if not found then
    raise exception 'Encontro não encontrado.';
  end if;
  pid := public.minha_pessoa(e.igreja_id);
  if pid is null or public.minha_celula_id(e.igreja_id) is distinct from e.celula_id then
    raise exception 'Só quem é da célula confirma presença.';
  end if;
  insert into public.presencas (encontro_id, pessoa_id, igreja_id, confirmou)
  values (p_encontro, pid, e.igreja_id, p_vou)
  on conflict (encontro_id, pessoa_id) do update set confirmou = excluded.confirmou;
end $$;

-- p_visitantes: [{"nome": "Ana", "telefone": "62999990000"}]
create or replace function public.salvar_chamada(p_encontro uuid, p_presentes uuid[], p_visitantes jsonb default '[]')
returns void language plpgsql security definer set search_path = '' as $$
declare
  e public.encontros;
  c public.celulas;
  v jsonb;
  novo uuid;
  tel text;
begin
  select * into e from public.encontros where id = p_encontro for update;
  if not found then
    raise exception 'Encontro não encontrado.';
  end if;
  select * into c from public.celulas where id = e.celula_id;
  if not (public.lidero_celula(e.celula_id) or public.tenho_papel(e.igreja_id, 'secretaria', 'pastor', 'admin')) then
    raise exception 'Só os líderes da célula fazem a chamada.';
  end if;
  -- Membros da célula (menos os líderes): presente ou ausente.
  insert into public.presencas (encontro_id, pessoa_id, igreja_id, presente)
  select e.id, p.id, e.igreja_id, p.id = any (coalesce(p_presentes, '{}'))
  from public.pessoas p
  where p.celula_id = e.celula_id and not exists (select 1 from public.celula_lideres cl where cl.celula_id = e.celula_id and cl.pessoa_id = p.id)
  on conflict (encontro_id, pessoa_id) do update set presente = excluded.presente;
  -- Visitantes que já estavam na lista.
  update public.presencas set presente = pessoa_id = any (coalesce(p_presentes, '{}'))
  where encontro_id = e.id and visitante;
  -- Visitantes novos.
  for v in select * from jsonb_array_elements(coalesce(p_visitantes, '[]')) loop
    continue when coalesce(trim(v ->> 'nome'), '') = '';
    tel := nullif(regexp_replace(coalesce(v ->> 'telefone', ''), '[^0-9]', '', 'g'), '');
    if tel is not null and length(tel) in (10, 11) then
      tel := '55' || tel;
    end if;
    if tel is not null and tel !~ '^55[0-9]{10,11}$' then
      tel := null;
    end if;
    select id into novo from public.pessoas where igreja_id = e.igreja_id and telefone = tel;
    if novo is null then
      insert into public.pessoas (igreja_id, nome, telefone, bairro, situacao, etapa_trilha)
      values (e.igreja_id, trim(v ->> 'nome'), tel, c.bairro, 'visitante', 'Primeira visita')
      returning id into novo;
    end if;
    insert into public.presencas (encontro_id, pessoa_id, igreja_id, presente, visitante)
    values (e.id, novo, e.igreja_id, true, true)
    on conflict (encontro_id, pessoa_id) do update set presente = true;
    novo := null;
  end loop;
  update public.pessoas set ultima_presenca = (e.data + e.horario) at time zone (select i.fuso from public.igrejas i where i.id = e.igreja_id)
  where id in (select pr.pessoa_id from public.presencas pr where pr.encontro_id = e.id and pr.presente);
  update public.encontros set chamada_feita_em = now(), chamada_por = public.minha_pessoa(e.igreja_id) where id = e.id;
end $$;

-- Lista da chamada: membros, visitantes e quantas vezes seguidas cada um faltou.
create or replace function public.lista_chamada(p_celula uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  c public.celulas;
  e public.encontros;
  hoje date;
begin
  select * into c from public.celulas where id = p_celula;
  if not found then
    raise exception 'Célula não encontrada.';
  end if;
  if not (public.lidero_celula(c.id) or public.tenho_papel(c.igreja_id, 'secretaria', 'pastor', 'admin')) then
    raise exception 'Só os líderes da célula fazem a chamada.';
  end if;
  hoje := public.hoje_na_igreja(c.igreja_id);
  select * into e from public.encontros x where x.celula_id = c.id and x.data = hoje;
  if not found then
    select * into e from public.encontros x where x.celula_id = c.id and x.data <= hoje and x.chamada_feita_em is null order by x.data desc limit 1;
  end if;
  if not found then
    select * into e from public.encontros x where x.celula_id = c.id and x.data > hoje order by x.data limit 1;
  end if;
  if not found then
    insert into public.encontros (igreja_id, celula_id, data, horario, local)
    values (c.igreja_id, c.id, hoje, c.horario, nullif(c.endereco, ''))
    returning * into e;
  end if;
  return jsonb_build_object(
    'encontro', jsonb_build_object(
      'id', e.id, 'celula_id', e.celula_id, 'data', e.data, 'horario', to_char(e.horario, 'HH24:MI'), 'local', e.local,
      'estudo_titulo', e.estudo_titulo, 'estudo_resumo', e.estudo_resumo,
      'confirmados', (select count(*) from public.presencas pr where pr.encontro_id = e.id and pr.confirmou),
      'chamada_feita', e.chamada_feita_em is not null),
    'itens', coalesce((
      select jsonb_agg(item order by (item ->> 'visitante')::boolean desc, item ->> 'nome')
      from (
        select jsonb_build_object(
          'pessoa_id', p.id, 'nome', p.nome, 'visitante', coalesce(pr.visitante, false),
          'presente', case when e.chamada_feita_em is not null then coalesce(pr.presente, false) else coalesce(pr.confirmou, false) or coalesce(pr.visitante, false) end,
          'faltas_seguidas', case when coalesce(pr.visitante, false) then 0 else (
            select count(*) from public.encontros e2
            where e2.celula_id = c.id and e2.data < e.data and e2.chamada_feita_em is not null
              and e2.data > coalesce((select max(e3.data) from public.encontros e3 join public.presencas p3 on p3.encontro_id = e3.id
                                      where e3.celula_id = c.id and e3.data < e.data and p3.pessoa_id = p.id and p3.presente), '-infinity'::date)) end,
          'observacao', case when pr.visitante then 'Visitante' end) as item
        from public.pessoas p
        left join public.presencas pr on pr.encontro_id = e.id and pr.pessoa_id = p.id
        where (p.celula_id = c.id and not exists (select 1 from public.celula_lideres cl where cl.celula_id = c.id and cl.pessoa_id = p.id))
           or (pr.visitante)
      ) itens
    ), '[]')
  );
end $$;

-- ===================================================================== funções: avisos e cadastro

create or replace function public.marcar_avisos_lidos(p_ids uuid[])
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.avisos_lidos (aviso_id, pessoa_id, igreja_id)
  select a.id, p.id, a.igreja_id
  from public.avisos a join public.pessoas p on p.igreja_id = a.igreja_id and p.usuario_id = (select auth.uid())
  where a.id = any (p_ids)
  on conflict do nothing;
end $$;

create or replace function public.alcance_aviso(p_igreja uuid, p_publico public.publico_aviso, p_celula uuid default null, p_grupo text default null)
returns integer language sql stable security definer set search_path = '' as $$
  select case when not public.tenho_algum_papel(p_igreja) then 0 else (
    select count(*)::integer from public.pessoas p
    left join public.celulas c on c.id = p.celula_id
    where p.igreja_id = p_igreja and p.usuario_id is not null and (
      p_publico = 'todos'
      or (p_publico = 'celula' and p.celula_id = p_celula)
      or (p_publico = 'grupo' and (
           (p_grupo = 'Jovens' and p.nascimento is not null and extract(year from age(public.hoje_na_igreja(p_igreja), p.nascimento)) between 15 and 29)
        or (p_grupo = 'Liderança' and exists (select 1 from public.papeis_pessoa pp where pp.pessoa_id = p.id))
        or c.publico = p_grupo))
    )) end;
$$;

create or replace function public.marcar_contato(p_pessoa uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  ig uuid;
begin
  select igreja_id into ig from public.pessoas where id = p_pessoa;
  if ig is null or not public.tenho_papel(ig, 'secretaria', 'pastor', 'admin', 'lider_celula') then
    raise exception 'Só a liderança registra contatos.';
  end if;
  update public.pessoas set contatado_em = now() where id = p_pessoa;
end $$;

-- ===================================================================== funções: números

-- Vagas que sobram num evento (o membro não vê as inscrições dos outros, só o número).
create or replace function public.vagas_restantes(p_evento uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select case when e.vagas is null then null else greatest(0, e.vagas - (
    select count(*) from public.inscricoes i where i.evento_id = e.id and i.situacao in ('confirmada', 'aguardando_pagamento'))::integer) end
  from public.eventos e
  where e.id = p_evento and (e.situacao = 'publicado' or public.tenho_algum_papel(e.igreja_id));
$$;

-- Saldo de cada conta hoje: saldo inicial + o que de fato entrou e saiu (pago ou conciliado).
create or replace function public.saldos_contas(p_igreja uuid)
returns table (conta_id uuid, saldo bigint) language sql stable security definer set search_path = '' as $$
  select c.id, (c.saldo_inicial + coalesce(sum(
    case
      when l.tipo = 'entrada' and l.conta_id = c.id then l.valor
      when l.tipo = 'saida' and l.conta_id = c.id then -l.valor
      when l.tipo = 'transferencia' and l.conta_id = c.id then -l.valor
      when l.tipo = 'transferencia' and l.conta_destino_id = c.id then l.valor
      else 0
    end), 0))::bigint
  from public.contas c
  left join public.lancamentos l
    on (l.conta_id = c.id or l.conta_destino_id = c.id)
   and l.situacao in ('pago', 'conciliado')
   and l.data <= public.hoje_na_igreja(p_igreja)
  where c.igreja_id = p_igreja and public.tenho_papel(p_igreja, 'tesouraria', 'pastor', 'admin')
  group by c.id, c.saldo_inicial;
$$;
