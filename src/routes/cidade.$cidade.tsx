import { createFileRoute, redirect } from '@tanstack/react-router'

// Páginas de cidade deixaram de existir: manda para a home.
export const Route = createFileRoute('/cidade/$cidade')({
  beforeLoad: () => {
    throw redirect({ to: '/', statusCode: 301 })
  },
})
