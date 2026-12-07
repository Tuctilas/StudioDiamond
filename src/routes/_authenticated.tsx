import { useEffect, useState } from 'react'
import { Link, Navigate, Outlet, createFileRoute, useNavigate } from '@tanstack/react-router'

import { supabase } from '#/lib/supabase'
import { useAuth } from '#/lib/useAuth'
import { usePerfilDoPainel } from '#/lib/usePerfilDoPainel'

const abaModelo =
  'inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-line px-4 text-muted transition hover:text-ink'

export const Route = createFileRoute('/_authenticated')({
  head: () => ({ meta: [{ name: 'robots', content: 'noindex' }] }),
  component: AuthGate,
})

function AuthGate() {
  const { loading, session, isAdmin, isCliente } = useAuth()
  const navigate = useNavigate()
  // Admin editando uma modelo dele (?modelo=<id>): faixa no topo e abas da modelo.
  const { modeloId } = usePerfilDoPainel()
  const [nomeModelo, setNomeModelo] = useState('')

  useEffect(() => {
    setNomeModelo('')
    if (!modeloId) return
    let ativo = true
    supabase
      .from('profiles')
      .select('nome_exibicao')
      .eq('id', modeloId)
      .maybeSingle()
      .then(({ data }) => {
        if (ativo) setNomeModelo(data?.nome_exibicao ?? '')
      })
    return () => {
      ativo = false
    }
  }, [modeloId])

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-muted">
        Carregando…
      </div>
    )
  }
  if (!session) return <Navigate to="/auth" />

  async function sair() {
    await supabase.auth.signOut()
    navigate({ to: '/' })
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      {modeloId && (
        <div className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-gold-500/40 bg-gold-500/5 px-4 py-2.5 text-sm">
          <span className="text-muted">Editando:</span>
          <span className="font-semibold text-gold-300">{nomeModelo || '…'}</span>
          <span className="text-muted">·</span>
          <Link to="/painel/admin" className="text-gold-400 underline hover:text-gold-300">
            Voltar à Moderação
          </Link>
        </div>
      )}
      <div className="mb-8 flex flex-col items-stretch gap-3 border-b border-line pb-4 md:flex-row md:items-center md:justify-between">
        <nav className="sem-barra -mx-5 flex gap-2 overflow-x-auto px-5 text-sm md:mx-0 md:flex-wrap md:px-0">
          <Link
            to="/painel"
            activeOptions={{ exact: true }}
            activeProps={{ className: 'border-gold-500 text-gold-300' }}
            className="inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-line px-4 text-muted transition hover:text-ink"
          >
            Painel
          </Link>
          {isAdmin && modeloId ? (
            <>
              <Link
                to="/painel/perfil"
                search={{ modelo: modeloId }}
                activeProps={{ className: 'border-gold-500 text-gold-300' }}
                className={abaModelo}
              >
                Perfil
              </Link>
              <Link
                to="/painel/fotos"
                search={{ modelo: modeloId }}
                activeProps={{ className: 'border-gold-500 text-gold-300' }}
                className={abaModelo}
              >
                Fotos
              </Link>
              <Link
                to="/painel/vip"
                search={{ modelo: modeloId }}
                activeProps={{ className: 'border-gold-500 text-gold-300' }}
                className={abaModelo}
              >
                VIP
              </Link>
              <Link
                to="/painel/lojinha"
                search={{ modelo: modeloId }}
                activeProps={{ className: 'border-gold-500 text-gold-300' }}
                className={abaModelo}
              >
                Lojinha
              </Link>
            </>
          ) : isAdmin ? (
            <>
              <Link
                to="/painel/admin"
                activeProps={{ className: 'border-gold-500 text-gold-300' }}
                className="inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-gold-500/40 px-4 text-gold-400 transition hover:bg-gold-500/10"
              >
                Moderação
              </Link>
              <Link
                to="/painel/loja-admin"
                activeProps={{ className: 'border-gold-500 text-gold-300' }}
                className="inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-gold-500/40 px-4 text-gold-400 transition hover:bg-gold-500/10"
              >
                Lojinha
              </Link>
              <Link
                to="/painel/elogios"
                activeProps={{ className: 'border-gold-500 text-gold-300' }}
                className="inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-gold-500/40 px-4 text-gold-400 transition hover:bg-gold-500/10"
              >
                Elogios
              </Link>
              <Link
                to="/painel/saques"
                activeProps={{ className: 'border-gold-500 text-gold-300' }}
                className="inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-gold-500/40 px-4 text-gold-400 transition hover:bg-gold-500/10"
              >
                Saques
              </Link>
            </>
          ) : (
            <>
              {!isCliente && (
                <>
                  <Link
                    to="/painel/perfil"
                    activeProps={{ className: 'border-gold-500 text-gold-300' }}
                    className="inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-line px-4 text-muted transition hover:text-ink"
                  >
                    Meu perfil
                  </Link>
                  <Link
                    to="/painel/fotos"
                    activeProps={{ className: 'border-gold-500 text-gold-300' }}
                    className="inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-line px-4 text-muted transition hover:text-ink"
                  >
                    Fotos
                  </Link>
                  <Link
                    to="/painel/vip"
                    activeProps={{ className: 'border-gold-500 text-gold-300' }}
                    className="inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-line px-4 text-muted transition hover:text-ink"
                  >
                    Conteúdo VIP
                  </Link>
                  <Link
                    to="/painel/lojinha"
                    activeProps={{ className: 'border-gold-500 text-gold-300' }}
                    className="inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-line px-4 text-muted transition hover:text-ink"
                  >
                    Lojinha
                  </Link>
                  <Link
                    to="/painel/carteira"
                    activeProps={{ className: 'border-gold-500 text-gold-300' }}
                    className="inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-line px-4 text-muted transition hover:text-ink"
                  >
                    Carteira
                  </Link>
                  <Link
                    to="/painel/assinantes"
                    activeProps={{ className: 'border-gold-500 text-gold-300' }}
                    className="inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-line px-4 text-muted transition hover:text-ink"
                  >
                    Assinantes
                  </Link>
                  <Link
                    to="/painel/presentes"
                    activeProps={{ className: 'border-gold-500 text-gold-300' }}
                    className="inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-line px-4 text-muted transition hover:text-ink"
                  >
                    Presentes
                  </Link>
                </>
              )}
              {isCliente && (
                <>
                  <Link
                    to="/painel/assinaturas"
                    activeProps={{ className: 'border-gold-500 text-gold-300' }}
                    className="inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-line px-4 text-muted transition hover:text-ink"
                  >
                    Minhas assinaturas
                  </Link>
                  <Link
                    to="/painel/compras"
                    activeProps={{ className: 'border-gold-500 text-gold-300' }}
                    className="inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-line px-4 text-muted transition hover:text-ink"
                  >
                    Minhas compras
                  </Link>
                  <Link
                    to="/painel/presentes"
                    activeProps={{ className: 'border-gold-500 text-gold-300' }}
                    className="inline-flex min-h-[40px] flex-none items-center whitespace-nowrap rounded-full border border-line px-4 text-muted transition hover:text-ink"
                  >
                    Meus recados
                  </Link>
                </>
              )}
            </>
          )}
        </nav>
        <button onClick={sair} className="min-h-[40px] self-end text-xs text-muted underline hover:text-ink md:self-auto">
          sair
        </button>
      </div>
      <Outlet />
    </div>
  )
}
