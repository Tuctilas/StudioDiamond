import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

vi.mock('#/lib/useAuth', () => ({ useAuth: () => ({ user: null, isAdmin: false }) }))
vi.mock('#/lib/supabase', async (importOriginal) => ({
  ...(await importOriginal<typeof import('#/lib/supabase')>()),
  supabase: { rpc: vi.fn().mockResolvedValue({ data: 0 }) },
}))

import { VipArea } from './VipArea'

afterEach(() => cleanup())

const props = {
  profileId: 'p1',
  nome: 'Valentina',
  vipAtivo: true,
  vipPreco: 30,
  donoUserId: null,
}

describe('VipArea', () => {
  it('com ia mostra a nota "Conteúdo gerado por IA." junto do botão de assinar', async () => {
    render(<VipArea {...props} ia />)
    await waitFor(() => expect(screen.getByRole('button', { name: /Assinar por/ })).toBeTruthy())
    expect(screen.getByText('Conteúdo gerado por IA.')).toBeTruthy()
  })

  it('sem ia não mostra a nota', async () => {
    render(<VipArea {...props} ia={false} />)
    await waitFor(() => expect(screen.getByRole('button', { name: /Assinar por/ })).toBeTruthy())
    expect(screen.queryByText('Conteúdo gerado por IA.')).toBeNull()
  })
})
