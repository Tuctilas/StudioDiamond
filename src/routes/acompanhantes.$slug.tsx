import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { useRef, useState } from 'react'

import { ElogiosModelo } from '#/components/ElogiosModelo'
import { EnviarPresente } from '#/components/EnviarPresente'
import { GaleriaItem } from '#/components/GaleriaItem'
import { RankingDoadores } from '#/components/RankingDoadores'
import { BarraContato } from '#/components/perfil/BarraContato'
import { PerfilAbas } from '#/components/perfil/PerfilAbas'
import { PerfilTopo } from '#/components/perfil/PerfilTopo'
import { VipArea } from '#/components/VipArea'
import { cidadePorSlug } from '#/lib/cidades'
import { planoPorSlug } from '#/lib/planos'
import { abasDoPerfil, contagemMidias, itensGaleria, podeReceberPresente } from '#/lib/perfil-ui'
import type { AbaPerfil } from '#/lib/perfil-ui'
import { getElogiosPublicos, getProfileBySlug } from '#/lib/queries'
import { GRUPOS_CARAC, waLink } from '#/lib/supabase'

// Ícones (paths SVG, viewBox 0 0 24 24) das redes sociais.
const REDE_PATH = {
  instagram:
    'M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23-.06-1.27-.07-1.65-.07-4.85s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16M12 0C8.74 0 8.33.01 7.05.07 5.78.13 4.9.33 4.14.63c-.79.31-1.46.72-2.12 1.38C1.36 2.67.95 3.34.63 4.14.33 4.9.13 5.78.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.06 1.27.26 2.15.56 2.91.31.8.72 1.47 1.38 2.13.66.66 1.33 1.07 2.13 1.38.76.3 1.64.5 2.91.56C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c1.27-.06 2.15-.26 2.91-.56a5.7 5.7 0 0 0 2.13-1.38 5.7 5.7 0 0 0 1.38-2.13c.3-.76.5-1.64.56-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.27-.26-2.15-.56-2.91a5.7 5.7 0 0 0-1.38-2.12A5.7 5.7 0 0 0 19.86.63c-.76-.3-1.64-.5-2.91-.56C15.67.01 15.26 0 12 0zm0 5.84A6.16 6.16 0 1 0 18.16 12 6.16 6.16 0 0 0 12 5.84zm0 10.16A4 4 0 1 1 16 12a4 4 0 0 1-4 4zm6.41-11.85a1.44 1.44 0 1 0 1.44 1.44 1.44 1.44 0 0 0-1.44-1.44z',
  twitter:
    'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  tiktok:
    'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.08-.14 1.62.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
  telegram:
    'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.479.329-.913.489-1.302.481-.428-.009-1.252-.241-1.865-.44-.752-.244-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z',
}

export const Route = createFileRoute('/acompanhantes/$slug')({
  loader: async ({ params }) => {
    const perfil = await getProfileBySlug(params.slug)
    if (!perfil) throw notFound()
    const elogios = await getElogiosPublicos(perfil.id)
    return { ...perfil, elogios }
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: 'Perfil — Studio Diamond' }] }
    const cidade = loaderData.cidade ? cidadePorSlug(loaderData.cidade) : undefined
    const titulo = `${loaderData.nome_exibicao}${cidade ? ` — Acompanhante em ${cidade.nome}` : ''} | Studio Diamond`
    const desc =
      loaderData.bio?.slice(0, 150) ??
      `Perfil verificado de ${loaderData.nome_exibicao} no Studio Diamond. Fotos reais e contato direto pelo WhatsApp.`
    const capa =
      loaderData.fotos.find((f) => f.is_capa && f.tipo !== 'video') ??
      loaderData.fotos.find((f) => f.tipo !== 'video')
    return {
      meta: [
        { title: titulo },
        { name: 'description', content: desc },
        { property: 'og:title', content: titulo },
        { property: 'og:description', content: desc },
        { property: 'og:type', content: 'profile' },
        ...(capa ? [{ property: 'og:image', content: capa.url }] : []),
      ],
      scripts: [
        {
          type: 'application/ld+json',
          children: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Person',
            name: loaderData.nome_exibicao,
            ...(cidade
              ? { address: { '@type': 'PostalAddress', addressLocality: cidade.nome, addressRegion: cidade.estado } }
              : {}),
            ...(capa ? { image: capa.url } : {}),
          }),
        },
      ],
    }
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-5 py-24 text-center">
      <h1 className="font-display text-3xl">Perfil não encontrado</h1>
      <p className="mt-3 text-muted">Este anúncio não existe ou foi pausado.</p>
      <Link to="/" className="mt-6 inline-block text-gold-400 underline">
        Ver todas as acompanhantes
      </Link>
    </div>
  ),
  component: Perfil,
})

