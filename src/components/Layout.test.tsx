import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'

const auth = vi.hoisted(() => ({ logado: false }))

vi.mock('#/lib/supabase', () => ({ supabase: {} }))
vi.mock('#/lib/useAuth', () => ({
  useAuth: () => ({
    loading: false,
    session: auth.logado ? { user: { id: 'u1' } } : null,
    user: auth.logado ? { id: 'u1' } : null,
  }),
}))

import { MenuInferior } from './Layout'

async function renderMenu() {
  const rootRoute = createRootRoute({ component: () => <MenuInferior /> })
  const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/' })
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  render(<RouterProvider router={router} />)
  return screen.findByRole('navigation', { name: 'Menu principal' })
}

afterEach(() => cleanup())

describe('MenuInferior', () => {
  it('mostra Início, Anunciar e Conta (deslogado leva ao login), só no celular', async () => {
    auth.logado = false
    const nav = await renderMenu()
    expect(nav.className).toContain('md:hidden')
    expect(screen.getByRole('link', { name: /Início/ }).getAttribute('href')).toBe('/')
    expect(screen.getByRole('link', { name: /Anunciar/ }).getAttribute('href')).toBe('/anuncie')
    expect(screen.getByRole('link', { name: /Conta/ }).getAttribute('href')).toBe('/auth')
  })

  it('Conta leva ao painel quando logado', async () => {
    auth.logado = true
    await renderMenu()
    expect(screen.getByRole('link', { name: /Conta/ }).getAttribute('href')).toBe('/painel')
  })
})
