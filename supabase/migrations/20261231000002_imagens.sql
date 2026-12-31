-- Imagem nos avisos e capa nos eventos: uma ilustração pronta ("arte:culto") ou uma foto no balde público.
alter table public.avisos add column imagem text check (imagem ~ '^(arte:[a-z]+|[0-9a-f-]{36}/[A-Za-z0-9_.-]+)$');
alter table public.eventos add column capa text check (capa ~ '^(arte:[a-z]+|[0-9a-f-]{36}/[A-Za-z0-9_.-]+)$');

insert into storage.buckets (id, name, public) values ('imagens', 'imagens', true) on conflict (id) do nothing;
update storage.buckets set file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'] where id = 'imagens';

-- Quem tem papel na liderança envia. Ler é público: avisos e eventos não levam foto com dado pessoal.
create policy imagens_enviar on storage.objects for insert to authenticated with check (
  bucket_id = 'imagens' and public.tenho_algum_papel(((storage.foldername(name))[1])::uuid)
);
