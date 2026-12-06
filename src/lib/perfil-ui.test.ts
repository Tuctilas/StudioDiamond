import { describe, expect, it } from 'vitest'

import {
  abasDoPerfil,
  contagemMidias,
  destinoConta,
  estaDisponivel,
  fundoDaRota,
  itensGaleria,
  mostrarCardAnuncie,
  podeReceberPresente,
  previasVip,
} from './perfil-ui'

describe('abasDoPerfil', () => {
  it('põe a Lojinha depois de Elogios e antes de Presentes', () => {
    expect(abasDoPerfil({ vipAtivo: true, vipPreco: 39, podePresente: true, temLojinha: true })).toEqual([
      'fotos',
      'sobre',
      'vip',
      'elogios',
      'lojinha',
      'presentes',
    ])
    expect(abasDoPerfil({ vipAtivo: false, vipPreco: null, podePresente: false, temLojinha: false })).toEqual([
      'fotos',
      'sobre',
      'elogios',
    ])
  })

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

describe('estaDisponivel', () => {
  const agora = new Date('2026-12-05T20:00:00Z')

  it('mostra disponível enquanto o horário marcado ainda não passou', () => {
    expect(estaDisponivel('2026-12-05T22:00:00Z', agora)).toBe(true)
  })

  it('some quando o horário já passou', () => {
    expect(estaDisponivel('2026-12-05T19:59:00Z', agora)).toBe(false)
  })

  it('não mostra sem horário marcado (ou coluna ainda inexistente)', () => {
    expect(estaDisponivel(null, agora)).toBe(false)
    expect(estaDisponivel(undefined, agora)).toBe(false)
  })
})

describe('previasVip', () => {
  const fotos = [
    { url: 'a.jpg', tipo: 'image' as const },
    { url: 'v.mp4', tipo: 'video' as const },
    { url: 'b.jpg', tipo: 'image' as const },
  ]

  it('sem conteúdo VIP não mostra prévia nenhuma', () => {
    expect(previasVip(fotos, 0)).toEqual({ urls: [], resto: 0 })
  })

  it('um quadro por conteúdo, só com fotos (nunca vídeo), repetindo se faltar foto', () => {
    expect(previasVip(fotos, 3)).toEqual({ urls: ['a.jpg', 'b.jpg', 'a.jpg'], resto: 0 })
  })

  it('no máximo 6 quadros; o que passar vira "+N"', () => {
    const r = previasVip(fotos, 20)
    expect(r.urls).toHaveLength(6)
    expect(r.resto).toBe(14)
  })

  it('sem foto pública os quadros ficam vazios (só o cadeado)', () => {
    expect(previasVip([], 2)).toEqual({ urls: [null, null], resto: 0 })
  })
})

describe('fundoDaRota', () => {
  it('no perfil de uma modelo o fundo é só cortina e escuro', () => {
    expect(fundoDaRota('/acompanhantes/maria-luiza')).toBe('perfil')
    expect(fundoDaRota('/acompanhantes/maria-luiza/')).toBe('perfil')
  })

  it('no resto do site continua o palco (inclusive a lista de acompanhantes)', () => {
    expect(fundoDaRota('/')).toBe('palco')
    expect(fundoDaRota('/acompanhantes')).toBe('palco')
    expect(fundoDaRota('/acompanhantes/')).toBe('palco')
    expect(fundoDaRota('/cidade/sao-paulo')).toBe('palco')
  })
})
