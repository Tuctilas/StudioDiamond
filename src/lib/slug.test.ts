import { describe, expect, it } from 'vitest'

import { slugify } from './slug'

describe('slugify', () => {
  it('tira acentos e põe em minúsculas', () => {
    expect(slugify('Júlia Conceição')).toBe('julia-conceicao')
  })
  it('troca espaços e símbolos por um hífen só', () => {
    expect(slugify('Ana   Maria & Bia!')).toBe('ana-maria-bia')
  })
  it('não deixa hífen nas pontas', () => {
    expect(slugify('  -Luna- ')).toBe('luna')
  })
})
