import { useEffect, useRef } from 'react'

/** Palco: silhueta dançando sob o holofote, cortinas de veludo nas laterais,
 *  anel de neon dourado e luzes de lounge. Tudo em CSS, exceto o vídeo da dançarina. */
export function Ambient() {
  const dancerRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const dancer = dancerRef.current
    if (!dancer) return
    dancer.muted = true // React nem sempre reflete o atributo; sem mute o autoplay é bloqueado
    dancer.playbackRate = 0.5 // dançarina mais devagar
    const tentar = () => {
      dancer.play().catch(() => {})
    }
    tentar()
    // navegadores que seguram o autoplay: retenta quando der (dados prontos / 1º toque)
    dancer.addEventListener('canplay', tentar, { once: true })
    document.addEventListener('pointerdown', tentar, { once: true })
  }, [])

  return (
    <div className="ambient" aria-hidden="true">
      <video
        ref={dancerRef}
        className="dancer-video"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
      >
        <source src="/media/bg-dance.mp4" type="video/mp4" />
      </video>
      <div className="stage-tint" />
      <div className="spot" />
      <div className="vinheta" />
      <div className="gold-wash" />
      <div className="cortina" />
      <div className="chao" />
      <div className="halo" />
      <div className="bokeh" />
    </div>
  )
}
