-- ============================================================
--  LOJINHA da modelo: itens à venda (preço fixo ou leilão), lances
--  e pedidos pagos por Pix (Asaas). O dinheiro fica PENDENTE na
--  carteira até a entrega. Toda regra de dinheiro e de leilão mora
--  nas funções abaixo (security definer); o navegador só lê e chama RPC.
--  Spec: docs/superpowers/specs/2026-12-05-lojinha-design.md
--  Testes: supabase/lojinha.test.ts (PGlite). Idempotente.
--  Depende de: schema.sql (has_role, profiles), vip.sql (eh_dono, wallet_entries).
-- ============================================================

-- Relógio das regras da lojinha. Em produção é now(); nos testes dá para travar.
create or replace function public.agora()
returns timestamptz language sql stable as $$
  select coalesce(nullif(current_setting('teste.agora', true), '')::timestamptz, now());
$$;

-- Tira telefone, @usuario e link (vender por fora do site). Mesma regra do
-- sanitizarRecado da Edge Function asaas-criar-cobranca.
create or replace function public.limpar_contato(t text)
returns text language plpgsql immutable as $$
declare m text[];
begin
  if t is null then return null; end if;
  t := regexp_replace(t, 'https?://\S+', '•••', 'gi');
  t := regexp_replace(t, '@[A-Za-z0-9._]{2,}', '•••', 'g');
  for m in select regexp_matches(t, '\d[\d\s().-]{6,}\d', 'g') loop
    if length(regexp_replace(m[1], '\D', '', 'g')) >= 8 then
      t := replace(t, m[1], '•••');
    end if;
  end loop;
  return left(btrim(t), 1000);
end $$;

-- Pode vender: plano Ouro, Diamante ou Ruby e perfil publicado.
create or replace function public.pode_vender(p_profile uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = p_profile and plano in ('ouro','diamante','ruby') and status = 'active'
  );
$$;

-- 1) Itens
create table if not exists public.loja_itens (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  nome text not null check (char_length(nome) between 2 and 80),
  descricao text check (char_length(descricao) <= 1000),
  fotos text[] not null default '{}' check (cardinality(fotos) <= 4),
  modo text not null check (modo in ('fixo','leilao')),
  preco numeric,
  quantidade int not null default 1 check (quantidade >= 0),
  lance_inicial numeric,
  duracao_dias int,
  termina_em timestamptz,
  entrega_encontro boolean not null default false,
  entrega_correios boolean not null default false,
  status text not null default 'rascunho'
    check (status in ('rascunho','em_analise','ativo','recusado','pausado','vendido','encerrado')),
  motivo_recusa text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint loja_itens_entrega check (entrega_encontro or entrega_correios),
  constraint loja_itens_fixo check (modo <> 'fixo' or (preco is not null and preco > 0)),
  constraint loja_itens_leilao check (
    modo <> 'leilao' or (
      lance_inicial is not null and lance_inicial > 0
      and duracao_dias is not null and duracao_dias between 1 and 7
      and quantidade = 1
    )
  )
);
create index if not exists loja_itens_profile_idx on public.loja_itens(profile_id, status);
create index if not exists loja_itens_fim_idx on public.loja_itens(termina_em) where modo = 'leilao' and status = 'ativo';

-- 2) Lances
create table if not exists public.loja_lances (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.loja_itens(id) on delete cascade,
  cliente_id uuid not null references auth.users(id) on delete cascade,
  valor numeric not null check (valor > 0),
  apelido text,
  desclassificado boolean not null default false,
  criado_em timestamptz not null default now()
);
create index if not exists loja_lances_item_idx on public.loja_lances(item_id, valor desc);

