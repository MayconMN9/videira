-- Contas a pagar, parcelas, contas mensais, família e recibo. Roda depois de regras.sql, no mesmo banco.
\set ON_ERROR_STOP 1
reset role;
select id as igreja from public.igrejas \gset
select id as rafael from public.pessoas where nome = 'Rafael Souza' \gset
select id as anaclara from public.pessoas where nome = 'Ana Clara Souza' \gset
select id as banco from public.contas where tipo = 'banco' \gset
select id as dizimos from public.categorias where chave = 'dizimos' \gset
select id as aluguel from public.contas_fixas where descricao = 'Aluguel do salão anexo' \gset
\set ana '{"sub": "a0000000-0000-4000-8000-000000000002", "role": "authenticated"}'
\set marcos '{"sub": "a0000000-0000-4000-8000-000000000003", "role": "authenticated"}'
\set helena '{"sub": "a0000000-0000-4000-8000-000000000004", "role": "authenticated"}'
update public.pessoas p set usuario_id = u.id from auth.users u
where p.usuario_id is null and u.phone = p.telefone and p.nome in ('Ana Lima', 'Pr. Marcos Oliveira', 'Helena Costa');
insert into auth.users (id, phone) values ('a0000000-0000-4000-8000-0000000000aa', '5562900000001'), ('a0000000-0000-4000-8000-0000000000bb', '5562900000002');
update public.pessoas set usuario_id = 'a0000000-0000-4000-8000-0000000000aa' where id = :'anaclara';
update public.pessoas set usuario_id = 'a0000000-0000-4000-8000-0000000000bb', situacao = 'membro' where id = :'rafael';

set role authenticated;
select set_config('request.jwt.claims', :'ana', false);
-- mensais
select public.gerar_contas_do_mes(:'igreja');
select public.gerar_contas_do_mes(:'igreja');
select teste.confere(count(*) = 2 and bool_and(situacao = 'aprovado'), 'aluguel de novembro e dezembro, sem repetir, já aprovado') from public.lancamentos where conta_fixa_id = :'aluguel';
select public.reajustar_conta_fixa(:'aluguel', 520000, '2026-12-01');
select teste.confere(array_agg(valor order by vencimento) = array[480000, 520000]::bigint[], 'reajuste só vale de dezembro em diante') from public.lancamentos where conta_fixa_id = :'aluguel';
select id as dezembro from public.lancamentos where conta_fixa_id = :'aluguel' and competencia = '2026-12' \gset
select id as novembro from public.lancamentos where conta_fixa_id = :'aluguel' and competencia = '2026-11' \gset
select teste.confere(situacao = 'para_aprovar', 'aumento pede nova aprovação') from public.lancamentos where id = :'dezembro';
select teste.espera_erro(format('select public.marcar_paga(%L, %L)', :'dezembro', '2026-11-18'), 'espera aprovação');
select saldo as antes from public.saldos_contas(:'igreja') where conta_id = :'banco' \gset
select public.marcar_paga(:'novembro', '2026-11-18');
select teste.confere(situacao = 'pago' and vencimento = '2026-11-20' and data = '2026-11-18', 'paga antes do vencimento') from public.lancamentos where id = :'novembro';
select teste.confere(saldo = :antes - 480000, 'pagar desconta do saldo') from public.saldos_contas(:'igreja') where conta_id = :'banco';
select public.reabrir_conta(:'novembro');
select teste.confere(situacao = 'aprovado' and data = '2026-11-20' and pago_em is null, 'volta para em aberto') from public.lancamentos where id = :'novembro';
select teste.espera_erro(format('select public.marcar_paga(%L, %L)', :'novembro', '2026-11-19'), 'data futura');
select teste.espera_erro(format('update public.lancamentos set situacao = ''pago'' where id = %L', :'novembro'), 'Marcar como paga');
-- parcelas
select teste.confere(count(*) = 3 and sum(valor) = 150001 and max(valor) = 50001, 'três parcelas somam o total')
from public.lancar_parcelado(:'igreja', 150001, '2026-11-30', 'Caixa de som', 3);
select id as parcela from public.lancamentos where descricao = 'Caixa de som' and parcela = 1 \gset
select teste.confere(array_agg(vencimento order by parcela) = array['2026-11-30', '2026-12-30', '2027-01-30']::date[], 'uma parcela por mês') from public.lancamentos where descricao = 'Caixa de som';
select teste.espera_erro(format('select public.aprovar_lancamento(%L)', :'parcela'), 'Quem lança não aprova');
-- já paga ao lançar
insert into public.lancamentos (igreja_id, tipo, valor, data, descricao, situacao, conta_id, pago_em) values (:'igreja', 'saida', 9000, '2026-11-17', 'Já paga', 'pago', :'banco', '2026-11-17');
-- dízimo
select teste.espera_erro(format($$insert into public.lancamentos (igreja_id, tipo, valor, data, descricao, situacao, categoria_id) values (%L, 'entrada', 5000, '2026-11-18', 'Dízimo', 'pago', %L)$$, :'igreja', :'dizimos'), 'Todo dízimo tem uma pessoa');
insert into public.lancamentos (igreja_id, tipo, valor, data, descricao, situacao, categoria_id, contribuinte_id, em_familia, forma)
values (:'igreja', 'entrada', 5000, '2026-11-18', 'Dízimo em envelope', 'pago', :'dizimos', :'rafael', true, 'dinheiro');
select teste.confere(valor = 5000 and familiares = array['Ana Clara Souza'], 'R$ 50,00 uma vez só, com a família') from public.lancamentos where descricao = 'Dízimo em envelope' and em_familia;
select id as familiar from public.lancamentos where descricao = 'Dízimo em envelope' and em_familia \gset
select teste.espera_erro(format('select public.salvar_familia(%L, array[%L]::uuid[])', :'rafael', :'anaclara'), 'Só a secretaria');

