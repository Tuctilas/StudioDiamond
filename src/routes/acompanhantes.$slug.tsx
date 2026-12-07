import { createFileRoute, redirect } from '@tanstack/react-router'

// Endereço antigo do perfil: manda para /modelos/<slug> sem quebrar links compartilhados.
export const Route = createFileRoute('/acompanhantes/$slug')({
  beforeLoad: ({ params }) => {
    throw redirect({ to: '/modelos/$slug', params: { slug: params.slug }, statusCode: 301 })
  },
})
