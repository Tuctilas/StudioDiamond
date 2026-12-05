import { Link } from '@tanstack/react-router'

import type { ProfileComCapa } from '#/lib/queries'

/** Faixa "Novas no Studio": fotos redondas das modelos mais recentes, com um anel
 *  dourado girando (estilo stories). O giro é só rotação, leve em celular fraco. */
export function Novidades({ perfis }: { perfis: ProfileComCapa[] }) {
  if (!perfis.length) return null
  return (
    <section aria-label="Novas no Studio" className="mt-7">
      <h2 className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.3em] text-gold-500">
        Novas no Studio
      </h2>
      <div className="sem-barra -mx-4 flex gap-4 overflow-x-auto px-4 pb-1 md:mx-0 md:justify-center md:px-0">
        {perfis.map((p) => (
          <Link
            key={p.id}
            to="/acompanhantes/$slug"
            params={{ slug: p.slug }}
            className="group flex w-[4.75rem] flex-none flex-col items-center gap-1.5 sm:w-[5.5rem]"
          >
            <span className="anel-story">
              {p.capa_url ? (
                <img
                  src={p.capa_url}
                  alt=""
                  loading="lazy"
                  style={{ objectPosition: `${p.capa_foco_x}% ${p.capa_foco_y}%` }}
                  className="relative h-full w-full rounded-full border-2 border-noir-950 object-cover transition duration-300 group-hover:scale-105"
                />
              ) : (
                <span className="relative block h-full w-full rounded-full border-2 border-noir-950 bg-noir-700" />
              )}
            </span>
            <span className="w-full truncate text-center text-xs text-ink/80 group-hover:text-gold-300">
              {p.nome_exibicao}
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
