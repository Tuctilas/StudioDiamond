import { Lock } from 'lucide-react'

/** Quadros desfocados e trancados que mostram que existe conteúdo VIP.
 *  Usa as fotos públicas do perfil (ver previasVip): o VIP de verdade nunca é
 *  baixado sem assinatura. O desfoque é parado, então não pesa no celular. */
export function PreviaVip({ urls, resto }: { urls: Array<string | null>; resto: number }) {
  if (!urls.length) return null
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {urls.map((url, i) => {
        const ultimo = i === urls.length - 1
        return (
          <div
            key={i}
            data-previa
            className="relative aspect-[3/4] overflow-hidden rounded-xl border border-gold-500/25 bg-gradient-to-br from-noir-700 to-noir-950"
          >
            {url && (
              <img
                src={url}
                alt=""
                loading="lazy"
                className="h-full w-full scale-125 object-cover blur-xl brightness-75"
              />
            )}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-noir-950/30">
              {ultimo && resto > 0 ? (
                <span className="font-display text-2xl text-gold-300">+{resto}</span>
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-gold-400/50 bg-noir-950/60">
                  <Lock className="h-4 w-4 text-gold-300" aria-hidden="true" />
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
