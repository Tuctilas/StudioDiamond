import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

import { PerfilTopo } from './PerfilTopo'

type Props = Parameters<typeof PerfilTopo>[0]

const base: Props = {
  nome: 'Valentina',
  capa: null,
  capaVideoUrl: null,
  plano: null,
  local: 'Jardins · São Paulo',
  precos: { hora: null, duasHoras: null, pernoite: null },
  contagem: { fotos: 0, videos: 0, elogios: 0 },
  whatsapp: 'https://wa.me/5511999999999',
  podePresente: true,
  onPresente: () => {},
  verificado: false,
  redes: [],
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

  it('mostra números e preços reais', () => {
    render(
      <PerfilTopo
        {...base}
        contagem={{ fotos: 12, videos: 3, elogios: 7 }}
        precos={{ hora: 800, duasHoras: 1400, pernoite: 'R$ 3.000' }}
      />,
    )
    const numeros = screen.getByTestId('perfil-numeros').textContent
    expect(numeros).toContain('12 fotos')
    expect(numeros).toContain('3 vídeos')
    expect(numeros).toContain('7 elogios')
    const precos = screen.getByTestId('perfil-precos').textContent
    expect(precos).toContain('R$ 800')
    expect(precos).toContain('/ 1h')
    expect(precos).toContain('R$ 1.400')
    expect(precos).toContain('Pernoite')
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

  it('WhatsApp e redes viram bolinhas discretas só com o ícone, lado a lado', () => {
    render(
      <PerfilTopo
        {...base}
        redes={[
          { nome: 'Instagram', url: 'https://instagram.com/valentina', path: 'M0 0' },
          { nome: 'Telegram', url: 'https://t.me/valentina', path: 'M0 0' },
        ]}
      />,
    )
    expect(screen.queryByText(/Falar no WhatsApp/)).toBeNull()
    const whats = screen.getByRole('link', { name: 'WhatsApp' })
    expect(whats.getAttribute('href')).toBe('https://wa.me/5511999999999')
    expect(whats.className).toContain('rounded-full')
    const insta = screen.getByRole('link', { name: 'Instagram' })
    expect(insta.getAttribute('href')).toBe('https://instagram.com/valentina')
    expect(insta.parentElement).toBe(whats.parentElement)
    expect(screen.getByRole('link', { name: 'Telegram' })).toBeTruthy()
  })

  it('sem WhatsApp e sem redes não mostra bolinha nenhuma', () => {
    render(<PerfilTopo {...base} whatsapp={null} />)
    expect(screen.queryByRole('link')).toBeNull()
  })
})
