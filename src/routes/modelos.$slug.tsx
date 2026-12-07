import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { useRef, useState } from 'react'

import { ElogiosModelo } from '#/components/ElogiosModelo'
import { EnviarPresente } from '#/components/EnviarPresente'
import { GaleriaItem } from '#/components/GaleriaItem'
import { RankingDoadores } from '#/components/RankingDoadores'
import { LojinhaPerfil } from '#/components/loja/LojinhaPerfil'
import { BarraAcoes } from '#/components/perfil/BarraAcoes'
import { PerfilAbas } from '#/components/perfil/PerfilAbas'
import { PerfilTopo } from '#/components/perfil/PerfilTopo'
import { VipArea } from '#/components/VipArea'
import { planoPorSlug } from '#/lib/planos'
import { abasDoPerfil, contagemMidias, itensGaleria, podeReceberPresente } from '#/lib/perfil-ui'
import type { AbaPerfil } from '#/lib/perfil-ui'
import { getItensDoPerfil } from '#/lib/loja-queries'
import { LOJINHA_ATIVA } from '#/lib/recursos'
import { getElogiosPublicos, getProfileBySlug } from '#/lib/queries'
import { GRUPOS_CARAC } from '#/lib/supabase'


export const Route = createFileRoute('/modelos/$slug')({
  loader: async ({ params }) => {
    const perfil = await getProfileBySlug(params.slug)
    if (!perfil) throw notFound()
    const podeVender = LOJINHA_ATIVA && !perfil.ia && podeReceberPresente(planoPorSlug(perfil.plano)?.slug)
    const [elogios, itensLoja] = await Promise.all([
      getElogiosPublicos(perfil.id),
      podeVender ? getItensDoPerfil(perfil.id).catch(() => []) : Promise.resolve([]),
    ])
    return { ...perfil, elogios, itensLoja }
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: 'Perfil — Studio Diamond' }] }
    const nome = loaderData.nome_exibicao
    const titulo = loaderData.ia
      ? `${nome} — Modelo de IA | Studio Diamond`
      : `${nome} — Conteúdo exclusivo | Studio Diamond`
    const desc =
      loaderData.bio?.slice(0, 150) ??
      (loaderData.ia
        ? `Conteúdo de ${nome}, modelo de IA, no Studio Diamond: fotos e VIP.`
        : `Conteúdo exclusivo de ${nome} no Studio Diamond: fotos, VIP e presentes.`)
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
      // Personagem de IA não é uma pessoa: sem JSON-LD Person.
      scripts: loaderData.ia
        ? []
        : [
            {
              type: 'application/ld+json',
              children: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'Person',
                name: loaderData.nome_exibicao,
                ...(capa ? { image: capa.url } : {}),
              }),
            },
          ],
    }
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-5 py-24 text-center">
      <h1 className="font-display text-3xl">Perfil não encontrado</h1>
      <p className="mt-3 text-muted">Este perfil não existe ou foi pausado.</p>
      <Link to="/" className="mt-6 inline-block text-gold-400 underline">
        Ver todas as modelos
      </Link>
    </div>
  ),
  component: Perfil,
})

function Perfil() {
  const p = Route.useLoaderData()
  const capa =
    p.fotos.find((f) => f.is_capa && f.tipo !== 'video') ??
    p.fotos.find((f) => f.tipo !== 'video')
  const plano = planoPorSlug(p.plano)
  const podePresente = !p.ia && podeReceberPresente(plano?.slug)
  // Mesma regra de quem pode vender (plano ouro+ e perfil ativo — o loader só traz ativos).
  const temLojinha = podePresente && p.itensLoja.length > 0
  const abas = abasDoPerfil({ vipAtivo: p.vip_ativo, vipPreco: p.vip_preco, podePresente, temLojinha })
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
  for (const c of p.categorias) specs.push(['Categoria', c.nome])

  const tituloFaixa = 'mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold-500'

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
        contagem={{ ...contagemMidias(galeria), elogios: p.elogios.length }}
        podePresente={podePresente}
        onPresente={abrirPresentes}
        verificado={p.verificado}
        ia={p.ia}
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
                ia={p.ia}
              />
            ),
            sobre,
            elogios: <ElogiosModelo profileId={p.id} nome={p.nome_exibicao} iniciais={p.elogios} />,
            lojinha: (
              <LojinhaPerfil
                profileId={p.id}
                nome={p.nome_exibicao}
                donoUserId={p.user_id}
                itensIniciais={p.itensLoja}
              />
            ),
            presentes: (
              <div id="enviar-presente">
                <EnviarPresente profileId={p.id} nome={p.nome_exibicao} donoUserId={p.user_id} />
                <RankingDoadores profileId={p.id} />
              </div>
            ),
          }}
        />
      </div>

      <BarraAcoes podePresente={podePresente} onPresente={abrirPresentes} />
    </div>
  )
}