-- 3) Pedidos (compra no fixo ou vencedor do leilão)
create table if not exists public.loja_pedidos (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.loja_itens(id) on delete restrict,
  profile_id uuid not null references public.profiles(id) on delete restrict,
  comprador_id uuid not null references auth.users(id) on delete restrict,
  lance_id uuid references public.loja_lances(id),
  valor numeric not null check (valor > 0),
  taxa_pct numeric not null check (taxa_pct >= 0 and taxa_pct <= 100),
  entrega text check (entrega in ('encontro','correios')),
  endereco jsonb,
  rastreio text,
  status text not null default 'aguardando_pagamento'
    check (status in ('aguardando_pagamento','pago','enviado','entregue','liberado',
                      'cancelado','pago_cancelado','estornado')),
  expira_em timestamptz not null,
  asaas_payment_id text unique,
  wallet_entry_id uuid references public.wallet_entries(id),
  criado_em timestamptz not null default now(),
  pago_em timestamptz,
  enviado_em timestamptz,
  entregue_em timestamptz,
  liberado_em timestamptz
);
create index if not exists loja_pedidos_comprador_idx on public.loja_pedidos(comprador_id, criado_em desc);
create index if not exists loja_pedidos_profile_idx on public.loja_pedidos(profile_id, criado_em desc);
create index if not exists loja_pedidos_status_idx on public.loja_pedidos(status, expira_em);

-- Lances visíveis a todos, sem quem deu (apelido mascarado).
-- Toda cobrança Pix gerada para um pedido (gerar de novo não perde a anterior).
create table if not exists public.loja_cobrancas (
  payment_id text primary key,
  pedido_id uuid not null references public.loja_pedidos(id) on delete cascade,
  criado_em timestamptz not null default now()
);
-- Endereço informado antes do pagamento: a modelo só vê depois do Pix confirmado.
create table if not exists public.loja_enderecos_pendentes (
  pedido_id uuid primary key references public.loja_pedidos(id) on delete cascade,
  endereco jsonb not null
);
alter table public.loja_cobrancas enable row level security;
alter table public.loja_enderecos_pendentes enable row level security;
revoke all on public.loja_cobrancas from anon, authenticated;
revoke all on public.loja_enderecos_pendentes from anon, authenticated;

create or replace view public.loja_lances_publicos as
  select l.item_id, l.valor, l.criado_em,
         case when char_length(coalesce(l.apelido, '')) < 3 then '•••'
              else left(l.apelido, 1) || '•••' || right(l.apelido, 1) end as apelido_mascarado
  from public.loja_lances l
  join public.loja_itens i on i.id = l.item_id
  where i.status in ('ativo','vendido','encerrado') and not l.desclassificado;

-- Item já tem lance / pedido? (security definer: o RLS esconde lances e pedidos de outros)
create or replace function public.item_tem_lance(p_item uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.loja_lances where item_id = p_item);
$$;
create or replace function public.item_tem_pedido(p_item uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.loja_pedidos where item_id = p_item);
$$;

-- 4) Proteção dos itens: a dona não se auto-aprova, edição de item publicado volta
--    para análise e leilão com lance fica congelado. Funções do sistema marcam
--    lojinha.sistema = '1' para mudar status (vendido, encerrado...).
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
    select user_id::text into v_dono from public.profiles where id = new.profile_id;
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
drop trigger if exists trg_proteger_item_loja on public.loja_itens;
create trigger trg_proteger_item_loja before insert or update on public.loja_itens
  for each row execute function public.proteger_item_loja();

-- 5) RLS
alter table public.loja_itens enable row level security;
alter table public.loja_lances enable row level security;
alter table public.loja_pedidos enable row level security;

drop policy if exists "loja_itens: publico le" on public.loja_itens;
create policy "loja_itens: publico le" on public.loja_itens for select using (
  (status in ('ativo','vendido','encerrado') and public.pode_vender(profile_id))
  or public.eh_dono(profile_id)
  or public.has_role(auth.uid(), 'admin')
);
drop policy if exists "loja_itens: dono cria" on public.loja_itens;
create policy "loja_itens: dono cria" on public.loja_itens
  for insert with check (public.eh_dono(profile_id));
drop policy if exists "loja_itens: dono edita" on public.loja_itens;
create policy "loja_itens: dono edita" on public.loja_itens
  for update using (public.eh_dono(profile_id)) with check (public.eh_dono(profile_id));
drop policy if exists "loja_itens: dono apaga" on public.loja_itens;
create policy "loja_itens: dono apaga" on public.loja_itens
  for delete using (public.eh_dono(profile_id) and not public.item_tem_pedido(id) and not public.item_tem_lance(id));
drop policy if exists "loja_itens: admin tudo" on public.loja_itens;
create policy "loja_itens: admin tudo" on public.loja_itens
  for all using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- lances e pedidos: só leitura (escrita só pelas funções)
