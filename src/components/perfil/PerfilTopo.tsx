import { BadgeCheck, Gift } from 'lucide-react'

import { PLANO_SELO } from '#/lib/planos'
import type { PlanoSlug } from '#/lib/supabase'

/** Topo do perfil no estilo "Clube": capa, foto redonda, nome, números, e presente. */
export function PerfilTopo({
  nome,
  capa,
  capaVideoUrl,
  plano,
  contagem,
  podePresente,
  onPresente,
  verificado,
  ia,
}: {
  nome: string
  capa: { url: string; foco_x: number; foco_y: number } | null
  capaVideoUrl: string | null
  plano: { slug: PlanoSlug; nome: string } | null
  contagem: { fotos: number; videos: number; elogios: number }
  podePresente: boolean
  onPresente: () => void
  verificado: boolean
  /** modelo de IA: selo próprio e nunca o de verificado */
  ia: boolean
}) {
  const foco = capa ? `${capa.foco_x}% ${capa.foco_y}%` : undefined

  return (
    <section className="overflow-hidden md:rounded-3xl">
      {/* FAIXA DE CAPA */}
      <div className="relative h-40 overflow-hidden bg-noir-800 sm:h-56">
        {capaVideoUrl ? (
          <video
            src={capaVideoUrl}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            className="h-full w-full object-cover"
          />
        ) : capa ? (
          <img src={capa.url} alt="" style={{ objectPosition: foco }} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-xs uppercase tracking-widest text-muted">
            [ foto ]
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-noir-950 via-noir-950/40 to-transparent" />
      </div>

      <div className="vidro relative border-x-0 px-4 pb-5 sm:px-6 md:rounded-b-3xl md:border-x">
        {/* FOTO REDONDA */}
        <span className="anel absolute -top-12 left-4 rounded-full p-[3px] sm:left-6">
          <span className="block h-24 w-24 overflow-hidden rounded-full border-4 border-noir-950 bg-noir-700">
            {capa ? (
              <img src={capa.url} alt={nome} style={{ objectPosition: foco }} className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full items-center justify-center text-[11px] uppercase tracking-widest text-muted">
                [ foto ]
              </span>
            )}
          </span>
        </span>

        {/* PRESENTE */}
        <div className="flex min-h-[56px] items-center justify-end gap-2 pt-3">
          {podePresente && (
            <button
              type="button"
              onClick={onPresente}
              className="hidden min-h-[40px] items-center gap-2 rounded-full border border-gold-500/30 px-4 text-sm text-gold-300/90 transition hover:bg-gold-500/10 md:inline-flex"
            >
              <Gift className="h-4 w-4" /> Enviar presente
            </button>
          )}
        </div>

        {/* NOME */}
        <div className="mt-3 flex items-center gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="truncate font-display text-3xl text-gold-300 sm:text-4xl">{nome}</h1>
            {verificado && !ia && (
              <BadgeCheck className="h-5 w-5 shrink-0 text-gold-400" aria-label="Perfil verificado" />
            )}
          </div>
          {ia && (
            <span className="shrink-0 rounded-full border border-gold-500/50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-gold-300">
              Modelo de IA
            </span>
          )}
          {plano && (
            <span
              className={`shrink-0 rounded-full bg-gradient-to-r px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${PLANO_SELO[plano.slug]}`}
            >
              {plano.nome}
            </span>
          )}
        </div>
        {ia && (
          <p className="mt-1 text-xs text-muted">
            Personagem criada por inteligência artificial. Todo o conteúdo é gerado por IA.
          </p>
        )}

        {/* NÚMEROS */}
        <div data-testid="perfil-numeros" className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <span>
            <b className="text-ink">{contagem.fotos}</b> <span className="text-muted">fotos</span>
          </span>
          <span>
            <b className="text-ink">{contagem.videos}</b> <span className="text-muted">vídeos</span>
          </span>
          <span>
            <b className="text-ink">{contagem.elogios}</b> <span className="text-muted">elogios</span>
          </span>
        </div>
      </div>
    </section>
  )
}
