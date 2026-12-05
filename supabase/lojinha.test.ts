// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { novoBanco } from '../src/test/pg'
import type { Banco } from '../src/test/pg'

/** Insere um item como a dona (status pedido é ignorado pelo trigger para não-admin). */
async function novoItem(
  b: Banco,
  m: { userId: string; profileId: string },
  extra: Record<string, unknown> = {},
): Promise<string> {
  const campos = {
    profile_id: m.profileId,
    nome: 'Calcinha',
    descricao: 'Renda preta',
    modo: 'fixo',
    preco: 180,
    quantidade: 1,
    entrega_encontro: true,
    entrega_correios: false,
    ...extra,
  }
  const cols = Object.keys(campos)
  const vals = Object.values(campos)
  await b.comoUsuario(m.userId)
  const { rows } = await b.db.query<{ id: string }>(
    `insert into loja_itens (${cols.join(',')}) values (${cols.map((_, i) => `$${i + 1}`).join(',')}) returning id`,
    vals,
  )
  return rows[0].id
}

async function aprovar(b: Banco, itemId: string) {
  const admin = await b.criarCliente()
  await b.comoAdmin(admin)
  await b.db.query(`update loja_itens set status = 'ativo' where id = $1`, [itemId])
}

describe('lojinha — itens', () => {
  it('modelo não consegue publicar o item sozinha (vai para rascunho)', async () => {
    const b = await novoBanco()
    const m = await b.criarModelo({ plano: 'ouro' })
    const id = await novoItem(b, m, { status: 'ativo' })
    const { rows } = await b.db.query<{ status: string }>(`select status from loja_itens where id = $1`, [id])
    expect(rows[0].status).toBe('rascunho')
  })

  it('editar nome de item ativo volta para em_analise', async () => {
    const b = await novoBanco()
    const m = await b.criarModelo({ plano: 'ouro' })
    const id = await novoItem(b, m)
    await aprovar(b, id)
    await b.comoUsuario(m.userId)
    await b.db.query(`update loja_itens set nome = 'Calcinha nova' where id = $1`, [id])
    const { rows } = await b.db.query<{ status: string }>(`select status from loja_itens where id = $1`, [id])
    expect(rows[0].status).toBe('em_analise')
  })

  it('leilão com lance não pode ser alterado pela dona', async () => {
    const b = await novoBanco()
    const m = await b.criarModelo({ plano: 'ouro' })
    const id = await novoItem(b, m, {
      modo: 'leilao',
      preco: null,
      lance_inicial: 100,
      duracao_dias: 3,
    })
    await aprovar(b, id)
    const c = await b.criarCliente()
    await b.comoServico()
    await b.db.query(`insert into loja_lances (item_id, cliente_id, valor) values ($1, $2, 100)`, [id, c])
    await b.comoUsuario(m.userId)
    await expect(
      b.db.query(`update loja_itens set status = 'pausado' where id = $1`, [id]),
    ).rejects.toThrow('Leilão com lance não pode ser alterado')
  })

  it('público não vê item de modelo que perdeu o plano', async () => {
    const b = await novoBanco()
    const m = await b.criarModelo({ plano: 'ouro' })
    const id = await novoItem(b, m)
    await aprovar(b, id)
    await b.comoUsuario(null)
    expect((await b.db.query(`select id from loja_itens`)).rows).toHaveLength(1)
    await b.comoServico()
    await b.db.query(`update profiles set plano = 'prata' where id = $1`, [m.profileId])
    await b.comoUsuario(null)
    expect((await b.db.query(`select id from loja_itens`)).rows).toHaveLength(0)
  })

  it('cliente não insere lance nem pedido direto', async () => {
    const b = await novoBanco()
    const m = await b.criarModelo({ plano: 'ouro' })
    const id = await novoItem(b, m)
    await aprovar(b, id)
    const c = await b.criarCliente()
    await b.comoUsuario(c)
    await expect(
      b.db.query(`insert into loja_lances (item_id, cliente_id, valor) values ($1, $2, 500)`, [id, c]),
    ).rejects.toThrow()
    await expect(
      b.db.query(
        `insert into loja_pedidos (item_id, profile_id, comprador_id, valor, taxa_pct, status, expira_em)
         values ($1, $2, $3, 1, 0, 'pago', now())`,
        [id, m.profileId, c],
      ),
    ).rejects.toThrow()
  })

  it('telefone e @ na descrição viram •••', async () => {
    const b = await novoBanco()
    const m = await b.criarModelo({ plano: 'ouro' })
    const id = await novoItem(b, m, { descricao: 'chama 31 99999-8888 @ju' })
    const { rows } = await b.db.query<{ descricao: string }>(`select descricao from loja_itens where id = $1`, [id])
    expect(rows[0].descricao).toBe('chama ••• •••')
  })

  it('view pública mascara o apelido', async () => {
    const b = await novoBanco()
    const m = await b.criarModelo({ plano: 'ouro' })
    const id = await novoItem(b, m, {
      modo: 'leilao',
      preco: null,
      lance_inicial: 100,
      duracao_dias: 3,
    })
    await aprovar(b, id)
    const c1 = await b.criarCliente()
    const c2 = await b.criarCliente()
    await b.comoServico()
    await b.db.query(
      `insert into loja_lances (item_id, cliente_id, valor, apelido) values ($1,$2,100,'juliana'), ($1,$3,105,'jo')`,
      [id, c1, c2],
    )
    await b.comoUsuario(null)
    const { rows } = await b.db.query<{ apelido_mascarado: string }>(
      `select apelido_mascarado from loja_lances_publicos where item_id = $1 order by valor`,
      [id],
    )
    expect(rows.map((r) => r.apelido_mascarado)).toEqual(['j•••a', '•••'])
  })

  it('leilão exige duração de 1 a 7 dias e começa a contar na aprovação', async () => {
    const b = await novoBanco()
    const m = await b.criarModelo({ plano: 'ouro' })
    await expect(novoItem(b, m, { modo: 'leilao', preco: null, lance_inicial: 100 })).rejects.toThrow()
    await expect(
      novoItem(b, m, { modo: 'leilao', preco: null, lance_inicial: 100, duracao_dias: 8 }),
    ).rejects.toThrow()
    const id = await novoItem(b, m, { modo: 'leilao', preco: null, lance_inicial: 100, duracao_dias: 2 })
    await b.agora('2026-12-05T20:00:00Z')
    await aprovar(b, id)
    const { rows } = await b.db.query<{ termina_em: Date; quantidade: number }>(
      `select termina_em, quantidade from loja_itens where id = $1`,
      [id],
    )
    expect(new Date(rows[0].termina_em).toISOString()).toBe('2026-12-07T20:00:00.000Z')
    expect(rows[0].quantidade).toBe(1)
  })
})
