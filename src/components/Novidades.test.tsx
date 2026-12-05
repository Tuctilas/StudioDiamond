import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'

import type { ProfileComCapa } from '#/lib/queries'
import { Novidades } from './Novidades'

const p = (slug: string, nome: string) =>
  ({ id: slug, slug, nome_exibicao: nome, capa_url: `${slug}.jpg`, capa_foco_x: 50, capa_foco_y: 50 }) as unknown as ProfileComCapa

async function renderizar(perfis: ProfileComCapa[]) {
  const rootRoute = createRootRoute({ component: () => <Novidades perfis={perfis} /> })
  const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/' })
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  const r = render(<RouterProvider router={router} />)
  await router.load()
  return r
}

afterEach(() => cleanup())

describe('Novidades', () => {
  it('mostra uma bolinha por perfil novo, com o nome e link para o perfil', async () => {
    await renderizar([p('ana', 'Ana'), p('bia', 'Bia')])
    expect(await screen.findByText('Novas no Studio')).toBeTruthy()
    const link = screen.getByRole('link', { name: /Bia/ })
    expect(link.getAttribute('href')).toBe('/acompanhantes/bia')
  })

  it('não aparece sem perfis novos', async () => {
    await renderizar([])
    expect(screen.queryByText('Novas no Studio')).toBeNull()
  })
})
