-- ============================================================
--  LOJINHA — fotos dos itens: bucket público `loja-itens`, escrita só
--  na pasta do dono (<auth.uid()>/arquivo). Até 10 MB, só imagem.
--  Rode no SQL Editor depois de lojinha.sql. Idempotente.
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('loja-itens', 'loja-itens', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = 10485760, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "loja: leitura publica" on storage.objects;
create policy "loja: leitura publica" on storage.objects
  for select using (bucket_id = 'loja-itens');
drop policy if exists "loja: dono envia" on storage.objects;
create policy "loja: dono envia" on storage.objects
  for insert with check (bucket_id = 'loja-itens' and (storage.foldername(name))[1] = auth.uid()::text);
-- Sem UPDATE: trocar o arquivo de uma foto já aprovada burlaria a moderação.
-- O site sempre envia com nome novo (uuid); para trocar, remove e envia outra.
drop policy if exists "loja: dono atualiza" on storage.objects;
drop policy if exists "loja: dono exclui" on storage.objects;
create policy "loja: dono exclui" on storage.objects
  for delete using (bucket_id = 'loja-itens' and (storage.foldername(name))[1] = auth.uid()::text);
