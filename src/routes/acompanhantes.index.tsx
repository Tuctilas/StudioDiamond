import { createFileRoute, redirect } from '@tanstack/react-router'

// Endereço antigo da vitrine: a vitrine vive na home.
export const Route = createFileRoute('/acompanhantes/')({
  beforeLoad: () => {
    throw redirect({ to: '/', statusCode: 301 })
  },
})
