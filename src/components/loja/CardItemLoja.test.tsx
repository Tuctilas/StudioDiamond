import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

import { CardItemLoja } from './CardItemLoja'
import type { ItemComLances } from '#/lib/loja-queries'

afterEach(() => cleanup())

const AGORA = new Date('2026-12-05T12:00:00Z')

function item(p: Partial<ItemComLances>): ItemComLances {
  return {
    id: 'i1',
    profile_id: 'p1',
    nome: 'Sandália dourada',
    descricao: null,
    fotos: ['https://x/f.jpg'],
    modo: 'fixo',
    preco: 180,
    quantidade: 1,
    lance_inicial: null,
    duracao_dias: null,
    termina_em: null,
    entrega_encontro: true,
    entrega_correios: false,
    status: 'ativo',
    motivo_recusa: null,
    criado_em: '2026-12-01T00:00:00Z',
    atualizado_em: '2026-12-01T00:00:00Z',
    maior_lance: null,
    total_lances: 0,
    ...p,
  }
}

const leilao = (p: Partial<ItemComLances> = {}) =>
  item({
    modo: 'leilao',
    preco: null,
    lance_inicial: 100,
    duracao_dias: 3,
    termina_em: '2026-12-05T14:14:30Z',
    maior_lance: 240,
    total_lances: 7,
    ...p,
  })

describe('CardItemLoja', () => {
  it('fixo mostra preço e Comprar', () => {
    render(<CardItemLoja item={item({})} agora={AGORA} onAbrir={() => {}} />)
    expect(screen.getByText('R$ 180')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Comprar' })).toBeTruthy()
  })

  it('leilão mostra maior lance, número de lances e tempo', () => {
    render(<CardItemLoja item={leilao()} agora={AGORA} onAbrir={() => {}} />)
    expect(screen.getByText('R$ 240')).toBeTruthy()
    expect(screen.getByText('7 lances')).toBeTruthy()
    expect(screen.getByText('2h 14m')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Dar lance' })).toBeTruthy()
  })

  it('leilão encerrado não mostra botão de lance', () => {
    render(<CardItemLoja item={leilao({ termina_em: '2026-12-05T11:00:00Z' })} agora={AGORA} onAbrir={() => {}} />)
    expect(screen.queryByRole('button', { name: 'Dar lance' })).toBeNull()
    expect(screen.getByText('Encerrado')).toBeTruthy()
  })

  it('vendido mostra selo Vendido sem botão', () => {
    render(<CardItemLoja item={item({ status: 'vendido', quantidade: 0 })} agora={AGORA} onAbrir={() => {}} />)
    expect(screen.getByText('Vendido')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Comprar' })).toBeNull()
  })
})
