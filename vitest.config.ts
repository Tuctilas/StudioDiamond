import { defineConfig } from 'vitest/config'
import viteReact from '@vitejs/plugin-react'

// Config só dos testes: sem o plugin da Cloudflare (ele recusa o ambiente do Vitest).
export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [viteReact()],
  test: {
    environment: 'jsdom',
  },
})
