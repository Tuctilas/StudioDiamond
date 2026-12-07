import { useEffect, useRef, useState } from 'react'

const KEY = 'studio_age_ok'

/** Entrada 18+ exibida ao abrir o site: tela cheia, com a cortina de veludo nas
 *  laterais e o site desfocado atrás, como a porta do Studio.
 *  Usa sessionStorage: reaparece a cada nova sessão (quando o site é reaberto),
 *  mas não fica perguntando a cada recarregamento na mesma sessão. */
export function AgeGate() {
  const [open, setOpen] = useState(false)
  const entrarRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    try {
      setOpen(sessionStorage.getItem(KEY) !== '1')
    } catch {
      setOpen(true)
    }
  }, [])

  // enquanto a entrada está aberta, a página atrás não rola e o foco vai pro "Entrar"
  useEffect(() => {
    if (!open) return
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    entrarRef.current?.focus()
    return () => {
      document.body.style.overflow = anterior
    }
  }, [open])

  function confirmar() {
    try {
      sessionStorage.setItem(KEY, '1')
    } catch {
      /* segue mesmo sem storage */
    }
    setOpen(false)
  }

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-titulo"
      aria-describedby="age-gate-texto"
      className="age-gate fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto p-6"
    >
      <div className="cortina" aria-hidden="true" />

      <div className="age-gate-conteudo relative flex w-full max-w-md flex-col items-center text-center">
        <img src="/logo-v11-640.png" alt="Studio Diamond" width={640} height={179} className="h-16 w-auto md:h-20" />

        <span className="anel-story mt-10 !w-24 md:!w-28" aria-hidden="true">
          <span className="relative flex h-full w-full items-center justify-center rounded-full border-2 border-noir-950 bg-noir-950 font-display text-3xl text-gold-400 md:text-4xl">
            18+
          </span>
        </span>

        <h1 id="age-gate-titulo" className="mt-8 font-display text-3xl text-ink md:text-4xl">
          Conteúdo para adultos
        </h1>
        <p id="age-gate-texto" className="mt-4 max-w-sm text-balance text-sm leading-relaxed text-muted md:text-base">
          Ao entrar, você confirma que tem 18 anos ou mais e que pode acessar este tipo de conteúdo
          onde está.
        </p>

        <div className="mt-10 flex w-full flex-col-reverse gap-3 sm:flex-row">
          <a
            href="https://www.google.com"
            className="flex-1 rounded-xl border border-line px-6 py-4 text-sm text-muted transition hover:border-gold-500/40 hover:text-ink"
          >
            Sou menor — sair
          </a>
          <button
            ref={entrarRef}
            onClick={confirmar}
            className="flex-1 rounded-xl bg-gradient-to-r from-gold-500 to-gold-700 px-6 py-4 font-semibold text-white transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
          >
            Tenho 18+ — entrar
          </button>
        </div>
      </div>
    </div>
  )
}
