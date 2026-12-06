import { describe, expect, it } from 'vitest'

import { fmtCentavos, lanceMinimo, mascararApelido, tempoRestante, textoStatusPedido, validarItem } from './loja'

describe('lanceMinimo', () => {
  it('sem lance vale o lance inicial; com lance, maior + R$ 5', () => {
    expect(lanceMinimo(100, null)).toBe(100)
    expect(lanceMinimo(100, 240)).toBe(245)
  })
})

describe('tempoRestante', () => {
  const agora = new Date('2026-12-05T20:00:00Z')
  it('minutos e segundos no fim', () => {
    expect(tempoRestante('2026-12-05T20:04:09Z', agora)).toEqual({ encerrado: false, texto: '4m 09s' })
  })
  it('horas e minutos', () => {
    expect(tempoRestante('2026-12-05T23:05:00Z', agora)).toEqual({ encerrado: false, texto: '3h 05m' })
  })
  it('dias e horas', () => {
    expect(tempoRestante('2026-12-08T00:00:00Z', agora)).toEqual({ encerrado: false, texto: '2d 4h' })
  })
  it('encerrado', () => {
    expect(tempoRestante('2026-12-05T19:00:00Z', agora)).toEqual({ encerrado: true, texto: 'Encerrado' })
  })
})

describe('mascararApelido', () => {
  it('mostra só a primeira e a última letra', () => {
    expect(mascararApelido('juliana')).toBe('j•••a')
    expect(mascararApelido('jo')).toBe('•••')
    expect(mascararApelido(null)).toBe('•••')
  })
})

describe('textoStatusPedido', () => {
  it('traduz os status', () => {
    expect(textoStatusPedido('aguardando_pagamento')).toBe('Aguardando pagamento')
    expect(textoStatusPedido('liberado')).toBe('Concluído')
    expect(textoStatusPedido('pago_cancelado')).toBe('Em estorno')
  })
})

describe('validarItem', () => {
  const base = { nome: 'Salto', modo: 'fixo' as const, preco: 100, quantidade: 1, encontro: true, correios: false, fotos: 1 }
  it('item válido', () => {
    expect(validarItem(base)).toBeNull()
  })
  it('leilão dura de 1 a 7 dias', () => {
    expect(validarItem({ ...base, modo: 'leilao', preco: null, lanceInicial: 50, dias: 9 })).toBe(
      'O leilão dura de 1 a 7 dias.',
    )
  })
  it('precisa de uma forma de entrega', () => {
    expect(validarItem({ ...base, encontro: false })).toBe('Escolha pelo menos uma forma de entrega.')
  })
  it('no máximo 4 fotos', () => {
    expect(validarItem({ ...base, fotos: 5 })).toBe('Use no máximo 4 fotos.')
  })
  it('pelo menos 1 foto e nome', () => {
    expect(validarItem({ ...base, fotos: 0 })).toBe('Coloque pelo menos 1 foto.')
    expect(validarItem({ ...base, nome: ' a ' })).toBe('Dê um nome ao item (2 a 80 letras).')
  })
  it('preço e lance inicial positivos', () => {
    expect(validarItem({ ...base, preco: 0 })).toBe('Informe o preço.')
    expect(validarItem({ ...base, modo: 'leilao', lanceInicial: null, dias: 3 })).toBe('Informe o lance inicial.')
    expect(validarItem({ ...base, quantidade: 0 })).toBe('A quantidade mínima é 1.')
  })
})

describe('fmtCentavos', () => {
  it('sempre mostra os centavos', () => {
    expect(fmtCentavos(212.5)).toBe('R$ 212,50')
    expect(fmtCentavos(153)).toBe('R$ 153,00')
    expect(fmtCentavos(1234.567)).toBe('R$ 1.234,57')
  })
})
