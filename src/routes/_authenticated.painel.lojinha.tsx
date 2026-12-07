import { Link, createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useState } from 'react'

import { FormItemLoja } from '#/components/loja/FormItemLoja'
import { fmtCentavos, textoStatusPedido } from '#/lib/loja'
import {
  apagarItem,
  getItensDaModelo,
  getPedidosDaModelo,
  marcarPedido,
  pausarItem,
  reativarItem,
  salvarItem,
} from '#/lib/loja-queries'
import type { ItemComLances, PedidoLoja } from '#/lib/loja-queries'
import { pastaDaModelo } from '#/lib/modelo-gerenciada'
import { planoPorSlug } from '#/lib/planos'
import { podeReceberPresente } from '#/lib/perfil-ui'
import { LOJINHA_ATIVA } from '#/lib/recursos'
import { fmtBRL, supabase } from '#/lib/supabase'
import { usePerfilDoPainel, validarBuscaModelo } from '#/lib/usePerfilDoPainel'

export const Route = createFileRoute('/_authenticated/painel/lojinha')({
  validateSearch: validarBuscaModelo,
  component: PainelLojinha,
})

const STATUS_ITEM: Record<string, { texto: string; cor: string }> = {
  rascunho: { texto: 'Rascunho', cor: 'text-muted border-white/15' },
  em_analise: {
    texto: 'Em análise',
    cor: 'text-amber-300 border-amber-400/40',
  },
  ativo: { texto: 'À venda', cor: 'text-emerald-300 border-emerald-400/40' },
  recusado: { texto: 'Recusado', cor: 'text-red-300 border-red-400/40' },
  pausado: { texto: 'Pausado', cor: 'text-muted border-white/15' },
  vendido: { texto: 'Vendido', cor: 'text-gold-300 border-gold-400/40' },
  encerrado: { texto: 'Encerrado', cor: 'text-muted border-white/15' },
}

const botao =
  'inline-flex min-h-[36px] items-center rounded-lg border border-gold-500/40 px-3 text-xs text-gold-300 transition hover:bg-gold-500/10 disabled:opacity-50'

interface PerfilLoja {
  id: string
  user_id: string | null
  plano: string | null
  status: string
  ia: boolean
}

