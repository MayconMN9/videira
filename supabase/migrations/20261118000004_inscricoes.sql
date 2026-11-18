-- Videira Goianira — confirmar o pagamento de uma inscrição.
-- Quando o Pix da inscrição aparece no extrato, a tesouraria, a secretaria ou a equipe do evento confirmam aqui.
-- (Com o provedor de Pix ligado, o próprio servidor confirma pelo aviso do banco.)

create or replace function public.confirmar_inscricao(p_inscricao uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  ig uuid;
  sit public.situacao_inscricao;
begin
  select igreja_id, situacao into ig, sit from public.inscricoes where id = p_inscricao;
  if ig is null or not (
    public.tenho_papel(ig, 'tesouraria', 'secretaria', 'equipe_evento', 'pastor', 'admin')
    or coalesce((select auth.jwt()) ->> 'role', '') = 'service_role'
  ) then
    raise exception 'Só a tesouraria, a secretaria ou a equipe do evento confirmam pagamentos.';
  end if;
  if sit <> 'aguardando_pagamento' then
    raise exception 'Esta inscrição não está aguardando pagamento.';
  end if;
  update public.inscricoes set situacao = 'confirmada', pago_em = now() where id = p_inscricao;
end $$;
