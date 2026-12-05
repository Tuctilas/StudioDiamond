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

const ENDERECO = { nome: 'João', cep: '30000-000', rua: 'Rua A', numero: '10', cidade: 'BH', uf: 'MG' }

/** Item fixo aprovado; devolve ids. */
async function itemFixoAtivo(b: Banco, plano = 'ouro', extra: Record<string, unknown> = {}) {
  const m = await b.criarModelo({ plano })
  const id = await novoItem(b, m, { preco: 200, ...extra })
  await aprovar(b, id)
  return { m, id }
}

async function reservar(b: Banco, cliente: string, itemId: string): Promise<string> {
  await b.comoUsuario(cliente)
  const { rows } = await b.db.query<{ p: string }>(`select reservar_item_loja($1) as p`, [itemId])
  return rows[0].p
}

async function pagar(b: Banco, pedido: string, cliente: string, payment: string, valor: number) {
  await b.comoServico()
  await b.db.query(`select * from preparar_pagamento_loja($1, $2, 'encontro', null)`, [pedido, cliente])
  await b.db.query(`select anexar_cobranca_loja($1, $2)`, [pedido, payment])
  await b.db.query(`select confirmar_pedido_loja($1, $2)`, [payment, valor])
}

async function linha<T>(b: Banco, sql: string, params: unknown[] = []): Promise<T> {
  await b.comoServico()
  return (await b.db.query<T>(sql, params)).rows[0]
}

