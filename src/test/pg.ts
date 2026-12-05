// Banco de teste em memória (PGlite = Postgres em WASM) com um esqueleto mínimo
// do schema real do Supabase + o supabase/lojinha.sql. Só para testes.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { PGlite } from '@electric-sql/pglite'

const ESQUELETO = /* sql */ `
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('teste.uid', true), '')::uuid $$;

create role anon; create role authenticated; create role service_role;
grant usage on schema public, auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;

create type public.app_role as enum ('admin', 'cliente');
create table public.user_roles (user_id uuid not null, role public.app_role not null, primary key (user_id, role));
create function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role);
$$;

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  slug text unique,
  nome_exibicao text,
  plano text,
  status text not null default 'active',
  whatsapp text
);
alter table public.profiles enable row level security;
create policy "profiles: leitura" on public.profiles for select using (true);

create function public.eh_dono(p_profile uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = p_profile and p.user_id = auth.uid());
$$;

create table public.wallet_entries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  tipo text not null check (tipo in ('credito','saque')),
  valor numeric not null check (valor >= 0),
  descricao text,
  status text not null default 'confirmado'
    check (status in ('confirmado','pendente','processando','pago','rejeitado')),
  created_at timestamptz not null default now()
);
alter table public.wallet_entries enable row level security;
create policy "wallet: dono/admin le" on public.wallet_entries
  for select using (public.eh_dono(profile_id) or public.has_role(auth.uid(),'admin'));
`

const LOJINHA = readFileSync(fileURLToPath(new URL('../../supabase/lojinha.sql', import.meta.url)), 'utf8')

export interface Banco {
  db: PGlite
  /** Age como um usuário logado (role authenticated), ou visitante (anon) com null. */
  comoUsuario(uid: string | null): Promise<void>
  /** Age como admin logado (cria o papel admin para esse usuário). */
  comoAdmin(uid: string): Promise<void>
  /** Age como o servidor (service role / Edge Function): ignora o RLS. */
  comoServico(): Promise<void>
  criarModelo(o?: { plano?: string }): Promise<{ userId: string; profileId: string }>
  criarCliente(): Promise<string>
  /** Trava o relógio das funções da lojinha (public.agora()). */
  agora(iso: string): Promise<void>
}

let seq = 0

export async function novoBanco(): Promise<Banco> {
  const db = new PGlite()
  await db.exec(ESQUELETO)
  await db.exec(LOJINHA)
  await db.exec(`
    grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
  `)

  async function identidade(uid: string, role: string) {
    await db.query(`reset role`)
    await db.query(`select set_config('teste.uid', $1, false)`, [uid])
    if (role) await db.query(`set role ${role}`)
  }

  const b: Banco = {
    db,
    comoUsuario: (uid) => identidade(uid ?? '', uid ? 'authenticated' : 'anon'),
    async comoAdmin(uid) {
      await identidade('', '')
      await db.query(`insert into public.user_roles values ($1,'admin') on conflict do nothing`, [uid])
      await identidade(uid, 'authenticated')
    },
    comoServico: () => identidade('', ''),
    async criarModelo(o = {}) {
      await identidade('', '')
      const n = ++seq
      const { rows: u } = await db.query<{ id: string }>(
        `insert into auth.users (id, email) values (gen_random_uuid(), $1) returning id`,
        [`modelo${n}@teste.dev`],
      )
      const { rows: p } = await db.query<{ id: string }>(
        `insert into public.profiles (user_id, slug, nome_exibicao, plano, whatsapp)
         values ($1, $2, $3, $4, '5531999990000') returning id`,
        [u[0].id, `modelo-${n}`, `Modelo ${n}`, o.plano ?? 'ouro'],
      )
      return { userId: u[0].id, profileId: p[0].id }
    },
    async criarCliente() {
      await identidade('', '')
      const n = ++seq
      const { rows } = await db.query<{ id: string }>(
        `insert into auth.users (id, email) values (gen_random_uuid(), $1) returning id`,
        [`cliente${n}@teste.dev`],
      )
      return rows[0].id
    },
    async agora(iso) {
      await db.query(`select set_config('teste.agora', $1, false)`, [iso])
    },
  }
  return b
}
