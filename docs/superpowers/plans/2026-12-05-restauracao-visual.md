# Restauração visual (Início Palco + Perfil Clube) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aplicar o visual aprovado — Início no estilo "Palco", Perfil no estilo "Clube" com dados reais — e deixar o site confortável de 320 px a 1440 px+, com a dançarina inteira em qualquer tela.

**Architecture:** Só apresentação: nenhuma mudança em Supabase, pagamentos ou assinatura. A lógica pequena de UI (contagens, abas visíveis, destino de "Conta") vai para funções puras em `src/lib/perfil-ui.ts`, testadas com Vitest. O perfil é dividido em componentes em `src/components/perfil/`. Estilos compartilhados (fundo, `campo`, `vidro`) ficam em `src/styles.css`.

**Tech Stack:** TanStack Start + React 19, Tailwind v4, Vitest 4 + jsdom + Testing Library, Cloudflare Workers.

**Spec:** `docs/superpowers/specs/2026-12-05-restauracao-visual-design.md` · Protótipo: branch `prototipo/visual`, arquivo `prototipo-visual/index.html` (estilos A e C).

## Global Constraints

- Paleta, fontes (Playfair Display / Inter), logo e palco continuam os mesmos.
- Nenhuma página transborda para os lados de 320 px a 1440 px.
- Alvos de toque ≥ 40 px no celular; nenhum texto < 11 px.
- Campos: 16 px no celular, 14 px a partir de 768 px.
- Perfil usa só dados reais: sem "online", estrelas, favoritos ou planos de 3/6 meses.
- WhatsApp e preços sempre visíveis no perfil.
- Não mexer em `supabase/`, edge functions, nem na lógica de `VipArea`/`EnviarPresente` (só marcação/classes).
- Commits com `git -c user.name="Gustavo Macedo" -c user.email="gustavomacedo1804@gmail.com"` (o Git desta máquina não tem identidade).

## Review Focus

1. Perfil sem foto de capa → topo mostra a moldura "[ foto ]", sem quebrar. (Task 5, teste `PerfilTopo sem capa`)
2. Perfil com VIP desligado → sem aba VIP. (Task 1, teste `abasDoPerfil`)
3. Plano prata/sem plano → sem aba Presentes e sem botão Presente. (Task 1, teste `abasDoPerfil`)
4. Nome/bairro longos em 320 px → cortam com reticências, sem transbordar. (Task 5, teste `PerfilTopo nome longo` checa classes `truncate`/`min-w-0`; Task 6 audita em 320 px)
5. "Conta" no menu inferior → `/painel` logado, `/auth` deslogado. (Task 1, teste `destinoConta`)

---

### Task 1: Vitest rodando + funções puras de UI

**Files:**
- Create: `vitest.config.ts`
- Create: `src/lib/perfil-ui.ts`
- Test: `src/lib/perfil-ui.test.ts`

**Interfaces:**
- Produces:
  - `type AbaPerfil = 'fotos' | 'vip' | 'sobre' | 'elogios' | 'presentes'`
  - `abasDoPerfil(o: { vipAtivo: boolean; vipPreco: number | null; podePresente: boolean }): AbaPerfil[]` — ordem fixa `fotos, vip, sobre, elogios, presentes`; `vip` só se `vipAtivo && vipPreco != null`; `presentes` só se `podePresente`.
  - `contagemMidias(fotos: Array<{ tipo: 'image' | 'video' }>): { fotos: number; videos: number }`
  - `destinoConta(logado: boolean): '/painel' | '/auth'`
  - `podeReceberPresente(planoSlug: string | null | undefined): boolean` — true para `ouro`, `diamante`, `ruby` (mesma regra de hoje em `acompanhantes.$slug.tsx`).

- [ ] **Step 1:** Criar `vitest.config.ts` sem o plugin da Cloudflare (é ele que impede o Vitest de iniciar): `resolve.tsconfigPaths: true`, plugin `@vitejs/plugin-react`, `test.environment: 'jsdom'`.
- [ ] **Step 2: Write the failing tests** em `src/lib/perfil-ui.test.ts`:

```ts
expect(abasDoPerfil({ vipAtivo: true, vipPreco: 39, podePresente: true })).toEqual(['fotos', 'vip', 'sobre', 'elogios', 'presentes'])
expect(abasDoPerfil({ vipAtivo: false, vipPreco: 39, podePresente: false })).toEqual(['fotos', 'sobre', 'elogios'])
expect(abasDoPerfil({ vipAtivo: true, vipPreco: null, podePresente: false })).toEqual(['fotos', 'sobre', 'elogios'])
expect(contagemMidias([{ tipo: 'image' }, { tipo: 'video' }, { tipo: 'image' }])).toEqual({ fotos: 2, videos: 1 })
expect(contagemMidias([])).toEqual({ fotos: 0, videos: 0 })
expect(destinoConta(true)).toBe('/painel'); expect(destinoConta(false)).toBe('/auth')
expect(['ouro', 'diamante', 'ruby'].every(podeReceberPresente)).toBe(true)
expect([null, undefined, 'prata'].some(podeReceberPresente)).toBe(false)
```

