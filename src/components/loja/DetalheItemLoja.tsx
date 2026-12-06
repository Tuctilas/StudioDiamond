import { Link } from '@tanstack/react-router'
import { useCallback, useEffect, useState } from 'react'

import { CheckoutPix } from './CheckoutPix'
import { lanceMinimo, tempoRestante } from '#/lib/loja'
import {
  darLance,
  gerarPixLoja,
  getItem,
  getLancesDoItem,
  getMeuMaiorLance,
  getStatusPedido,
  reservarItem,
} from '#/lib/loja-queries'
import type { Endereco, ItemComLances, LanceResumo } from '#/lib/loja-queries'
import { fmtBRL } from '#/lib/supabase'
import { useAuth } from '#/lib/useAuth'

const rotulo = 'mb-1 block text-xs font-semibold uppercase tracking-wider text-muted'
const ENDERECO_VAZIO: Endereco = { nome: '', cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' }

function enderecoIncompleto(e: Endereco): string | null {
  if (e.nome.trim().length < 3) return 'Informe o nome de quem recebe.'
  if (e.cep.replace(/\D/g, '').length !== 8) return 'Informe um CEP válido.'
  if (!e.rua.trim() || !e.numero.trim()) return 'Informe rua e número.'
  if (!e.cidade.trim() || e.uf.trim().length !== 2) return 'Informe cidade e UF.'
  return null
}

/** Detalhe de um item da Lojinha (abre por cima do perfil). */
export function DetalheItemLoja({
  itemId,
  nomeModelo,
  ehDono,
  onFechar,
  onMudou,
}: {
  itemId: string
  nomeModelo: string
  ehDono: boolean
  onFechar: () => void
  onMudou: () => void
}) {
  const { user, loading } = useAuth()
  const [item, setItem] = useState<ItemComLances | null>(null)
  const [lances, setLances] = useState<LanceResumo[]>([])
  const [meuMaior, setMeuMaior] = useState<number | null>(null)
  const [foto, setFoto] = useState(0)
  const [agora, setAgora] = useState(() => new Date())
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  // compra (preço fixo)
  const [entrega, setEntrega] = useState<'encontro' | 'correios' | null>(null)
  const [end, setEnd] = useState<Endereco>(ENDERECO_VAZIO)
  const [pedidoId, setPedidoId] = useState<string | null>(null)
  // lance
  const [valorLance, setValorLance] = useState('')
  const [apelido, setApelido] = useState('')
  const [lanceOk, setLanceOk] = useState(false)

  const carregar = useCallback(async () => {
    const [i, ls] = await Promise.all([getItem(itemId), getLancesDoItem(itemId)])
    setItem(i)
    setLances(ls)
    if (user && i?.modo === 'leilao') setMeuMaior(await getMeuMaiorLance(itemId, user.id))
  }, [itemId, user])

  useEffect(() => {
    void carregar()
  }, [carregar])

  // Atualiza a cada 15 s enquanto a aba está visível.
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') void carregar()
    }, 15000)
    return () => clearInterval(t)
  }, [carregar])

  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onFechar()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onFechar])

  useEffect(() => {
    if (!item) return
    if (item.entrega_encontro !== item.entrega_correios) setEntrega(item.entrega_encontro ? 'encontro' : 'correios')
  }, [item])

  if (!item) {
    return (
      <Moldura onFechar={onFechar}>
        <p className="py-16 text-center text-sm text-muted">Carregando…</p>
      </Moldura>
    )
  }

  const leilao = item.modo === 'leilao'
  const tempo = leilao && item.termina_em ? tempoRestante(item.termina_em, agora) : null
  const vendido = item.status === 'vendido' || (!leilao && item.quantidade < 1)
  const aberto = item.status === 'ativo' && !vendido && !tempo?.encerrado
  const minimo = leilao ? lanceMinimo(item.lance_inicial ?? 0, item.maior_lance) : 0
  const superado = leilao && meuMaior != null && item.maior_lance != null && meuMaior < item.maior_lance

  async function comprar() {
    setMsg('')
    if (!entrega) return setMsg('Escolha a forma de entrega.')
    if (entrega === 'correios') {
      const erro = enderecoIncompleto(end)
      if (erro) return setMsg(erro)
    }
    setBusy(true)
    const r = await reservarItem(itemId)
    setBusy(false)
    if (r.error || !r.pedidoId) {
      setMsg(r.error ?? 'Não foi possível reservar o item.')
      void carregar()
      return
    }
    setPedidoId(r.pedidoId)
    onMudou()
  }

  async function lancar() {
    setMsg('')
    setLanceOk(false)
    const v = Number(valorLance.replace(',', '.'))
    if (!(v > 0)) return setMsg('Informe o valor do lance.')
    if (v < minimo) return setMsg(`Lance mínimo: ${fmtBRL(minimo)}`)
    setBusy(true)
    const r = await darLance(itemId, v, apelido.trim())
    setBusy(false)
    if (r.error) return setMsg(r.error)
    setLanceOk(true)
    setValorLance('')
    await carregar()
    onMudou()
  }

  return (
    <Moldura onFechar={onFechar}>
      {superado && aberto && (
        <p className="mb-4 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-2.5 text-center text-sm font-semibold text-red-300">
          Seu lance foi superado
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-noir-950">
            {item.fotos[foto] && <img src={item.fotos[foto]} alt={item.nome} className="h-full w-full object-cover" />}
          </div>
          {item.fotos.length > 1 && (
            <div className="mt-2 flex gap-2">
              {item.fotos.map((f, i) => (
                <button
                  key={f}
                  type="button"
                  aria-label={`Foto ${i + 1}`}
                  onClick={() => setFoto(i)}
                  className={`h-14 w-14 overflow-hidden rounded-lg ring-2 ${i === foto ? 'ring-gold-400' : 'ring-transparent opacity-60'}`}
                >
                  <img src={f} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-gold-500">
            {leilao ? 'Leilão' : 'Lojinha'} · {nomeModelo}
          </p>
          <h2 className="mt-1 font-display text-2xl text-ink">{item.nome}</h2>
          <p className="mt-2 font-display text-2xl text-gold-300">
            {fmtBRL(leilao ? (item.maior_lance ?? item.lance_inicial ?? 0) : (item.preco ?? 0))}
          </p>
          {leilao && (
            <p className="text-xs text-muted">
              {item.total_lances === 0 ? 'Lance inicial' : `Maior lance · ${item.total_lances} ${item.total_lances === 1 ? 'lance' : 'lances'}`}
              {tempo && <> · {tempo.encerrado ? 'Encerrado' : `termina em ${tempo.texto}`}</>}
            </p>
          )}
          {item.descricao && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink/75">{item.descricao}</p>}
          <p className="mt-3 text-xs text-muted">
            Entrega:{' '}
            {[item.entrega_encontro && 'em mãos no encontro', item.entrega_correios && 'pelos Correios']
              .filter(Boolean)
              .join(' ou ')}
          </p>
          {vendido && <p className="mt-4 font-semibold uppercase tracking-widest text-gold-300">Vendido</p>}
          {!vendido && !aberto && <p className="mt-4 text-sm text-muted">Encerrado</p>}
        </div>
      </div>

      {/* Ação */}
      {aberto && (
        <div className="mt-6 border-t border-gold-500/15 pt-5">
          {ehDono ? (
            <p className="text-center text-sm text-muted">Este item é seu — é assim que as clientes o veem.</p>
          ) : !user && !loading ? (
            <div className="text-center">
              <p className="mb-3 text-sm text-muted">Entre como cliente para {leilao ? 'dar lances' : 'comprar'}.</p>
              <Link
                to="/auth"
                search={{ tipo: 'cliente' }}
                className="inline-flex min-h-[44px] items-center rounded-xl bg-gradient-to-r from-gold-500 to-gold-700 px-6 font-semibold text-white"
              >
                Entrar ou criar conta
              </Link>
            </div>
          ) : leilao ? (
            <div className="mx-auto max-w-sm">
              <label className={rotulo}>Seu lance (mínimo {fmtBRL(minimo)})</label>
              <input
                value={valorLance}
                onChange={(e) => setValorLance(e.target.value)}
                inputMode="decimal"
                placeholder={String(minimo)}
                className="mb-3 campo"
              />
              <label className={rotulo}>Apelido (aparece mascarado)</label>
              <input value={apelido} onChange={(e) => setApelido(e.target.value)} maxLength={30} className="campo" />
              <button
                type="button"
                onClick={lancar}
                disabled={busy}
                className="mt-4 w-full rounded-xl bg-gradient-to-r from-gold-500 to-gold-700 px-6 py-3.5 font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
              >
                {busy ? 'Enviando…' : 'Dar lance'}
              </button>
              {lanceOk && <p className="mt-3 text-center text-sm text-gold-300">Lance registrado ✓</p>}
              <p className="mt-2 text-center text-[11px] text-muted">
                Se você vencer, o Pix aparece em Painel → Minhas compras. Lance nos últimos 5 minutos estende o fim.
              </p>
            </div>
          ) : pedidoId ? (
            <div className="mx-auto max-w-sm">
              <p className="mb-3 text-center text-xs text-gold-300/90">Item reservado por 30 minutos.</p>
              <CheckoutPix
                titulo={item.nome}
                valor={item.preco ?? 0}
                aviso="Conteúdo +18. O valor fica guardado e só vai para a modelo depois que você receber."
                onGerar={(d) =>
                  gerarPixLoja({
                    pedidoId,
                    entrega: entrega!,
                    endereco: entrega === 'correios' ? end : undefined,
                    ...d,
                  })
                }
                onPago={async () => {
                  const s = await getStatusPedido(pedidoId)
                  return s != null && s !== 'aguardando_pagamento' && s !== 'cancelado'
                }}
              />
            </div>
          ) : (
            <div className="mx-auto max-w-sm">
              {item.entrega_encontro && item.entrega_correios && (
                <fieldset className="mb-4">
                  <legend className={rotulo}>Como você quer receber?</legend>
                  <div className="flex gap-2">
                    {(['encontro', 'correios'] as const).map((e) => (
                      <button
                        key={e}
                        type="button"
                        onClick={() => setEntrega(e)}
                        aria-pressed={entrega === e}
                        className={`min-h-[44px] flex-1 rounded-xl border px-3 text-sm transition ${
                          entrega === e ? 'border-gold-400 bg-gold-500/10 text-gold-300' : 'border-white/10 text-muted'
                        }`}
                      >
                        {e === 'encontro' ? 'Em mãos' : 'Correios'}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
              {entrega === 'correios' && (
                <div className="mb-2 grid grid-cols-6 gap-2">
                  {(
                    [
                      ['nome', 'Nome de quem recebe', 'col-span-6'],
                      ['cep', 'CEP', 'col-span-3'],
                      ['numero', 'Número', 'col-span-3'],
                      ['rua', 'Rua', 'col-span-6'],
                      ['complemento', 'Complemento', 'col-span-6'],
                      ['bairro', 'Bairro', 'col-span-6'],
                      ['cidade', 'Cidade', 'col-span-4'],
                      ['uf', 'UF', 'col-span-2'],
                    ] as Array<[keyof Endereco, string, string]>
                  ).map(([k, r, c]) => (
                    <div key={k} className={c}>
                      <label className={rotulo}>{r}</label>
                      <input
                        value={end[k] ?? ''}
                        onChange={(e) =>
                          setEnd({ ...end, [k]: k === 'uf' ? e.target.value.toUpperCase().slice(0, 2) : e.target.value })
                        }
                        inputMode={k === 'cep' || k === 'numero' ? 'numeric' : undefined}
                        className="campo"
                      />
                    </div>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={comprar}
                disabled={busy}
                className="mt-3 w-full rounded-xl bg-gradient-to-r from-gold-500 to-gold-700 px-6 py-3.5 font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
              >
                {busy ? 'Reservando…' : `Comprar por ${fmtBRL(item.preco ?? 0)}`}
              </button>
              <p className="mt-2 text-center text-[11px] text-muted">
                Pagamento por Pix. O valor só vai para a modelo depois que você receber.
              </p>
            </div>
          )}
          {msg && <p className="mt-3 text-center text-sm text-red-400">{msg}</p>}
        </div>
      )}

      {leilao && lances.length > 0 && (
        <div className="mt-6">
          <p className={rotulo}>Lances</p>
          <ul className="divide-y divide-white/5 text-sm">
            {lances.map((l, i) => (
              <li key={`${l.criado_em}-${i}`} className="flex justify-between py-2">
                <span className="text-muted">{l.apelido_mascarado}</span>
                <span className={i === 0 ? 'font-semibold text-gold-300' : 'text-ink/80'}>{fmtBRL(l.valor)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Moldura>
  )
}

function Moldura({ onFechar, children }: { onFechar: () => void; children: React.ReactNode }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onFechar}
    >
      <div
        className="relative max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border border-gold-500/20 bg-noir-950 p-5 sm:rounded-3xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar"
          className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-xl text-muted transition hover:text-ink"
        >
          ×
        </button>
        {children}
      </div>
    </div>
  )
}
