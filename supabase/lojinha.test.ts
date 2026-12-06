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

const T0 = '2026-12-05T20:00:00Z'
const depois = (min: number) => new Date(Date.parse(T0) + min * 60_000).toISOString()

/** Leilão de 1 dia aprovado em T0 (termina em T0 + 24h), lance inicial 100. */
async function leilaoAtivo(b: Banco) {
  await b.agora(T0)
  const m = await b.criarModelo({ plano: 'ouro' })
  const id = await novoItem(b, m, { modo: 'leilao', preco: null, lance_inicial: 100, duracao_dias: 1 })
  await aprovar(b, id)
  return { m, id }
}
const FIM = 24 * 60

async function lance(b: Banco, cliente: string, item: string, valor: number, apelido = 'cliente') {
  await b.comoUsuario(cliente)
  await b.db.query(`select dar_lance($1, $2, $3)`, [item, valor, apelido])
}

async function processar(b: Banco, minutos: number) {
  await b.agora(depois(minutos))
  await b.comoServico()
  await b.db.query(`select processar_lojinha()`)
}

async function pedidosDo(b: Banco, item: string) {
  await b.comoServico()
  return (
    await b.db.query<{ status: string; valor: string; comprador_id: string; expira_em: Date }>(
      `select status, valor, comprador_id, expira_em from loja_pedidos where item_id=$1 order by criado_em, status`,
      [item],
    )
  ).rows
}

