import { useEffect, useState } from 'react'

import { fmtBRL } from '#/lib/supabase'
import type { Pix } from '#/lib/loja-queries'

const rotulo = 'mb-1 block text-xs font-semibold uppercase tracking-wider text-muted'

function maiorDeIdade(nasc: string): boolean {
  const d = new Date(`${nasc}T00:00:00`)
  if (Number.isNaN(d.getTime())) return false
  const hoje = new Date()
  let idade = hoje.getFullYear() - d.getFullYear()
  const mm = hoje.getMonth() - d.getMonth()
  if (mm < 0 || (mm === 0 && hoje.getDate() < d.getDate())) idade--
  return idade >= 18
}

/** Dados do pagador → Pix (QR + copia e cola). Mesmo fluxo do VIP.
 *  `onPago` é checado a cada 4 s enquanto o Pix está na tela. */
export function CheckoutPix({
  titulo,
  valor,
  onGerar,
  onPago,
  aviso,
}: {
  titulo: string
  valor: number
  onGerar: (d: { nome: string; cpfCnpj: string; dataNascimento: string }) => Promise<{
    data: Pix | null
    error: string | null
  }>
  onPago?: () => Promise<boolean>
  aviso?: string
}) {
  const [nome, setNome] = useState('')
  const [cpf, setCpf] = useState('')
  const [nasc, setNasc] = useState('')
  const [pix, setPix] = useState<Pix | null>(null)
  const [pago, setPago] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    if (!pix || pago || !onPago) return
    const t = setInterval(async () => {
      if (await onPago()) {
        clearInterval(t)
        setPago(true)
      }
    }, 4000)
    return () => clearInterval(t)
  }, [pix, pago, onPago])

  async function gerar() {
    setMsg('')
    const doc = cpf.replace(/\D/g, '')
    if (nome.trim().length < 3) return setMsg('Informe seu nome completo.')
    if (doc.length !== 11 && doc.length !== 14) return setMsg('Informe um CPF (11 dígitos) ou CNPJ (14) válido.')
    if (!nasc) return setMsg('Informe sua data de nascimento.')
    if (!maiorDeIdade(nasc)) return setMsg('Conteúdo restrito a maiores de 18 anos.')
    setBusy(true)
    const r = await onGerar({ nome: nome.trim(), cpfCnpj: doc, dataNascimento: nasc })
    setBusy(false)
    if (r.error || !r.data) return setMsg(r.error ?? 'Não foi possível gerar o Pix.')
    setPix(r.data)
  }

  async function copiar() {
    if (!pix) return
    await navigator.clipboard.writeText(pix.payload)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2000)
  }

  if (pago) {
    return (
      <div className="rounded-2xl border border-gold-500/30 bg-gold-500/5 p-5 text-center">
        <p className="font-display text-xl text-gold-300">Pagamento confirmado ✓</p>
        <p className="mt-2 text-sm text-muted">
          Acompanhe a entrega em <span className="text-ink">Painel → Minhas compras</span>. O valor só é
          repassado à modelo depois que você receber.
        </p>
      </div>
    )
  }

  if (pix) {
    return (
      <div className="text-center">
        <p className="font-display text-lg text-ink">Escaneie para pagar</p>
        <p className="mt-1 text-xs text-muted">{fmtBRL(valor)} · o pagamento confirma sozinho.</p>
        {pix.image && (
          <img
            src={`data:image/png;base64,${pix.image}`}
            alt="QR Code Pix"
            className="mx-auto mt-4 h-56 w-56 rounded-xl bg-white p-2"
          />
        )}
        <button
          type="button"
          onClick={copiar}
          className="mt-4 w-full rounded-xl border border-gold-500/50 px-4 py-3 text-sm text-gold-300 transition hover:bg-gold-500/10"
        >
          {copiado ? '✓ Código copiado' : 'Copiar código Pix (copia e cola)'}
        </button>
        {pix.invoiceUrl && (
          <a
            href={pix.invoiceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 block text-xs text-muted underline"
          >
            Abrir página de pagamento
          </a>
        )}
        <p className="mt-4 animate-pulse text-xs text-muted">Aguardando pagamento…</p>
      </div>
    )
  }

  return (
    <div className="text-left">
      <p className="text-center font-display text-lg text-ink">
        {titulo} — {fmtBRL(valor)}
      </p>
      <p className="mt-1 mb-4 text-center text-xs text-muted">
        {aviso ??
          'Conteúdo +18. Precisamos do seu nome, CPF e data de nascimento para emitir a cobrança Pix.'}
      </p>
      <label className={rotulo}>Nome completo</label>
      <input value={nome} onChange={(e) => setNome(e.target.value)} className="mb-3 campo" />
      <label className={rotulo}>CPF</label>
      <input
        value={cpf}
        onChange={(e) => setCpf(e.target.value)}
        inputMode="numeric"
        placeholder="000.000.000-00"
        className="mb-3 campo"
      />
      <label className={rotulo}>Data de nascimento</label>
      <input type="date" value={nasc} onChange={(e) => setNasc(e.target.value)} className="campo" />
      <button
        type="button"
        onClick={gerar}
        disabled={busy}
        className="mt-5 w-full rounded-xl bg-gradient-to-r from-gold-500 to-gold-700 px-7 py-3.5 font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
      >
        {busy ? 'Gerando Pix…' : 'Gerar Pix'}
      </button>
      {msg && <p className="mt-3 text-center text-sm text-red-400">{msg}</p>}
    </div>
  )
}
