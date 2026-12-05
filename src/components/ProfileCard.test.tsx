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
import { ProfileCard } from './ProfileCard'

const perfil = (verificado: boolean) =>
  ({
    id: 'p1',
    slug: 'valentina',
    nome_exibicao: 'Valentina',
    cidade: 'sao-paulo',
    bairro: 'Jardins',
    plano: 'prata',
    preco_hora: 500,
    capa_url: null,
    capa_video_url: null,
    verificado,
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
})
