import { Navigate, createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useState } from 'react'

import { textoStatusPedido } from '#/lib/loja'
import type { StatusPedido } from '#/lib/loja'
import { estornarPedido, getFilaItens, getPedidosAdmin, moderarItem } from '#/lib/loja-queries'
import type { ItemNaFila, PedidoLoja } from '#/lib/loja-queries'
import { fmtBRL } from '#/lib/supabase'
import { useAuth } from '#/lib/useAuth'

export const Route = createFileRoute('/_authenticated/painel/loja-admin')({
  component: LojaAdmin,
})

const botao = 'inline-flex min-h-[38px] items-center rounded-lg border px-3 text-sm transition disabled:opacity-50'

const FILTROS: Array<[StatusPedido | '', string]> = [
  ['', 'Todos'],
  ['pago_cancelado', 'Estornar na Asaas'],
  ['aguardando_pagamento', 'Aguardando'],
  ['pago', 'Pagos'],
  ['enviado', 'Enviados'],
  ['entregue', 'Entregues'],
  ['liberado', 'Concluídos'],
  ['estornado', 'Estornados'],
]

function LojaAdmin() {
  const { loading, isAdmin } = useAuth()
  const [aba, setAba] = useState<'itens' | 'pedidos'>('itens')
  const [fila, setFila] = useState<ItemNaFila[]>([])
  const [pedidos, setPedidos] = useState<PedidoLoja[]>([])
  const [filtro, setFiltro] = useState<StatusPedido | ''>('')
  const [motivo, setMotivo] = useState<Record<string, string>>({})
  const [msg, setMsg] = useState('')

  const recarregar = useCallback(async () => {
    if (aba === 'itens') setFila(await getFilaItens())
    else setPedidos(await getPedidosAdmin(filtro || undefined))
  }, [aba, filtro])

  useEffect(() => {
    if (isAdmin) void recarregar()
  }, [isAdmin, recarregar])

  if (loading) return <p className="text-sm text-muted">Carregando…</p>
  if (!isAdmin) return <Navigate to="/painel" />

  async function moderar(id: string, status: 'ativo' | 'recusado') {
    setMsg('')
    if (status === 'recusado' && !motivo[id]?.trim()) return setMsg('Escreva o motivo da recusa.')
    const r = await moderarItem(id, status, motivo[id])
    if (r.error) return setMsg(r.error)
    await recarregar()
  }

  async function estornar(p: PedidoLoja) {
    if (
      !window.confirm(
        `Marcar o pedido de ${fmtBRL(p.valor)} como estornado? Faça o estorno na Asaas antes. O crédito da modelo é cancelado.`,
      )
    )
      return
    setMsg('')
    const r = await estornarPedido(p.id)
    if (r.error) return setMsg(r.error)
    await recarregar()
  }

  return (
    <div>
      <h1 className="font-display text-3xl">Lojinha — admin</h1>

      <div className="mt-5 flex gap-2">
        {(
          [
            ['itens', 'Itens para aprovar'],
            ['pedidos', 'Pedidos'],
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
            {a === 'itens' && fila.length > 0 ? ` (${fila.length})` : ''}
          </button>
        ))}
      </div>

      {msg && <p className="mt-4 text-sm text-red-400">{msg}</p>}

      {aba === 'itens' && (
        <div className="mt-5 space-y-4">
          {fila.length === 0 && (
            <p className="rounded-2xl border border-line bg-noir-900 p-8 text-center text-sm text-muted">
              Nenhum item esperando análise.
            </p>
          )}
          {fila.map((i) => (
            <div key={i.id} className="rounded-2xl border border-line bg-noir-900 p-4">
              <div className="flex flex-wrap gap-2">
                {i.fotos.map((f) => (
                  <a key={f} href={f} target="_blank" rel="noopener noreferrer">
                    <img src={f} alt="" className="h-28 w-24 rounded-lg object-cover" />
                  </a>
                ))}
              </div>
              <p className="mt-3 font-semibold text-ink">{i.nome}</p>
              <p className="text-xs text-muted">
                {i.modelo?.nome_exibicao ?? '—'} ·{' '}
                {i.modo === 'leilao'
                  ? `Leilão · inicial ${fmtBRL(i.lance_inicial ?? 0)} · ${i.duracao_dias} dia(s)`
                  : `${fmtBRL(i.preco ?? 0)} · ${i.quantidade} un.`}{' '}
                · {[i.entrega_encontro && 'em mãos', i.entrega_correios && 'Correios'].filter(Boolean).join(' / ')}
              </p>
              {i.descricao && <p className="mt-2 whitespace-pre-line text-sm text-ink/80">{i.descricao}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => moderar(i.id, 'ativo')}
                  className={`${botao} border-emerald-400/50 text-emerald-300 hover:bg-emerald-500/10`}
                >
                  Aprovar
                </button>
                <input
                  value={motivo[i.id] ?? ''}
                  onChange={(e) => setMotivo({ ...motivo, [i.id]: e.target.value })}
                  placeholder="Motivo da recusa"
                  className="campo max-w-xs !py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => moderar(i.id, 'recusado')}
                  className={`${botao} border-red-400/50 text-red-300 hover:bg-red-500/10`}
                >
                  Recusar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {aba === 'pedidos' && (
        <div className="mt-5">
          <div className="sem-barra flex gap-2 overflow-x-auto">
            {FILTROS.map(([s, r]) => (
              <button
                key={s || 'todos'}
                type="button"
                onClick={() => setFiltro(s)}
                className={`min-h-[36px] flex-none rounded-full border px-3 text-xs transition ${
                  filtro === s ? 'border-gold-500 text-gold-300' : 'border-line text-muted hover:text-ink'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <div className="mt-4 space-y-3">
            {pedidos.length === 0 && (
              <p className="rounded-2xl border border-line bg-noir-900 p-8 text-center text-sm text-muted">
                Nenhum pedido.
              </p>
            )}
            {pedidos.map((p) => (
              <div
                key={p.id}
                className={`rounded-2xl border bg-noir-900 p-4 ${
                  p.status === 'pago_cancelado' ? 'border-red-400/50' : 'border-line'
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold text-ink">{p.item?.nome ?? 'Item'}</p>
                  <span
                    className={`text-xs uppercase tracking-wider ${
                      p.status === 'pago_cancelado' ? 'font-bold text-red-300' : 'text-gold-300'
                    }`}
                  >
                    {p.status === 'pago_cancelado' ? 'Estornar na Asaas' : textoStatusPedido(p.status)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {fmtBRL(p.valor)} · taxa {Number(p.taxa_pct)}% · {p.modelo?.nome_exibicao ?? '—'} ·{' '}
                  {p.entrega === 'correios' ? 'Correios' : p.entrega === 'encontro' ? 'Em mãos' : 'entrega a definir'} ·{' '}
                  {new Date(p.criado_em).toLocaleString('pt-BR')}
                </p>
                {p.rastreio && <p className="mt-1 text-xs text-muted">Rastreio: {p.rastreio}</p>}
                {['pago', 'enviado', 'entregue', 'pago_cancelado'].includes(p.status) && (
                  <button
                    type="button"
                    onClick={() => estornar(p)}
                    className={`${botao} mt-3 border-red-400/50 text-red-300 hover:bg-red-500/10`}
                  >
                    Marcar estornado
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
