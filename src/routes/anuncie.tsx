import { createFileRoute, redirect } from '@tanstack/react-router'

// Página de planos de anúncio deixou de existir: manda para a home.
export const Route = createFileRoute('/anuncie')({
  beforeLoad: () => {
    throw redirect({ to: '/', statusCode: 301 })
  },
})
