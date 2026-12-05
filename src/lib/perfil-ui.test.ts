import { describe, expect, it } from 'vitest'

import {
  abasDoPerfil,
  contagemMidias,
  destinoConta,
  itensGaleria,
  mostrarCardAnuncie,
  podeReceberPresente,
} from './perfil-ui'

describe('abasDoPerfil', () => {
  it('mostra todas as abas na ordem Fotos, Sobre, VIP, Elogios, Presentes quando há VIP e presentes', () => {
    expect(abasDoPerfil({ vipAtivo: true, vipPreco: 39, podePresente: true })).toEqual([
      'fotos',
      'sobre',
      'vip',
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

describe('itensGaleria', () => {
  const foto = { id: 'f1', url: 'https://x/f1.jpg', tipo: 'image' as const, tamanho: 'pequeno', foco_x: 50, foco_y: 20 }

  it('põe o vídeo de capa como primeiro item grande da galeria', () => {
    const itens = itensGaleria([foto], 'https://x/capa.mp4')
    expect(itens).toHaveLength(2)
    expect(itens[0]).toMatchObject({ url: 'https://x/capa.mp4', tipo: 'video', tamanho: 'grande' })
    expect(itens[1]).toBe(foto)
  })

  it('sem vídeo de capa devolve só as fotos', () => {
    expect(itensGaleria([foto], null)).toEqual([foto])
  })
})

describe('mostrarCardAnuncie', () => {
  it('aparece quando há poucos perfis (1 a 11)', () => {
    expect(mostrarCardAnuncie(1)).toBe(true)
    expect(mostrarCardAnuncie(11)).toBe(true)
  })

  it('some com a grade cheia (12+) e sem perfis (o aviso de vazio já existe)', () => {
    expect(mostrarCardAnuncie(12)).toBe(false)
    expect(mostrarCardAnuncie(0)).toBe(false)
  })
})
