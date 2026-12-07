import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

vi.mock('#/lib/useAuth', () => ({ useAuth: () => ({ user: null, isAdmin: false }) }))
// prévia grátis devolvida pela consulta de vip_media (null = modelo sem prévia)
const previa = vi.hoisted(() => ({ atual: null as null | Record<string, unknown> }))

vi.mock('#/lib/supabase', async (importOriginal) => {
  const consulta = {
    select: () => consulta,
    eq: () => consulta,
    maybeSingle: () => Promise.resolve({ data: previa.atual, error: null }),
  }
  return {
    ...(await importOriginal<typeof import('#/lib/supabase')>()),
    supabase: {
      rpc: vi.fn().mockResolvedValue({ data: 1 }),
      from: () => consulta,
      storage: {
        from: () => ({
          createSignedUrl: (path: string) => Promise.resolve({ data: { signedUrl: `https://cdn.test/${path}` } }),
        }),
      },
    },
  }
})

import { VipArea } from './VipArea'

afterEach(() => {
  cleanup()
  previa.atual = null
})

const props = {
  profileId: 'p1',
  nome: 'Valentina',
  vipAtivo: true,
  vipPreco: 30,
  donoUserId: null,
}

describe('VipArea', () => {
  it('com ia mostra a nota "Conteúdo gerado por IA." junto do botão de assinar', async () => {
    render(<VipArea {...props} ia />)
    await waitFor(() => expect(screen.getByRole('button', { name: /Assinar por/ })).toBeTruthy())
    expect(screen.getByText('Conteúdo gerado por IA.')).toBeTruthy()
  })

  it('sem ia não mostra a nota', async () => {
    render(<VipArea {...props} ia={false} />)
    await waitFor(() => expect(screen.getByRole('button', { name: /Assinar por/ })).toBeTruthy())
    expect(screen.queryByText('Conteúdo gerado por IA.')).toBeNull()
  })

  it('mostra a prévia grátis sem desfoque para quem não assina', async () => {
    previa.atual = { id: 'm1', profile_id: 'p1', path: 'p1/foto.jpg', tipo: 'image', liberada: true }
    render(<VipArea {...props} />)
    const img = await screen.findByAltText('Prévia grátis de Valentina')
    expect(img.getAttribute('src')).toBe('https://cdn.test/p1/foto.jpg')
    expect(screen.getByText('Prévia grátis')).toBeTruthy()
  })

  it('sem prévia liberada não mostra o selo', async () => {
    render(<VipArea {...props} />)
    await waitFor(() => expect(screen.getByRole('button', { name: /Assinar por/ })).toBeTruthy())
    expect(screen.queryByText('Prévia grátis')).toBeNull()
  })
})
