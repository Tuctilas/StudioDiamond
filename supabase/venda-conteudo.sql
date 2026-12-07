-- ============================================================
--  VENDA DE CONTEÚDO — modelos do admin (sem conta própria).
--  A "pasta da modelo" no Storage é coalesce(user_id, id) do perfil.
--  Rode no SQL Editor DEPOIS de schema.sql, vip.sql, vip-bucket-seguro.sql,
--  lojinha.sql e lojinha-storage.sql. Idempotente.
-- ============================================================

-- 1) Admin envia, atualiza e apaga em qualquer pasta dos buckets de modelo
drop policy if exists "admin: envia arquivos de modelo" on storage.objects;
create policy "admin: envia arquivos de modelo" on storage.objects
  for insert with check (
    bucket_id in ('profile-photos','vip-conteudo','loja-itens')
    and public.has_role(auth.uid(),'admin')
  );
drop policy if exists "admin: atualiza arquivos de modelo" on storage.objects;
create policy "admin: atualiza arquivos de modelo" on storage.objects
  for update using (
    bucket_id in ('profile-photos','vip-conteudo','loja-itens')
    and public.has_role(auth.uid(),'admin')
  );
drop policy if exists "admin: apaga arquivos de modelo" on storage.objects;
create policy "admin: apaga arquivos de modelo" on storage.objects
  for delete using (
    bucket_id in ('profile-photos','vip-conteudo','loja-itens')
    and public.has_role(auth.uid(),'admin')
  );

-- 2) VIP: assinante ativo também lê quando a pasta é o id do perfil
drop policy if exists "vip-bkt: assinante le" on storage.objects;
create policy "vip-bkt: assinante le" on storage.objects
  for select using (
    bucket_id = 'vip-conteudo' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.has_role(auth.uid(), 'admin')
      or exists (
        select 1
        from public.profiles p
        join public.vip_subscriptions s on s.profile_id = p.id
        where coalesce(p.user_id::text, p.id::text) = (storage.foldername(name))[1]
          and s.subscriber_id = auth.uid()
          and s.expira > now()
      )
    )
  );

-- 3) Fotos da lojinha: valida contra a pasta da modelo (conta ou id do perfil)
create or replace function public.proteger_item_loja()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_livre boolean := coalesce(current_setting('lojinha.sistema', true), '') = '1'
    or auth.uid() is null
    or public.has_role(auth.uid(), 'admin');
  v_dono text;
  v_foto text;
begin
  new.nome := public.limpar_contato(new.nome);
  new.descricao := public.limpar_contato(new.descricao);
  new.atualizado_em := now();
  if new.modo = 'leilao' then new.quantidade := 1; end if;

  -- fotos só do bucket loja-itens, na pasta da dona (uma URL externa poderia trocar a imagem depois de aprovada)
  if tg_op = 'INSERT' or new.fotos is distinct from old.fotos then
    select coalesce(user_id::text, id::text) into v_dono from public.profiles where id = new.profile_id;
    foreach v_foto in array coalesce(new.fotos, '{}') loop
      if v_foto not like 'https://%/storage/v1/object/public/loja-itens/' || v_dono || '/%'
         or v_foto like '%..%' then
        raise exception 'Foto inválida';
      end if;
    end loop;
  end if;

  if tg_op = 'INSERT' then
    if not v_livre then
      if new.status not in ('rascunho','em_analise') then new.status := 'rascunho'; end if;
      new.termina_em := null;
      new.motivo_recusa := null;
    end if;
  else
    if not v_livre then
      if old.modo = 'leilao' and public.item_tem_lance(old.id) then
        raise exception 'Leilão com lance não pode ser alterado';
      end if;
      if old.status in ('vendido','encerrado') then
        raise exception 'Item já finalizado';
      end if;
      new.profile_id := old.profile_id;
      new.modo := old.modo;
      new.termina_em := old.termina_em;
      new.motivo_recusa := old.motivo_recusa;
      -- a dona só pode: rascunho, em_analise; pausar o que está ativo; e voltar de pausado para ativo
      if new.status is distinct from old.status
         and new.status not in ('rascunho','em_analise')
         and not (old.status = 'ativo' and new.status = 'pausado')
         and not (old.status = 'pausado' and new.status = 'ativo') then
        new.status := old.status;
      end if;
      -- mexeu no que o admin aprovou: volta para análise
      if old.status in ('ativo','pausado')
         and (new.nome is distinct from old.nome
              or new.descricao is distinct from old.descricao
              or new.fotos is distinct from old.fotos) then
        new.status := 'em_analise';
      end if;
    end if;
  end if;

  -- leilão começa a contar quando é publicado (aprovado)
  if new.modo = 'leilao' and new.status = 'ativo' and new.termina_em is null then
    new.termina_em := public.agora() + make_interval(days => new.duracao_dias);
  end if;
  return new;
end $$;

-- 4) Modelos de IA: personagens geradas por inteligência artificial, sempre
--    identificadas no site e só com venda de VIP.
alter table public.profiles
  add column if not exists ia boolean not null default false;

-- 5) protect_profile: só o admin liga/desliga "modelo de IA"
--    (Base = versão de plano-fundadora.sql; adiciona a trava de 'ia'.)
create or replace function public.protect_profile()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not public.has_role(auth.uid(),'admin') then
    if tg_op = 'INSERT' then
      new.status := 'pending';
      new.destaque := false;
      new.plano := null;
      new.plano_expira := null;
      new.verificado := false;
      new.fundadora := false;
      new.ia := false;
    else
      if new.status = 'active' and old.status <> 'active' then
        new.status := old.status;            -- só o admin ativa
      end if;
      new.destaque := old.destaque;          -- só o admin destaca
      new.plano := old.plano;                -- só o admin/servidor define plano
      new.plano_expira := old.plano_expira;
      new.verificado := old.verificado;      -- só o admin verifica
      new.fundadora := old.fundadora;        -- só o servidor crava fundadora
      new.ia := old.ia;                      -- só o admin liga/desliga modelo de IA
    end if;
  end if;
  return new;
end $$;

-- 6) Textos do catálogo de características: sem "acompanhante" em nome visível.
--    (As tags 'mininha' e 'fantasia-colegial' não têm flag de ativo; o front as
--    oculta por slug em SLUGS_OCULTOS — nenhuma linha é apagada.)
update public.caracteristicas set nome = 'Luxo'
  where grupo = 'persona' and slug = 'acompanhante-luxo';
