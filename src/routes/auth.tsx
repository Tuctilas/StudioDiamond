import { useState } from 'react'
import { Navigate, createFileRoute, useNavigate } from '@tanstack/react-router'

import { supabase } from '#/lib/supabase'
import { useAuth } from '#/lib/useAuth'

export const Route = createFileRoute('/auth')({
  validateSearch: (s: Record<string, unknown>): { tipo?: 'cliente' } => ({
    tipo: s.tipo === 'cliente' ? 'cliente' : undefined,
  }),
  head: () => ({
    meta: [
      { title: 'Entrar ou criar conta — Studio Diamond' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: Auth,
})

function Auth() {
  const navigate = useNavigate()
  const { loading, session } = useAuth()
  const { tipo } = Route.useSearch()
  const [modo, setModo] = useState<'login' | 'cadastro'>(tipo ? 'cadastro' : 'login')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [aceite, setAceite] = useState(false)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  // Já logado? Não faz sentido ver a tela de login — vai pro painel.
  if (!loading && session) return <Navigate to="/painel" />

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setMsg('')
    if (!email || senha.length < 6) {
      setMsg('Preencha o e-mail e uma senha com 6+ caracteres.')
      return
    }
    if (modo === 'cadastro' && !aceite) {
      setMsg('Você precisa confirmar 18+ e aceitar os termos.')
      return
    }
    setBusy(true)
    try {
      if (modo === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
        if (error) throw error
      } else {
        const { error, data } = await supabase.auth.signUp({
          email,
          password: senha,
          options: { data: { papel: 'cliente' } },
        })
        if (error) throw error
        if (!data.session) {
          setMsg('Conta criada! Confirme seu e-mail e entre novamente.')
          setBusy(false)
          return
        }
      }
      navigate({ to: '/painel' })
    } catch (err: any) {
      setMsg(err?.message ?? 'Erro ao autenticar.')
    }
    setBusy(false)
  }

  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <h1 className="text-center font-display text-3xl">
        {modo === 'login' ? 'Entrar' : 'Criar conta de cliente'}
      </h1>
      <p className="mt-2 text-center text-sm text-muted">
        {modo === 'login'
          ? 'Acesso de clientes e da equipe.'
          : 'Crie sua conta para assinar e acessar o conteúdo exclusivo das modelos.'}
      </p>

      <form onSubmit={enviar} className="mt-6 space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
            E-mail
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            className="campo"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
            Senha
          </label>
          <input
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            autoComplete={modo === 'login' ? 'current-password' : 'new-password'}
            className="campo"
          />
        </div>

        {modo === 'cadastro' && (
          <label className="flex items-start gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={aceite}
              onChange={(e) => setAceite(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              Confirmo que tenho <b>18 anos ou mais</b>
              {' '}e aceito os
              termos de uso e a política de privacidade.
            </span>
          </label>
        )}

        {msg && <p className="text-sm text-gold-400">{msg}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-gradient-to-r from-gold-500 to-gold-700 px-6 py-4 font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {busy
            ? 'Aguarde…'
            : modo === 'login'
              ? 'Entrar'
              : 'Criar conta de cliente'}
        </button>
      </form>

      <button
        onClick={() => {
          setModo(modo === 'login' ? 'cadastro' : 'login')
          setMsg('')
        }}
        className="mt-6 min-h-[44px] w-full text-center text-sm text-muted underline transition hover:text-ink"
      >
        {modo === 'login' ? 'Não tem conta? Criar agora' : 'Já tem conta? Entrar'}
      </button>
    </div>
  )
}