- [ ] **Step 3:** `npx vitest run src/lib/perfil-ui.test.ts` → FAIL (módulo não existe).
- [ ] **Step 4:** Implementar `src/lib/perfil-ui.ts`.
- [ ] **Step 5:** `npm test` → PASS.
- [ ] **Step 6:** Commit `test: Vitest sem o plugin da Cloudflare e regras de UI do perfil`.

### Task 2: Base global — fundo, campos, cabeçalho, menu inferior, rodapé

**Files:**
- Modify: `src/styles.css` (fundo, `.campo`, `.vidro`, `.sem-barra`)
- Modify: `src/components/Layout.tsx` (Header, Footer, novo `MenuInferior`)
- Modify: `src/routes/__root.tsx` (renderiza `MenuInferior`; Google Analytics só em produção)
- Modify (troca de classe): todos os campos com `w-full rounded-xl border border-line bg-noir-800 px-4 py-3 text-sm outline-none focus:border-gold-500` → `campo` (mantendo extras como `mb-3`, `resize-none`); as constantes `input` em `ElogiosModelo.tsx`, `_authenticated.painel.perfil.tsx`, `_authenticated.painel.vip.tsx`; o select da carteira.
- Test: `src/components/Layout.test.tsx`

**Interfaces:**
- Consumes: `destinoConta` (Task 1).
- Produces: `export function MenuInferior(): JSX.Element` em `Layout.tsx`; classes CSS `campo`, `vidro`, `sem-barra` (usadas nas Tasks 3–5).

- [ ] **Step 1: Write the failing test** `MenuInferior mostra Início, Anunciar e Conta` — renderiza com `useAuth` mockado (`vi.mock('#/lib/useAuth')`) e um `RouterProvider` de memória; espera 3 links: `Início` → `/`, `Anunciar` → `/anuncie`, `Conta` → `/auth` deslogado e `/painel` logado; o `<nav>` tem a classe `md:hidden`.
- [ ] **Step 2:** `npx vitest run src/components/Layout.test.tsx` → FAIL.
- [ ] **Step 3:** CSS em `styles.css`:
  - Fundo, copiado do protótipo (`prototipo-visual/proto.css`): `.dancer-video` com `left:50%; width:auto; max-width:none; aspect-ratio:9/16; transform:translateX(-50%)` e máscara `linear-gradient(90deg, transparent 0%, #000 28%, #000 72%, transparent 100%)`; em `@media (max-aspect-ratio: 9/16)` volta a `left:0; width:100%; transform:none; mask-image:none`.
  - `@layer components { .campo {…} }` com os valores do `.campo` do protótipo (borda `rgba(201,162,78,.22)`, fundo `rgba(26,22,18,.78)`, `padding:.75rem 1rem`, `font-size:1rem; line-height:1.5rem`, foco com borda `gold-500` + `box-shadow 0 0 0 3px rgba(201,162,78,.18)`, `width:100%`; ≥768 px `font-size:.875rem`). Fica em `@layer components` para utilitários como `mb-3` continuarem valendo.
  - `.vidro` e `.sem-barra` copiados do protótipo.
- [ ] **Step 4:** `MenuInferior`: `nav` fixo embaixo, `md:hidden`, `vidro`, 3 itens de `min-h-[56px]` com ícones do `lucide-react` (`Home`, `Megaphone`, `User`), item ativo em `text-gold-300`, `padding-bottom: env(safe-area-inset-bottom)`. Header: altura `h-16 md:h-20`, logo `h-11 md:h-16`, "Anunciar" e menu com `min-h-[40px]`/`h-11 w-11`. Footer: links `min-h-[40px]` e `pb-24 md:pb-10` (espaço do menu inferior).
- [ ] **Step 5:** `__root.tsx`: renderiza `<MenuInferior />` depois do `<Footer />`; os scripts do Google Analytics só entram em `head()` quando `import.meta.env.PROD` (decisão do plano: rodar `npm run dev` não deve contar visitas no GA de produção).
- [ ] **Step 6:** Trocar as classes dos campos por `campo` (lista em Files). Conferir com `grep -rn "px-4 py-3 text-sm outline-none" src` → só sobram campos que não são de uma linha comum (nenhum esperado).
- [ ] **Step 7:** `npm test` e `npm run build` (com `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` no `.env`, que é ignorado pelo git) → PASS.
- [ ] **Step 8:** Commit `feat: fundo inteiro em qualquer tela, campos e menu inferior no celular`.