drop policy if exists "loja_lances: dono do lance ou admin le" on public.loja_lances;
create policy "loja_lances: dono do lance ou admin le" on public.loja_lances for select using (
  cliente_id = auth.uid() or public.has_role(auth.uid(), 'admin')
);
drop policy if exists "loja_pedidos: partes ou admin leem" on public.loja_pedidos;
create policy "loja_pedidos: partes ou admin leem" on public.loja_pedidos for select using (
  comprador_id = auth.uid() or public.eh_dono(profile_id) or public.has_role(auth.uid(), 'admin')
);

-- ============================================================
--  6) Compra por preço fixo e confirmação do Pix
-- ============================================================

-- Taxa do site sobre a venda: Ruby isento, demais 15% (igual VIP/presentes).
create or replace function public.taxa_loja(p_profile uuid)
returns numeric language sql stable security definer set search_path = public as $$
  select case when plano = 'ruby' then 0 else 15 end from public.profiles where id = p_profile;
$$;

-- Cliente reserva 1 unidade por 30 min e recebe o id do pedido.
create or replace function public.reservar_item_loja(p_item uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v public.loja_itens%rowtype; v_pedido uuid;
begin
  if auth.uid() is null then raise exception 'Faça login para comprar'; end if;
  select * into v from public.loja_itens where id = p_item for update;
  if not found then raise exception 'Item indisponível'; end if;
  if public.eh_dono(v.profile_id) then raise exception 'Você não pode comprar o próprio item'; end if;
  -- já reservou este item e o prazo corre: devolve a mesma reserva
  select id into v_pedido from public.loja_pedidos
   where item_id = p_item and comprador_id = auth.uid() and lance_id is null
     and status = 'aguardando_pagamento' and expira_em > public.agora()
   limit 1;
  if v_pedido is not null then return v_pedido; end if;
  if (select count(*) from public.loja_pedidos
       where comprador_id = auth.uid() and lance_id is null
         and status = 'aguardando_pagamento' and expira_em > public.agora()) >= 3 then
    raise exception 'Você já tem 3 reservas abertas. Pague ou espere expirar.';
  end if;
  if v.status <> 'ativo' or v.modo <> 'fixo' or v.quantidade < 1 or not public.pode_vender(v.profile_id) then
    raise exception 'Item indisponível';
  end if;

  perform set_config('lojinha.sistema', '1', true);
  update public.loja_itens
     set quantidade = quantidade - 1,
         status = case when quantidade - 1 = 0 then 'vendido' else status end
   where id = p_item;
  perform set_config('lojinha.sistema', '', true);

  insert into public.loja_pedidos (item_id, profile_id, comprador_id, valor, taxa_pct, expira_em)
  values (v.id, v.profile_id, auth.uid(), v.preco, public.taxa_loja(v.profile_id),
          public.agora() + interval '30 minutes')
  returning id into v_pedido;
  return v_pedido;
end $$;

-- Edge Function (service role): valida o pedido do comprador e grava a entrega.
create or replace function public.preparar_pagamento_loja(
  p_pedido uuid, p_comprador uuid, p_entrega text, p_endereco jsonb
) returns table (valor numeric, descricao text)
language plpgsql security definer set search_path = public as $$
declare v public.loja_pedidos%rowtype; i public.loja_itens%rowtype; k text;
begin
  select * into v from public.loja_pedidos where id = p_pedido and comprador_id = p_comprador for update;
  if not found then raise exception 'Pedido não encontrado'; end if;
  if v.status <> 'aguardando_pagamento' or v.expira_em <= public.agora() then
    raise exception 'Prazo de pagamento encerrado';
  end if;
  select * into i from public.loja_itens where id = v.item_id;
  if p_entrega = 'encontro' and i.entrega_encontro then
    p_endereco := null;
  elsif p_entrega = 'correios' and i.entrega_correios then
    if p_endereco is null or jsonb_typeof(p_endereco) <> 'object' then
      raise exception 'Informe o endereço de entrega';
    end if;
    foreach k in array array['nome','cep','rua','numero','cidade','uf'] loop
      if coalesce(btrim(p_endereco ->> k), '') = '' then
        raise exception 'Informe o endereço de entrega';
      end if;
    end loop;
  else
    raise exception 'Forma de entrega não aceita';
  end if;
  update public.loja_pedidos set entrega = p_entrega, endereco = null where id = v.id;
  if p_endereco is null then
    delete from public.loja_enderecos_pendentes where pedido_id = v.id;
  else
    insert into public.loja_enderecos_pendentes (pedido_id, endereco) values (v.id, p_endereco)
    on conflict (pedido_id) do update set endereco = excluded.endereco;
  end if;
  return query select v.valor, i.nome;
end $$;

create or replace function public.anexar_cobranca_loja(p_pedido uuid, p_payment_id text)
returns void language sql security definer set search_path = public as $$
  insert into public.loja_cobrancas (payment_id, pedido_id) values (p_payment_id, p_pedido)
  on conflict (payment_id) do nothing;
  update public.loja_pedidos set asaas_payment_id = p_payment_id where id = p_pedido;
$$;

-- Pedido de uma cobrança (a atual ou uma gerada antes).
create or replace function public.pedido_da_cobranca_loja(p_payment_id text)
returns uuid language sql stable security definer set search_path = public as $$
  select coalesce(
    (select pedido_id from public.loja_cobrancas where payment_id = p_payment_id),
    (select id from public.loja_pedidos where asaas_payment_id = p_payment_id)
  );
$$;
revoke all on function public.pedido_da_cobranca_loja(text) from public, anon, authenticated;

-- Webhook: Pix confirmado. Idempotente; no-op se o pagamento não é da lojinha
-- ou se o valor pago não cobre o cobrado. Nunca credita pedido cancelado sem estoque.
create or replace function public.confirmar_pedido_loja(p_payment_id text, p_valor_pago numeric default null)
returns void language plpgsql security definer set search_path = public as $$
declare v public.loja_pedidos%rowtype; i public.loja_itens%rowtype; v_wallet uuid;
begin
  select * into v from public.loja_pedidos where id = public.pedido_da_cobranca_loja(p_payment_id) for update;
  if not found then return; end if;
  if v.status not in ('aguardando_pagamento','cancelado') then return; end if;
  if p_valor_pago is not null and p_valor_pago + 0.01 < v.valor then return; end if;

  select * into i from public.loja_itens where id = v.item_id for update;
  if v.status = 'cancelado' then
    if i.modo = 'fixo' and i.quantidade >= 1 then
      perform set_config('lojinha.sistema', '1', true);
      update public.loja_itens
         set quantidade = quantidade - 1,
             status = case when quantidade - 1 = 0 then 'vendido' else status end
       where id = i.id;
      perform set_config('lojinha.sistema', '', true);
    else
      update public.loja_pedidos set status = 'pago_cancelado', pago_em = now(), endereco = null where id = v.id;
      delete from public.loja_enderecos_pendentes where pedido_id = v.id;
      return;
    end if;
  end if;

  insert into public.wallet_entries (profile_id, tipo, valor, descricao, status)
  values (v.profile_id, 'credito', round(v.valor - (v.valor * v.taxa_pct / 100.0), 2),
          'Lojinha: ' || i.nome, 'pendente')
  returning id into v_wallet;
  update public.loja_pedidos
     set status = 'pago', pago_em = now(), wallet_entry_id = v_wallet,
         endereco = (select endereco from public.loja_enderecos_pendentes where pedido_id = v.id)
   where id = v.id;
  delete from public.loja_enderecos_pendentes where pedido_id = v.id;
end $$;

revoke all on function public.preparar_pagamento_loja(uuid, uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public.anexar_cobranca_loja(uuid, text) from public, anon, authenticated;
revoke all on function public.confirmar_pedido_loja(text, numeric) from public, anon, authenticated;
grant execute on function public.preparar_pagamento_loja(uuid, uuid, text, jsonb) to service_role;
grant execute on function public.anexar_cobranca_loja(uuid, text) to service_role;
grant execute on function public.confirmar_pedido_loja(text, numeric) to service_role;
grant execute on function public.reservar_item_loja(uuid) to authenticated;

-- ============================================================
--  7) Leilão e rotina agendada
-- ============================================================

-- Lance: maior que o mínimo; nos últimos 5 min estica o fim em 5 min.
create or replace function public.dar_lance(p_item uuid, p_valor numeric, p_apelido text)
returns void language plpgsql security definer set search_path = public as $$
declare v public.loja_itens%rowtype; v_maior numeric; v_min numeric;
begin
  if auth.uid() is null then raise exception 'Faça login para dar lance'; end if;
  select * into v from public.loja_itens where id = p_item for update;
  if not found or v.modo <> 'leilao' then raise exception 'Item indisponível'; end if;
  if public.eh_dono(v.profile_id) then raise exception 'Você não pode dar lance no próprio item'; end if;
  if v.status <> 'ativo' or v.termina_em is null or v.termina_em <= public.agora() then
    raise exception 'Leilão encerrado';
  end if;
  if not public.pode_vender(v.profile_id) then raise exception 'Item indisponível'; end if;
  if exists (select 1 from public.loja_lances
             where item_id = p_item and cliente_id = auth.uid() and desclassificado) then
    raise exception 'Você não pode mais dar lance neste item';
  end if;

  select max(valor) into v_maior from public.loja_lances where item_id = p_item and not desclassificado;
  v_min := case when v_maior is null then v.lance_inicial else greatest(v.lance_inicial, v_maior + 5) end;
  if p_valor is null or p_valor < v_min then
    raise exception 'Lance mínimo: R$ %', replace(to_char(v_min, 'FM9999999990.00'), '.', ',');
  end if;

  insert into public.loja_lances (item_id, cliente_id, valor, apelido)
  values (p_item, auth.uid(), p_valor, left(public.limpar_contato(btrim(coalesce(p_apelido, ''))), 30));

  if v.termina_em - public.agora() <= interval '5 minutes' then
    perform set_config('lojinha.sistema', '1', true);
    update public.loja_itens set termina_em = public.agora() + interval '5 minutes' where id = p_item;
    perform set_config('lojinha.sistema', '', true);
  end if;
end $$;
grant execute on function public.dar_lance(uuid, numeric, text) to authenticated;

-- Libera o dinheiro da venda: crédito pendente -> confirmado, apaga o endereço.
create or replace function public.liberar_pedido_loja(p_pedido uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v public.loja_pedidos%rowtype;
begin
  select * into v from public.loja_pedidos where id = p_pedido for update;
  if not found or v.status not in ('enviado','entregue') then return; end if;
  update public.loja_pedidos
     set status = 'liberado', liberado_em = now(), endereco = null
   where id = v.id;
  update public.wallet_entries set status = 'confirmado'
   where id = v.wallet_entry_id and status = 'pendente';
end $$;

-- pg_cron a cada 5 min (supabase/lojinha-cron.sql). Idempotente.
create or replace function public.processar_lojinha()
returns void language plpgsql security definer set search_path = public as $$
declare p record; i record; v_lance public.loja_lances%rowtype;
begin
  perform set_config('lojinha.sistema', '1', true);

  -- 1) pedidos com prazo vencido
  for p in
    select o.*, it.modo from public.loja_pedidos o join public.loja_itens it on it.id = o.item_id
    where o.status = 'aguardando_pagamento' and o.expira_em <= public.agora()
    for update of o
  loop
    update public.loja_pedidos set status = 'cancelado' where id = p.id;
    delete from public.loja_enderecos_pendentes where pedido_id = p.id;
    if p.modo = 'fixo' then
      update public.loja_itens
         set quantidade = quantidade + 1,
             status = case when status = 'vendido' then 'ativo' else status end
       where id = p.item_id;
    else
      -- vencedor que não pagou: fora deste leilão
      update public.loja_lances set desclassificado = true
       where item_id = p.item_id and cliente_id = p.comprador_id;
    end if;
  end loop;

  -- 2) leilões encerrados sem pedido em andamento: próximo maior lance ou encerra
  for i in
    select it.* from public.loja_itens it
    where it.modo = 'leilao' and it.status in ('ativo','vendido')
      and it.termina_em <= public.agora()
      and not exists (
        select 1 from public.loja_pedidos o where o.item_id = it.id
          and o.status in ('aguardando_pagamento','pago','enviado','entregue','liberado','estornado'))
    for update
  loop
    select * into v_lance from public.loja_lances
     where item_id = i.id and not desclassificado
     order by valor desc, criado_em asc limit 1;
    if found then
      insert into public.loja_pedidos (item_id, profile_id, comprador_id, lance_id, valor, taxa_pct, expira_em)
      values (i.id, i.profile_id, v_lance.cliente_id, v_lance.id, v_lance.valor,
              public.taxa_loja(i.profile_id), public.agora() + interval '24 hours');
      update public.loja_itens set status = 'vendido' where id = i.id;
    else
      update public.loja_itens set status = 'encerrado' where id = i.id;
    end if;
  end loop;

  -- 3) liberação 7 dias depois de enviado/entregue
  for p in
    select id from public.loja_pedidos
    where status in ('enviado','entregue')
      and coalesce(enviado_em, entregue_em) + interval '7 days' <= public.agora()
  loop
    perform public.liberar_pedido_loja(p.id);
  end loop;

  perform set_config('lojinha.sistema', '', true);
