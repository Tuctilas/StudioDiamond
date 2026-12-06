// Regras de apresentação do perfil e do menu (puras, sem React).

export type AbaPerfil = 'fotos' | 'vip' | 'sobre' | 'elogios' | 'lojinha' | 'presentes'

/** Abas visíveis do perfil, sempre nesta ordem. */
export function abasDoPerfil(o: {
  vipAtivo: boolean
  vipPreco: number | null
  podePresente: boolean
  temLojinha?: boolean
}): AbaPerfil[] {
  const abas: AbaPerfil[] = ['fotos', 'sobre']
  if (o.vipAtivo && o.vipPreco != null) abas.push('vip')
  abas.push('elogios')
  if (o.temLojinha) abas.push('lojinha')
  if (o.podePresente) abas.push('presentes')
  return abas
}

export function contagemMidias(fotos: Array<{ tipo: 'image' | 'video' }>): {
  fotos: number
  videos: number
} {
  const videos = fotos.filter((f) => f.tipo === 'video').length
  return { fotos: fotos.length - videos, videos }
}

/** Itens da galeria: o vídeo de capa (upload próprio) entra primeiro, grande e com
 *  controles, para continuar assistível como antes; depois as fotos. */
export function itensGaleria<T extends { tipo: 'image' | 'video' }>(
  fotos: T[],
  capaVideoUrl: string | null,
): Array<T | { id: string; url: string; tipo: 'video'; tamanho: 'grande'; foco_x: number; foco_y: number }> {
  if (!capaVideoUrl) return fotos
  return [
    { id: 'capa-video', url: capaVideoUrl, tipo: 'video', tamanho: 'grande', foco_x: 50, foco_y: 50 },
    ...fotos,
  ]
}

export function destinoConta(logado: boolean): '/painel' | '/auth' {
  return logado ? '/painel' : '/auth'
}

/** Planos que recebem presentes (mesma regra de antes no perfil). */
export function podeReceberPresente(planoSlug: string | null | undefined): boolean {
  return planoSlug === 'ouro' || planoSlug === 'diamante' || planoSlug === 'ruby'
}

/** Card "Seu perfil aqui" no fim da grade: só com poucos perfis (sem perfis já há aviso próprio). */
export function mostrarCardAnuncie(total: number): boolean {
  return total > 0 && total < 12
}

/** "Disponível agora": a modelo marca no painel e o selo vale até `disponivel_ate`. */
export function estaDisponivel(disponivelAte: string | null | undefined, agora: Date): boolean {
  if (!disponivelAte) return false
  return new Date(disponivelAte).getTime() > agora.getTime()
}

/** Quadros desfocados da prévia VIP. O conteúdo VIP é privado (nunca sai do bucket
 *  sem assinatura), então a prévia usa as fotos públicas do perfil, desfocadas. */
export function previasVip(
  fotos: Array<{ url: string; tipo: 'image' | 'video' }>,
  total: number,
  max = 6,
): { urls: Array<string | null>; resto: number } {
  const quadros = Math.min(Math.max(total, 0), max)
  const imagens = fotos.filter((f) => f.tipo !== 'video').map((f) => f.url)
  const urls = Array.from({ length: quadros }, (_, i) =>
    imagens.length ? imagens[i % imagens.length] : null,
  )
  return { urls, resto: Math.max(total - quadros, 0) }
}

/** Qual fundo usar: no perfil de uma modelo só as cortinas, bem escuro, para ela
 *  aparecer; no resto do site o palco completo. */
export function fundoDaRota(pathname: string): 'palco' | 'perfil' {
  return /^\/acompanhantes\/[^/]+\/?$/.test(pathname) ? 'perfil' : 'palco'
}
