import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'

vi.mock('#/lib/supabase', () => ({ fmtBRL: (n: number) => `R$ ${n}` }))

import type { ProfileComCapa } from '#/lib/queries'
import { rotuloVip } from '#/lib/modelo-gerenciada'
import { ProfileCard } from './ProfileCard'

const perfil = (verificado: boolean) =>
  ({
    id: 'p1',
    slug: 'valentina',
    nome_exibicao: 'Valentina',
    cidade: 'sao-paulo',
    bairro: 'Jardins',
    plano: 'prata',
    preco_hora: 600,
    capa_url: null,
    capa_video_url: null,
    verificado,
    ia: false,
    vip_ativo: false,
    vip_preco: null,
  }) as unknown as ProfileComCapa

async function renderCard(p: ProfileComCapa) {
  const rootRoute = createRootRoute({ component: () => <ProfileCard p={p} /> })
  const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/' })
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  render(<RouterProvider router={router} />)
  await screen.findByText('Valentina')
}

afterEach(() => cleanup())

describe('ProfileCard', () => {
  it('não mostra o selo de verificado em perfil não verificado', async () => {
    await renderCard(perfil(false))
    expect(screen.queryByLabelText('Perfil verificado')).toBeNull()
  })

  it('mostra o selo de verificado em perfil verificado', async () => {
    await renderCard(perfil(true))
    expect(screen.getByLabelText('Perfil verificado')).toBeTruthy()
  })

  it('mostra o rótulo do VIP quando a modelo vende VIP', async () => {
    await renderCard({ ...perfil(false), vip_ativo: true, vip_preco: 90 } as ProfileComCapa)
    expect(screen.getByText(rotuloVip(true, 90)!)).toBeTruthy()
    expect(screen.getByText('VIP R$ 90/mês')).toBeTruthy()
  })

  it('não mostra cidade, bairro, preço nem "Disponível agora"', async () => {
    const amanha = new Date(Date.now() + 24 * 3600_000).toISOString()
    await renderCard({ ...perfil(false), disponivel_ate: amanha } as ProfileComCapa)
    expect(screen.queryByText(/Jardins/)).toBeNull()
    expect(screen.queryByText(/São Paulo/)).toBeNull()
    expect(screen.queryByText(/600/)).toBeNull()
    expect(screen.queryByText(/Disponível agora/)).toBeNull()
  })

  it('não mostra verificado nem selo de IA em modelo de IA', async () => {
    await renderCard({ ...perfil(true), ia: true } as ProfileComCapa)
    expect(screen.queryByLabelText('Perfil verificado')).toBeNull()
    expect(screen.queryByText(/IA/)).toBeNull()
  })
})
