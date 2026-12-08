-- ============================================================
--  SEGURANÇA — fecha a listagem dos buckets públicos e o EXECUTE
--  público das funções da lojinha.
--
--  Auditado em 07/12/2026 (visitante deslogado, só com a anon key):
--    - POST /storage/v1/object/list/profile-photos listava TODAS as
--      pastas (= user_id) e arquivos, inclusive fotos de modelo
--      pendente/pausada e fotos já tiradas do perfil. A política
--      "pp: leitura publica" liberava SELECT no bucket inteiro.
--      Mesma coisa no bucket loja-itens ("loja: leitura publica").
--    - reservar_item_loja, dar_lance, marcar_pedido_loja,
--      confirmar_recebimento_loja e estornar_pedido_loja seguiam
--      executáveis por PUBLIC (o grant to authenticated não tira o
--      PUBLIC). Todas barram anônimo por dentro; aqui é defesa em
--      profundidade, igual ao seguranca-rpc.sql.
--
--  Por que nada quebra:
--    - Bucket público serve o arquivo pela URL /object/public/... SEM
--      passar pelo RLS. O site só usa getPublicUrl, então as fotos
--      continuam aparecendo para todo mundo.
--    - remove() do Storage precisa de SELECT: por isso a dona continua
--      lendo a própria pasta, e o admin todas (modelos sem conta usam a
--      pasta coalesce(user_id, id), gerida pelo admin).
--
--  Rode no SQL Editor DEPOIS de schema.sql, lojinha.sql,
--  lojinha-storage.sql e venda-conteudo.sql. Idempotente.
--
--  ⚠️ Se reexecutar schema.sql, lojinha-storage.sql ou _deploy-tudo.sql,
--     as políticas de leitura pública voltam — rode este arquivo de novo.
-- ============================================================

-- 1) profile-photos: sem listagem pública; dona lê a própria pasta, admin lê tudo
drop policy if exists "pp: leitura publica" on storage.objects;
drop policy if exists "pp: dono ou admin le" on storage.objects;
create policy "pp: dono ou admin le" on storage.objects
  for select using (
    bucket_id = 'profile-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.has_role(auth.uid(), 'admin')
    )
  );

-- 2) loja-itens: idem
drop policy if exists "loja: leitura publica" on storage.objects;
drop policy if exists "loja: dono ou admin le" on storage.objects;
create policy "loja: dono ou admin le" on storage.objects
  for select using (
    bucket_id = 'loja-itens'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.has_role(auth.uid(), 'admin')
    )
  );

-- 3) Funções da lojinha chamadas pelo site: só usuário logado
revoke execute on function public.reservar_item_loja(uuid)                 from public, anon;
revoke execute on function public.dar_lance(uuid, numeric, text)           from public, anon;
revoke execute on function public.marcar_pedido_loja(uuid, text, text)     from public, anon;
revoke execute on function public.confirmar_recebimento_loja(uuid)         from public, anon;
revoke execute on function public.estornar_pedido_loja(uuid)               from public, anon;
grant  execute on function public.reservar_item_loja(uuid)                 to authenticated;
grant  execute on function public.dar_lance(uuid, numeric, text)           to authenticated;
grant  execute on function public.marcar_pedido_loja(uuid, text, text)     to authenticated;
grant  execute on function public.confirmar_recebimento_loja(uuid)         to authenticated;
grant  execute on function public.estornar_pedido_loja(uuid)               to authenticated;

-- ============================================================
--  CONFERIR (como visitante, com a anon key) — deve voltar [] :
--    curl -X POST "$URL/storage/v1/object/list/profile-photos" \
--      -H "apikey: $ANON" -H "Authorization: Bearer $ANON" \
--      -H "Content-Type: application/json" -d '{"prefix":""}'
--  E uma foto de perfil pela URL pública deve continuar abrindo.
-- ============================================================