end $$;

revoke all on function public.liberar_pedido_loja(uuid) from public, anon, authenticated;
revoke all on function public.processar_lojinha() from public, anon, authenticated;
grant execute on function public.processar_lojinha() to service_role;

-- ============================================================
--  8) Pós-venda e estorno
-- ============================================================

-- Dona do item: pago -> enviado (rastreio opcional); pago|enviado -> entregue.
create or replace function public.marcar_pedido_loja(p_pedido uuid, p_status text, p_rastreio text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v public.loja_pedidos%rowtype;
begin
  select * into v from public.loja_pedidos where id = p_pedido for update;
  if not found or not public.eh_dono(v.profile_id) then raise exception 'Sem permissão'; end if;
  if p_status = 'enviado' and v.status = 'pago' then
    update public.loja_pedidos
       set status = 'enviado', enviado_em = now(), rastreio = left(nullif(btrim(p_rastreio), ''), 60)
     where id = v.id;
  elsif p_status = 'entregue' and v.status in ('pago','enviado') then
    update public.loja_pedidos set status = 'entregue', entregue_em = now() where id = v.id;
  else
    raise exception 'Mudança de status inválida';
  end if;
end $$;
grant execute on function public.marcar_pedido_loja(uuid, text, text) to authenticated;

-- Comprador: "Recebi" libera o dinheiro na hora.
create or replace function public.confirmar_recebimento_loja(p_pedido uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v public.loja_pedidos%rowtype;
begin
  select * into v from public.loja_pedidos where id = p_pedido;
  if not found or v.comprador_id is distinct from auth.uid() then raise exception 'Sem permissão'; end if;
  if v.status not in ('enviado','entregue') then raise exception 'Mudança de status inválida'; end if;
  perform public.liberar_pedido_loja(v.id);
end $$;
grant execute on function public.confirmar_recebimento_loja(uuid) to authenticated;

-- Estorno (o admin estorna na Asaas e marca aqui; o webhook de refund faz o mesmo).
-- Se o crédito já tinha sido liberado e sacado, vira 'rejeitado' do mesmo jeito:
-- o saldo da modelo pode ficar negativo e o admin acerta com ela.
create or replace function public.estornar_pedido_loja_interno(p_pedido uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v public.loja_pedidos%rowtype;
begin
  select * into v from public.loja_pedidos where id = p_pedido for update;
  if not found or v.status in ('estornado','cancelado','aguardando_pagamento') then return; end if;
  update public.loja_pedidos set status = 'estornado', endereco = null where id = v.id;
  if v.wallet_entry_id is not null then
    update public.wallet_entries set status = 'rejeitado' where id = v.wallet_entry_id;
  end if;
end $$;

create or replace function public.estornar_pedido_loja(p_pedido uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then raise exception 'Sem permissão'; end if;
  perform public.estornar_pedido_loja_interno(p_pedido);
end $$;
grant execute on function public.estornar_pedido_loja(uuid) to authenticated;

create or replace function public.estornar_pedido_loja_por_pagamento(p_payment_id text)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  v_id := public.pedido_da_cobranca_loja(p_payment_id);
  if v_id is not null then perform public.estornar_pedido_loja_interno(v_id); end if;
end $$;

revoke all on function public.estornar_pedido_loja_interno(uuid) from public, anon, authenticated;
revoke all on function public.estornar_pedido_loja_por_pagamento(text) from public, anon, authenticated;
grant execute on function public.estornar_pedido_loja_por_pagamento(text) to service_role;
