-- =====================================================================
--  VIP: uma foto (ou vídeo) liberada como prévia grátis por modelo.
--  Quem não assina vê essa mídia sem desfoque no perfil; o resto do
--  VIP continua só para assinante ativo.
--  Rode no SQL Editor DEPOIS de vip.sql e venda-conteudo.sql.
-- =====================================================================

-- 1) Marca de prévia liberada
alter table public.vip_media
  add column if not exists liberada boolean not null default false;

-- 2) No máximo uma prévia liberada por modelo
create unique index if not exists vip_media_uma_liberada
  on public.vip_media (profile_id) where liberada;

-- 3) Qualquer visitante lê a linha da mídia liberada (só ela)
drop policy if exists "vmedia: previa publica" on public.vip_media;
create policy "vmedia: previa publica" on public.vip_media
  for select using (liberada);

-- 4) Qualquer visitante lê o ARQUIVO da mídia liberada (só ele)
drop policy if exists "vip-bkt: previa publica" on storage.objects;
create policy "vip-bkt: previa publica" on storage.objects
  for select using (
    bucket_id = 'vip-conteudo'
    and exists (
      select 1 from public.vip_media m
      where m.path = storage.objects.name and m.liberada
    )
  );
