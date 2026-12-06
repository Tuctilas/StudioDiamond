import type { AbaPerfil } from '#/lib/perfil-ui'

const ROTULO: Record<AbaPerfil, string> = {
  fotos: 'Fotos',
  vip: 'VIP',
  sobre: 'Sobre',
  elogios: 'Elogios',
  lojinha: 'Lojinha',
  presentes: 'Presentes',
}

/** Abas do perfil. Os painéis das abas visíveis ficam montados (os inativos só
 *  escondidos), para o VIP/Pix e os elogios continuarem carregando como antes. */
export function PerfilAbas({
  abas,
  ativa,
  onTrocar,
  paineis,
}: {
  abas: AbaPerfil[]
  ativa: AbaPerfil
  onTrocar: (a: AbaPerfil) => void
  paineis: Partial<Record<AbaPerfil, React.ReactNode>>
}) {
  return (
    <div>
      <div
        role="tablist"
        aria-label="Seções do perfil"
        className="sem-barra sticky top-[4.5rem] z-30 flex gap-1 overflow-x-auto rounded-2xl border border-gold-500/20 bg-noir-950/85 p-1 shadow-lg shadow-black/40 backdrop-blur-md md:top-[5.5rem]"
      >
        {abas.map((a) => (
          <button
            key={a}
            type="button"
            role="tab"
            id={`aba-${a}`}
            aria-selected={a === ativa}
            aria-controls={`painel-${a}`}
            onClick={() => onTrocar(a)}
            className={`min-h-[44px] flex-1 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition ${
              a === ativa
                ? 'bg-gradient-to-b from-gold-400/25 to-gold-600/10 text-gold-300 ring-1 ring-inset ring-gold-400/45'
                : 'text-muted hover:bg-white/5 hover:text-ink'
            }`}
          >
            {ROTULO[a]}
          </button>
        ))}
      </div>
      {abas.map((a) => (
        <div
          key={a}
          role="tabpanel"
          id={`painel-${a}`}
          aria-labelledby={`aba-${a}`}
          className={a === ativa ? 'pt-6' : 'hidden'}
        >
          {paineis[a]}
        </div>
      ))}
    </div>
  )
}