describe('lojinha — leilão', () => {
  it('primeiro lance aceita o lance inicial; o seguinte exige +5', async () => {
    const b = await novoBanco()
    const { id } = await leilaoAtivo(b)
    const [c1, c2] = [await b.criarCliente(), await b.criarCliente()]
    await lance(b, c1, id, 100)
    await expect(lance(b, c2, id, 104)).rejects.toThrow('Lance mínimo: R$ 105')
    await lance(b, c2, id, 105)
  })

  it('dona não dá lance', async () => {
    const b = await novoBanco()
    const { m, id } = await leilaoAtivo(b)
    await expect(lance(b, m.userId, id, 100)).rejects.toThrow('Você não pode dar lance no próprio item')
  })

  it('lance nos últimos 5 minutos estica o fim', async () => {
    const b = await novoBanco()
    const { id } = await leilaoAtivo(b)
    await b.agora(depois(FIM - 3))
    await lance(b, await b.criarCliente(), id, 100)
    const r = await linha<{ termina_em: Date }>(b, `select termina_em from loja_itens where id=$1`, [id])
    expect(new Date(r.termina_em).getTime()).toBe(Date.parse(depois(FIM + 2)))
  })

  it('lance longe do fim não mexe no horário', async () => {
    const b = await novoBanco()
    const { id } = await leilaoAtivo(b)
    await b.agora(depois(60))
    await lance(b, await b.criarCliente(), id, 100)
    const r = await linha<{ termina_em: Date }>(b, `select termina_em from loja_itens where id=$1`, [id])
    expect(new Date(r.termina_em).getTime()).toBe(Date.parse(depois(FIM)))
  })

  it('lance depois do fim é recusado', async () => {
    const b = await novoBanco()
    const { id } = await leilaoAtivo(b)
    await b.agora(depois(FIM + 1))
    await expect(lance(b, await b.criarCliente(), id, 100)).rejects.toThrow('Leilão encerrado')
  })

  it('encerramento cria pedido de 24h para o maior lance', async () => {
    const b = await novoBanco()
    const { id } = await leilaoAtivo(b)
    const [c1, c2] = [await b.criarCliente(), await b.criarCliente()]
    await lance(b, c1, id, 100)
    await lance(b, c2, id, 130)
    await processar(b, FIM + 1)
    const ps = await pedidosDo(b, id)
    expect(ps).toHaveLength(1)
    expect(ps[0].status).toBe('aguardando_pagamento')
    expect(Number(ps[0].valor)).toBe(130)
    expect(ps[0].comprador_id).toBe(c2)
    expect(new Date(ps[0].expira_em).getTime()).toBe(Date.parse(depois(FIM + 1 + 24 * 60)))
    expect((await linha<{ status: string }>(b, `select status from loja_itens where id=$1`, [id])).status).toBe('vendido')
    // rodar de novo não duplica
    await processar(b, FIM + 2)
    expect(await pedidosDo(b, id)).toHaveLength(1)
  })

  it('vencedor que não paga perde a vez e o próximo cliente ganha', async () => {
    const b = await novoBanco()
    const { id } = await leilaoAtivo(b)
    const [a, bb] = [await b.criarCliente(), await b.criarCliente()]
    await lance(b, a, id, 100)
    await lance(b, bb, id, 140)
    await lance(b, a, id, 160)
    await processar(b, FIM + 1)
    await processar(b, FIM + 1 + 25 * 60)
    const ps = await pedidosDo(b, id)
    expect(ps.map((p) => [p.status, Number(p.valor), p.comprador_id])).toEqual([
      ['cancelado', 160, a],
      ['aguardando_pagamento', 140, bb],
    ])
  })

  it('ninguém paga → item encerrado sem pedido aberto', async () => {
    const b = await novoBanco()
    const { id } = await leilaoAtivo(b)
    const [a, bb] = [await b.criarCliente(), await b.criarCliente()]
    await lance(b, a, id, 100)
    await lance(b, bb, id, 140)
    await processar(b, FIM + 1)
    await processar(b, FIM + 1 + 25 * 60)
    await processar(b, FIM + 1 + 50 * 60)
    const ps = await pedidosDo(b, id)
    expect(ps.every((p) => p.status === 'cancelado')).toBe(true)
    expect((await linha<{ status: string }>(b, `select status from loja_itens where id=$1`, [id])).status).toBe('encerrado')
  })

  it('leilão sem lance termina encerrado', async () => {
    const b = await novoBanco()
    const { id } = await leilaoAtivo(b)
    await processar(b, FIM + 1)
    expect(await pedidosDo(b, id)).toHaveLength(0)
    expect((await linha<{ status: string }>(b, `select status from loja_itens where id=$1`, [id])).status).toBe('encerrado')
  })

  it('reserva do fixo vencida devolve a unidade', async () => {
    const b = await novoBanco()
    await b.agora(T0)
    const { id } = await itemFixoAtivo(b)
    const pedido = await reservar(b, await b.criarCliente(), id)
    await processar(b, 31)
    expect((await linha<{ status: string }>(b, `select status from loja_pedidos where id=$1`, [pedido])).status).toBe('cancelado')
    expect(await linha(b, `select status, quantidade from loja_itens where id=$1`, [id])).toEqual({
      status: 'ativo',
      quantidade: 1,
    })
  })

  it('libera o dinheiro 7 dias depois de enviado e apaga o endereço', async () => {
    const b = await novoBanco()
    await b.agora(T0)
    const { m, id } = await itemFixoAtivo(b, 'ouro', { entrega_correios: true })
    const c = await b.criarCliente()
    const pedido = await reservar(b, c, id)
    await b.comoServico()
    await b.db.query(`select * from preparar_pagamento_loja($1,$2,'correios',$3)`, [pedido, c, JSON.stringify(ENDERECO)])
    await b.db.query(`select anexar_cobranca_loja($1,'pay_e')`, [pedido])
    await b.db.query(`select confirmar_pedido_loja('pay_e', 200)`)
    await b.db.query(`update loja_pedidos set status='enviado', enviado_em=$2 where id=$1`, [pedido, depois(60)])
    await processar(b, 60 + 7 * 24 * 60 - 1)
    expect((await linha<{ status: string }>(b, `select status from loja_pedidos where id=$1`, [pedido])).status).toBe('enviado')
    await processar(b, 60 + 7 * 24 * 60 + 1)
    const p = await linha<{ status: string; endereco: unknown }>(b, `select status, endereco from loja_pedidos where id=$1`, [pedido])
    expect(p).toEqual({ status: 'liberado', endereco: null })
    const w = await linha<{ status: string }>(b, `select status from wallet_entries where profile_id=$1`, [m.profileId])
    expect(w.status).toBe('confirmado')
  })
})

