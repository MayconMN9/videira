-- Testes das regras de acesso e das funções do servidor, com o seed de exemplo.
-- Cada bloco entra como uma pessoa (papel authenticated + JWT) e confere o que ela vê e pode fazer.
\set ON_ERROR_STOP 1

create schema teste;
create function teste.confere(ok boolean, mensagem text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then
    raise exception 'FALHOU: %', mensagem;
  end if;
end $$;
create function teste.espera_erro(comando text, trecho text) returns void language plpgsql as $$
begin
  execute comando;
  raise exception 'FALHOU: deveria dar erro (%): %', trecho, comando;
exception when others then
  if position('FALHOU' in sqlerrm) > 0 then
    raise;
  end if;
  if position(trecho in sqlerrm) = 0 then
    raise exception 'FALHOU: erro diferente do esperado (%): %', trecho, sqlerrm;
  end if;
end $$;
grant usage on schema teste to anon, authenticated;
grant execute on all functions in schema teste to anon, authenticated;

-- Números de novembro, iguais aos das telas.
select teste.confere(sum(case when tipo = 'entrada' and estorno_de_id is null then valor when tipo = 'saida' and estorno_de_id is not null then -valor else 0 end) = 4892000, 'entradas de novembro = R$ 48.920,00')
from public.lancamentos where data between '2026-11-01' and '2026-11-30' and situacao in ('aprovado', 'pago', 'conciliado') and tipo <> 'transferencia';
select teste.confere(sum(case when tipo = 'saida' and estorno_de_id is null then valor when tipo = 'entrada' and estorno_de_id is not null then -valor else 0 end) = 4231000, 'saídas de novembro = R$ 42.310,00')
from public.lancamentos where data between '2026-11-01' and '2026-11-30' and situacao in ('aprovado', 'pago', 'conciliado') and tipo <> 'transferencia';

-- Ids usados nos testes
select id as igreja from public.igrejas \gset
select id as rafael from public.pessoas where nome = 'Rafael Souza' \gset
select id as ana from public.pessoas where nome = 'Ana Lima' \gset
select id as marcos from public.pessoas where nome = 'Pr. Marcos Oliveira' \gset
select id as helena from public.pessoas where nome = 'Helena Costa' \gset
select id as bruno from public.pessoas where nome = 'Bruno Lima' \gset
select id as cadeiras from public.lancamentos where descricao = 'Compra de cadeiras' \gset
select id as combustivel from public.lancamentos where descricao = 'Reembolso de combustível' \gset
select id as limpeza from public.lancamentos where descricao = 'Material de limpeza' and data = '2026-11-08' \gset
select id as acampamento from public.eventos where titulo = 'Acampamento de Jovens' \gset
select id as raiz from public.celulas where nome = 'Célula Raiz' \gset

insert into auth.users (id, phone) values
  ('a0000000-0000-4000-8000-000000000001', '5562999997735'),
  ('a0000000-0000-4000-8000-000000000002', '5562998124410'),
  ('a0000000-0000-4000-8000-000000000003', '5562999312081'),
  ('a0000000-0000-4000-8000-000000000004', '5562998770012'),
  ('a0000000-0000-4000-8000-000000000005', '5562995678810'),
  ('a0000000-0000-4000-8000-000000000006', '5562911112222');

-- ===================================================== Rafael, membro
set role authenticated;
select set_config('request.jwt.claims', '{"sub": "a0000000-0000-4000-8000-000000000001", "phone": "5562999997735", "role": "authenticated"}', false);

select teste.confere((public.vincular_conta(:'igreja') ->> 'precisa_consentimento')::boolean = false, 'Rafael entra sem refazer o consentimento');
select teste.confere(count(*) = 1, 'membro vê só a própria ficha') from public.pessoas;
select teste.confere(count(*) = 23, 'membro vê só as próprias contribuições (23)') from public.lancamentos;
select teste.confere(count(*) = 0, 'membro não vê as contas da igreja') from public.contas;
select teste.confere(count(*) = 4, 'membro vê os 4 avisos (igreja e a sua célula)') from public.avisos;
select teste.confere(count(*) = 1, 'membro vê só a sua célula') from public.celulas;
select teste.confere(jsonb_array_length(public.buscar_celulas(:'igreja')) = 4, 'busca mostra as 4 células');
select teste.confere(count(*) = 1, 'endereço só da própria célula')
from jsonb_array_elements(public.buscar_celulas(:'igreja')) c where c ->> 'endereco' is not null;
select teste.confere(public.minha_celula(:'igreja') -> 'celula' ->> 'nome' = 'Célula Ramos', 'minha célula: Ramos');
select teste.confere(count(*) = 3, 'eventos publicados (3)') from public.eventos;
select teste.confere(public.vagas_restantes(:'acampamento') = 38, 'acampamento: 38 vagas');
select teste.confere(count(*) = 0, 'membro não vê saldos') from public.saldos_contas(:'igreja');
select teste.confere(count(*) = 1, 'endereço do acampamento: inscrito vê') from public.eventos_enderecos;
select teste.espera_erro(format('select public.inscrever_evento(%L)', :'acampamento'), 'já está inscrito');
select teste.espera_erro(format('select public.aprovar_lancamento(%L)', :'cadeiras'), 'Só a tesouraria ou um pastor');
select teste.espera_erro(format($$insert into public.lancamentos (igreja_id, tipo, valor, data, descricao, situacao) values (%L, 'entrada', 100, current_date, 'x', 'conciliado')$$, :'igreja'), 'row-level security');
update public.pessoas set situacao = 'inativo', nome = 'Rafael Souza' where id = :'rafael';
select teste.confere(situacao = 'membro', 'membro não muda a própria situação') from public.pessoas where id = :'rafael';

select (public.contribuir(:'igreja', 'dizimo', 15000)).id as pix \gset
select teste.confere(situacao = 'aguardando_pagamento' and txid like 'VG%', 'contribuição gera Pix aguardando pagamento') from public.lancamentos where id = :'pix';
select teste.espera_erro(format('select public.contribuir(%L, %L, 50)', :'igreja', 'oferta'), 'mínimo');
select teste.espera_erro(format('select public.confirmar_pix(%L)', (select txid from public.lancamentos where id = :'pix')), 'Só a tesouraria');

-- ===================================================== Ana, tesouraria
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub": "a0000000-0000-4000-8000-000000000002", "phone": "5562998124410", "role": "authenticated"}', false);
select public.vincular_conta(:'igreja');

select teste.confere(count(*) = 208, 'tesouraria vê todos os lançamentos') from public.lancamentos;
select teste.confere(count(*) = 3, 'tesouraria vê as contas') from public.contas;
select teste.confere(sum(saldo) = 3148000, 'saldo nas contas hoje = R$ 31.480,00') from public.saldos_contas(:'igreja');
select teste.espera_erro(format('select public.aprovar_lancamento(%L)', :'cadeiras'), 'Quem lança não aprova');
select public.aprovar_lancamento(:'combustivel');
select teste.confere(situacao = 'aprovado' and aprovado_por_id = :'ana', 'tesouraria aprova o reembolso de outra pessoa') from public.lancamentos where id = :'combustivel';
select teste.espera_erro(format('update public.lancamentos set valor = 1 where id = %L', :'limpeza'), 'Depois de aprovado');
select teste.espera_erro(format($$update public.lancamentos set situacao = 'aprovado' where id = %L$$, :'cadeiras'), 'Use Aprovar ou Recusar');
select (public.estornar_lancamento(:'limpeza', 'Valor lançado errado')).id as estorno \gset
select teste.confere(tipo = 'entrada' and estorno_de_id = :'limpeza', 'estorno cria o lançamento contrário') from public.lancamentos where id = :'estorno';
select teste.espera_erro(format('select public.estornar_lancamento(%L, %L)', :'limpeza', 'de novo'), 'já foi estornado');
insert into public.lancamentos (igreja_id, tipo, valor, data, descricao, situacao) values (:'igreja', 'saida', 5000, '2026-11-18', 'Teste de saída', 'pago');
select teste.confere(situacao = 'para_aprovar' and criado_por_id = :'ana', 'saída lançada vai para aprovação') from public.lancamentos where descricao = 'Teste de saída';
delete from public.lancamentos where id = :'limpeza';
select teste.confere(count(*) = 1, 'lançamento não se apaga') from public.lancamentos where id = :'limpeza';
select public.confirmar_pix((select txid from public.lancamentos where id = :'pix'));
select teste.confere(situacao = 'conciliado', 'tesouraria confirma o Pix') from public.lancamentos where id = :'pix';
select teste.confere(count(*) >= 3, 'histórico registra aprovação, estorno e Pix') from public.historico where registro_id in (:'combustivel', :'limpeza', :'pix');

-- ===================================================== Pr. Marcos, pastor e líder da Raiz
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub": "a0000000-0000-4000-8000-000000000003", "phone": "5562999312081", "role": "authenticated"}', false);
select public.vincular_conta(:'igreja');

select public.aprovar_lancamento(:'cadeiras');
select teste.confere(situacao = 'aprovado', 'pastor aprova acima de R$ 1.000,00') from public.lancamentos where id = :'cadeiras';
select teste.confere(jsonb_array_length(public.lista_chamada(:'raiz') -> 'itens') = 15, 'chamada da Raiz: 14 membros e 1 visitante');
select teste.confere((i ->> 'faltas_seguidas')::int = 3, 'Bruna faltou nos últimos 3')
from jsonb_array_elements(public.lista_chamada(:'raiz') -> 'itens') i where i ->> 'nome' = 'Bruna Duarte';
select public.salvar_chamada(((public.lista_chamada(:'raiz') -> 'encontro') ->> 'id')::uuid,
  array(select id from public.pessoas where celula_id = :'raiz' and nome <> 'Bruna Duarte'),
  '[{"nome": "Visitante Novo", "telefone": "62988887777"}]');
select teste.confere(count(*) = 1, 'visitante novo cadastrado pela chamada') from public.pessoas where nome = 'Visitante Novo' and situacao = 'visitante';
insert into public.avisos (igreja_id, tipo, titulo, texto, publico) values (:'igreja', 'urgente', 'Teste urgente', 'Texto', 'todos');
select teste.confere(autor_nome = 'Pr. Marcos Oliveira', 'aviso urgente do pastor, com autor') from public.avisos where titulo = 'Teste urgente';
select teste.confere(public.alcance_aviso(:'igreja', 'todos') >= 3, 'alcance conta quem tem conta');

-- ===================================================== Helena, secretaria
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub": "a0000000-0000-4000-8000-000000000004", "phone": "5562998770012", "role": "authenticated"}', false);
select public.vincular_conta(:'igreja');
select teste.espera_erro(format($$insert into public.avisos (igreja_id, tipo, titulo, texto, publico) values (%L, 'urgente', 'x', 'y', 'todos')$$, :'igreja'), 'row-level security');
insert into public.avisos (igreja_id, tipo, titulo, texto, publico) values (:'igreja', 'importante', 'Teste da secretaria', 'Texto', 'todos');
select teste.confere(count(*) >= 194, 'secretaria vê o cadastro') from public.pessoas;
select teste.confere(count(*) = 6, 'secretaria vê todos os eventos, até rascunho') from public.eventos;
select teste.confere(count(*) = 0, 'secretaria não vê as contas') from public.contas;

-- ===================================================== Bruno, equipe de eventos
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub": "a0000000-0000-4000-8000-000000000005", "phone": "5562995678810", "role": "authenticated"}', false);
select public.vincular_conta(:'igreja');
select teste.confere((public.fazer_check_in(:'acampamento', 'vg-7q4k-2m') ->> 'ok')::boolean, 'check-in do Rafael');
select teste.confere(public.fazer_check_in(:'acampamento', 'VG-7Q4K-2M') ->> 'mensagem' = 'Este ingresso já entrou.', 'segundo check-in recusado');
select teste.confere(public.fazer_check_in(:'acampamento', 'VG-0000-00') ->> 'mensagem' = 'Ingresso não encontrado neste evento.', 'código inválido');

-- Pagamento de inscrição: a equipe confirma; o membro não.
select id as pendente from public.inscricoes where situacao = 'aguardando_pagamento' order by codigo limit 1 \gset
select public.confirmar_inscricao(:'pendente');
select teste.confere(situacao = 'confirmada' and pago_em is not null, 'equipe confirma o pagamento da inscrição') from public.inscricoes where id = :'pendente';
select teste.espera_erro(format('select public.confirmar_inscricao(%L)', :'pendente'), 'não está aguardando pagamento');
reset role;
select id as outra from public.inscricoes where situacao = 'aguardando_pagamento' order by codigo limit 1 \gset
set role authenticated;
select set_config('request.jwt.claims', '{"sub": "a0000000-0000-4000-8000-000000000001", "phone": "5562999997735", "role": "authenticated"}', false);
select teste.espera_erro(format('select public.confirmar_inscricao(%L)', :'outra'), 'Só a tesouraria');

-- ===================================================== Pessoa nova, sem cadastro
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub": "a0000000-0000-4000-8000-000000000006", "phone": "5562911112222", "role": "authenticated"}', false);
select teste.confere((public.vincular_conta(:'igreja') ->> 'precisa_consentimento')::boolean, 'pessoa nova vai para o consentimento');
select public.concluir_cadastro(:'igreja', 'Maria Nova', '{"fotos": true}');
select teste.confere(count(*) = 1 and bool_and(situacao = 'frequentador'), 'cadastro criado como frequentador') from public.pessoas;
select teste.confere(count(*) = 6, 'consentimento registrado: conta e 5 preferências') from public.consentimentos;
select public.salvar_preferencias(:'igreja', '{"fotos": false}');
select teste.confere(count(*) = 7, 'mudança de preferência vira novo registro') from public.consentimentos;
select teste.confere((public.exportar_meus_dados(:'igreja') -> 'pessoa' ->> 'nome') = 'Maria Nova', 'exporta os próprios dados');
select public.excluir_minha_conta(:'igreja');

-- ===================================================== Visitante sem conta (anon)
reset role;
select set_config('request.jwt.claims', '', false);
set role anon;
select teste.confere(count(*) = 3, 'visitante vê os eventos publicados') from public.eventos;
select teste.confere(count(*) = 0, 'visitante não vê pessoas') from public.pessoas;
select public.registrar_visitante(:'igreja', 'Pessoa Visitante', '(62) 9 7777-6666', true);
select teste.espera_erro(format('select public.registrar_visitante(%L, %L, %L, false)', :'igreja', 'Outro', '62977776667'), 'aceita o contato');
reset role;
select teste.confere(count(*) = 1, 'visitante registrado') from public.pessoas where telefone = '5562977776666';
select teste.confere(count(*) = 1 and bool_and(usuario_id is null and situacao = 'inativo'), 'conta excluída: dados de contato apagados') from public.pessoas where nome = 'Maria Nova';
select teste.confere(count(*) = 0, 'conta excluída: usuário removido do Auth') from auth.users where id = 'a0000000-0000-4000-8000-000000000006';
