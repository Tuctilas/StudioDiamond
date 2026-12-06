import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { FormItemLoja } from './FormItemLoja'
import type { ItemLoja } from '#/lib/loja-queries'

afterEach(() => cleanup())

const base: ItemLoja = {
  id: 'i1',
  profile_id: 'p1',
  nome: 'Calcinha de renda',
  descricao: null,
  fotos: ['https://x/f.jpg'],
  modo: 'fixo',
  preco: 120,
  quantidade: 1,
  lance_inicial: null,
  duracao_dias: null,
  termina_em: null,
  entrega_encontro: false,
  entrega_correios: false,
  status: 'rascunho',
  motivo_recusa: null,
  criado_em: '2026-12-01T00:00:00Z',
  atualizado_em: '2026-12-01T00:00:00Z',
}

describe('FormItemLoja', () => {
  it('mostra o erro de validação e não chama onSalvar', async () => {
    const onSalvar = vi.fn(async () => null)
    render(<FormItemLoja uid="u1" inicial={base} onSalvar={onSalvar} />)
    fireEvent.click(screen.getByRole('button', { name: 'Enviar para análise' }))
    expect(await screen.findByText('Escolha pelo menos uma forma de entrega.')).toBeTruthy()
    expect(onSalvar).not.toHaveBeenCalled()
  })

  it('leilão pede lance inicial e duração; fixo pede preço e quantidade', () => {
    render(<FormItemLoja uid="u1" onSalvar={async () => null} />)
    expect(screen.getByLabelText('Preço (R$)')).toBeTruthy()
    expect(screen.getByLabelText('Quantidade')).toBeTruthy()
    expect(screen.queryByLabelText('Lance inicial (R$)')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Leilão' }))
    expect(screen.getByLabelText('Lance inicial (R$)')).toBeTruthy()
    expect(screen.getByLabelText('Duração')).toBeTruthy()
    expect(screen.queryByLabelText('Preço (R$)')).toBeNull()
  })

  it('envia o item válido com enviar = true', async () => {
    const onSalvar = vi.fn(async () => null)
    render(<FormItemLoja uid="u1" inicial={{ ...base, entrega_correios: true }} onSalvar={onSalvar} />)
    fireEvent.click(screen.getByRole('button', { name: 'Enviar para análise' }))
    await vi.waitFor(() => expect(onSalvar).toHaveBeenCalledOnce())
    const [item, enviar] = onSalvar.mock.calls[0] as unknown as [Record<string, unknown>, boolean]
    expect(enviar).toBe(true)
    expect(item).toMatchObject({ nome: 'Calcinha de renda', modo: 'fixo', preco: 120, quantidade: 1, entrega_correios: true })
    expect(item.lance_inicial).toBeNull()
  })
})
