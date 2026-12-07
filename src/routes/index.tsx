import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'

import { FolhaFiltros } from '#/components/FolhaFiltros'
import { Novidades } from '#/components/Novidades'
import { ProfileCard } from '#/components/ProfileCard'
import { getCategories, getFetiches, getNovidades, getProfiles } from '#/lib/queries'

interface BuscaParams {
  categoria?: string[]
  fetiche?: string[]
  idade?: number
}

const IDADES = [
  { v: 25, nome: 'Até 25 anos' },
  { v: 35, nome: 'Até 35 anos' },
  { v: 45, nome: 'Até 45 anos' },
]

/** Aceita ?categoria=a&categoria=b ou ?categoria=a e devolve sempre um array (ou undefined). */
function arr(v: unknown): string[] | undefined {
  if (Array.isArray(v)) {
    const out = v.filter((x): x is string => typeof x === 'string' && x.length > 0)
    return out.length ? out : undefined
  }
  if (typeof v === 'string' && v) return [v]
  return undefined
}

export const Route = createFileRoute('/')({
  validateSearch: (s: Record<string, unknown>): BuscaParams => ({
    categoria: arr(s.categoria),
    fetiche: arr(s.fetiche),
    idade: s.idade ? Number(s.idade) : undefined,
  }),
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const [perfis, categorias, fetiches, novidades] = await Promise.all([
      getProfiles({
        categoria: deps.categoria,
        fetiche: deps.fetiche,
        idadeMax: deps.idade,
      }),
      getCategories(),
      getFetiches(),
      getNovidades(),
    ])
    return { perfis, categorias, fetiches, novidades }
  },
  head: () => ({
    meta: [
      { title: 'Studio Diamond — Modelos de Luxo no Brasil' },
      {
        name: 'description',
        content:
          'As modelos mais desejadas do Brasil em um só lugar: conteúdo exclusivo, VIP, presentes e lojinha.',
      },
    ],
  }),
  component: Home,
})

