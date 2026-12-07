import { Gift } from 'lucide-react'

/** Celular: botão de presente fixo embaixo, logo acima do menu inferior. */
export function BarraAcoes({
  podePresente,
  onPresente,
}: {
  podePresente: boolean
  onPresente: () => void
}) {
  if (!podePresente) return null
  return (
    <div data-barra-contato className="vidro fixed inset-x-0 bottom-[calc(56px+env(safe-area-inset-bottom))] z-40 flex gap-2 border-x-0 p-3 md:hidden">
      <button
        type="button"
        onClick={onPresente}
        className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl border border-gold-500/50 text-gold-300"
      >
        <Gift className="h-5 w-5" />
        Enviar presente
      </button>
    </div>
  )
}