function Perfil() {
  const p = Route.useLoaderData()
  const cidade = p.cidade ? cidadePorSlug(p.cidade) : undefined
  const capa =
    p.fotos.find((f) => f.is_capa && f.tipo !== 'video') ??
    p.fotos.find((f) => f.tipo !== 'video')
  const whats = waLink(p.whatsapp ?? p.telefone, p.nome_exibicao)
  const plano = planoPorSlug(p.plano)
  const podePresente = podeReceberPresente(plano?.slug)
  const abas = abasDoPerfil({ vipAtivo: p.vip_ativo, vipPreco: p.vip_preco, podePresente })
  const [aba, setAba] = useState<AbaPerfil>('fotos')
  const abasRef = useRef<HTMLDivElement>(null)

  function abrirPresentes() {
    setAba('presentes')
    abasRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const specs: Array<[string, string]> = []
  if (p.idade) specs.push(['Idade', `${p.idade} anos`])
  if (p.altura) specs.push(['Altura', p.altura])
  if (p.peso) specs.push(['Peso', p.peso])
  if (p.manequim) specs.push(['Manequim', p.manequim])
  if (p.biotipo) specs.push(['Biotipo', p.biotipo])
  if (p.cabelo) specs.push(['Cabelos', p.cabelo])
  if (p.olhos) specs.push(['Olhos', p.olhos])
  if (p.seios) specs.push(['Seios', p.seios])
  if (p.cintura) specs.push(['Cintura', p.cintura])
  if (p.quadril) specs.push(['Quadril', p.quadril])
  if (p.pes) specs.push(['Pés', p.pes])
  if (p.tatuagem) specs.push(['Tatuagem', p.tatuagem])
  if (p.piercing) specs.push(['Piercing', p.piercing])
  if (p.fumante) specs.push(['Fumante', p.fumante])
  if (p.nivel_cultural) specs.push(['Nível cultural', p.nivel_cultural])
  if (p.signo) specs.push(['Signo', p.signo])
  if (cidade) specs.push(['Cidade', `${cidade.nome} · ${cidade.estado}`])
  if (p.bairro) specs.push(['Bairro', p.bairro])
  for (const c of p.categorias) specs.push(['Categoria', c.nome])

  const tituloFaixa = 'mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold-500'

  const redes = (
    [
      { nome: 'Instagram', url: p.rede_instagram, path: REDE_PATH.instagram },
      { nome: 'Twitter / X', url: p.rede_twitter, path: REDE_PATH.twitter },
      { nome: 'TikTok', url: p.rede_tiktok, path: REDE_PATH.tiktok },
      { nome: 'Telegram', url: p.rede_telegram, path: REDE_PATH.telegram },
    ] as Array<{ nome: string; url: string | null; path: string }>
  ).filter((r): r is { nome: string; url: string; path: string } => !!r.url)
  const hrefRede = (u: string) => (/^https?:\/\//i.test(u) ? u : `https://${u}`)

  const local = [p.bairro, cidade ? `${cidade.nome} · ${cidade.estado}` : null]
    .filter(Boolean)
    .join(' — ')

  const galeria = itensGaleria(p.fotos, p.capa_video_url)

  const fotos = (
    <div>
      {galeria.length > 0 ? (
        <div className="grid grid-flow-dense grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
          {galeria.map((f) => (
            <GaleriaItem
              key={f.id}
              src={f.url}
              tipo={f.tipo}
              grande={f.tamanho === 'grande'}
              foco={{ x: f.foco_x, y: f.foco_y }}
            />
          ))}
        </div>
      ) : (
        <p className="vidro rounded-2xl p-6 text-center text-sm text-muted">Nenhuma foto publicada ainda.</p>
      )}
    </div>
  )

  const sobre = (
    <div className="space-y-6">
      {p.bio && <p className="max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-ink/75">{p.bio}</p>}

      {specs.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {specs.map(([k, v], i) => (
            <div key={i} className="vidro rounded-2xl px-4 py-3">
              <div className="text-xs uppercase tracking-wider text-muted">{k}</div>
              <div className="mt-0.5 font-display text-lg">{v}</div>
            </div>
          ))}
        </div>
      )}

      {p.fetiches.length > 0 && (
        <div>
          <div className={tituloFaixa}>Fetiches</div>
          <div className="flex flex-wrap gap-2">
            {p.fetiches.map((f) => (
              <Link
                key={f.id}
                to="/"
                search={{ fetiche: [f.slug] }}
                className="inline-flex min-h-[40px] items-center rounded-full border border-gold-500/40 bg-black/60 px-4 text-sm text-gold-300 transition hover:bg-gold-500/10"
              >
                {f.nome}
              </Link>
            ))}
          </div>
        </div>
      )}

      {GRUPOS_CARAC.map(({ grupo, titulo }) => {
        const itens = p.caracteristicas.filter((c) => c.grupo === grupo)
        if (!itens.length) return null
        return (
          <div key={grupo}>
            <div className={tituloFaixa}>{titulo}</div>
            <div className="flex flex-wrap gap-2">
              {itens.map((c) => (
                <span
                  key={c.id}
                  className="rounded-full border border-gold-500/20 bg-noir-900/60 px-3.5 py-2 text-sm text-ink/85"
                >
                  {c.nome}
                </span>
              ))}
            </div>
          </div>
        )
      })}

      {p.observacoes && (
        <div>
          <div className={tituloFaixa}>Observações</div>
          <p className="whitespace-pre-line text-sm leading-relaxed text-muted">{p.observacoes}</p>
        </div>
      )}

      {redes.length > 0 && (
        <div>
          <div className={tituloFaixa}>Redes sociais</div>
          <div className="flex flex-wrap gap-2">
            {redes.map((r) => (
              <a
                key={r.nome}
                href={hrefRede(r.url)}
                target="_blank"
                rel="noopener noreferrer"
                title={r.nome}
                aria-label={r.nome}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-gold-500/40 text-gold-300 transition hover:bg-gold-500/10"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                  <path d={r.path} />
                </svg>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div className="mx-auto max-w-3xl pb-36 md:px-6 md:pb-16 md:pt-6">
      <Link
        to="/"
        className="ml-4 inline-flex min-h-[44px] items-center text-sm text-muted transition hover:text-ink md:ml-0"
      >
        ← Voltar
      </Link>

      <PerfilTopo
        nome={p.nome_exibicao}
        capa={capa ? { url: capa.url, foco_x: capa.foco_x, foco_y: capa.foco_y } : null}
        capaVideoUrl={p.capa_video_url}
        plano={plano ? { slug: plano.slug, nome: plano.nome } : null}
        local={local}
        precos={{ hora: p.preco_hora, duasHoras: p.preco_2h, pernoite: p.preco_pernoite }}
        contagem={{ ...contagemMidias(galeria), elogios: p.elogios.length }}
        whatsapp={whats || null}
        podePresente={podePresente}
        onPresente={abrirPresentes}
        verificado={p.verificado}
      />

      <div ref={abasRef} className="mt-6 scroll-mt-[4.5rem] px-4 md:scroll-mt-[5.5rem] md:px-0">
        <PerfilAbas
          abas={abas}
          ativa={aba}
          onTrocar={setAba}
          paineis={{
            fotos,
            vip: (
              <VipArea
                profileId={p.id}
                nome={p.nome_exibicao}
                vipAtivo={p.vip_ativo}
                vipPreco={p.vip_preco}
                donoUserId={p.user_id}
                fotosPublicas={p.fotos}
              />
            ),
            sobre,
            elogios: <ElogiosModelo profileId={p.id} nome={p.nome_exibicao} iniciais={p.elogios} />,
            presentes: (
              <div id="enviar-presente">
                <EnviarPresente profileId={p.id} nome={p.nome_exibicao} donoUserId={p.user_id} />
                <RankingDoadores profileId={p.id} />
              </div>
            ),
          }}
        />
      </div>

      <BarraContato whatsapp={whats || null} podePresente={podePresente} onPresente={abrirPresentes} />
    </div>
  )
}
