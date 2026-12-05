/** Filtros no celular: folha que sobe de baixo, com fundo escuro que fecha. */
export function FolhaFiltros({
  aberta,
  onFechar,
  total,
  children,
}: {
  aberta: boolean
  onFechar: () => void
  total: number
  children: React.ReactNode
}) {
  if (!aberta) return null
  return (
    <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Filtros">
      <div data-testid="folha-fundo" onClick={onFechar} className="absolute inset-0 bg-black/70" />
      <div className="vidro absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-ink/25" />
        <h2 className="mb-4 font-display text-2xl">Filtros</h2>
        {children}
        <button
          type="button"
          onClick={onFechar}
          className="mt-5 min-h-[50px] w-full rounded-2xl bg-gradient-to-r from-gold-300 to-gold-600 font-semibold text-noir-950"
        >
          {`Ver ${total} ${total === 1 ? 'perfil' : 'perfis'}`}
        </button>
      </div>
    </div>
  )
}
