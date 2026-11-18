-- Videira Goianira — cadastro inicial da igreja de verdade (sem os dados de exemplo).
--
-- Como usar:
--   1. Troque TODOS os valores marcados com <...> (o banco recusa se sobrar algum telefone ou CNPJ de exemplo).
--   2. Rode uma única vez, no SQL Editor do Supabase ou com psql, como dono do banco (postgres).
--   3. Copie o id que aparece no fim ("Igreja criada: ...") para VITE_IGREJA_ID e EXPO_PUBLIC_IGREJA_ID.
--   4. O pastor entra no app com o celular cadastrado aqui. No primeiro acesso, ele aceita os termos (LGPD).
--
-- Depois disso, o resto (membros, células, eventos, avisos, lançamentos) se cadastra pelo painel e pelo app.

do $$
declare
  ig uuid;
  pastor uuid;
  -- ------------------------------------------------------------------ troque aqui
  v_nome           text := 'Igreja Videira Goianira';
  v_nome_curto     text := 'Videira Goianira';
  v_cidade         text := 'Goianira';
  v_uf             text := 'GO';
  v_cnpj           text := '<00.000.000/0000-00>';
  v_endereco       text := '<Rua, número · Bairro · Goianira, GO>';
  v_chave_pix      text := '<chave Pix da conta da igreja: CNPJ, e-mail ou chave aleatória>';
  v_recebedor_pix  text := 'IGREJA VIDEIRA GOIANIRA';   -- como aparece no banco, até 25 letras, sem acento
  v_cidade_pix     text := 'GOIANIRA';                  -- até 15 letras, sem acento
  v_pastor_nome    text := '<Nome do pastor>';
  v_pastor_celular text := '<55DDDNUMERO>';             -- só números, com 55 e DDD: 5562999990000
  -- ------------------------------------------------------------------
begin
  if v_cnpj like '<%' or v_chave_pix like '<%' or v_pastor_nome like '<%' then
    raise exception 'Troque os valores marcados com <...> antes de rodar.';
  end if;

  insert into public.igrejas (nome, nome_curto, cidade, uf, cnpj, endereco, chave_pix, nome_recebedor_pix, cidade_pix)
  values (v_nome, v_nome_curto, v_cidade, v_uf, v_cnpj, v_endereco, v_chave_pix, v_recebedor_pix, v_cidade_pix)
  returning id into ig;

  -- Contas onde o dinheiro fica. O Pix do app entra na conta do tipo 'pix'.
  insert into public.contas (igreja_id, nome, tipo) values
    (ig, 'Banco · conta corrente', 'banco'),
    (ig, 'Provedor do Pix', 'pix'),
    (ig, 'Caixa', 'caixa');

  -- Categorias. As chaves (dizimos, ofertas, campanhas, eventos) são usadas pelo app: o nome pode mudar.
  insert into public.categorias (igreja_id, nome, tipo, chave) values
    (ig, 'Dízimos', 'entrada', 'dizimos'),
    (ig, 'Ofertas', 'entrada', 'ofertas'),
    (ig, 'Campanhas', 'entrada', 'campanhas'),
    (ig, 'Eventos', 'entrada', 'eventos'),
    (ig, 'Pessoal', 'saida', null),
    (ig, 'Aluguel', 'saida', null),
    (ig, 'Consumo', 'saida', null),
    (ig, 'Manutenção', 'saida', null),
    (ig, 'Serviços', 'saida', null),
    (ig, 'Impostos', 'saida', null),
    (ig, 'Missões', 'saida', null),
    (ig, 'Ação social', 'saida', null),
    (ig, 'Eventos', 'saida', null),
    (ig, 'Ministérios', 'saida', null),
    (ig, 'Material', 'saida', null);

  -- Centros de custo (as áreas). As chaves igreja, missoes e eventos são usadas pelo app.
  insert into public.centros_custo (igreja_id, nome, chave) values
    (ig, 'Igreja', 'igreja'),
    (ig, 'Templo', 'templo'),
    (ig, 'Missões', 'missoes'),
    (ig, 'Eventos', 'eventos'),
    (ig, 'Ação social', null),
    (ig, 'Liderança', null);

  -- Agenda fixa dos próximos 6 meses: culto de quarta 19h30, células na sexta 20h, culto de domingo 18h30.
  insert into public.agenda (igreja_id, tipo, titulo, inicio, fim, local)
  select ig, x.tipo::public.tipo_agenda, x.titulo,
         (d::date + x.inicio) at time zone 'America/Sao_Paulo',
         case when x.fim is null then null else (d::date + x.fim) at time zone 'America/Sao_Paulo' end,
         x.local
  from generate_series(current_date, current_date + 182, interval '1 day') d
  join (values
    (3, 'culto', 'Culto de quarta', time '19:30', time '21:00', 'Templo'),
    (5, 'celulas', 'Células nas casas', time '20:00', null::time, 'Em vários bairros'),
    (0, 'culto', 'Culto da família', time '18:30', time '20:30', 'Templo')
  ) as x(dia, tipo, titulo, inicio, fim, local) on extract(dow from d) = x.dia;

  -- Versículo do dia provisório (enquanto a versão licenciada da Bíblia não está ligada).
  insert into public.versiculos_do_dia (igreja_id, data, referencia, texto, versao, capitulo)
  select ig, d::date, 'Salmos 23.1', 'O Senhor é o meu pastor; nada me faltará.', 'ARA', 'PSA.23'
  from generate_series(current_date, current_date + 365, interval '1 day') d;

  -- Primeiro pastor (com o papel de administrador, para cadastrar a liderança pelo painel).
  insert into public.pessoas (igreja_id, nome, telefone, situacao, membro_desde)
  values (ig, v_pastor_nome, v_pastor_celular, 'membro', current_date)
  returning id into pastor;
  insert into public.papeis_pessoa (pessoa_id, igreja_id, papel) values
    (pastor, ig, 'pastor'),
    (pastor, ig, 'admin');

  raise notice 'Igreja criada: %', ig;
end $$;
