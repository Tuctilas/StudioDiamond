import { describe, expect, it } from 'vitest'

import { GRUPOS_CARAC, SLUGS_OCULTOS } from './supabase'

describe('catálogo de características', () => {
  it('mostra só persona, conteúdo e idioma', () => {
    expect(GRUPOS_CARAC.map((g) => g.grupo)).toEqual(['persona', 'conteudo', 'idioma'])
  })

  it('oculta as tags de código juvenil', () => {
    expect(SLUGS_OCULTOS.has('mininha')).toBe(true)
    expect(SLUGS_OCULTOS.has('fantasia-colegial')).toBe(true)
  })

  it('oculta as tags de encontro presencial', () => {
    for (const slug of ['acompanhante-viagem', 'despedida-solteiro', 'jantar', 'namoradinha', 'beijo-na-boca']) {
      expect(SLUGS_OCULTOS.has(slug)).toBe(true)
    }
  })
})
