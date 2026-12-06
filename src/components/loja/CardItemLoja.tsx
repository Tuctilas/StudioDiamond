import { fmtBRL } from '#/lib/supabase'
import { tempoRestante } from '#/lib/loja'
import type { ItemComLances } from '#/lib/loja-queries'

/** Card de um item da Lojinha na vitrine do perfil. */
export function CardItemLoja({
  item,
  agora,
  onAbrir,
}: {
  item: ItemComLances
  agora: Date
  onAbrir: (id: string) => void
}) {
  const leilao = item.modo === 'leilao'
  const tempo = leilao && item.termina_em ? tempoRestante(item.termina_em, agora) : null
  const vendido = item.status === 'vendido' || (!leilao && item.quantidade < 1)
  const encerrado = !vendido && (item.status === 'encerrado' || !!tempo?.encerrado)
  const aberto = item.status === 'ativo' && !vendido && !encerrado
  const valor = leilao ? (item.maior_lance ?? item.lance_inicial ?? 0) : (item.preco ?? 0)

  return (
    <article className="group overflow-hidden rounded-2xl border border-gold-500/15 bg-noir-900/70">
      <button
        type="button"
        onClick={() => onAbrir(item.id)}
        aria-label={`Ver ${item.nome}`}
        className="relative block aspect-[4/5] w-full overflow-hidden bg-noir-950"
      >
        {item.fotos[0] && (
          <img
            src={item.fotos[0]}
            alt=""
            loading="lazy"
            className={`h-full w-full object-cover transition duration-500 group-hover:scale-[1.03] ${
              aberto ? '' : 'opacity-50 grayscale-[40%]'
            }`}
          />
        )}
        {leilao && (
          <span className="absolute left-2 top-2 rounded-full bg-noir-950/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gold-300 ring-1 ring-gold-400/40">
            Leilão
          </span>
        )}
        {vendido && (
          <span className="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-noir-950/90 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-gold-300 ring-1 ring-gold-400/50">
            Vendido
          </span>
        )}
      </button>

      <div className="p-3">
        <h3 className="line-clamp-1 text-sm font-semibold text-ink">{item.nome}</h3>
        <p className="mt-1 font-display text-lg text-gold-300">{fmtBRL(valor)}</p>

        {leilao && (
          <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-muted">
            <span>
              {item.total_lances === 0
                ? 'Lance inicial'
                : item.total_lances === 1
                  ? '1 lance'
                  : `${item.total_lances} lances`}
            </span>
            {tempo && !vendido && (
              <span className={tempo.encerrado ? 'text-muted' : 'text-gold-300/90'}>{tempo.texto}</span>
            )}
          </div>
        )}
        {!leilao && item.status === 'encerrado' && !vendido && (
          <p className="mt-0.5 text-xs text-muted">Encerrado</p>
        )}

        {aberto && (
          <button
            type="button"
            onClick={() => onAbrir(item.id)}
            className="mt-3 min-h-[40px] w-full rounded-xl bg-gradient-to-r from-gold-500 to-gold-700 px-3 text-sm font-semibold text-white transition hover:brightness-110"
          >
            {leilao ? 'Dar lance' : 'Comprar'}
          </button>
        )}
      </div>
    </article>
  )
}