select set_config('request.jwt.claims', :'marcos', false);
select public.aprovar_lancamento(:'parcela');
select teste.confere(count(*) = 3 and bool_and(situacao = 'aprovado'), 'uma aprovação vale para as três parcelas') from public.lancamentos where descricao = 'Caixa de som';
select public.recusar_lancamento(:'dezembro', 'Negociar antes');
select teste.confere(situacao = 'aprovado' and valor = 480000, 'recusar o aumento mantém o valor antigo') from public.lancamentos where id = :'dezembro';
select public.aprovar_lancamento(id) from public.lancamentos where descricao = 'Já paga';
select teste.confere(situacao = 'pago', 'lançada como paga vira paga ao aprovar') from public.lancamentos where descricao = 'Já paga';
select teste.confere(count(*) > 0, 'pastor vê o dízimo de cada pessoa') from public.lancamentos where contribuinte_id = :'rafael';
select teste.espera_erro(format('select public.marcar_paga(%L, %L)', :'novembro', '2026-11-18'), 'Só a tesouraria');

-- familiar vê o dízimo da família e o recibo, mas não os individuais
select set_config('request.jwt.claims', '{"sub": "a0000000-0000-4000-8000-0000000000aa", "role": "authenticated"}', false);
select teste.confere(count(*) = 1, 'familiar vê só o dízimo da família') from public.lancamentos where contribuinte_id = :'rafael';
select teste.confere(public.nome_no_recibo(:'familiar') = 'Rafael Souza', 'recibo em nome de quem fez');
select teste.confere(count(*) = 0, 'membro não vê as contas mensais') from public.contas_fixas;
select teste.espera_erro(format('select public.gerar_contas_do_mes(%L)', :'igreja'), 'tesouraria e dos pastores');
select teste.espera_erro(format('select public.ver_familia(%L, %L)', :'igreja', (select id from public.lancamentos limit 1)), 'Só a liderança');

select set_config('request.jwt.claims', :'helena', false);
select public.salvar_familia(:'rafael', '{}');
select set_config('request.jwt.claims', '{"sub": "a0000000-0000-4000-8000-0000000000aa", "role": "authenticated"}', false);
select teste.confere(public.ver_familia(:'igreja') is null, 'família desfeita');
select teste.confere(count(*) = 1, 'o dízimo antigo continua com a família da época') from public.lancamentos where contribuinte_id = :'rafael';

reset role;
set role anon;
select teste.espera_erro(format('select public.gerar_contas_do_mes(%L)', :'igreja'), 'permission denied');
reset role;