/** Pedido fixo pago pelos Correios (endereço gravado). */
async function pedidoPago(b: Banco) {
  await b.agora(T0)
  const { m, id } = await itemFixoAtivo(b, 'ouro', { entrega_correios: true })
  const c = await b.criarCliente()
  const pedido = await reservar(b, c, id)
  await b.comoServico()
  await b.db.query(`select * from preparar_pagamento_loja($1,$2,'correios',$3)`, [pedido, c, JSON.stringify(ENDERECO)])
  await b.db.query(`select anexar_cobranca_loja($1,'pay_pv')`, [pedido])
  await b.db.query(`select confirmar_pedido_loja('pay_pv', 200)`)
  return { m, c, pedido }
}

describe('lojinha — pós-venda e estorno', () => {
  it('dona marca enviado e entregue; outra pessoa não', async () => {
    const b = await novoBanco()
    const { m, c, pedido } = await pedidoPago(b)
    await b.comoUsuario(c)
    await expect(b.db.query(`select marcar_pedido_loja($1,'enviado',null)`, [pedido])).rejects.toThrow('Sem permissão')
    await b.comoUsuario(m.userId)
    await b.db.query(`select marcar_pedido_loja($1,'enviado','BR123')`, [pedido])
    await b.db.query(`select marcar_pedido_loja($1,'entregue',null)`, [pedido])
    const p = await linha<{ status: string; rastreio: string; enviado_em: Date | null; entregue_em: Date | null }>(
      b, `select status, rastreio, enviado_em, entregue_em from loja_pedidos where id=$1`, [pedido])
    expect(p.status).toBe('entregue')
    expect(p.rastreio).toBe('BR123')
    expect(p.enviado_em).not.toBeNull()
    expect(p.entregue_em).not.toBeNull()
  })

  it('cliente confirma o recebimento e libera na hora', async () => {
    const b = await novoBanco()
    const { m, c, pedido } = await pedidoPago(b)
    await b.comoUsuario(m.userId)
    await b.db.query(`select marcar_pedido_loja($1,'enviado',null)`, [pedido])
    await b.comoUsuario(m.userId)
    await expect(b.db.query(`select confirmar_recebimento_loja($1)`, [pedido])).rejects.toThrow('Sem permissão')
    await b.comoUsuario(c)
    await b.db.query(`select confirmar_recebimento_loja($1)`, [pedido])
    expect(await linha(b, `select status, endereco from loja_pedidos where id=$1`, [pedido])).toEqual({
      status: 'liberado',
      endereco: null,
    })
    expect((await linha<{ status: string }>(b, `select status from wallet_entries where profile_id=$1`, [m.profileId])).status)
      .toBe('confirmado')
  })

  it('estorno pelo admin rejeita o crédito e apaga o endereço', async () => {
    const b = await novoBanco()
    const { m, c, pedido } = await pedidoPago(b)
    await b.comoUsuario(c)
    await expect(b.db.query(`select estornar_pedido_loja($1)`, [pedido])).rejects.toThrow('Sem permissão')
    await b.comoAdmin(await b.criarCliente())
    await b.db.query(`select estornar_pedido_loja($1)`, [pedido])
    expect(await linha(b, `select status, endereco from loja_pedidos where id=$1`, [pedido])).toEqual({
      status: 'estornado',
      endereco: null,
    })
    expect((await linha<{ status: string }>(b, `select status from wallet_entries where profile_id=$1`, [m.profileId])).status)
      .toBe('rejeitado')
  })

  it('estorno pelo webhook usa o payment id', async () => {
    const b = await novoBanco()
    const { m, pedido } = await pedidoPago(b)
    await b.comoServico()
    await b.db.query(`select estornar_pedido_loja_por_pagamento('pay_pv')`)
    expect((await linha<{ status: string }>(b, `select status from loja_pedidos where id=$1`, [pedido])).status).toBe('estornado')
    expect((await linha<{ status: string }>(b, `select status from wallet_entries where profile_id=$1`, [m.profileId])).status)
      .toBe('rejeitado')
    // payment desconhecido: nada acontece
    await b.db.query(`select estornar_pedido_loja_por_pagamento('nao_existe')`)
  })

  it('não pula de aguardando_pagamento para enviado', async () => {
    const b = await novoBanco()
    await b.agora(T0)
    const { m, id } = await itemFixoAtivo(b)
    const pedido = await reservar(b, await b.criarCliente(), id)
    await b.comoUsuario(m.userId)
    await expect(b.db.query(`select marcar_pedido_loja($1,'enviado',null)`, [pedido])).rejects.toThrow(
      'Mudança de status inválida',
    )
  })
})

