import { Gift } from 'lucide-react'

import { IconeWhatsApp } from './IconeWhatsApp'

/** Celular: WhatsApp (e presente) fixos embaixo, logo acima do menu inferior. */
export function BarraContato({
  whatsapp,
  podePresente,
  onPresente,
}: {
  whatsapp: string | null
  podePresente: boolean
  onPresente: () => void
}) {
  if (!whatsapp && !podePresente) return null
  return (
    <div data-barra-contato className="vidro fixed inset-x-0 bottom-[calc(56px+env(safe-area-inset-bottom))] z-40 flex gap-2 border-x-0 p-3 md:hidden">
      {whatsapp && (
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl border border-emerald-400/25 bg-noir-950/80 font-semibold text-emerald-300/90"
        >
          <IconeWhatsApp className="h-5 w-5" />
          WhatsApp
        </a>
      )}
      {podePresente && (
        <button
          type="button"
          onClick={onPresente}
          aria-label="Enviar presente"
          className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-gold-500/50 text-gold-300 ${
            whatsapp ? 'w-14' : 'flex-1'
          }`}
        >
          <Gift className="h-5 w-5" />
          {!whatsapp && 'Enviar presente'}
        </button>
      )}
    </div>
  )
}
