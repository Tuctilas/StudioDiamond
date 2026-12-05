import { defineConfig } from 'vitest/config'
import viteReact from '@vitejs/plugin-react'

// Config só dos testes: sem o plugin da Cloudflare (ele recusa o ambiente do Vitest).
export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [viteReact()],
  test: {
    environment: 'jsdom',
    // valores falsos: só para `createClient` não falhar ao importar; os testes não acessam a rede
    env: { VITE_SUPABASE_URL: 'http://127.0.0.1:54321', VITE_SUPABASE_ANON_KEY: 'teste' },
  },
})
