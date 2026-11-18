-- Videira Goianira — arquivos (Supabase Storage).
-- Notas e recibos: privados. Caminho: <igreja_id>/<nome-do-arquivo>.

insert into storage.buckets (id, name, public)
values ('comprovantes', 'comprovantes', false)
on conflict (id) do nothing;

-- Quem tem papel na liderança envia a nota da despesa que pediu.
create policy comprovantes_enviar on storage.objects for insert to authenticated with check (
  bucket_id = 'comprovantes'
  and public.tenho_algum_papel(((storage.foldername(name))[1])::uuid)
);

-- A tesouraria e os pastores leem todas as notas; os demais, só as que enviaram.
create policy comprovantes_ler on storage.objects for select to authenticated using (
  bucket_id = 'comprovantes'
  and (
    owner = (select auth.uid())
    or public.tenho_papel(((storage.foldername(name))[1])::uuid, 'tesouraria', 'pastor', 'admin')
  )
);