function PainelLojinha() {
  const { modeloId, filtro } = usePerfilDoPainel()
  const [perfil, setPerfil] = useState<PerfilLoja | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [aba, setAba] = useState<'itens' | 'pedidos'>('itens')
  const [itens, setItens] = useState<ItemComLances[]>([])
  const [pedidos, setPedidos] = useState<PedidoLoja[]>([])
  const [editando, setEditando] = useState<ItemComLances | 'novo' | null>(null)
  const [msg, setMsg] = useState('')

  const recarregar = useCallback(async (profileId: string) => {
    const [i, p] = await Promise.all([getItensDaModelo(profileId), getPedidosDaModelo(profileId)])
    setItens(i)
    setPedidos(p)
  }, [])

  useEffect(() => {
    if (!filtro) return
    const { coluna, valor } = filtro
    let ativo = true
    setCarregando(true)
    setPerfil(null)
    setItens([])
    setPedidos([])
    setEditando(null)
    setMsg('')
    void (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('id, user_id, plano, status, ia')
        .eq(coluna, valor)
        .maybeSingle()
      if (!ativo) return
      if (data) {
        setPerfil(data as PerfilLoja)
        // Modelo de IA não tem lojinha: nem carrega itens/pedidos.
        if (!data.ia) await recarregar(data.id)
      }
      if (ativo) setCarregando(false)
    })()
    return () => {
      ativo = false
    }
  }, [filtro?.coluna, filtro?.valor, recarregar])

  if (carregando) return <p className="text-sm text-muted">Carregando…</p>
  if (!perfil) {
    return (
      <div className="rounded-2xl border border-line bg-noir-900 p-10 text-center text-sm text-muted">
        Crie seu perfil primeiro em{' '}
        <Link
          to="/painel/perfil"
          search={modeloId ? { modelo: modeloId } : {}}
          className="text-gold-400 underline"
        >
          {modeloId ? 'Perfil' : 'Meu perfil'}
        </Link>
        .
      </div>
    )
  }

  if (perfil.ia) {
    return (
      <div>
        <h1 className="font-display text-3xl">Lojinha</h1>
        <p className="mt-5 rounded-2xl border border-gold-500/30 bg-gold-500/5 p-4 text-sm text-ink/85">
          Modelos de IA vendem só o VIP; a lojinha fica desligada.
        </p>
      </div>
    )
  }

  const podeVender =
    LOJINHA_ATIVA && podeReceberPresente(planoPorSlug(perfil.plano)?.slug) && perfil.status === 'active'
  const pendentes = pedidos.filter((p) => p.status === 'pago' || p.status === 'enviado').length

  async function acao(f: () => Promise<{ error: string | null }>) {
    setMsg('')
    const r = await f()
    if (r.error) setMsg(r.error)
    await recarregar(perfil!.id)
  }

  return (
    <div>
      <h1 className="font-display text-3xl">Lojinha</h1>
      <p className="mt-1 text-sm text-muted">
        Venda peças suas por preço fixo ou leilão. Cada item passa por análise antes de aparecer no seu perfil. O valor
        fica guardado até a cliente receber e depois cai na sua Carteira.
      </p>

      {!LOJINHA_ATIVA ? (
        <div className="mt-5 rounded-2xl border border-gold-500/30 bg-gold-500/5 p-4 text-sm text-ink/85">
          A lojinha está desativada por enquanto: os itens não aparecem no site e não dá para
          cadastrar novos. Os pedidos já feitos continuam aqui.
        </div>
      ) : !podeVender && (
        <div className="mt-5 rounded-2xl border border-gold-500/30 bg-gold-500/5 p-4 text-sm text-ink/85">
          A Lojinha é dos planos Ouro, Diamante e Ruby e só abre com o perfil publicado. O plano é
          definido pela administração do Studio Diamond.
        </div>
      )}

      <div className="mt-6 flex gap-2">
        {(
          [
            ['itens', `Itens (${itens.length})`],
            ['pedidos', `Pedidos${pendentes ? ` · ${pendentes} para entregar` : ''}`],
          ] as const
        ).map(([a, r]) => (
          <button
            key={a}
            type="button"
            onClick={() => {
              setAba(a)
              setMsg('')
            }}
            className={`min-h-[40px] rounded-full border px-4 text-sm transition ${
              aba === a ? 'border-gold-500 text-gold-300' : 'border-line text-muted hover:text-ink'
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      {msg && <p className="mt-4 text-sm text-red-400">{msg}</p>}

      {aba === 'itens' && (
        <div className="mt-5 space-y-4">
          {editando ? (
            <div className="rounded-2xl border border-line bg-noir-900 p-5">
              <h2 className="mb-4 font-display text-xl">{editando === 'novo' ? 'Novo item' : 'Editar item'}</h2>
              <FormItemLoja
                uid={pastaDaModelo(perfil)}
                inicial={editando === 'novo' ? undefined : editando}
                onCancelar={() => setEditando(null)}
                onSalvar={async (i, enviar) => {
                  const r = await salvarItem(perfil.id, i, enviar, editando === 'novo' ? undefined : editando.id)
                  if (r.error) return r.error
                  setEditando(null)
                  await recarregar(perfil.id)
                  return null
                }}
              />
            </div>
          ) : (
            podeVender && (
              <button
                type="button"
                onClick={() => setEditando('novo')}
                className="min-h-[44px] rounded-xl bg-gradient-to-r from-gold-500 to-gold-700 px-5 font-semibold text-white transition hover:brightness-110"
              >
                + Novo item
              </button>
            )
          )}

          {itens.length === 0 && !editando && (
            <p className="rounded-2xl border border-line bg-noir-900 p-8 text-center text-sm text-muted">
              Nenhum item ainda.
            </p>
          )}

          {!editando &&
            itens.map((i) => {
              const st = STATUS_ITEM[i.status]
              const congelado = i.status === 'vendido' || i.status === 'encerrado' || i.total_lances > 0
              return (
                <div key={i.id} className="flex gap-3 rounded-2xl border border-line bg-noir-900 p-3">
                  <div className="h-20 w-16 flex-none overflow-hidden rounded-lg bg-noir-950">
                    {i.fotos[0] && <img src={i.fotos[0]} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-semibold text-ink">{i.nome}</p>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider ${st.cor}`}
                      >
                        {st.texto}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {i.modo === 'leilao'
                        ? `Leilão · ${i.total_lances ? `maior lance ${fmtBRL(i.maior_lance ?? 0)} (${i.total_lances})` : `inicial ${fmtBRL(i.lance_inicial ?? 0)}`}`
                        : `${fmtBRL(i.preco ?? 0)} · ${i.quantidade} em estoque`}
                    </p>
                    {i.status === 'recusado' && i.motivo_recusa && (
                      <p className="mt-1 text-xs text-red-300">Motivo: {i.motivo_recusa}</p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-2">
                      {!congelado && (
                        <button type="button" className={botao} onClick={() => setEditando(i)}>
                          Editar
                        </button>
                      )}
                      {i.status === 'ativo' && !congelado && (
                        <button type="button" className={botao} onClick={() => acao(() => pausarItem(i.id))}>
                          Pausar
                        </button>
                      )}
                      {i.status === 'pausado' && (
                        <button type="button" className={botao} onClick={() => acao(() => reativarItem(i.id))}>
                          Reativar
                        </button>
                      )}
                      {(i.status === 'rascunho' || i.status === 'recusado') && (
                        <button
                          type="button"
                          className={`${botao} border-red-400/40 text-red-300 hover:bg-red-500/10`}
                          onClick={() => {
                            if (window.confirm(`Apagar "${i.nome}"?`)) void acao(() => apagarItem(i.id))
                          }}
                        >
                          Apagar
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
        </div>
      )}

      {aba === 'pedidos' && (
        <div className="mt-5 space-y-3">
          {pedidos.length === 0 && (
            <p className="rounded-2xl border border-line bg-noir-900 p-8 text-center text-sm text-muted">
              Nenhum pedido ainda.
            </p>
          )}
          {pedidos.map((p) => (
            <PedidoModelo key={p.id} p={p} onAcao={acao} />
          ))}
        </div>
      )}
    </div>
  )
}

function PedidoModelo({
  p,
  onAcao,
}: {
  p: PedidoLoja
  onAcao: (f: () => Promise<{ error: string | null }>) => Promise<void>
}) {
  const [rastreio, setRastreio] = useState('')
  const liquido = Number(p.valor) * (1 - Number(p.taxa_pct) / 100)
  const e = p.endereco
  return (
    <div className="rounded-2xl border border-line bg-noir-900 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold text-ink">{p.item?.nome ?? 'Item'}</p>
        <span className="text-xs uppercase tracking-wider text-gold-300">{textoStatusPedido(p.status)}</span>
      </div>
      <p className="mt-1 text-xs text-muted">
        {fmtBRL(p.valor)}
        {!['pago_cancelado', 'estornado'].includes(p.status) &&
          ` · você recebe ${fmtCentavos(liquido)}${Number(p.taxa_pct) > 0 ? ` (taxa ${Number(p.taxa_pct)}%)` : ''}`}{' '}
        · {p.entrega === 'correios' ? 'Correios' : p.entrega === 'encontro' ? 'Em mãos' : '—'} ·{' '}
        {new Date(p.criado_em).toLocaleDateString('pt-BR')}
      </p>

      {p.entrega === 'correios' && e && ['pago', 'enviado'].includes(p.status) && (
        <p className="mt-2 rounded-lg bg-black/30 p-3 text-xs leading-relaxed text-ink/85">
          {e.nome}
          <br />
          {e.rua}, {e.numero}
          {e.complemento ? ` — ${e.complemento}` : ''}
          {e.bairro ? ` · ${e.bairro}` : ''}
          <br />
          {e.cidade}/{e.uf} · CEP {e.cep}
        </p>
      )}
      {p.rastreio && <p className="mt-2 text-xs text-muted">Rastreio: {p.rastreio}</p>}

      {p.status === 'pago' && p.entrega === 'correios' && (
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            value={rastreio}
            onChange={(ev) => setRastreio(ev.target.value)}
            placeholder="Código de rastreio"
            maxLength={60}
            className="campo max-w-[14rem] !py-2 text-sm"
          />
          <button type="button" className={botao} onClick={() => onAcao(() => marcarPedido(p.id, 'enviado', rastreio))}>
            Marcar enviado
          </button>
        </div>
      )}
      {(p.status === 'enviado' || (p.status === 'pago' && p.entrega === 'encontro')) && (
        <div className="mt-3">
          <button type="button" className={botao} onClick={() => onAcao(() => marcarPedido(p.id, 'entregue'))}>
            Marcar entregue
          </button>
        </div>
      )}
      {p.status === 'aguardando_pagamento' && (
        <p className="mt-2 text-xs text-muted">
          Esperando o Pix da cliente (até{' '}
          {new Date(p.expira_em).toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
          })}
          ).
        </p>
      )}
    </div>
  )
}
