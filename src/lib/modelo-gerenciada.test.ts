import { describe, expect, it } from 'vitest'

import { filtroPerfilDoPainel, pastaDaModelo, rotuloVip } from './modelo-gerenciada'

describe('pastaDaModelo', () => {
  it('usa a conta da modelo quando ela tem login', () => {
    expect(pastaDaModelo({ id: 'p1', user_id: 'u1' })).toBe('u1')
  })
  it('usa o id do perfil quando a modelo é do admin', () => {
    expect(pastaDaModelo({ id: 'p1', user_id: null })).toBe('p1')
  })
})

describe('filtroPerfilDoPainel', () => {
  it('modelo comum edita o próprio perfil, mesmo com ?modelo na URL', () => {
    expect(filtroPerfilDoPainel({ userId: 'u1', isAdmin: false, modeloId: 'p9' })).toEqual({
      coluna: 'user_id',
      valor: 'u1',
    })
  })
  it('admin com ?modelo edita aquela modelo', () => {
    expect(filtroPerfilDoPainel({ userId: 'a1', isAdmin: true, modeloId: 'p9' })).toEqual({
      coluna: 'id',
      valor: 'p9',
    })
  })
  it('admin sem ?modelo cai no próprio usuário', () => {
    expect(filtroPerfilDoPainel({ userId: 'a1', isAdmin: true })).toEqual({ coluna: 'user_id', valor: 'a1' })
  })
})

describe('rotuloVip', () => {
  it('mostra o preço mensal quando o VIP está ligado', () => {
    expect(rotuloVip(true, 90)).toBe('VIP R$ 90/mês')
  })
  it('nada quando o VIP está desligado ou sem preço', () => {
    expect(rotuloVip(false, 90)).toBeNull()
    expect(rotuloVip(true, null)).toBeNull()
  })
})
