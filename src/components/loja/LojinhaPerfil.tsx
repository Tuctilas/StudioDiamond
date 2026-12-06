import { useEffect, useState } from 'react'

import { CardItemLoja } from './CardItemLoja'
import { DetalheItemLoja } from './DetalheItemLoja'
import { getItensDoPerfil } from '#/lib/loja-queries'
import type { ItemComLances } from '#/lib/loja-queries'
import { useAuth } from '#/lib/useAuth'

/** Aba "Lojinha" do perfil: vitrine de itens à venda e leilões. */
export function LojinhaPerfil({
  profileId,
  nome,
  donoUserId,
  itensIniciais,
}: {
  profileId: string
  nome: string
  donoUserId: string | null
  itensIniciais: ItemComLances[]
}) {
  const { user } = useAuth()
  const [itens, setItens] = useState(itensIniciais)
  const [aberto, setAberto] = useState<string | null>(null)
  const [agora, setAgora] = useState(() => new Date())
  const temLeilao = itens.some((i) => i.modo === 'leilao' && i.status === 'ativo')

  useEffect(() => {
    if (!temLeilao) return
    const t = setInterval(() => setAgora(new Date()), 1000)
    return () => clearInterval(t)
  }, [temLeilao])

  async function recarregar() {
    setItens(await getItensDoPerfil(profileId))
  }

  return (
    <div>
      <p className="mb-4 text-sm text-muted">
        Peças de {nome}. Pagamento por Pix, com o valor guardado até você receber.
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {itens.map((i) => (
          <CardItemLoja key={i.id} item={i} agora={agora} onAbrir={setAberto} />
        ))}
      </div>
      {aberto && (
        <DetalheItemLoja
          itemId={aberto}
          nomeModelo={nome}
          ehDono={!!user && user.id === donoUserId}
          onFechar={() => setAberto(null)}
          onMudou={recarregar}
        />
      )}
    </div>
  )
}
