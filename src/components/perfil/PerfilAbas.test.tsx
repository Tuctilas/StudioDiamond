import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { PerfilAbas } from './PerfilAbas'

afterEach(() => cleanup())

describe('PerfilAbas', () => {
  it('mostra só as abas pedidas, marca a ativa e esconde (sem desmontar) as outras', () => {
    const onTrocar = vi.fn()
    render(
      <PerfilAbas
        abas={['fotos', 'sobre', 'elogios']}
        ativa="sobre"
        onTrocar={onTrocar}
        paineis={{
          fotos: <p>painel fotos</p>,
          vip: <p>painel vip</p>,
          sobre: <p>painel sobre</p>,
          elogios: <p>painel elogios</p>,
          presentes: <p>painel presentes</p>,
        }}
      />,
    )
    const abas = screen.getAllByRole('tab')
    expect(abas.map((a) => a.textContent)).toEqual(['Fotos', 'Sobre', 'Elogios'])
    expect(screen.getByRole('tab', { name: 'Sobre' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByText('painel fotos').closest('[role="tabpanel"]')?.className).toContain('hidden')
    expect(screen.getByText('painel sobre').closest('[role="tabpanel"]')?.className).not.toContain('hidden')
    expect(screen.queryByText('painel vip')).toBeNull()
    fireEvent.click(screen.getByRole('tab', { name: 'Elogios' }))
    expect(onTrocar).toHaveBeenCalledWith('elogios')
  })
})
