import { BadgeCheck, Gift, MapPin } from 'lucide-react'

import { PLANO_SELO } from '#/lib/planos'
import type { PlanoSlug } from '#/lib/supabase'
import { fmtBRL } from '#/lib/supabase'

import { IconeWhatsApp } from './IconeWhatsApp'

/** Topo do perfil no estilo "Clube": capa, foto redonda, nome, números, preços e contato. */
export function PerfilTopo({
  nome,
  capa,
  capaVideoUrl,
  plano,
  local,
  precos,
  contagem,
  whatsapp,
  podePresente,
  onPresente,
  verificado,
}: {
  nome: string
  capa: { url: string; foco_x: number; foco_y: number } | null
  capaVideoUrl: string | null
  plano: { slug: PlanoSlug; nome: string } | null
  local: string
  precos: { hora: number | null; duasHoras: number | null; pernoite: string | null }
  contagem: { fotos: number; videos: number; elogios: number }
  whatsapp: string | null
  podePresente: boolean
  onPresente: () => void
  verificado: boolean
}) {
  const foco = capa ? `${capa.foco_x}% ${capa.foco_y}%` : undefined
  const temPreco = precos.hora != null || precos.duasHoras != null || !!precos.pernoite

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

        <div className="flex min-h-[56px] justify-end pt-3">
          {podePresente && (
            <button
              type="button"
              onClick={onPresente}
              className="hidden min-h-[44px] items-center gap-2 rounded-full border border-gold-500/40 px-4 text-sm text-gold-300 transition hover:bg-gold-500/10 md:inline-flex"
            >
              <Gift className="h-4 w-4" /> Enviar presente
            </button>
          )}
        </div>

        {/* NOME */}
        <div className="mt-3 flex items-center gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="truncate font-display text-3xl text-gold-300 sm:text-4xl">{nome}</h1>
            {verificado && (
              <BadgeCheck className="h-5 w-5 shrink-0 text-gold-400" aria-label="Perfil verificado" />
            )}
          </div>
          {plano && (
            <span
              className={`shrink-0 rounded-full bg-gradient-to-r px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${PLANO_SELO[plano.slug]}`}
            >
              {plano.nome}
            </span>
          )}
        </div>
        {local && (
          <div className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-muted">
            <MapPin className="h-4 w-4 shrink-0" />
            <span className="truncate">{local}</span>
          </div>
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

        {/* PREÇOS */}
        {temPreco && (
          <div data-testid="perfil-precos" className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-1">
            {precos.hora != null && (
              <div className="font-display text-2xl font-semibold text-gold-300">
                {fmtBRL(precos.hora)} <span className="font-body text-sm font-normal text-ink/60">/ 1h</span>
              </div>
            )}
            {precos.duasHoras != null && (
              <div className="font-display text-xl text-ink">
                {fmtBRL(precos.duasHoras)} <span className="font-body text-sm text-ink/60">/ 2h</span>
              </div>
            )}
            {precos.pernoite && (
              <div className="text-sm text-ink/80">
                Pernoite: <span className="font-semibold">{precos.pernoite}</span>
              </div>
            )}
          </div>
        )}

        {/* CONTATO (no celular fica na barra fixa) */}
        {whatsapp && (
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 hidden min-h-[52px] items-center gap-2 rounded-2xl bg-gradient-to-r from-[#25D366] to-[#128C7E] px-7 font-semibold text-white transition hover:brightness-110 md:inline-flex"
          >
            <IconeWhatsApp className="h-5 w-5" />
            Falar no WhatsApp
          </a>
        )}
      </div>
    </section>
  )
}
