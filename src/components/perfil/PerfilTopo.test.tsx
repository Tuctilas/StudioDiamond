import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

import { PerfilTopo } from './PerfilTopo'

type Props = Parameters<typeof PerfilTopo>[0]

const base: Props = {
  nome: 'Valentina',
  capa: null,
  capaVideoUrl: null,
  plano: null,
  contagem: { fotos: 0, videos: 0, elogios: 0 },
  podePresente: true,
  onPresente: () => {},
  verificado: false,
  ia: false,
}

afterEach(() => cleanup())

describe('PerfilTopo', () => {
  it('sem capa mostra a moldura de foto e o nome', () => {
    render(<PerfilTopo {...base} />)
    expect(screen.getAllByText('[ foto ]').length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Valentina')
  })

  it('nome longo corta com reticências sem empurrar o layout', () => {
    render(<PerfilTopo {...base} nome={'Maria Eduarda '.repeat(5).trim()} />)
    const h1 = screen.getByRole('heading', { level: 1 })
    expect(h1.className).toContain('truncate')
    expect(h1.parentElement?.className).toContain('min-w-0')
  })

  it('mostra números e não mostra preços', () => {
    render(<PerfilTopo {...base} contagem={{ fotos: 12, videos: 3, elogios: 7 }} />)
    const numeros = screen.getByTestId('perfil-numeros').textContent
    expect(numeros).toContain('12 fotos')
    expect(numeros).toContain('3 vídeos')
    expect(numeros).toContain('7 elogios')
    expect(screen.queryByTestId('perfil-precos')).toBeNull()
  })

  it('sem presente não mostra o botão Enviar presente', () => {
    render(<PerfilTopo {...base} podePresente={false} />)
    expect(screen.queryByRole('button', { name: /Enviar presente/ })).toBeNull()
  })

  it('só mostra o selo de verificado quando o perfil é verificado', () => {
    const { unmount } = render(<PerfilTopo {...base} verificado={false} />)
    expect(screen.queryByLabelText('Perfil verificado')).toBeNull()
    unmount()
    render(<PerfilTopo {...base} verificado />)
    expect(screen.getByLabelText('Perfil verificado')).toBeTruthy()
  })

  it('não mostra WhatsApp nem redes: nenhum link no topo', () => {
    render(<PerfilTopo {...base} />)
    expect(screen.queryByRole('link', { name: 'WhatsApp' })).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('modelo de IA mostra o selo e a frase, e nunca o verificado', () => {
    render(<PerfilTopo {...base} ia verificado />)
    expect(screen.getByText('Modelo de IA')).toBeTruthy()
    expect(
      screen.getByText('Personagem criada por inteligência artificial. Todo o conteúdo é gerado por IA.'),
    ).toBeTruthy()
    expect(screen.queryByLabelText('Perfil verificado')).toBeNull()
  })

  it('sem ia não mostra selo nem frase de IA', () => {
    render(<PerfilTopo {...base} />)
    expect(screen.queryByText('Modelo de IA')).toBeNull()
    expect(screen.queryByText(/criada por inteligência artificial/)).toBeNull()
  })
})
