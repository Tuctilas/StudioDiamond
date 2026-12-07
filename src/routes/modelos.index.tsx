import { createFileRoute, redirect } from '@tanstack/react-router'

interface BuscaParams {
  categoria?: string[]
  fetiche?: string[]
  idade?: number
}

function arr(v: unknown): string[] | undefined {
  if (Array.isArray(v)) {
    const out = v.filter((x): x is string => typeof x === 'string' && x.length > 0)
    return out.length ? out : undefined
  }
  if (typeof v === 'string' && v) return [v]
  return undefined
}

// A vitrine agora vive na home (/). Mantemos esta rota como redirecionamento
// para não quebrar links antigos (/modelos?fetiche=...).
export const Route = createFileRoute('/modelos/')({
  validateSearch: (s: Record<string, unknown>): BuscaParams => ({
    categoria: arr(s.categoria),
    fetiche: arr(s.fetiche),
    idade: s.idade ? Number(s.idade) : undefined,
  }),
  beforeLoad: ({ search }) => {
    throw redirect({ to: '/', search })
  },
})
