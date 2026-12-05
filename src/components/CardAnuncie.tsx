import { Link } from '@tanstack/react-router'
import { Gem } from 'lucide-react'

/** Convite para anunciar, no formato de um card de perfil (preenche a grade quando há poucos perfis). */
export function CardAnuncie() {
  return (
    <Link
      to="/anuncie"
      className="group relative flex aspect-[3/4] flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-gold-500/40 bg-gradient-to-b from-gold-500/10 via-noir-900/60 to-noir-950/80 p-4 text-center transition hover:-translate-y-1 hover:border-gold-400"
    >
      <span className="anel rounded-full p-[2px]">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-noir-950">
          <Gem className="h-6 w-6 text-gold-300" />
        </span>
      </span>
      <span className="mt-4 font-display text-xl text-gold-300 sm:text-2xl">Seu perfil aqui</span>
      <span className="mt-1 text-xs leading-relaxed text-ink/60 sm:text-sm">
        Apareça para clientes de todo o Brasil
      </span>
      <span className="mt-4 inline-flex min-h-[40px] items-center rounded-full bg-gradient-to-r from-gold-300 to-gold-600 px-5 text-sm font-semibold text-noir-950 transition group-hover:brightness-110">
        Anunciar
      </span>
    </Link>
  )
}
