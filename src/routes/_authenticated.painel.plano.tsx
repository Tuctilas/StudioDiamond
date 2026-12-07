import { createFileRoute, redirect } from '@tanstack/react-router'

// A compra de plano acabou: o admin cria as modelos. Mantém o endereço antigo funcionando.
export const Route = createFileRoute('/_authenticated/painel/plano')({
  beforeLoad: () => {
    throw redirect({ to: '/painel' })
  },
})