function Home() {
  const { perfis, categorias, fetiches, novidades } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const [folha, setFolha] = useState(false)

  function setFiltro(patch: Partial<BuscaParams>) {
    navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true })
  }

  function toggleMulti(key: 'categoria' | 'fetiche', value: string) {
    const cur = search[key] ?? []
    const next = cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value]
    setFiltro({ [key]: next.length ? next : undefined })
  }

  function resumoMulti(sel: string[] | undefined, nomeDe: (slug: string) => string | undefined) {
    if (!sel?.length) return undefined
    return sel.length === 1 ? nomeDe(sel[0]) : `${sel.length} selecionados`
  }

  const categoriaNome = (slug: string) => categorias.find((c) => c.slug === slug)?.nome
  const feticheNome = (slug: string) => fetiches.find((f) => f.slug === slug)?.nome

  const ativos =
    (search.categoria?.length ?? 0) +
    (search.fetiche?.length ?? 0) +
    (search.idade ? 1 : 0)

  const filtros = (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">
          Filtros{ativos ? ` · ${ativos}` : ''}
        </span>
        {ativos > 0 && (
          <Link
            to="/"
            search={{}}
            className="flex min-h-[40px] items-center text-sm text-gold-400 underline"
          >
            Limpar
          </Link>
        )}
      </div>

      <Bloco titulo="Categoria" resumo={resumoMulti(search.categoria, categoriaNome)}>
        <Pills>
          {categorias.map((c) => (
            <Pill
              key={c.slug}
              on={search.categoria?.includes(c.slug) ?? false}
              onClick={() => toggleMulti('categoria', c.slug)}
            >
              {c.nome}
            </Pill>
          ))}
        </Pills>
      </Bloco>

      <Bloco
        titulo="Fetiche"
        resumo={resumoMulti(search.fetiche, feticheNome)}
        aberto={Boolean(search.fetiche?.length)}
      >
        <Pills scroll>
          {fetiches.map((f) => (
            <Pill
              key={f.slug}
              on={search.fetiche?.includes(f.slug) ?? false}
              onClick={() => toggleMulti('fetiche', f.slug)}
            >
              {f.nome}
            </Pill>
          ))}
        </Pills>
      </Bloco>

      <Bloco titulo="Idade" resumo={search.idade ? `Até ${search.idade}` : undefined}>
        <Pills>
          {IDADES.map((i) => (
            <Pill
              key={i.v}
              on={search.idade === i.v}
              onClick={() => setFiltro({ idade: search.idade === i.v ? undefined : i.v })}
            >
              {i.nome}
            </Pill>
          ))}
        </Pills>
      </Bloco>
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl 2xl:max-w-[1600px] 3xl:max-w-[1840px] px-4 py-8 md:px-6 2xl:px-10">
      {/* HERO — palco */}
      <section className="mx-auto max-w-2xl text-center 2xl:max-w-4xl">
        <div className="text-xs font-semibold uppercase tracking-[0.35em] text-gold-500">
          Studio Diamond
        </div>
        <h1 className="mt-3 font-display text-[2rem] leading-[1.1] sm:text-5xl 2xl:text-6xl">
          As melhores modelos <em className="text-gold-300 sm:block">do Brasil</em>
        </h1>
        <p className="mt-3 font-display text-xl italic text-gold-300 sm:text-2xl">
          <span className="sr-only">Discrição, elegância e desejo.</span>
          <span className="frase-viva" aria-hidden="true">
            <span>Discrição.</span>
            <span>Elegância.</span>
            <span>Desejo.</span>
          </span>
        </p>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-ink/70 2xl:max-w-lg 2xl:text-base">
          Conteúdo exclusivo das modelos do Studio. Assine o VIP, envie presentes e garimpe a lojinha.
        </p>
      </section>

      {/* NOVAS NO STUDIO — só na vitrine sem filtro */}
      {ativos === 0 && <Novidades perfis={novidades} />}

      <div className="mt-6 grid gap-6 lg:grid-cols-[270px_1fr] 2xl:grid-cols-[300px_1fr] 2xl:gap-8">
        {/* FILTROS — barra lateral no PC */}
        <aside className="hidden lg:sticky lg:top-28 lg:block lg:self-start">{filtros}</aside>

        {/* GRADE */}
        <div>
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className="text-sm text-ink/70">
              <b className="text-ink">{perfis.length}</b> {perfis.length === 1 ? 'perfil' : 'perfis'}
            </span>
            <button
              type="button"
              onClick={() => setFolha(true)}
              className="vidro flex min-h-[42px] items-center gap-2 rounded-full px-4 text-sm text-gold-300 lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filtros
              {ativos > 0 && (
                <span className="rounded-full bg-gold-500 px-1.5 text-[11px] font-bold text-noir-950">
                  {ativos}
                </span>
              )}
            </button>
          </div>
          {perfis.length ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6">
              {perfis.map((p) => (
                <ProfileCard key={p.id} p={p} />
              ))}
            </div>
          ) : (
            <div className="vidro rounded-2xl py-16 text-center text-sm text-muted">
              Nenhum perfil encontrado com esses filtros.{' '}
              <Link to="/" search={{}} className="text-gold-400 underline">
                Limpar filtros
              </Link>
            </div>
          )}
        </div>
      </div>

      <FolhaFiltros aberta={folha} onFechar={() => setFolha(false)} total={perfis.length}>
        {filtros}
      </FolhaFiltros>

      {/* SEO institucional */}
      <section className="mx-auto mt-16 max-w-3xl text-center text-sm leading-relaxed text-muted">
        <h2 className="font-display text-2xl text-ink">
          Modelos verificadas em todas as capitais
        </h2>
        <p className="mt-3">
          O Studio Diamond reúne anunciantes independentes e verificadas nas principais capitais do
          Brasil. Cada perfil tem fotos reais, características, valores e contato direto pelo
          WhatsApp — sem intermediários. Todas as anunciantes confirmam ser maiores de 18 anos e
          podem remover o anúncio a qualquer momento.
        </p>
      </section>
    </div>
  )
}

/** Bloco de filtro recolhível (accordion). */
function Bloco({
  titulo,
  resumo,
  aberto = true,
  children,
}: {
  titulo: string
  resumo?: string
  aberto?: boolean
  children: React.ReactNode
}) {
  return (
    <details open={aberto} className="vidro group rounded-2xl">
      <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between px-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold-500">
        <span>{titulo}</span>
        <span className="flex items-center gap-2">
          {resumo && (
            <span className="max-w-[110px] truncate text-xs font-normal normal-case tracking-normal text-gold-300">{resumo}</span>
          )}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-4 w-4 text-muted transition group-open:rotate-180"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
      </summary>
      <div className="px-4 pb-4 pt-1">{children}</div>
    </details>
  )
}

function Pills({ children, scroll = false }: { children: React.ReactNode; scroll?: boolean }) {
  return (
    <div className={`flex flex-wrap gap-2 ${scroll ? 'max-h-52 overflow-y-auto pr-1' : ''}`}>
      {children}
    </div>
  )
}

function Pill({
  on,
  onClick,
  children,
}: {
  on: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[38px] rounded-full border px-3.5 text-sm transition ${
        on
          ? 'border-gold-500 bg-black/60 text-gold-300'
          : 'border-gold-500/15 text-muted hover:border-gold-500/60 hover:text-ink'
      }`}
    >
      {children}
    </button>
  )
}