### Task 3: Menu do painel em uma linha no celular

**Files:**
- Modify: `src/routes/_authenticated.tsx:31-32`

- [ ] **Step 1:** `<nav>` do painel: `flex flex-wrap` → `sem-barra -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0`; cada link ganha `flex-none whitespace-nowrap min-h-[40px] inline-flex items-center`; o contêiner pai passa a `flex-col items-stretch md:flex-row md:items-center`; o "sair" ganha `min-h-[40px]`.
- [ ] **Step 2:** `npm run build` → PASS.
- [ ] **Step 3:** Commit `feat: menu do painel rola para o lado no celular`.

### Task 4: Início "Palco"

**Files:**
- Modify: `src/routes/index.tsx`
- Modify: `src/components/ProfileCard.tsx`
- Create: `src/components/FolhaFiltros.tsx`
- Test: `src/components/FolhaFiltros.test.tsx`

**Interfaces:**
- Produces: `FolhaFiltros({ aberta: boolean; onFechar: () => void; total: number; children: React.ReactNode })` — folha de baixo para cima, `lg:hidden`, fundo escuro clicável fecha, botão "Ver {total} perfis" fecha.

- [ ] **Step 1: Write the failing test** `FolhaFiltros`: com `aberta={false}` não renderiza nada; com `aberta` mostra os filhos e o botão "Ver 12 perfis"; clicar no botão e no fundo chama `onFechar` (2 chamadas).
- [ ] **Step 2:** `npx vitest run src/components/FolhaFiltros.test.tsx` → FAIL.
- [ ] **Step 3:** Implementar `FolhaFiltros` (marcação da folha do protótipo, função `folhaFiltros`).
- [ ] **Step 4:** `index.tsx` conforme o estilo A do protótipo (`inicioA`): título com rótulo "STUDIO DIAMOND", `text-[2rem] sm:text-5xl`, subtítulo 15 px; cidades `min-h-[42px]` rolando no celular e `md:flex-wrap md:justify-center`; a `<aside>` vira `hidden lg:block`; acima da grade, linha com a contagem e o botão "Filtros (n)" (`lg:hidden`, `min-h-[42px]`) que abre `FolhaFiltros` com os mesmos blocos; `Pill` com `min-h-[38px] px-3.5 text-sm`; `Bloco` dentro de `vidro`; grade `grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4`.
- [ ] **Step 5:** `ProfileCard`: selo `text-[11px]`; ícone de verificado (`BadgeCheck` do lucide, `text-gold-400`) ao lado do nome; rodapé com `bairro · UF` (`truncate`) e preço (`shrink-0`); sombra `shadow-black/40`.
- [ ] **Step 6:** `npm test` e `npm run build` → PASS.
- [ ] **Step 7:** Commit `feat: início no estilo Palco`.

### Task 5: Perfil "Clube" com dados reais

**Files:**
- Create: `src/components/perfil/PerfilTopo.tsx`
- Create: `src/components/perfil/PerfilAbas.tsx`
- Create: `src/components/perfil/BarraContato.tsx`
- Modify: `src/routes/acompanhantes.$slug.tsx` (componente `Perfil` passa a compor os três; loader, `head` e `notFoundComponent` não mudam)
- Modify: `src/components/VipArea.tsx` (só o cabeçalho e o bloco "inicio": visual do cartão VIP do Clube)
- Test: `src/components/perfil/PerfilTopo.test.tsx`, `src/components/perfil/PerfilAbas.test.tsx`

**Interfaces:**
- Consumes: `abasDoPerfil`, `contagemMidias`, `podeReceberPresente`, `AbaPerfil` (Task 1); classe `vidro` (Task 2).
- Produces:
  - `PerfilTopo({ nome, capa: { url: string; foco_x: number; foco_y: number } | null, capaVideoUrl: string | null, plano: { slug: PlanoSlug; nome: string } | null, local: string, precos: { hora: number | null; duasHoras: number | null; pernoite: string | null }, contagem: { fotos: number; videos: number; elogios: number }, whatsapp: string | null, podePresente: boolean, onPresente: () => void })`
  - `PerfilAbas({ abas: AbaPerfil[]; ativa: AbaPerfil; onTrocar: (a: AbaPerfil) => void; paineis: Record<AbaPerfil, React.ReactNode> })` — todos os painéis ficam montados; os inativos ganham `hidden` (o polling do Pix e os carregamentos do VIP/Elogios continuam como hoje).
  - `BarraContato({ whatsapp: string | null; podePresente: boolean; onPresente: () => void })` — fixa acima do `MenuInferior` (`bottom-[56px]`), `md:hidden`.

