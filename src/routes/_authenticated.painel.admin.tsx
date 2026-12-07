import { useEffect, useState } from 'react'
import { Link, Navigate, createFileRoute, useNavigate } from '@tanstack/react-router'

import { PLANOS } from '#/lib/planos'
import { slugify } from '#/lib/slug'
import { supabase } from '#/lib/supabase'
import type { PlanoSlug, Profile } from '#/lib/supabase'
import { useAuth } from '#/lib/useAuth'

export const Route = createFileRoute('/_authenticated/painel/admin')({
  component: Moderacao,
})

type PerfilModeracao = Profile & {
  documento_url?: string | null
  video_verificacao_url?: string | null
}

function Moderacao() {
  const { loading, isAdmin } = useAuth()
  const [aba, setAba] = useState<'pending' | 'active' | 'paused'>('pending')
  const [lista, setLista] = useState<PerfilModeracao[]>([])
  const navigate = useNavigate()
  // "Nova modelo": perfil sem conta própria, criado e gerenciado pelo admin.
  const [criando, setCriando] = useState(false)
  const [nomeNova, setNomeNova] = useState('')
  const [iaNova, setIaNova] = useState(true)
  const [planoNova, setPlanoNova] = useState<PlanoSlug>('ouro')
  const [msgNova, setMsgNova] = useState('')
  const [salvandoNova, setSalvandoNova] = useState(false)

  useEffect(() => {
    if (!isAdmin) return
    recarregarEffect()
    async function recarregarEffect() {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('status', aba)
        .order('created_at', { ascending: false })
      const perfis = data ?? []
      // Documentos de verificação ficam em profile_private (admin lê via RLS).
      const ids = perfis.map((p) => p.id)
      const docs: Record<string, { documento_url: string | null; video_verificacao_url: string | null }> = {}
      if (ids.length) {
        const { data: privs } = await supabase
          .from('profile_private')
          .select('profile_id, documento_url, video_verificacao_url')
          .in('profile_id', ids)
        for (const pv of privs ?? []) {
          docs[pv.profile_id] = {
            documento_url: pv.documento_url,
            video_verificacao_url: pv.video_verificacao_url,
          }
        }
      }
      setLista(perfis.map((p) => ({ ...p, ...docs[p.id] })))
    }
  }, [isAdmin, aba])

  if (loading) return <p className="text-sm text-muted">Carregando…</p>
  if (!isAdmin) return <Navigate to="/painel" />

  async function mudarStatus(p: Profile, status: string) {
    await supabase.from('profiles').update({ status }).eq('id', p.id)
    setLista((l) => l.filter((x) => x.id !== p.id))
  }
  async function alternarDestaque(p: Profile) {
    await supabase.from('profiles').update({ destaque: !p.destaque }).eq('id', p.id)
    setLista((l) => l.map((x) => (x.id === p.id ? { ...x, destaque: !x.destaque } : x)))
  }
  // Plano liberado pelo admin, sem pagamento: não expira.
  async function definirPlano(p: Profile, plano: PlanoSlug | null) {
    await supabase.from('profiles').update({ plano, plano_expira: null }).eq('id', p.id)
    setLista((l) => l.map((x) => (x.id === p.id ? { ...x, plano, plano_expira: null } : x)))
  }
  async function alternarVerificado(p: Profile) {
    await supabase.from('profiles').update({ verificado: !p.verificado }).eq('id', p.id)
    setLista((l) => l.map((x) => (x.id === p.id ? { ...x, verificado: !x.verificado } : x)))
  }
  // Abre um arquivo do bucket privado via URL assinada (válida 2 min).
  async function abrirArquivo(path: string | null | undefined) {
    if (!path) return
    const { data } = await supabase.storage.from('verificacao').createSignedUrl(path, 120)
    if (data?.signedUrl) window.open(data.signedUrl, '_blank', 'noopener')
  }
  async function criarModelo(e: React.FormEvent) {
    e.preventDefault()
    const nome = nomeNova.trim()
    if (!nome) {
      setMsgNova('Informe o nome da modelo.')
      return
    }
    setSalvandoNova(true)
    setMsgNova('')
    const base = slugify(nome) || 'modelo'
    const { data, error } = await supabase
      .from('profiles')
      .insert({
        nome_exibicao: nome,
        slug: `${base}-${crypto.randomUUID().slice(0, 4)}`,
        status: 'active',
        plano: planoNova,
        plano_expira: null,
        termos_aceitos_em: new Date().toISOString(),
        ...(iaNova ? { ia: true, verificado: false } : {}),
      })
      .select('id')
      .single()
    setSalvandoNova(false)
    if (error || !data) {
      setMsgNova(error?.message ?? 'Não deu para criar a modelo.')
      return
    }
    navigate({ to: '/painel/perfil', search: { modelo: data.id } })
  }
  async function excluir(p: Profile) {
    if (!confirm(`Excluir "${p.nome_exibicao}" definitivamente?`)) return
    await supabase.from('profiles').delete().eq('id', p.id)
    setLista((l) => l.filter((x) => x.id !== p.id))
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl">Moderação</h1>
        {!criando && (
          <button
            type="button"
            onClick={() => setCriando(true)}
            className="rounded-xl bg-gradient-to-r from-gold-500 to-gold-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
          >
            + Nova modelo
          </button>
        )}
      </div>
      {criando && (
        <form
          onSubmit={criarModelo}
          className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-gold-500/40 bg-noir-900 px-4 py-3 text-sm"
        >
          <input
            value={nomeNova}
            onChange={(e) => setNomeNova(e.target.value)}
            placeholder="Nome da modelo"
            autoFocus
            className="campo max-w-[16rem] !py-2"
          />
          <label className="flex items-center gap-2 text-ink">
            <input
              type="checkbox"
              checked={iaNova}
              onChange={(e) => setIaNova(e.target.checked)}
              className="accent-gold-500"
            />
            É modelo de IA
          </label>
          <label className="flex items-center gap-2 text-ink">
            Plano
            <select
              value={planoNova}
              onChange={(e) => setPlanoNova(e.target.value as PlanoSlug)}
              className="rounded-lg border border-gold-500/50 bg-noir-800 px-2 py-1.5 text-gold-300"
              title="Liberado pelo Studio, sem pagamento"
            >
              {PLANOS.map((pl) => (
                <option key={pl.slug} value={pl.slug}>
                  {pl.nome}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            disabled={salvandoNova}
            className="rounded-lg bg-gradient-to-r from-gold-500 to-gold-700 px-4 py-2 font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
          >
            {salvandoNova ? 'Criando…' : 'Criar'}
          </button>
          <button
            type="button"
            onClick={() => {
              setCriando(false)
              setNomeNova('')
              setMsgNova('')
            }}
            className="text-muted underline hover:text-ink"
          >
            cancelar
          </button>
          {msgNova && <p className="w-full text-red-400">{msgNova}</p>}
        </form>
      )}
      <div className="mt-5 flex gap-2 text-sm">
        {(
          [
            ['pending', '⏳ Pendentes'],
            ['active', '✅ Publicados'],
            ['paused', '⏸ Pausados'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setAba(k)}
            className={`rounded-full border px-4 py-1.5 transition ${
              aba === k ? 'border-gold-500 bg-black text-gold-300' : 'border-line text-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {lista.map((p) => {
          return (
            <div
              key={p.id}
              className="rounded-xl border border-line bg-noir-900 px-5 py-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-display text-lg">
                  {p.nome_exibicao}
                  {p.ia && (
                    <span className="ml-2 rounded-full border border-gold-500/50 px-2 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wider text-gold-300">
                      IA
                    </span>
                  )}
                  {p.destaque && <span className="ml-2 text-xs text-gold-400">⭐ destaque</span>}
                </div>
                <div className="text-xs text-muted">
                  /{p.slug} · {p.idade ? `${p.idade} anos` : 'sem idade'} ·{' '}
                  {new Date(p.created_at).toLocaleDateString('pt-BR')}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <Link
                  to="/painel/perfil"
                  search={{ modelo: p.id }}
                  className="rounded-lg border border-gold-500/50 px-3 py-1.5 text-gold-300 hover:bg-gold-500/10"
                >
                  Gerenciar
                </Link>
                {aba !== 'active' && (
                  <button
                    onClick={() => mudarStatus(p, 'active')}
                    disabled={!p.verificado && !p.ia}
                    title={p.verificado || p.ia ? '' : 'Marque "verificada" antes de aprovar.'}
                    className="rounded-lg border border-emerald-500/50 px-3 py-1.5 text-emerald-400 transition hover:bg-emerald-500/10 disabled:cursor-not-allowed disabled:border-line disabled:text-muted disabled:hover:bg-transparent"
                  >
                    Aprovar
                  </button>
                )}
                {aba === 'active' && (
                  <>
                    <select
                      value={p.plano ?? ''}
                      onChange={(e) => definirPlano(p, (e.target.value || null) as PlanoSlug | null)}
                      className="rounded-lg border border-gold-500/50 bg-noir-800 px-2 py-1.5 text-gold-300"
                      title="Plano de vitrine"
                    >
                      <option value="">Sem plano</option>
                      {PLANOS.map((pl) => (
                        <option key={pl.slug} value={pl.slug}>
                          {pl.nome}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => alternarDestaque(p)}
                      className="rounded-lg border border-gold-500/50 px-3 py-1.5 text-gold-400 hover:bg-gold-500/10"
                    >
                      {p.destaque ? 'Tirar destaque' : '⭐ Destacar'}
                    </button>
                    <button
                      onClick={() => mudarStatus(p, 'paused')}
                      className="rounded-lg border border-line px-3 py-1.5 text-muted hover:text-ink"
                    >
                      Pausar
                    </button>
                  </>
                )}
                <button
                  onClick={() => excluir(p)}
                  className="rounded-lg border border-red-500/40 px-3 py-1.5 text-red-400 hover:bg-red-500/10"
                >
                  Excluir
                </button>
              </div>
              </div>

              {/* verificação */}
              <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3 text-xs">
                <span className={p.ia ? 'text-muted' : p.verificado ? 'text-emerald-400' : 'text-muted'}>
                  {p.ia ? 'Modelo de IA (sem verificação)' : p.verificado ? '✓ Verificada' : 'Não verificada'}
                </span>
                {p.termos_aceitos_em && (
                  <span className="text-muted">
                    termos: {new Date(p.termos_aceitos_em).toLocaleDateString('pt-BR')}
                  </span>
                )}
                {p.documento_url && (
                  <button
                    onClick={() => abrirArquivo(p.documento_url)}
                    className="text-gold-400 underline"
                  >
                    ver documento
                  </button>
                )}
                {p.video_verificacao_url && (
                  <button
                    onClick={() => abrirArquivo(p.video_verificacao_url)}
                    className="text-gold-400 underline"
                  >
                    ver vídeo
                  </button>
                )}
                {!p.ia && (
                  <button
                    onClick={() => alternarVerificado(p)}
                    className="ml-auto rounded-lg border border-emerald-500/40 px-3 py-1.5 text-emerald-400 hover:bg-emerald-500/10"
                  >
                    {p.verificado ? 'Desverificar' : 'Marcar verificada'}
                  </button>
                )}
              </div>
            </div>
          )
        })}
        {!lista.length && <p className="py-8 text-sm text-muted">Nada aqui.</p>}
      </div>
    </div>
  )
}
