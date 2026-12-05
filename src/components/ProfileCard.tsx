import { Link } from '@tanstack/react-router'
import { BadgeCheck } from 'lucide-react'

import { cidadePorSlug } from '#/lib/cidades'
import { estaDisponivel } from '#/lib/perfil-ui'
import { PLANO_SELO, planoPorSlug } from '#/lib/planos'
import { fmtBRL } from '#/lib/supabase'
import type { ProfileComCapa } from '#/lib/queries'

export function ProfileCard({ p }: { p: ProfileComCapa }) {
  const cidade = p.cidade ? cidadePorSlug(p.cidade) : undefined
  const plano = planoPorSlug(p.plano)
  return (
    <Link
      to="/acompanhantes/$slug"
      params={{ slug: p.slug }}
      className="group relative block overflow-hidden rounded-2xl border border-gold-500/15 bg-noir-800 shadow-lg shadow-black/40 transition hover:-translate-y-1 hover:border-gold-500/60"
    >
      <div className="relative aspect-[3/4] overflow-hidden">
        {p.capa_video_url ? (
          <video
            src={p.capa_video_url}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : p.capa_url ? (
          <img
            src={p.capa_url}
            alt={p.nome_exibicao}
            loading="lazy"
            style={{ objectPosition: `${p.capa_foco_x}% ${p.capa_foco_y}%` }}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-noir-700 text-xs uppercase tracking-widest text-muted">
            [ foto ]
          </div>
        )}
        {estaDisponivel(p.disponivel_ate, new Date()) && (
          <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-noir-950/75 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 shadow backdrop-blur-sm">
            <span className="ponto-vivo" aria-hidden="true" />
            Disponível agora
          </span>
        )}
        {plano ? (
          <span
            className={`absolute right-3 top-3 rounded-full bg-gradient-to-r px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider shadow ${PLANO_SELO[plano.slug]}`}
          >
            {plano.nome}
          </span>
        ) : (
          p.destaque && (
            <span className="absolute right-3 top-3 rounded-full bg-gradient-to-r from-gold-300 to-gold-500 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-noir-950 shadow">
              Destaque
            </span>
          )
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-noir-950 via-noir-950/70 to-transparent p-3 pt-14 sm:p-4">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-display text-lg text-gold-300 sm:text-xl">{p.nome_exibicao}</span>
            {p.verificado && (
              <BadgeCheck className="h-4 w-4 shrink-0 text-gold-400" aria-label="Perfil verificado" />
            )}
          </div>
          <div className="mt-0.5 flex items-end justify-between gap-2 text-xs text-ink/70">
            <span className="min-w-0 truncate">
              {p.bairro ? `${p.bairro} · ` : cidade ? `${cidade.nome} · ` : ''}
              {cidade?.estado ?? ''}
            </span>
            {p.preco_hora != null && (
              <span className="shrink-0 font-semibold text-gold-300">{fmtBRL(p.preco_hora)}</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}
