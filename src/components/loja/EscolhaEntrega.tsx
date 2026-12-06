import type { Endereco } from '#/lib/loja-queries'

const rotulo = 'mb-1 block text-xs font-semibold uppercase tracking-wider text-muted'

export type FormaEntrega = 'encontro' | 'correios'

export const ENDERECO_VAZIO: Endereco = {
  nome: '',
  cep: '',
  rua: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: '',
  uf: '',
}

/** Primeiro problema da entrega escolhida, ou null. */
export function problemaEntrega(entrega: FormaEntrega | null, e: Endereco): string | null {
  if (!entrega) return 'Escolha a forma de entrega.'
  if (entrega === 'encontro') return null
  if (e.nome.trim().length < 3) return 'Informe o nome de quem recebe.'
  if (e.cep.replace(/\D/g, '').length !== 8) return 'Informe um CEP válido.'
  if (!e.rua.trim() || !e.numero.trim()) return 'Informe rua e número.'
  if (!e.cidade.trim() || e.uf.trim().length !== 2) return 'Informe cidade e UF.'
  return null
}

/** Escolha entre "Em mãos" e "Correios" (só aparece se o item aceita os dois) e endereço. */
export function EscolhaEntrega({
  aceitaEncontro,
  aceitaCorreios,
  entrega,
  onEntrega,
  endereco,
  onEndereco,
}: {
  aceitaEncontro: boolean
  aceitaCorreios: boolean
  entrega: FormaEntrega | null
  onEntrega: (e: FormaEntrega) => void
  endereco: Endereco
  onEndereco: (e: Endereco) => void
}) {
  return (
    <div>
      {aceitaEncontro && aceitaCorreios && (
        <fieldset className="mb-4">
          <legend className={rotulo}>Como você quer receber?</legend>
          <div className="flex gap-2">
            {(['encontro', 'correios'] as const).map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => onEntrega(e)}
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
      {entrega === 'encontro' && !aceitaCorreios && (
        <p className="mb-3 text-xs text-muted">Entrega em mãos, no encontro com a modelo.</p>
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
                value={endereco[k] ?? ''}
                onChange={(ev) =>
                  onEndereco({
                    ...endereco,
                    [k]: k === 'uf' ? ev.target.value.toUpperCase().slice(0, 2) : ev.target.value,
                  })
                }
                inputMode={k === 'cep' || k === 'numero' ? 'numeric' : undefined}
                className="campo"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Entrega inicial: se o item só aceita uma forma, já vem escolhida. */
export function entregaInicial(aceitaEncontro: boolean, aceitaCorreios: boolean): FormaEntrega | null {
  if (aceitaEncontro === aceitaCorreios) return null
  return aceitaEncontro ? 'encontro' : 'correios'
}