describe('lojinha — preço fixo', () => {
  it('reserva baixa o estoque e marca vendido na última unidade', async () => {
    const b = await novoBanco()
    await b.agora('2026-12-05T20:00:00Z')
    const { id } = await itemFixoAtivo(b)
    const c = await b.criarCliente()
    const pedido = await reservar(b, c, id)
    const item = await linha<{ status: string; quantidade: number }>(b, `select status, quantidade from loja_itens where id=$1`, [id])
    expect(item).toEqual({ status: 'vendido', quantidade: 0 })
    const p = await linha<{ status: string; expira_em: Date; valor: string; taxa_pct: string }>(
      b, `select status, expira_em, valor, taxa_pct from loja_pedidos where id=$1`, [pedido])
    expect(p.status).toBe('aguardando_pagamento')
    expect(new Date(p.expira_em).toISOString()).toBe('2026-12-05T20:30:00.000Z')
    expect(Number(p.valor)).toBe(200)
    expect(Number(p.taxa_pct)).toBe(15)
  })

  it('segunda reserva da última unidade falha', async () => {
    const b = await novoBanco()
    const { id } = await itemFixoAtivo(b)
    await reservar(b, await b.criarCliente(), id)
    const c2 = await b.criarCliente()
    await expect(reservar(b, c2, id)).rejects.toThrow('Item indisponível')
  })

  it('dona não compra o próprio item', async () => {
    const b = await novoBanco()
    const { m, id } = await itemFixoAtivo(b)
    await expect(reservar(b, m.userId, id)).rejects.toThrow('Você não pode comprar o próprio item')
  })

  it('pagamento confirmado credita líquido pendente uma única vez', async () => {
    const b = await novoBanco()
    const { m, id } = await itemFixoAtivo(b)
    const c = await b.criarCliente()
    const pedido = await reservar(b, c, id)
    await pagar(b, pedido, c, 'pay_1', 200)
    await b.db.query(`select confirmar_pedido_loja('pay_1', 200)`)
    const w = (await b.db.query<{ valor: string; status: string }>(
      `select valor, status from wallet_entries where profile_id=$1`, [m.profileId])).rows
    expect(w).toHaveLength(1)
    expect(Number(w[0].valor)).toBe(170)
    expect(w[0].status).toBe('pendente')
    expect((await linha<{ status: string }>(b, `select status from loja_pedidos where id=$1`, [pedido])).status).toBe('pago')
  })

  it('Ruby não paga taxa', async () => {
    const b = await novoBanco()
    const { m, id } = await itemFixoAtivo(b, 'ruby')
    const c = await b.criarCliente()
    await pagar(b, await reservar(b, c, id), c, 'pay_r', 200)
    const w = await linha<{ valor: string }>(b, `select valor from wallet_entries where profile_id=$1`, [m.profileId])
    expect(Number(w.valor)).toBe(200)
  })

  it('valor pago menor não confirma', async () => {
    const b = await novoBanco()
    const { m, id } = await itemFixoAtivo(b)
    const c = await b.criarCliente()
    const pedido = await reservar(b, c, id)
    await pagar(b, pedido, c, 'pay_1', 150)
    expect((await linha<{ status: string }>(b, `select status from loja_pedidos where id=$1`, [pedido])).status)
      .toBe('aguardando_pagamento')
    expect((await b.db.query(`select 1 from wallet_entries where profile_id=$1`, [m.profileId])).rows).toHaveLength(0)
  })

  it('Pix atrasado de pedido cancelado sem estoque vira pago_cancelado e não credita', async () => {
    const b = await novoBanco()
    const { m, id } = await itemFixoAtivo(b)
    const c = await b.criarCliente()
    const pedido = await reservar(b, c, id)
    await b.comoServico()
    await b.db.query(`select anexar_cobranca_loja($1, 'pay_x')`, [pedido])
    await b.db.query(`update loja_pedidos set status='cancelado' where id=$1`, [pedido])
    await b.db.query(`select confirmar_pedido_loja('pay_x', 200)`)
    expect((await linha<{ status: string }>(b, `select status from loja_pedidos where id=$1`, [pedido])).status)
      .toBe('pago_cancelado')
    expect((await b.db.query(`select 1 from wallet_entries where profile_id=$1`, [m.profileId])).rows).toHaveLength(0)
  })

  it('Pix atrasado com estoque sobrando é aceito', async () => {
    const b = await novoBanco()
    const { id } = await itemFixoAtivo(b, 'ouro', { quantidade: 2 })
    const c = await b.criarCliente()
    const pedido = await reservar(b, c, id)
    await b.comoServico()
    await b.db.query(`select anexar_cobranca_loja($1, 'pay_y')`, [pedido])
    // reserva venceu: a unidade voltou ao estoque
    await b.db.query(`update loja_pedidos set status='cancelado' where id=$1`, [pedido])
    await b.db.query(`update loja_itens set quantidade = quantidade + 1 where id=$1`, [id])
    await b.db.query(`select confirmar_pedido_loja('pay_y', 200)`)
    expect((await linha<{ status: string }>(b, `select status from loja_pedidos where id=$1`, [pedido])).status).toBe('pago')
    expect((await linha<{ quantidade: number }>(b, `select quantidade from loja_itens where id=$1`, [id])).quantidade).toBe(1)
  })

  it('preparar pagamento exige endereço nos Correios e recusa outro comprador', async () => {
    const b = await novoBanco()
    const { id } = await itemFixoAtivo(b, 'ouro', { entrega_correios: true })
    const c = await b.criarCliente()
    const outro = await b.criarCliente()
    const pedido = await reservar(b, c, id)
    await b.comoServico()
    await expect(
      b.db.query(`select * from preparar_pagamento_loja($1, $2, 'correios', null)`, [pedido, c]),
    ).rejects.toThrow('Informe o endereço de entrega')
    await expect(
      b.db.query(`select * from preparar_pagamento_loja($1, $2, 'encontro', null)`, [pedido, outro]),
    ).rejects.toThrow('Pedido não encontrado')
    const r = await linha<{ valor: string; descricao: string }>(
      b, `select * from preparar_pagamento_loja($1, $2, 'correios', $3)`, [pedido, c, JSON.stringify(ENDERECO)])
    expect(Number(r.valor)).toBe(200)
    expect(r.descricao).toBe('Calcinha')
  })

  it('preparar pagamento recusa entrega que o item não aceita e prazo vencido', async () => {
    const b = await novoBanco()
    await b.agora('2026-12-05T20:00:00Z')
    const { id } = await itemFixoAtivo(b)
    const c = await b.criarCliente()
    const pedido = await reservar(b, c, id)
    await b.comoServico()
    await expect(
      b.db.query(`select * from preparar_pagamento_loja($1, $2, 'correios', $3)`, [pedido, c, JSON.stringify(ENDERECO)]),
    ).rejects.toThrow('Forma de entrega não aceita')
    await b.agora('2026-12-05T20:31:00Z')
    await expect(
      b.db.query(`select * from preparar_pagamento_loja($1, $2, 'encontro', null)`, [pedido, c]),
    ).rejects.toThrow('Prazo de pagamento encerrado')
  })

  it('taxa fica congelada no pedido', async () => {
    const b = await novoBanco()
    const { m, id } = await itemFixoAtivo(b)
    const c = await b.criarCliente()
    const pedido = await reservar(b, c, id)
    await b.comoServico()
    await b.db.query(`update profiles set plano='ruby' where id=$1`, [m.profileId])
    await pagar(b, pedido, c, 'pay_t', 200)
    const w = await linha<{ valor: string }>(b, `select valor from wallet_entries where profile_id=$1`, [m.profileId])
    expect(Number(w.valor)).toBe(170)
  })

  it('cliente não chama as funções do servidor', async () => {
    const b = await novoBanco()
    const { id } = await itemFixoAtivo(b)
    const c = await b.criarCliente()
    const pedido = await reservar(b, c, id)
    await b.comoUsuario(c)
    await expect(b.db.query(`select confirmar_pedido_loja('pay_z', 200)`)).rejects.toThrow()
    await expect(
      b.db.query(`select * from preparar_pagamento_loja($1, $2, 'encontro', null)`, [pedido, c]),
    ).rejects.toThrow()
  })
})
