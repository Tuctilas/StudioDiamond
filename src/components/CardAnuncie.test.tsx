import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'

import { CardAnuncie } from './CardAnuncie'

afterEach(() => cleanup())

describe('CardAnuncie', () => {
  it('convida a anunciar e leva para /anuncie', async () => {
    const rootRoute = createRootRoute({ component: () => <CardAnuncie /> })
    const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/' })
    const router = createRouter({
      routeTree: rootRoute.addChildren([indexRoute]),
      history: createMemoryHistory({ initialEntries: ['/'] }),
    })
    render(<RouterProvider router={router} />)
    const link = await screen.findByRole('link', { name: /Seu perfil aqui/ })
    expect(link.getAttribute('href')).toBe('/anuncie')
    expect(link.textContent).toContain('Anunciar')
  })
})
