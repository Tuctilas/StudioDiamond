import { Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Home, Megaphone, Menu, User, X } from 'lucide-react'

import { destinoConta } from '#/lib/perfil-ui'
import { supabase } from '#/lib/supabase'
import { useAuth } from '#/lib/useAuth'

export function Header() {
  const [open, setOpen] = useState(false)
  const { session, user } = useAuth()
  const navigate = useNavigate()
  const [nome, setNome] = useState('')

  // Nome a exibir: nome de exibição da modelo, senão o início do e-mail.
  useEffect(() => {
    if (!user) {
      setNome('')
      return
    }
    let cancel = false
    setNome(user.email?.split('@')[0] ?? 'Minha conta')
    supabase
      .from('profiles')
      .select('nome_exibicao')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancel && data?.nome_exibicao) setNome(data.nome_exibicao)
      })
    return () => {
      cancel = true
    }
  }, [user])

  async function sair() {
    setOpen(false)
    await supabase.auth.signOut()
    navigate({ to: '/' })
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-noir-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl 2xl:max-w-[1600px] 3xl:max-w-[1840px] items-center justify-between px-4 md:h-20 md:px-6 2xl:px-10">
        <Link to="/" className="flex items-center" onClick={() => setOpen(false)}>
          <img src="/logo-v11.png" alt="Studio Diamond" className="h-11 w-auto md:h-16" />
        </Link>
        <nav className="flex items-center gap-2 text-sm md:gap-5">
          {session ? (
            <>
              <Link
                to="/painel"
                className="hidden min-h-[44px] items-center gap-1.5 text-ink transition hover:text-gold-300 sm:flex"
              >
                <User className="h-4 w-4 text-gold-400" />
                <span className="max-w-[140px] truncate">{nome || 'Minha conta'}</span>
              </Link>
              <button
                onClick={sair}
                className="hidden min-h-[44px] items-center text-muted transition hover:text-ink sm:flex"
              >
                Sair
              </button>
            </>
          ) : (
            <Link to="/auth" className="hidden min-h-[44px] items-center px-1 text-muted transition hover:text-ink sm:flex">
              Entrar
            </Link>
          )}
          <Link
            to="/anuncie"
            className="flex min-h-[40px] items-center rounded-full border border-gold-500/50 px-4 text-gold-300 transition hover:bg-gold-500/10"
          >
            Anunciar
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={open}
            className="flex h-11 w-11 items-center justify-center text-muted transition hover:text-ink sm:hidden"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </nav>
      </div>

      {open && (
        <nav className="border-t border-line bg-noir-950/95 px-5 py-3 text-sm sm:hidden">
          {session ? (
            <>
              <Link
                to="/painel"
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] items-center gap-1.5 text-ink transition hover:text-gold-300"
              >
                <User className="h-4 w-4 text-gold-400" />
                {nome || 'Minha conta'}
              </Link>
              <button
                onClick={sair}
                className="flex min-h-[44px] w-full items-center text-left text-muted transition hover:text-ink"
              >
                Sair
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center text-muted transition hover:text-ink"
            >
              Entrar
            </Link>
          )}
        </nav>
      )}
    </header>
  )
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-10 text-sm text-muted md:pb-10">
      <div className="mx-auto flex max-w-7xl 2xl:max-w-[1600px] 3xl:max-w-[1840px] flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between md:px-6 2xl:px-10">
        <div>
          © {new Date().getFullYear()} Studio Diamond · Anúncios +18 · Todas
          as anunciantes são maiores de 18 anos, com idade verificada.
        </div>
        <div className="flex gap-4">
          <Link to="/termos" className="flex min-h-[40px] items-center transition hover:text-ink">
            Termos de uso
          </Link>
          <Link to="/privacidade" className="flex min-h-[40px] items-center transition hover:text-ink">
            Privacidade
          </Link>
        </div>
      </div>
    </footer>
  )
}

/** Menu fixo embaixo, só no celular: Início, Anunciar e Conta. */
export function MenuInferior() {
  const { session } = useAuth()
  const item =
    'flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] text-muted transition hover:text-ink'
  const ativo = { className: 'text-gold-300' }
  return (
    <nav
      aria-label="Menu principal"
      className="vidro fixed inset-x-0 bottom-0 z-50 flex border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <Link to="/" activeOptions={{ exact: true }} activeProps={ativo} className={item}>
        <Home className="h-6 w-6" />
        <span>Início</span>
      </Link>
      <Link to="/anuncie" activeProps={ativo} className={item}>
        <Megaphone className="h-6 w-6" />
        <span>Anunciar</span>
      </Link>
      <Link to={destinoConta(!!session)} activeProps={ativo} className={item}>
        <User className="h-6 w-6" />
        <span>Conta</span>
      </Link>
    </nav>
  )
}