describe('lojinha — correções da revisão final', () => {
  it('rascunho não vira ativo passando por pausado', async () => {
    const b = await novoBanco()
    const m = await b.criarModelo({ plano: 'ouro' })
    const id = await novoItem(b, m)
    await b.comoUsuario(m.userId)
    await b.db.query(`update loja_itens set status = 'pausado' where id = $1`, [id])
    await b.db.query(`update loja_itens set status = 'ativo' where id = $1`, [id])
    expect((await linha<{ status: string }>(b, `select status from loja_itens where id=$1`, [id])).status).toBe('rascunho')
  })

  it('item editado (em análise) não volta ao ar passando por pausado', async () => {
    const b = await novoBanco()
    const m = await b.criarModelo({ plano: 'ouro' })
    const id = await novoItem(b, m)
    await aprovar(b, id)
    await b.comoUsuario(m.userId)
    await b.db.query(`update loja_itens set nome = 'Outra coisa' where id = $1`, [id])
    await b.db.query(`update loja_itens set status = 'pausado' where id = $1`, [id])
    await b.db.query(`update loja_itens set status = 'ativo' where id = $1`, [id])
    expect((await linha<{ status: string }>(b, `select status from loja_itens where id=$1`, [id])).status).toBe('em_analise')
  })

  it('item aprovado ainda pausa e volta ao ar', async () => {
    const b = await novoBanco()
    const m = await b.criarModelo({ plano: 'ouro' })
    const id = await novoItem(b, m)
    await aprovar(b, id)
    await b.comoUsuario(m.userId)
    await b.db.query(`update loja_itens set status = 'pausado' where id = $1`, [id])
    await b.db.query(`update loja_itens set status = 'ativo' where id = $1`, [id])
    expect((await linha<{ status: string }>(b, `select status from loja_itens where id=$1`, [id])).status).toBe('ativo')
  })

  it('Pix antigo pago depois de gerar um novo ainda confirma o pedido, uma vez só', async () => {
    const b = await novoBanco()
    const { m, id } = await itemFixoAtivo(b)
    const c = await b.criarCliente()
    const pedido = await reservar(b, c, id)
    await b.comoServico()
    await b.db.query(`select * from preparar_pagamento_loja($1, $2, 'encontro', null)`, [pedido, c])
    await b.db.query(`select anexar_cobranca_loja($1, 'pay_velho')`, [pedido])
    await b.db.query(`select anexar_cobranca_loja($1, 'pay_novo')`, [pedido])
    await b.db.query(`select confirmar_pedido_loja('pay_velho', 200)`)
    await b.db.query(`select confirmar_pedido_loja('pay_novo', 200)`)
    expect((await linha<{ status: string }>(b, `select status from loja_pedidos where id=$1`, [pedido])).status).toBe('pago')
    const w = (await b.db.query(`select 1 from wallet_entries where profile_id=$1`, [m.profileId])).rows
    expect(w).toHaveLength(1)
    await b.db.query(`select estornar_pedido_loja_por_pagamento('pay_velho')`)
    expect((await linha<{ status: string }>(b, `select status from loja_pedidos where id=$1`, [pedido])).status).toBe('estornado')
  })

  it('foto fora da pasta da dona no bucket é recusada', async () => {
    const b = await novoBanco()
    const m = await b.criarModelo({ plano: 'ouro' })
    await expect(novoItem(b, m, { fotos: ['https://outro-site.com/x.jpg'] })).rejects.toThrow('Foto inválida')
    const ok = `https://abc.supabase.co/storage/v1/object/public/loja-itens/${m.userId}/a.jpg`
    await expect(novoItem(b, m, { fotos: [ok] })).resolves.toBeTruthy()
    const outraDona = `https://abc.supabase.co/storage/v1/object/public/loja-itens/${await b.criarCliente()}/a.jpg`
    await expect(novoItem(b, m, { fotos: [outraDona] })).rejects.toThrow('Foto inválida')
  })

  it('modelo só vê o endereço depois do pagamento', async () => {
    const b = await novoBanco()
    const { m, id } = await itemFixoAtivo(b, 'ouro', { entrega_correios: true })
    const c = await b.criarCliente()
    const pedido = await reservar(b, c, id)
    await b.comoServico()
    await b.db.query(`select * from preparar_pagamento_loja($1,$2,'correios',$3)`, [pedido, c, JSON.stringify(ENDERECO)])
    await b.db.query(`select anexar_cobranca_loja($1,'pay_end')`, [pedido])
    await b.comoUsuario(m.userId)
    const antes = (await b.db.query<{ endereco: unknown }>(`select endereco from loja_pedidos where id=$1`, [pedido])).rows[0]
    expect(antes.endereco).toBeNull()
    await b.comoServico()
    await b.db.query(`select confirmar_pedido_loja('pay_end', 200)`)
    await b.comoUsuario(m.userId)
    const depoisPago = (await b.db.query<{ endereco: { cep: string } }>(`select endereco from loja_pedidos where id=$1`, [pedido])).rows[0]
    expect(depoisPago.endereco.cep).toBe('30000-000')
  })

  it('pedido vencido e Pix atrasado não guardam o endereço', async () => {
    const b = await novoBanco()
    await b.agora(T0)
    const { id } = await itemFixoAtivo(b, 'ouro', { entrega_correios: true })
    const c = await b.criarCliente()
    const pedido = await reservar(b, c, id)
    await b.comoServico()
    await b.db.query(`select * from preparar_pagamento_loja($1,$2,'correios',$3)`, [pedido, c, JSON.stringify(ENDERECO)])
    await b.db.query(`select anexar_cobranca_loja($1,'pay_tarde')`, [pedido])
    // outra cliente leva a última unidade depois que a reserva vence
    await processar(b, 31)
    await reservar(b, await b.criarCliente(), id)
    await b.comoServico()
    await b.db.query(`select confirmar_pedido_loja('pay_tarde', 200)`)
    const p = await linha<{ status: string; endereco: unknown }>(b, `select status, endereco from loja_pedidos where id=$1`, [pedido])
    expect(p).toEqual({ status: 'pago_cancelado', endereco: null })
    const n = await linha<{ n: number }>(b, `select count(*)::int as n from loja_enderecos_pendentes where pedido_id=$1`, [pedido])
    expect(n.n).toBe(0)
  })

  it('mesma cliente comprando de novo recebe a mesma reserva', async () => {
    const b = await novoBanco()
    const { id } = await itemFixoAtivo(b, 'ouro', { quantidade: 3 })
    const c = await b.criarCliente()
    const p1 = await reservar(b, c, id)
    const p2 = await reservar(b, c, id)
    expect(p2).toBe(p1)
    expect((await linha<{ quantidade: number }>(b, `select quantidade from loja_itens where id=$1`, [id])).quantidade).toBe(2)
  })

  it('cliente tem no máximo 3 reservas abertas', async () => {
    const b = await novoBanco()
    const c = await b.criarCliente()
    for (let i = 0; i < 3; i++) await reservar(b, c, (await itemFixoAtivo(b)).id)
    const quarto = (await itemFixoAtivo(b)).id
    await expect(reservar(b, c, quarto)).rejects.toThrow('Você já tem 3 reservas abertas')
  })
})