- [ ] **Step 1: Write the failing tests:**
  - `PerfilTopo sem capa`: `capa={null}`, `capaVideoUrl={null}` → mostra o texto "[ foto ]" e o nome.
  - `PerfilTopo nome longo`: nome com 60 caracteres → o `h1` tem `truncate` e o bloco do nome tem `min-w-0`.
  - `PerfilTopo números e preços`: `contagem {fotos: 12, videos: 3, elogios: 7}` e `precos {hora: 800, duasHoras: 1400, pernoite: 'R$ 3.000'}` → textos "12", "fotos", "3", "vídeos", "7", "elogios", "R$ 800", "/ 1h", "R$ 1.400", "Pernoite".
  - `PerfilTopo sem presente`: `podePresente={false}` → não há botão "Enviar presente".
  - `PerfilAbas`: `abas=['fotos','sobre','elogios']`, `ativa='sobre'` → 3 botões com `role="tab"`, o de "Sobre" com `aria-selected="true"`; o painel de "fotos" tem a classe `hidden`; clicar em "Elogios" chama `onTrocar('elogios')`.
- [ ] **Step 2:** `npx vitest run src/components/perfil` → FAIL.
- [ ] **Step 3:** `PerfilTopo` conforme `perfilC` do protótipo: faixa `h-40 sm:h-56` com a capa (foto com `objectPosition` do foco, ou o vídeo de capa) `object-cover` + gradiente escuro; foto redonda `h-24 w-24` com anel dourado (`.anel` do protótipo, copiado para `styles.css`); nome `font-display text-3xl text-gold-300 truncate`, `BadgeCheck`, selo do plano (`PLANO_SELO`), local com ícone `MapPin`; números; preços (formato `fmtBRL`, como hoje); botões WhatsApp (verde atual, `min-h-[52px]`) e Presente (`hidden md:flex` — no celular quem mostra é a `BarraContato`).
- [ ] **Step 4:** `PerfilAbas` com abas `fotos → "Fotos"`, `vip → "VIP"`, `sobre → "Sobre"`, `elogios → "Elogios"`, `presentes → "Presentes"`; barra `sticky top-16 md:top-20`, botões `min-h-[48px]`, ativo com borda dourada embaixo.
- [ ] **Step 5:** `BarraContato` conforme a barra fixa do perfil A do protótipo.
- [ ] **Step 6:** Recompor `Perfil` em `acompanhantes.$slug.tsx`: `useState<AbaPerfil>` começando em `'fotos'`; painéis: Fotos = galeria atual (`GaleriaItem`) com a capa incluída; VIP = `<VipArea …/>` atual; Sobre = bio + características (rótulos `text-xs`, não `text-[10px]`) + o bloco atual de fetiches/características/observações/redes (`tituloFaixa` passa a `text-xs`); Elogios = `<ElogiosModelo …/>`; Presentes = `<EnviarPresente …/>` + `<RankingDoadores …/>`. `onPresente` troca a aba para `presentes` e rola até as abas. `<main>` do perfil ganha `pb-36 md:pb-16` (espaço da `BarraContato` + menu).
- [ ] **Step 7:** `VipArea`: troca o cabeçalho "🔒 Área restrita para membros" e o bloco da etapa `inicio` pelo cartão VIP do Clube (rótulo "ASSINATURA VIP", "cancele quando quiser", preço mensal real em destaque, botão dourado `min-h-[50px]` com o mesmo `onClick={iniciarAssinatura}` e o mesmo texto `Assinar por {fmtBRL(vipPreco)} / mês`). Nada de estado, efeitos ou chamadas muda.
- [ ] **Step 8:** `npm test` e `npm run build` → PASS.
- [ ] **Step 9:** Commit `feat: perfil no estilo Clube com dados reais`.

### Task 6: Verificação em vários tamanhos de tela

**Files:** nenhum (só verificação; correções voltam para a task dona).

- [ ] **Step 1:** `npm run dev` (porta 3777, `.env` com as chaves públicas do Supabase).
- [ ] **Step 2:** No navegador, auditar `/`, `/cidade/sao-paulo`, um perfil real (`/acompanhantes/maria-luiza`), `/auth`, `/anuncie` em 320, 390, 768, 1024 e 1440 px e em 844×390 (celular deitado). Esperado em todas: `document.documentElement.scrollWidth <= innerWidth`; nenhum `a/button/input/select` < 36 px de altura abaixo de 768 px (fora links dentro de texto corrido); nenhum texto < 11 px; `.dancer-video` com altura = altura da tela e largura ≤ largura da tela quando a tela é mais larga que 9:16.
- [ ] **Step 3:** Capturas do Início e do Perfil em 390 px e 1440 px para mostrar ao dono.
- [ ] **Step 4:** Anotar o que não deu para verificar (painel logado, iPhone real).
