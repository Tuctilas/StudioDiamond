import { useRouterState } from '@tanstack/react-router'

import { fundoDaRota } from '#/lib/perfil-ui'

/** Fundo do site: cortinas de veludo bem escuras nas laterais sobre quase preto,
 *  para o destaque ser sempre as modelos. Fora do perfil entram ainda umas luzes
 *  de lounge bem leves, para o fundo não ficar morto; no perfil, só a cortina. */
export function Ambient() {
  const modo = useRouterState({ select: (s) => fundoDaRota(s.location.pathname) })

  return (
    <div className="ambient" aria-hidden="true">
      <div className="cortina" />
      {modo === 'palco' && <div className="bokeh" />}
    </div>
  )
}
