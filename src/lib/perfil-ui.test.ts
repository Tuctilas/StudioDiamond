import { describe, expect, it } from 'vitest'

import { abasDoPerfil, contagemMidias, destinoConta, podeReceberPresente } from './perfil-ui'

describe('abasDoPerfil', () => {
  it('mostra todas as abas, na ordem fixa, quando há VIP e presentes', () => {
    expect(abasDoPerfil({ vipAtivo: true, vipPreco: 39, podePresente: true })).toEqual([
      'fotos',
      'vip',
      'sobre',
      'elogios',
      'presentes',
    ])
  })

  it('esconde VIP e Presentes quando o VIP está desligado e o plano não permite presente', () => {
    expect(abasDoPerfil({ vipAtivo: false, vipPreco: 39, podePresente: false })).toEqual([
      'fotos',
      'sobre',
      'elogios',
    ])
  })

  it('esconde VIP quando não há preço, mesmo ativo', () => {
    expect(abasDoPerfil({ vipAtivo: true, vipPreco: null, podePresente: false })).toEqual([
      'fotos',
      'sobre',
      'elogios',
    ])
  })
})

describe('contagemMidias', () => {
  it('separa fotos de vídeos', () => {
    expect(contagemMidias([{ tipo: 'image' }, { tipo: 'video' }, { tipo: 'image' }])).toEqual({
      fotos: 2,
      videos: 1,
    })
  })

  it('zera quando não há mídia', () => {
    expect(contagemMidias([])).toEqual({ fotos: 0, videos: 0 })
  })
})

describe('destinoConta', () => {
  it('leva ao painel quando logado e ao login quando não', () => {
    expect(destinoConta(true)).toBe('/painel')
    expect(destinoConta(false)).toBe('/auth')
  })
})

describe('podeReceberPresente', () => {
  it('libera presente só para ouro, diamante e ruby', () => {
    expect(['ouro', 'diamante', 'ruby'].every(podeReceberPresente)).toBe(true)
    expect([null, undefined, 'prata'].some(podeReceberPresente)).toBe(false)
  })
})
