import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

import { PreviaVip } from './PreviaVip'

afterEach(() => cleanup())

describe('PreviaVip', () => {
  it('mostra um quadro trancado por foto, com "+N" no último quando há mais', () => {
    const { container } = render(<PreviaVip urls={['a.jpg', 'b.jpg', 'a.jpg']} resto={9} />)
    expect(container.querySelectorAll('[data-previa]')).toHaveLength(3)
    expect(screen.getByText('+9')).toBeTruthy()
  })

  it('não mostra "+N" quando todos os conteúdos já têm quadro', () => {
    render(<PreviaVip urls={['a.jpg']} resto={0} />)
    expect(screen.queryByText(/^\+\d/)).toBeNull()
  })

  it('não desenha nada sem conteúdo VIP', () => {
    const { container } = render(<PreviaVip urls={[]} resto={0} />)
    expect(container.innerHTML).toBe('')
  })
})
