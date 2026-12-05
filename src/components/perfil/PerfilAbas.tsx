import type { AbaPerfil } from '#/lib/perfil-ui'

const ROTULO: Record<AbaPerfil, string> = {
  fotos: 'Fotos',
  vip: 'VIP',
  sobre: 'Sobre',
  elogios: 'Elogios',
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
  paineis: Record<AbaPerfil, React.ReactNode>
}) {
  return (
    <div>
      <div
        role="tablist"
        className="sem-barra sticky top-16 z-30 flex overflow-x-auto border-b border-gold-500/10 bg-noir-950/90 backdrop-blur-md md:top-20"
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
            className={`min-h-[48px] flex-1 whitespace-nowrap border-b-2 px-4 text-sm font-semibold transition ${
              a === ativa ? 'border-gold-400 text-gold-300' : 'border-transparent text-muted hover:text-ink'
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
