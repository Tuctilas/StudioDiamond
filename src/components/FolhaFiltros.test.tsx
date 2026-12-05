import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { FolhaFiltros } from './FolhaFiltros'

afterEach(() => cleanup())

describe('FolhaFiltros', () => {
  it('não renderiza nada fechada', () => {
    const { container } = render(
      <FolhaFiltros aberta={false} onFechar={() => {}} total={12}>
        <p>blocos</p>
      </FolhaFiltros>,
    )
    expect(container.innerHTML).toBe('')
  })

  it('aberta mostra os filtros e fecha pelo botão e pelo fundo', () => {
    const onFechar = vi.fn()
    render(
      <FolhaFiltros aberta onFechar={onFechar} total={12}>
        <p>blocos</p>
      </FolhaFiltros>,
    )
    expect(screen.getByText('blocos')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ver 12 perfis' }))
    fireEvent.click(screen.getByTestId('folha-fundo'))
    expect(onFechar).toHaveBeenCalledTimes(2)
  })
})
