import { useEffect, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'

import { EnquadrarFoto, type Foco } from '#/components/EnquadrarFoto'
import { pastaDaModelo } from '#/lib/modelo-gerenciada'
import { planoPorSlug } from '#/lib/planos'
import { supabase } from '#/lib/supabase'
import type { PlanoSlug, VipComment, VipMedia } from '#/lib/supabase'
import { usePerfilDoPainel, validarBuscaModelo } from '#/lib/usePerfilDoPainel'

export const Route = createFileRoute('/_authenticated/painel/vip')({
  validateSearch: validarBuscaModelo,
  component: PainelVip,
})

/** A coluna `liberada` só existe depois de rodar supabase/vip-previa.sql. */
function erroPrevia(mensagem: string) {
  return /liberada/.test(mensagem)
    ? 'Falta rodar supabase/vip-previa.sql no Supabase para liberar a prévia grátis.'
    : `Não deu para alterar a prévia: ${mensagem}`
}

const MAX_VIP = 100

interface PerfilVip {
  id: string
  user_id: string | null
  vip_ativo: boolean
  vip_preco: number | null
  plano: PlanoSlug | null
}

interface Pendente {
  file: File
  preview: string
  tipo: 'image' | 'video'
  foco: Foco
}

function PainelVip() {
  const { modeloId, filtro } = usePerfilDoPainel()
  const [perfil, setPerfil] = useState<PerfilVip | null>(null)
  const [midias, setMidias] = useState<VipMedia[]>([])
  // miniaturas dos publicados (URLs assinadas: o bucket é privado)
  const [miniaturas, setMiniaturas] = useState<Record<string, string>>({})
  const [msgPrevia, setMsgPrevia] = useState('')
  const [comentarios, setComentarios] = useState<VipComment[]>([])
  const [ativo, setAtivo] = useState(false)
  const [preco, setPreco] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [pendentes, setPendentes] = useState<Pendente[]>([])
  const [editando, setEditando] = useState<number | null>(null)

  useEffect(() => {
    if (!filtro) return
    const { coluna, valor } = filtro
    let ativoEfeito = true
    setCarregando(true)
    setPerfil(null)
    setMidias([])
    setComentarios([])
    setMsg('')
    carregar()
    async function carregar() {
      const { data: p } = await supabase
        .from('profiles')
        .select('id, user_id, vip_ativo, vip_preco, plano')
        .eq(coluna, valor)
        .maybeSingle()
      if (!ativoEfeito) return
      if (p) {
        setPerfil(p as PerfilVip)
        setAtivo(Boolean(p.vip_ativo))
        setPreco(p.vip_preco != null ? String(p.vip_preco) : '')
        await recarregar(p.id)
      }
      if (ativoEfeito) setCarregando(false)
    }
    return () => {
      ativoEfeito = false
    }
  }, [filtro?.coluna, filtro?.valor])

  async function recarregar(profileId: string) {
    const [{ data: m }, { data: c }] = await Promise.all([
      supabase.from('vip_media').select('*').eq('profile_id', profileId).order('ordem'),
      supabase
        .from('vip_comments')
        .select('*')
        .eq('profile_id', profileId)
        .order('created_at', { ascending: false }),
    ])
    const lista = (m ?? []) as VipMedia[]
    setMidias(lista)
    setComentarios((c ?? []) as VipComment[])
    if (lista.length) {
      const { data: assinadas } = await supabase.storage
        .from('vip-conteudo')
        .createSignedUrls(
          lista.map((x) => x.path),
          3600,
        )
      const mapa: Record<string, string> = {}
      lista.forEach((x, i) => {
        const url = assinadas?.[i]?.signedUrl
        if (url) mapa[x.id] = url
      })
      setMiniaturas(mapa)
    } else {
      setMiniaturas({})
    }
  }

  // Prévia grátis: no máximo uma por modelo. Liberar uma tira a anterior.
  async function alternarPrevia(m: VipMedia) {
    setMsgPrevia('')
    if (m.liberada) {
      const { error } = await supabase.from('vip_media').update({ liberada: false }).eq('id', m.id)
      if (error) return setMsgPrevia(erroPrevia(error.message))
    } else {
      const { error: e1 } = await supabase
        .from('vip_media')
        .update({ liberada: false })
        .eq('profile_id', m.profile_id)
        .eq('liberada', true)
      if (e1) return setMsgPrevia(erroPrevia(e1.message))
      const { error: e2 } = await supabase.from('vip_media').update({ liberada: true }).eq('id', m.id)
      if (e2) return setMsgPrevia(erroPrevia(e2.message))
    }
    setMidias((l) =>
      l.map((x) => (x.id === m.id ? { ...x, liberada: !m.liberada } : { ...x, liberada: m.liberada ? x.liberada : false })),
    )
  }

  if (carregando) return <p className="text-sm text-muted">Carregando…</p>

  if (!perfil) {
    return (
      <div className="rounded-2xl border border-line bg-noir-900 p-10 text-center text-sm text-muted">
        Crie seu perfil primeiro.{' '}
        <Link
          to="/painel/perfil"
          search={modeloId ? { modelo: modeloId } : {}}
          className="text-gold-400 underline"
        >
          Criar perfil →
        </Link>
      </div>
    )
  }

  const plano = planoPorSlug(perfil.plano)
  const podeVender = Boolean(plano?.vendeConteudo)

  if (!podeVender) {
    return (
      <div>
        <h1 className="font-display text-3xl">Conteúdo VIP</h1>
        <div className="mt-6 rounded-2xl border border-gold-500/30 bg-gold-500/5 p-8 text-center">
          <div className="text-3xl">🔒</div>
          <p className="mt-3 font-display text-lg text-ink">
            Venda de conteúdo disponível a partir do plano Ouro
          </p>
          <p className="mt-1 text-sm text-muted">
            O plano é definido pela administração do Studio Diamond. Fale com a gente para liberar
            a área restrita.
          </p>
        </div>
      </div>
    )
  }

  async function salvarConfig() {
    setBusy(true)
    setMsg('')
    const precoNum = preco ? Number(preco.replace(/\D/g, '')) : null
    const { error } = await supabase
      .from('profiles')
      .update({ vip_ativo: ativo, vip_preco: precoNum })
      .eq('id', perfil!.id)
    setBusy(false)
    setMsg(error ? error.message : '✅ Configuração salva.')
    if (!error) setPerfil((p) => (p ? { ...p, vip_ativo: ativo, vip_preco: precoNum } : p))
  }

  // Selecionar NÃO publica: prepara o conteúdo para revisão.
  function selecionar(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])]
    e.target.value = ''
    if (!files.length) return
    if (midias.length + pendentes.length + files.length > MAX_VIP) {
      setMsg(`Limite de ${MAX_VIP} conteúdos VIP no total.`)
      return
    }
    setMsg('')
    setPendentes((prev) => [
      ...prev,
      ...files.map((file) => ({
        file,
        preview: URL.createObjectURL(file),
        tipo: (file.type.startsWith('video') ? 'video' : 'image') as 'image' | 'video',
        foco: { x: 50, y: 50 } as Foco,
      })),
    ])
  }

  function removerPendente(i: number) {
    setPendentes((prev) => {
      URL.revokeObjectURL(prev[i].preview)
      return prev.filter((_, idx) => idx !== i)
    })
  }

  function limparPendentes() {
    pendentes.forEach((p) => URL.revokeObjectURL(p.preview))
    setPendentes([])
  }

  function salvarFoco(foco: Foco) {
    if (editando == null) return
    const idx = editando
    setPendentes((prev) => prev.map((p, i) => (i === idx ? { ...p, foco } : p)))
    setEditando(null)
  }

  // Só aqui o conteúdo vai de fato para a área restrita.
  async function publicar() {
    if (!pendentes.length || !perfil) return
    setBusy(true)
    setMsg('Publicando…')
    let ordem = midias.length
    // Pasta da modelo: a conta dela, ou o id do perfil para as modelos do admin.
    const pasta = pastaDaModelo(perfil)
    for (const { file, tipo, foco } of pendentes) {
      const path = `${pasta}/vip-${Date.now()}-${file.name.replace(/[^a-z0-9.\-_]/gi, '_')}`
      const { error } = await supabase.storage.from('vip-conteudo').upload(path, file)
      if (error) {
        setMsg(`Erro: ${error.message}`)
        continue
      }
      await supabase
        .from('vip_media')
        .insert({ profile_id: perfil.id, path, tipo, ordem: ordem++, foco_x: foco.x, foco_y: foco.y })
    }
    limparPendentes()
    await recarregar(perfil.id)
    setMsg('✅ Conteúdo publicado.')
    setBusy(false)
  }

  async function removerMidia(m: VipMedia) {
    await supabase.from('vip_media').delete().eq('id', m.id)
    await supabase.storage.from('vip-conteudo').remove([m.path])
    await recarregar(perfil!.id)
  }

  async function alternarTamanhoVip(m: VipMedia) {
    const novo = m.tamanho === 'grande' ? 'pequeno' : 'grande'
    await supabase.from('vip_media').update({ tamanho: novo }).eq('id', m.id)
    setMidias((l) => l.map((x) => (x.id === m.id ? { ...x, tamanho: novo } : x)))
  }

  async function removerComentario(c: VipComment) {
    await supabase.from('vip_comments').delete().eq('id', c.id)
    setComentarios((l) => l.filter((x) => x.id !== c.id))
  }

  const input =
    'campo'

  return (
    <div>
      <h1 className="font-display text-3xl">Conteúdo VIP</h1>
      {modeloId ? (
        <p className="mt-1 text-sm text-muted">Área restrita da modelo, para os assinantes do VIP.</p>
      ) : (
        <p className="mt-1 text-sm text-muted">
          Sua área restrita. Assinantes pagam {plano?.taxaVendaPct === 0 ? 'sem taxa' : `${plano?.taxaVendaPct}% de taxa`}{' '}
          — você recebe na sua{' '}
          <Link to="/painel/carteira" className="text-gold-400 underline">
            carteira
          </Link>
          .
        </p>
      )}

      {/* CONFIG */}
      <div className="mt-6 grid gap-4 rounded-2xl border border-line bg-noir-900/50 p-5 sm:grid-cols-[1fr_auto]">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={ativo}
              onChange={(e) => setAtivo(e.target.checked)}
              className="accent-gold-500"
            />
            Área VIP ativa
          </label>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
              Mensalidade VIP (R$)
            </label>
            <input
              value={preco}
              onChange={(e) => setPreco(e.target.value)}
              inputMode="numeric"
              className={input}
              placeholder="50"
            />
          </div>
        </div>
        <button
          onClick={salvarConfig}
          disabled={busy}
          className="self-end rounded-xl bg-gradient-to-r from-gold-500 to-gold-700 px-6 py-3 font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          Salvar
        </button>
      </div>

      {/* UPLOAD */}
      <p className="mt-6 text-sm text-muted">
        O conteúdo só vai para a área restrita depois que você clicar em <b>Publicar</b>.
      </p>
      <label className="mt-2 inline-block cursor-pointer rounded-xl border border-gold-500/40 px-6 py-3 text-sm font-semibold text-gold-300 transition hover:bg-gold-500/10">
        + Selecionar conteúdo VIP ({midias.length}/{MAX_VIP})
        <input
          type="file"
          accept="image/*,video/*"
          multiple
          onChange={selecionar}
          className="hidden"
          disabled={busy}
        />
      </label>
      {msg && <p className="mt-3 text-sm text-gold-400">{msg}</p>}

      {/* PARA PUBLICAR (revisão) */}
      {pendentes.length > 0 && (
        <div className="mt-6 rounded-2xl border border-gold-500/30 bg-gold-500/5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg text-gold-300">Para publicar ({pendentes.length})</h2>
            <div className="flex gap-2">
              <button
                onClick={limparPendentes}
                disabled={busy}
                className="rounded-lg border border-line px-3 py-1.5 text-xs text-muted transition hover:text-ink"
              >
                Limpar
              </button>
              <button
                onClick={publicar}
                disabled={busy}
                className="rounded-lg bg-gradient-to-r from-gold-500 to-gold-700 px-4 py-1.5 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
              >
                {busy ? 'Publicando…' : `Publicar ${pendentes.length} item(ns)`}
              </button>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {pendentes.map((p, i) => (
              <div key={i} className="relative overflow-hidden rounded-xl border border-gold-500/40">
                {p.tipo === 'video' ? (
                  <video
                    src={p.preview}
                    muted
                    style={{ objectPosition: `${p.foco.x}% ${p.foco.y}%` }}
                    className="aspect-[3/4] w-full object-cover"
                  />
                ) : (
                  <img
                    src={p.preview}
                    alt=""
                    style={{ objectPosition: `${p.foco.x}% ${p.foco.y}%` }}
                    className="aspect-[3/4] w-full object-cover"
                  />
                )}
                <button
                  onClick={() => removerPendente(i)}
                  className="absolute right-1 top-1 rounded-full bg-noir-950/85 px-2 py-0.5 text-xs text-red-400 hover:text-red-300"
                >
                  ✕
                </button>
                <button
                  onClick={() => setEditando(i)}
                  className="absolute inset-x-1 bottom-1 rounded-md bg-noir-950/85 py-1 text-[11px] font-semibold text-gold-300 hover:text-gold-200"
                >
                  ✥ Enquadrar
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PUBLICADOS */}
      {midias.length > 0 && (
        <>
          <h2 className="mt-8 font-display text-lg">Publicados</h2>
          <p className="mt-1 text-sm text-muted">
            Libere uma mídia como <b>prévia grátis</b>: quem não assina vê ela sem desfoque no
            perfil. Só uma por vez.
          </p>
          {msgPrevia && <p className="mt-2 text-sm text-gold-400">{msgPrevia}</p>}
        </>
      )}
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {midias.map((m) => (
          <div
            key={m.id}
            className={`relative rounded-xl border p-2 text-center ${m.liberada ? 'border-emerald-400/60' : 'border-line'}`}
          >
            <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded bg-noir-800 text-xs text-muted">
              {miniaturas[m.id] ? (
                m.tipo === 'video' ? (
                  <video src={miniaturas[m.id]} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                ) : (
                  <img src={miniaturas[m.id]} alt="" loading="lazy" className="h-full w-full object-cover" />
                )
              ) : (
                <span>{m.tipo === 'video' ? '🎬 vídeo' : '🖼 foto'}</span>
              )}
              {m.tamanho === 'grande' && (
                <span className="absolute right-1 top-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-gold-300">grande</span>
              )}
              {m.liberada && (
                <span className="absolute left-1 top-1 rounded bg-emerald-500/90 px-1.5 py-0.5 text-[10px] font-semibold text-noir-950">
                  Prévia grátis
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => alternarPrevia(m)}
              className={`mt-2 w-full rounded-lg border px-2 py-1 text-xs transition ${
                m.liberada
                  ? 'border-emerald-400/60 text-emerald-300 hover:bg-emerald-500/10'
                  : 'border-gold-500/40 text-gold-300 hover:bg-gold-500/10'
              }`}
            >
              {m.liberada ? 'Tirar prévia grátis' : 'Liberar como prévia grátis'}
            </button>
            <div className="mt-2 flex justify-center gap-3 text-xs">
              <button onClick={() => alternarTamanhoVip(m)} className="text-gold-400 hover:underline">
                {m.tamanho === 'grande' ? 'menor' : 'maior'}
              </button>
              <button onClick={() => removerMidia(m)} className="text-red-400 hover:underline">
                remover
              </button>
            </div>
          </div>
        ))}
      </div>
      {!midias.length && !pendentes.length && (
        <p className="mt-6 text-sm text-muted">Nenhum conteúdo VIP ainda.</p>
      )}

      {/* MODERAÇÃO DE COMENTÁRIOS */}
      <h2 className="mt-12 font-display text-2xl">Comentários</h2>
      <p className="mt-1 text-sm text-muted">Remova qualquer comentário que considerar inadequado.</p>
      <div className="mt-4 space-y-2">
        {comentarios.map((c) => (
          <div
            key={c.id}
            className="flex items-start justify-between gap-3 rounded-xl border border-line bg-noir-900 px-4 py-3 text-sm"
          >
            <p>
              <span className="text-gold-300">{c.autor_nome || 'Membro'}:</span>{' '}
              <span className="text-ink/90">{c.texto}</span>
            </p>
            <button
              onClick={() => removerComentario(c)}
              className="shrink-0 text-xs text-red-400 hover:underline"
            >
              remover
            </button>
          </div>
        ))}
        {!comentarios.length && <p className="text-sm text-muted">Sem comentários ainda.</p>}
      </div>

      {editando != null &&
        pendentes[editando] &&
        (() => {
          const p = pendentes[editando]
          return (
            <EnquadrarFoto
              src={p.preview}
              tipo={p.tipo}
              foco={p.foco}
              onSalvar={salvarFoco}
              onFechar={() => setEditando(null)}
            />
          )
        })()}
    </div>
  )
}
