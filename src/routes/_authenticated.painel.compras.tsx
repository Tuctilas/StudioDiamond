import { Link, createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useState } from 'react'

import { CheckoutPix } from '#/components/loja/CheckoutPix'
import { ENDERECO_VAZIO, EscolhaEntrega, entregaInicial, problemaEntrega } from '#/components/loja/EscolhaEntrega'
import type { FormaEntrega } from '#/components/loja/EscolhaEntrega'
import { tempoRestante, textoStatusPedido } from '#/lib/loja'
import { confirmarRecebimento, gerarPixLoja, getMeusLances, getMeusPedidos, getStatusPedido } from '#/lib/loja-queries'
import type { Endereco, MeuLance, PedidoLoja } from '#/lib/loja-queries'
import { fmtBRL, waLink } from '#/lib/supabase'
import { useAuth } from '#/lib/useAuth'

export const Route = createFileRoute('/_authenticated/painel/compras')({
  component: MinhasCompras,
})

const botao =
  'inline-flex min-h-[40px] items-center rounded-xl border border-gold-500/40 px-4 text-sm text-gold-300 transition hover:bg-gold-500/10 disabled:opacity-50'

function MinhasCompras() {
  const { user } = useAuth()
  const [pedidos, setPedidos] = useState<PedidoLoja[]>([])
  const [lances, setLances] = useState<MeuLance[]>([])
  const [carregando, setCarregando] = useState(true)
  const [agora, setAgora] = useState(() => new Date())

  const recarregar = useCallback(async () => {
    if (!user) return
    const [p, l] = await Promise.all([getMeusPedidos(user.id), getMeusLances(user.id)])
    setPedidos(p.filter((x) => x.status !== 'cancelado'))
    setLances(l)
    setCarregando(false)
  }, [user])

  useEffect(() => {
    void recarregar()
  }, [recarregar])

  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  if (carregando) return <p className="text-sm text-muted">Carregando…</p>

  return (
    <div>
      <h1 className="font-display text-3xl">Minhas compras</h1>
      <p className="mt-1 text-sm text-muted">
        Itens da Lojinha. O valor fica guardado e só vai para a modelo depois que você receber.
      </p>

      <h2 className="mt-8 font-display text-xl">Meus pedidos</h2>
      <div className="mt-3 space-y-3">
        {pedidos.length === 0 && (
          <p className="rounded-2xl border border-line bg-noir-900 p-6 text-center text-sm text-muted">
            Nenhum pedido ainda.{' '}
            <Link to="/" className="text-gold-400 underline">
              Ver modelos
            </Link>
          </p>
        )}
        {pedidos.map((p) => (
          <PedidoCliente key={p.id} p={p} agora={agora} onMudou={recarregar} />
        ))}
      </div>

      <h2 className="mt-10 font-display text-xl">Meus lances</h2>
      <div className="mt-3 space-y-3">
        {lances.length === 0 && (
          <p className="rounded-2xl border border-line bg-noir-900 p-6 text-center text-sm text-muted">
            Você ainda não deu lances.
          </p>
        )}
        {lances.map(({ item, meu_maior }) => {
          const tempo = item.termina_em ? tempoRestante(item.termina_em, agora) : null
          const aberto = item.status === 'ativo' && !tempo?.encerrado
          const ganhando = item.maior_lance == null || meu_maior >= item.maior_lance
          return (
            <div key={item.id} className="flex gap-3 rounded-2xl border border-line bg-noir-900 p-3">
              <div className="h-16 w-14 flex-none overflow-hidden rounded-lg bg-noir-950">
                {item.fotos[0] && <img src={item.fotos[0]} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">{item.nome}</p>
                <p className="text-xs text-muted">
                  Seu maior lance {fmtBRL(meu_maior)} · maior lance {fmtBRL(item.maior_lance ?? meu_maior)}
                  {tempo && ` · ${tempo.encerrado ? 'Encerrado' : `termina em ${tempo.texto}`}`}
                </p>
                {aberto ? (
                  <p className={`mt-1 text-sm font-semibold ${ganhando ? 'text-emerald-300' : 'text-red-300'}`}>
                    {ganhando ? 'Você está ganhando' : 'Seu lance foi superado'}
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-muted">
                    Leilão encerrado
                    {ganhando ? ' — se você venceu, o pedido aparece acima para pagar.' : '.'}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function PedidoCliente({ p, agora, onMudou }: { p: PedidoLoja; agora: Date; onMudou: () => Promise<void> }) {
  const [pagando, setPagando] = useState(false)
  const [entrega, setEntrega] = useState<FormaEntrega | null>(
    p.entrega ?? entregaInicial(!!p.item?.entrega_encontro, !!p.item?.entrega_correios),
  )
  const [end, setEnd] = useState<Endereco>(p.endereco ?? ENDERECO_VAZIO)
  const [pronto, setPronto] = useState(false)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const prazo = tempoRestante(p.expira_em, agora)
  const posPagamento = ['pago', 'enviado', 'entregue', 'liberado'].includes(p.status)
  const whats =
    p.entrega === 'encontro' && posPagamento && p.modelo
      ? waLink(p.modelo.whatsapp ?? p.modelo.telefone ?? null, p.modelo.nome_exibicao)
      : null

  async function recebi() {
    if (!window.confirm('Confirmar que você recebeu o item? O valor será liberado para a modelo.')) return
    setBusy(true)
    const r = await confirmarRecebimento(p.id)
    setBusy(false)
    if (r.error) return setMsg(r.error)
    await onMudou()
  }

  return (
    <div className="rounded-2xl border border-line bg-noir-900 p-4">
      <div className="flex gap-3">
        <div className="h-16 w-14 flex-none overflow-hidden rounded-lg bg-noir-950">
          {p.item?.fotos[0] && <img src={p.item.fotos[0]} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="truncate font-semibold text-ink">{p.item?.nome ?? 'Item'}</p>
            <span className="text-xs uppercase tracking-wider text-gold-300">{textoStatusPedido(p.status)}</span>
          </div>
          <p className="text-xs text-muted">
            {fmtBRL(p.valor)}
            {p.modelo && (
              <>
                {' · '}
                <Link to="/acompanhantes/$slug" params={{ slug: p.modelo.slug }} className="underline">
                  {p.modelo.nome_exibicao}
                </Link>
              </>
            )}
            {p.entrega && ` · ${p.entrega === 'correios' ? 'Correios' : 'Em mãos'}`}
          </p>
          {p.rastreio && <p className="mt-1 text-xs text-muted">Rastreio: {p.rastreio}</p>}
        </div>
      </div>

      {p.status === 'aguardando_pagamento' && !prazo.encerrado && (
        <div className="mt-4">
          <p className="mb-3 text-xs text-gold-300/90">Prazo para pagar: {prazo.texto}</p>
          {!pagando ? (
            <button type="button" className={botao} onClick={() => setPagando(true)}>
              Pagar agora
            </button>
          ) : !pronto ? (
            <div className="mx-auto max-w-sm">
              <EscolhaEntrega
                aceitaEncontro={!!p.item?.entrega_encontro}
                aceitaCorreios={!!p.item?.entrega_correios}
                entrega={entrega}
                onEntrega={setEntrega}
                endereco={end}
                onEndereco={setEnd}
              />
              <button
                type="button"
                className="mt-2 w-full rounded-xl bg-gradient-to-r from-gold-500 to-gold-700 px-6 py-3 font-semibold text-white"
                onClick={() => {
                  const erro = problemaEntrega(entrega, end)
                  setMsg(erro ?? '')
                  if (!erro) setPronto(true)
                }}
              >
                Continuar
              </button>
            </div>
          ) : (
            <div className="mx-auto max-w-sm">
              <CheckoutPix
                titulo={p.item?.nome ?? 'Lojinha'}
                valor={Number(p.valor)}
                aviso="Conteúdo +18. O valor fica guardado e só vai para a modelo depois que você receber."
                onGerar={(d) =>
                  gerarPixLoja({
                    pedidoId: p.id,
                    entrega: entrega!,
                    endereco: entrega === 'correios' ? end : undefined,
                    ...d,
                  })
                }
                onPago={async () => {
                  const s = await getStatusPedido(p.id)
                  const ok = s != null && s !== 'aguardando_pagamento' && s !== 'cancelado'
                  if (ok) setTimeout(() => void onMudou(), 2500)
                  return ok
                }}
              />
            </div>
          )}
        </div>
      )}
      {p.status === 'aguardando_pagamento' && prazo.encerrado && (
        <p className="mt-3 text-xs text-muted">Prazo de pagamento encerrado.</p>
      )}

      {whats && (
        <a href={whats} target="_blank" rel="noopener noreferrer" className={`${botao} mt-3`}>
          Combinar a entrega pelo WhatsApp
        </a>
      )}

      {(p.status === 'enviado' || p.status === 'entregue') && (
        <div className="mt-3">
          <button type="button" disabled={busy} className={botao} onClick={recebi}>
            Recebi
          </button>
          <p className="mt-1 text-[11px] text-muted">
            Se você não confirmar, o valor é liberado sozinho 7 dias depois do envio (ou da entrega em mãos).
          </p>
        </div>
      )}
      {p.status === 'pago_cancelado' && (
        <p className="mt-3 text-xs text-muted">
          O pagamento chegou depois do prazo e o item não estava mais disponível. O valor será estornado.
        </p>
      )}
      {msg && <p className="mt-2 text-sm text-red-400">{msg}</p>}
    </div>
  )
}
