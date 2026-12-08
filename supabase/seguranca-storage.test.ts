// @vitest-environment node
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { beforeAll, describe, expect, it } from 'vitest'

import { novoBanco } from '../src/test/pg'
import type { Banco } from '../src/test/pg'

// Esqueleto mínimo do Storage do Supabase + as políticas antigas (as que liberavam listagem).
const STORAGE = /* sql */ `
create schema storage;
grant usage on schema storage to anon, authenticated, service_role;
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
grant select, insert, update, delete on storage.objects to anon, authenticated, service_role;
create function storage.foldername(name text) returns text[] language sql immutable as
  $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
grant execute on function storage.foldername(text) to anon, authenticated, service_role;
create policy "pp: leitura publica" on storage.objects for select using (bucket_id = 'profile-photos');
create policy "loja: leitura publica" on storage.objects for select using (bucket_id = 'loja-itens');
`

const SQL = readFileSync(fileURLToPath(new URL('./seguranca-storage.sql', import.meta.url)), 'utf8')

async function nomesVisiveis(b: Banco, bucket: string): Promise<string[]> {
  const { rows } = await b.db.query<{ name: string }>(
    `select name from storage.objects where bucket_id = $1 order by name`,
    [bucket],
  )
  return rows.map((r) => r.name)
}

describe('seguranca-storage.sql', () => {
  let b: Banco
  let dona: string
  let outra: string

  beforeAll(async () => {
    b = await novoBanco()
    await b.db.exec(STORAGE)
    dona = (await b.criarModelo()).userId
    outra = (await b.criarModelo()).userId
    await b.comoServico()
    for (const bucket of ['profile-photos', 'loja-itens']) {
      await b.db.query(`insert into storage.objects (bucket_id, name) values ($1, $2), ($1, $3)`, [
        bucket,
        `${dona}/a.jpg`,
        `${outra}/b.jpg`,
      ])
    }
    await b.db.exec(SQL)
    await b.db.exec(SQL) // idempotente
  })

  for (const bucket of ['profile-photos', 'loja-itens']) {
    it(`${bucket}: visitante não lista nada`, async () => {
      await b.comoUsuario(null)
      expect(await nomesVisiveis(b, bucket)).toEqual([])
    })

    it(`${bucket}: dona só vê a própria pasta (remove() continua funcionando)`, async () => {
      await b.comoUsuario(dona)
      expect(await nomesVisiveis(b, bucket)).toEqual([`${dona}/a.jpg`])
    })

    it(`${bucket}: admin vê todas as pastas`, async () => {
      const admin = await b.criarCliente()
      await b.comoAdmin(admin)
      expect(await nomesVisiveis(b, bucket)).toHaveLength(2)
    })
  }

  const funcoes = [
    `reservar_item_loja(gen_random_uuid())`,
    `dar_lance(gen_random_uuid(), 10, 'x')`,
    `marcar_pedido_loja(gen_random_uuid(), 'enviado')`,
    `confirmar_recebimento_loja(gen_random_uuid())`,
    `estornar_pedido_loja(gen_random_uuid())`,
  ]

  for (const f of funcoes) {
    it(`visitante não executa ${f.split('(')[0]}`, async () => {
      await b.comoUsuario(null)
      await expect(b.db.query(`select public.${f}`)).rejects.toThrow(/permission denied/)
    })

    it(`logado ainda executa ${f.split('(')[0]} (cai na regra de negócio, não na permissão)`, async () => {
      await b.comoUsuario(outra)
      await expect(b.db.query(`select public.${f}`)).rejects.toThrow(/^(?!.*permission denied)/)
    })
  }
})
