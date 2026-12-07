# Venda de conteúdo (sem acompanhantes) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformar o Studio Diamond em site só de venda de conteúdo (VIP, presentes, lojinha), com modelos criadas e cuidadas só pelo admin, sem cidade, preço de encontro, WhatsApp ou redes.

**Architecture:** TanStack Start (React 19) + Supabase. As mudanças são de UI/rotas no `src/` e dois SQLs para o dono rodar no SQL Editor (`supabase/venda-conteudo.sql` e `supabase/seed-teste.sql`). O admin edita uma modelo pelo painel com `?modelo=<profile id>`; os arquivos da modelo ficam na "pasta da modelo" = `user_id ?? id`.

**Tech Stack:** TanStack Router/Start, React, Tailwind v4, Supabase JS, Vitest + Testing Library, Postgres/RLS.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-12-07-venda-de-conteudo-design.md`.
- Textos em português do Brasil, tom do site ("modelos", "conteúdo exclusivo"); nunca "acompanhante(s)" em texto visível, meta, JSON-LD ou sitemap.
- Não apagar colunas do banco (cidade, bairro, preco_*, whatsapp, telefone, rede_*, disponivel_ate): só deixam de ser lidas/mostradas/gravadas pelo front.
- Não mexer em taxas, `pode_vender`, funções de pagamento nem Edge Functions.
- Modelo criada pelo admin: `user_id = null`, `status = 'active'`, `plano = 'ouro'`.
- Pasta da modelo no Storage: `user_id ?? id` (front) / `coalesce(user_id::text, id::text)` (SQL).
- Contas de modelo existentes continuam editando o próprio perfil (sem `?modelo`).
- Comandos: testes `npx vitest run`, tipos `npx tsc --noEmit -p .`, rotas `npx tsr generate`.
- Commits com `git -c user.name="Gustavo Macedo" -c user.email="gustavomacedo1804@gmail.com" commit` (o terminal não tem identidade) e a linha `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Sem deploy.
- Modelos de IA (`profiles.ia = true`, chave "É modelo de IA" que só o admin vê no formulário do perfil): **sem selo na vitrine**; no perfil, selo pequeno "Modelo de IA" ao lado do nome + linha "Personagem criada por inteligência artificial. Todo o conteúdo é gerado por IA." + nota "Conteúdo gerado por IA." junto do botão de assinar o VIP; nunca mostram verificado; **só VIP** (sem presentes, sem lojinha). O site não promete "fotos reais".

---

### Task 1: SQL — Storage e lojinha aceitam a pasta da modelo

**Files:**
- Create: `supabase/venda-conteudo.sql`

**Interfaces:**
- Produces: regra de Storage em que o admin envia/atualiza/apaga em qualquer pasta de `profile-photos`, `vip-conteudo`, `loja-itens`; leitura do `vip-conteudo` liberada ao assinante ativo quando a 1ª pasta é o `id` do perfil; `proteger_item_loja` valida fotos contra `coalesce(user_id::text, id::text)`.

- [ ] **Step 1: Escrever o SQL**

```sql
-- ============================================================
--  VENDA DE CONTEÚDO — modelos do admin (sem conta própria).
--  A "pasta da modelo" no Storage é coalesce(user_id, id) do perfil.
--  Rode no SQL Editor DEPOIS de schema.sql, vip.sql, vip-bucket-seguro.sql,
--  lojinha.sql e lojinha-storage.sql. Idempotente.
-- ============================================================

-- 1) Admin envia, atualiza e apaga em qualquer pasta dos buckets de modelo
drop policy if exists "admin: envia arquivos de modelo" on storage.objects;
create policy "admin: envia arquivos de modelo" on storage.objects
  for insert with check (
    bucket_id in ('profile-photos','vip-conteudo','loja-itens')
    and public.has_role(auth.uid(),'admin')
  );
drop policy if exists "admin: atualiza arquivos de modelo" on storage.objects;
create policy "admin: atualiza arquivos de modelo" on storage.objects
  for update using (
    bucket_id in ('profile-photos','vip-conteudo','loja-itens')
    and public.has_role(auth.uid(),'admin')
  );
drop policy if exists "admin: apaga arquivos de modelo" on storage.objects;
create policy "admin: apaga arquivos de modelo" on storage.objects
  for delete using (
    bucket_id in ('profile-photos','vip-conteudo','loja-itens')
    and public.has_role(auth.uid(),'admin')
  );

-- 2) VIP: assinante ativo também lê quando a pasta é o id do perfil
drop policy if exists "vip-bkt: assinante le" on storage.objects;
create policy "vip-bkt: assinante le" on storage.objects
  for select using (
    bucket_id = 'vip-conteudo' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.has_role(auth.uid(), 'admin')
      or exists (
        select 1
        from public.profiles p
        join public.vip_subscriptions s on s.profile_id = p.id
        where coalesce(p.user_id::text, p.id::text) = (storage.foldername(name))[1]
          and s.subscriber_id = auth.uid()
          and s.expira > now()
      )
    )
  );
```

Depois, como bloco 3: copie a função **inteira** `create or replace function public.proteger_item_loja()` de `supabase/lojinha.sql` (do `create or replace` até o `$$;` final dela) e troque **só** esta linha:

```sql
    select user_id::text into v_dono from public.profiles where id = new.profile_id;
```

por:

```sql
    select coalesce(user_id::text, id::text) into v_dono from public.profiles where id = new.profile_id;
```

Antes do bloco 3, um comentário: `-- 3) Fotos da lojinha: valida contra a pasta da modelo (conta ou id do perfil)`.

Bloco 4, no fim do arquivo:

```sql
-- 4) Modelos de IA: personagens geradas por inteligência artificial, sempre
--    identificadas no site e só com venda de VIP.
alter table public.profiles
  add column if not exists ia boolean not null default false;
```

E em `src/lib/supabase.ts`, na interface `Profile`, acrescente `ia: boolean` (junto dos outros booleanos, com o comentário `/** personagem de IA: selo visível, só VIP */`).

- [ ] **Step 2: Conferir** que o arquivo não tem `drop` de coluna/tabela e que a função copiada é idêntica à original salvo a linha trocada (`git diff --no-index` mental: compare com `sed -n` da original).

- [ ] **Step 3: Commit** — `feat(sql): admin cuida dos arquivos das modelos sem conta`

---

### Task 2: Regras puras — pasta da modelo, perfil do painel, rótulo VIP e fundo

**Files:**
- Create: `src/lib/modelo-gerenciada.ts`, `src/lib/modelo-gerenciada.test.ts`
- Modify: `src/lib/perfil-ui.ts` (`fundoDaRota`; remover `estaDisponivel` e `mostrarCardAnuncie`), `src/lib/perfil-ui.test.ts`

**Interfaces:**
- Produces:
  - `pastaDaModelo(p: { id: string; user_id: string | null }): string`
  - `filtroPerfilDoPainel(o: { userId: string; isAdmin: boolean; modeloId?: string | null }): { coluna: 'id' | 'user_id'; valor: string }`
  - `rotuloVip(vipAtivo: boolean, vipPreco: number | null): string | null` → `"VIP R$ 90/mês"` (usa `fmtBRL` de `#/lib/supabase`)
  - `fundoDaRota(pathname)` reconhece `/modelos/<slug>`.

- [ ] **Step 1: Testes que falham** (`src/lib/modelo-gerenciada.test.ts`)

```ts
import { describe, expect, it } from 'vitest'

import { filtroPerfilDoPainel, pastaDaModelo, rotuloVip } from './modelo-gerenciada'

describe('pastaDaModelo', () => {
  it('usa a conta da modelo quando ela tem login', () => {
    expect(pastaDaModelo({ id: 'p1', user_id: 'u1' })).toBe('u1')
  })
  it('usa o id do perfil quando a modelo é do admin', () => {
    expect(pastaDaModelo({ id: 'p1', user_id: null })).toBe('p1')
  })
})

describe('filtroPerfilDoPainel', () => {
  it('modelo comum edita o próprio perfil, mesmo com ?modelo na URL', () => {
    expect(filtroPerfilDoPainel({ userId: 'u1', isAdmin: false, modeloId: 'p9' })).toEqual({
      coluna: 'user_id',
      valor: 'u1',
    })
  })
  it('admin com ?modelo edita aquela modelo', () => {
    expect(filtroPerfilDoPainel({ userId: 'a1', isAdmin: true, modeloId: 'p9' })).toEqual({
      coluna: 'id',
      valor: 'p9',
    })
  })
  it('admin sem ?modelo cai no próprio usuário', () => {
    expect(filtroPerfilDoPainel({ userId: 'a1', isAdmin: true })).toEqual({ coluna: 'user_id', valor: 'a1' })
  })
})

describe('rotuloVip', () => {
  it('mostra o preço mensal quando o VIP está ligado', () => {
    expect(rotuloVip(true, 90)).toMatch(/^VIP R\$\s?90,00\/mês$/)
  })
  it('nada quando o VIP está desligado ou sem preço', () => {
    expect(rotuloVip(false, 90)).toBeNull()
    expect(rotuloVip(true, null)).toBeNull()
  })
})
```

E em `src/lib/perfil-ui.test.ts`, troque o bloco `describe('fundoDaRota', ...)` por:

```ts
describe('fundoDaRota', () => {
  it('no perfil de uma modelo o fundo é só cortina e escuro', () => {
    expect(fundoDaRota('/modelos/maria-luiza')).toBe('perfil')
    expect(fundoDaRota('/modelos/maria-luiza/')).toBe('perfil')
  })

  it('no resto do site continua o palco (inclusive a lista de modelos)', () => {
    expect(fundoDaRota('/')).toBe('palco')
    expect(fundoDaRota('/modelos')).toBe('palco')
    expect(fundoDaRota('/modelos/')).toBe('palco')
  })
})
```

Apague também os `describe` de `estaDisponivel` e `mostrarCardAnuncie` nesse arquivo (e seus imports).

- [ ] **Step 2: Rodar** `npx vitest run src/lib` — esperado: FAIL (módulo `./modelo-gerenciada` não existe; `/modelos/...` dá `palco`).

- [ ] **Step 3: Implementar** `src/lib/modelo-gerenciada.ts`

```ts
import { fmtBRL } from '#/lib/supabase'

/** Pasta da modelo no Storage: a conta dela, ou o id do perfil para as modelos do admin. */
export function pastaDaModelo(p: { id: string; user_id: string | null }): string {
  return p.user_id ?? p.id
}

/** Qual perfil o painel edita: o admin com ?modelo=<id> edita aquela modelo;
 *  qualquer outra pessoa edita só o próprio perfil. */
export function filtroPerfilDoPainel(o: {
  userId: string
  isAdmin: boolean
  modeloId?: string | null
}): { coluna: 'id' | 'user_id'; valor: string } {
  if (o.isAdmin && o.modeloId) return { coluna: 'id', valor: o.modeloId }
  return { coluna: 'user_id', valor: o.userId }
}

/** Rótulo do card na vitrine: "VIP R$ 90,00/mês" quando a modelo vende VIP. */
export function rotuloVip(vipAtivo: boolean, vipPreco: number | null): string | null {
  if (!vipAtivo || vipPreco == null) return null
  return `VIP ${fmtBRL(vipPreco)}/mês`
}
```

Em `src/lib/perfil-ui.ts`: regex de `fundoDaRota` vira `/^\/modelos\/[^/]+\/?$/`; apague `estaDisponivel` e `mostrarCardAnuncie`. Se `fmtBRL` devolver espaço não separável, o teste com `\s?` já cobre.

- [ ] **Step 4: Rodar** `npx vitest run src/lib` — esperado: PASS. (Usos de `estaDisponivel`/`mostrarCardAnuncie` em componentes quebram o `tsc` até as Tasks 4 e 6; não rode `tsc` ainda.)

- [ ] **Step 5: Commit** — `feat: regras da pasta da modelo e do perfil do painel`

---

### Task 3: Rotas `/modelos` e redirecionamentos

**Files:**
- Create: `src/routes/modelos.tsx` (Outlet), `src/routes/modelos.index.tsx`, `src/routes/modelos.$slug.tsx` (conteúdo vindo de `acompanhantes.$slug.tsx` via `git mv`)
- Modify (vira só redirecionamento): `src/routes/acompanhantes.$slug.tsx` (novo, pequeno), `src/routes/acompanhantes.index.tsx`, `src/routes/cidade.$cidade.tsx`, `src/routes/anuncie.tsx`
- Modify: todo `to="/acompanhantes/$slug"` → `to="/modelos/$slug"` (achar com `grep -rn "acompanhantes" src --include=*.tsx --include=*.ts`): `ProfileCard.tsx`, `Novidades.tsx`, `painel.assinaturas`, `painel.compras`, `painel.presentes`, `painel.index`, `__root.tsx` e testes.
- Modify: `src/routes/sitemap[.]xml.ts`
- Regenerate: `src/routeTree.gen.ts`

**Interfaces:**
- Produces: rota `/modelos/$slug` (perfil) e `/modelos` (redireciona para `/` com a busca, como a antiga `/acompanhantes/`).

- [ ] **Step 1:** `git mv src/routes/acompanhantes.\$slug.tsx src/routes/modelos.\$slug.tsx` e troque nele `createFileRoute('/acompanhantes/$slug')` por `createFileRoute('/modelos/$slug')`. `git mv src/routes/acompanhantes.tsx src/routes/modelos.tsx` (troque o path para `'/modelos'`). `git mv src/routes/acompanhantes.index.tsx src/routes/modelos.index.tsx` (path `'/modelos/'`; tire `cidade` e `preco` do `BuscaParams`/`validateSearch`).

- [ ] **Step 2: Redirecionamentos.** Crie `src/routes/acompanhantes.$slug.tsx`:

```tsx
import { createFileRoute, redirect } from '@tanstack/react-router'

// Endereço antigo do perfil: manda para /modelos/<slug> sem quebrar links compartilhados.
export const Route = createFileRoute('/acompanhantes/$slug')({
  beforeLoad: ({ params }) => {
    throw redirect({ to: '/modelos/$slug', params: { slug: params.slug }, statusCode: 301 })
  },
})
```

Crie `src/routes/acompanhantes.index.tsx` com `createFileRoute('/acompanhantes/')` e `beforeLoad: () => { throw redirect({ to: '/', statusCode: 301 }) }`. Reescreva `src/routes/cidade.$cidade.tsx` só com `createFileRoute('/cidade/$cidade')` + o mesmo `beforeLoad` para `/`. Reescreva `src/routes/anuncie.tsx` igual (`'/anuncie'` → `/`). Se `CardAnuncie.tsx`/`CardAnuncie.test.tsx` ficarem sem uso depois da Task 4, apague-os lá.

- [ ] **Step 3: Sitemap** — `urls` vira `[`${origin}/`, ...slugs.map((s) => `${origin}/modelos/${s}`)]` e sai o import de `CIDADES`.

- [ ] **Step 4:** troque os `Link`/`navigate` para `/modelos/$slug` em todos os arquivos achados no grep; `npx tsr generate`.

- [ ] **Step 5: Rodar** `npx vitest run` — esperado: PASS nos testes que não dependem das Tasks 4–6 (ajuste `Novidades.test.tsx`/`ProfileCard.test.tsx` se esperavam `/acompanhantes/`).

- [ ] **Step 6: Commit** — `feat: perfil em /modelos e redirecionamento dos endereços antigos`

---

### Task 4: Vitrine sem cidade, sem preço e sem "Disponível agora"

**Files:**
- Modify: `src/routes/index.tsx`, `src/components/ProfileCard.tsx`, `src/components/ProfileCard.test.tsx`, `src/lib/queries.ts`
- Delete (se sem uso): `src/components/CardAnuncie.tsx`, `src/components/CardAnuncie.test.tsx`

**Interfaces:**
- Consumes: `rotuloVip` (Task 2).
- Produces: `FiltrosListagem` sem `cidade`, `precoMin`, `precoMax`.

- [ ] **Step 1: Teste que falha** em `ProfileCard.test.tsx` (manter o padrão de render já usado no arquivo):
  - com `vip_ativo: true, vip_preco: 90` aparece exatamente o texto que `rotuloVip(true, 90)` devolve (hoje `VIP R$ 90/mês`, no formato de `fmtBRL`);
  - com `cidade: 'sao-paulo', bairro: 'Jardins', preco_hora: 600, disponivel_ate: <amanhã>` **não** aparecem "Jardins", "São Paulo", "600" nem "Disponível agora";
  - com `ia: true, verificado: true` **não** aparece o selo de verificado (`aria-label="Perfil verificado"`) e não aparece nenhum selo de IA (a vitrine não tem selo de IA).
  Apague casos antigos que esperavam bairro/cidade/preço/disponível.

- [ ] **Step 2: Rodar** `npx vitest run src/components/ProfileCard.test.tsx` — FAIL.

- [ ] **Step 3: Implementar.** `ProfileCard`: sai `cidadePorSlug`, `estaDisponivel`, o selo "Disponível agora" e a linha bairro/cidade/preço; a linha de baixo vira só `{rotulo && <span className="font-semibold text-gold-300">{rotulo}</span>}` com `const rotulo = rotuloVip(p.vip_ativo, p.vip_preco)`. O selo de verificado (`BadgeCheck`) só aparece se `p.verificado && !p.ia`. `queries.ts`: tire `cidade`, `precoMin`, `precoMax` de `FiltrosListagem` e as linhas `.in('cidade'…)`, `.gte/.lte('preco_hora'…)`. `index.tsx`: saem `cidade` e `preco` de `BuscaParams`/`validateSearch`/loader/contagem de filtros, a seção "Escolha a cidade" inteira, o `Bloco` "Valor" e a constante `PRECOS`, `toggleMulti` aceita só `'categoria' | 'fetiche'`, sai `CardAnuncie`/`mostrarCardAnuncie`; o subtítulo vira "Conteúdo exclusivo das modelos do Studio. Assine o VIP, envie presentes e garimpe a lojinha."; `head` description vira "As modelos mais desejadas do Brasil em um só lugar: conteúdo exclusivo, VIP, presentes e lojinha." Mantenha o resto (Categoria, Fetiches, Idade, Novidades).

- [ ] **Step 4: Rodar** `npx vitest run` e `npx tsc --noEmit -p .` — PASS (erros restantes só nos arquivos das Tasks 5–8).

- [ ] **Step 5: Commit** — `feat: vitrine sem cidade, preço de encontro e disponível`

---

### Task 5: Perfil público sem contato, local e preços

**Files:**
- Modify: `src/routes/modelos.$slug.tsx`, `src/components/perfil/PerfilTopo.tsx`, `src/components/perfil/PerfilTopo.test.tsx`, `src/components/perfil/BarraContato.tsx`
- Delete (se sem uso): `src/components/perfil/IconeWhatsApp.tsx`, `src/components/perfil/redes.ts`

- [ ] **Step 1: Teste que falha** em `PerfilTopo.test.tsx`: renderizar sem as props `whatsapp`, `redes`, `local`, `precos` e verificar que não há link `WhatsApp`, nem `data-testid="perfil-precos"`; ajustar os testes existentes que passavam essas props. Nova prop `ia: boolean`: com `ia` aparece o texto "Modelo de IA" e a frase "Personagem criada por inteligência artificial. Todo o conteúdo é gerado por IA.", e **não** aparece "Perfil verificado" mesmo com `verificado`; sem `ia`, nada disso aparece.

- [ ] **Step 2: Rodar** — FAIL (props obrigatórias / elementos presentes).

- [ ] **Step 3: Implementar.** `PerfilTopo`: saem as props `local`, `precos`, `whatsapp`, `redes`, os blocos CONTATO E REDES (fica só o botão "Enviar presente"), o `MapPin`/local e o bloco PREÇOS. `BarraContato`: sai `whatsapp`; renomeie o componente para `BarraAcoes` (arquivo `BarraAcoes.tsx`) com props `{ podePresente, onPresente }`, botão "Enviar presente" `flex-1`. `modelos.$slug.tsx`: saem `waLink`, `cidadePorSlug`, `REDE_PATH/hrefRede`, `redes`, `local`, as specs "Cidade"/"Bairro"; `head`: título `${nome} — Conteúdo exclusivo | Studio Diamond`, descrição padrão `Conteúdo exclusivo de ${nome} no Studio Diamond: fotos, VIP, presentes e lojinha.`, JSON-LD sem `address`; o not-found diz "Ver todas as modelos". Apague `IconeWhatsApp.tsx`/`redes.ts` se `grep` mostrar zero usos; `waLink` em `supabase.ts` só sai se ninguém mais usar. **Modelo de IA:** em `PerfilTopo`, com `ia`, o selo "Modelo de IA" (mesmo estilo do selo de plano, borda dourada) ao lado do nome e, logo abaixo do nome, a linha `Personagem criada por inteligência artificial. Todo o conteúdo é gerado por IA.` (`text-xs text-muted`); o `BadgeCheck` só com `verificado && !ia`. Em `modelos.$slug.tsx`: `const podePresente = !p.ia && podeReceberPresente(plano?.slug)` e o loader não busca itens da lojinha quando `perfil.ia` (`podeVender` passa a ser `!perfil.ia && podeReceberPresente(...)`), então somem abas/botões de presente e lojinha e a barra fixa; `head` do perfil de IA usa título `${nome} — Modelo de IA | Studio Diamond`. Em `src/components/VipArea.tsx`, nova prop `ia: boolean` (passada por `modelos.$slug.tsx`): com `ia`, logo acima do botão de assinar aparece `<p className="text-xs text-muted">Conteúdo gerado por IA.</p>`; acrescente esse caso no teste de `VipArea`/`PreviaVip` que já renderiza o botão de assinar (se não houver teste que renderize o botão, crie um em `src/components/VipArea.test.tsx` seguindo o padrão de mocks de `PreviaVip.test.tsx`).

- [ ] **Step 4: Rodar** `npx vitest run` e `npx tsc --noEmit -p .`.

- [ ] **Step 5: Commit** — `feat: perfil público sem WhatsApp, redes, local e preços`

---

### Task 6: Sem cadastro de modelo e sem compra de plano

**Files:**
- Modify: `src/components/Layout.tsx`, `src/components/Layout.test.tsx`, `src/routes/auth.tsx`, `src/routes/_authenticated.tsx`, `src/routes/_authenticated.painel.index.tsx`
- Modify (vira redirecionamento para `/painel`): `src/routes/_authenticated.painel.plano.tsx`

- [ ] **Step 1: Teste que falha** em `Layout.test.tsx`: não existe link com texto "Anunciar" (topo e menu de baixo).

- [ ] **Step 2: Rodar** — FAIL.

- [ ] **Step 3: Implementar.** `Layout`: sai o botão "Anunciar" do topo e o item do menu de baixo (menu fica Início e Conta; ajuste o comentário). `auth.tsx`: sai a escolha "Sou modelo / Sou cliente"; o papel é sempre `'cliente'` (título "Entrar ou criar conta — Studio Diamond", subtítulo do modo login "Acesso de clientes e da equipe."), e sai o trecho `, que o anúncio é meu`. `_authenticated.tsx`: sai o link para `/painel/plano`. `painel.plano.tsx`: só `beforeLoad: () => { throw redirect({ to: '/painel' }) }`. `painel.index.tsx`: sai o liga/desliga "Disponível agora" e chamadas a planos pagos; textos "acompanhante" → "modelo".

- [ ] **Step 4: Rodar** `npx vitest run` e `npx tsc --noEmit -p .`.

- [ ] **Step 5: Commit** — `feat: cadastro só de clientes, sem compra de plano`

---

### Task 7: Formulário do perfil sem cidade, bairro, contato e preços

**Files:**
- Modify: `src/routes/_authenticated.painel.perfil.tsx`

- [ ] **Step 1:** saem do estado inicial, do carregamento, do `payload` e do JSX: `cidade`, `bairro`, `telefone`, `whatsapp`, `preco_hora`, `preco_2h`, `preco_pernoite`, `rede_*` (e a seção de redes/contato/valores). O slug gerado vira `slugify(form.nome_exibicao)` (sem cidade). Não grave essas colunas (nem com `null`), para não apagar dados antigos.

- [ ] **Step 1b: Chave "É modelo de IA".** Só quando `useAuth().isAdmin`: na seção "Identificação", um checkbox `É modelo de IA` com a ajuda `Ligado, o perfil avisa que é personagem de IA e vende só o VIP. Desligue só para modelos reais.`; carrega de `data.ia` e entra no `payload` como `ia`. Para quem não é admin o campo não aparece e **não** entra no payload.

- [ ] **Step 2: Rodar** `npx tsc --noEmit -p .` e `npx vitest run`.

- [ ] **Step 3: Commit** — `feat: formulário do perfil só com o que vende conteúdo`

---

### Task 8: Admin cria e gerencia modelos

**Files:**
- Create: `src/lib/usePerfilDoPainel.ts`
- Modify: `src/routes/_authenticated.painel.admin.tsx`, `src/routes/_authenticated.tsx`, `src/routes/_authenticated.painel.perfil.tsx`, `src/routes/_authenticated.painel.fotos.tsx`, `src/routes/_authenticated.painel.vip.tsx`, `src/routes/_authenticated.painel.lojinha.tsx`

**Interfaces:**
- Consumes: `filtroPerfilDoPainel`, `pastaDaModelo` (Task 2).
- Produces: `usePerfilDoPainel(): { modeloId: string | null; filtro: { coluna: 'id' | 'user_id'; valor: string } | null }` — lê `modelo` da busca da URL com `useSearch({ strict: false })` e usa `useAuth()`.

- [ ] **Step 1: Hook**

```ts
import { useSearch } from '@tanstack/react-router'

import { filtroPerfilDoPainel } from '#/lib/modelo-gerenciada'
import { useAuth } from '#/lib/useAuth'

/** Perfil que as telas do painel editam: o próprio, ou a modelo do admin (?modelo=<id>). */
export function usePerfilDoPainel() {
  const { user, isAdmin } = useAuth()
  const busca = useSearch({ strict: false }) as { modelo?: unknown }
  const modeloId = isAdmin && typeof busca.modelo === 'string' && busca.modelo ? busca.modelo : null
  const filtro = user ? filtroPerfilDoPainel({ userId: user.id, isAdmin, modeloId }) : null
  return { modeloId, filtro }
}
```

- [ ] **Step 2: Telas do painel.** Em `perfil`, `fotos`, `vip`, `lojinha`: troque `.eq('user_id', user.id)` / `.eq('user_id', user!.id)` na busca do perfil por `.eq(filtro.coluna, filtro.valor)`, e inclua `filtro?.valor` nas dependências do efeito. Todo caminho de upload `${user.id}/...` vira `${pastaDaModelo(perfil)}/...` (selecione `id, user_id` no perfil carregado); em `lojinha`, `uid={user.id}` vira `uid={pastaDaModelo(perfil)}`. Em `perfil`, quando `modeloId` existe: o insert não manda `user_id` (o perfil já existe), some a seção de documentos de verificação e os aceites ficam marcados (o admin responde pela modelo). Para modelo comum nada muda.

- [ ] **Step 3: Faixa e abas.** Em `_authenticated.tsx`, com `modeloId`: mostre uma faixa `Editando: <nome> · Voltar à Moderação` (nome buscado por `id`) e, no lugar das abas de admin, as abas Perfil, Fotos, VIP e Lojinha com `search={{ modelo: modeloId }}`.

- [ ] **Step 4: Moderação.** Botão **"Nova modelo"** no topo: pede o nome (input inline), cria

```ts
const base = slugify(nome) // mesma função de painel.perfil.tsx — mova-a para src/lib/slug.ts e importe nos dois
const { data, error } = await supabase
  .from('profiles')
  .insert({ nome_exibicao: nome, slug: `${base}-${crypto.randomUUID().slice(0, 4)}`, status: 'active', plano: 'ouro', termos_aceitos_em: new Date().toISOString() })
  .select('id')
  .single()
```

  e navega para `/painel/perfil?modelo=<id>`. Junto do nome, um checkbox **"É modelo de IA"** marcado por padrão; marcado, o insert leva também `ia: true, verificado: false`. Na lista da Moderação, modelos com `ia` mostram o selo "IA" e o botão de verificar fica escondido para elas. Em `painel.lojinha`, se o perfil carregado tem `ia`, mostre só o aviso "Modelos de IA vendem só o VIP; a lojinha fica desligada." e nada mais. Em cada modelo da lista, link **"Gerenciar"** para `/painel/perfil` com `search={{ modelo: p.id }}`.

- [ ] **Step 5: Rodar** `npx tsc --noEmit -p .` e `npx vitest run`.

- [ ] **Step 6: Commit** — `feat: admin cria e gerencia modelos pelo painel`

---

### Task 9: Textos do resto do site

**Files:**
- Modify: `src/routes/termos.tsx`, `src/routes/privacidade.tsx`, `src/routes/__root.tsx`, `src/lib/cidades.ts` (se só restarem textos SEO sem uso, apagar o arquivo e o import), qualquer outro achado por `grep -rni "acompanhante\|whatsapp\|anunciante" src --include=*.tsx --include=*.ts`.

- [ ] **Step 1:** reescreva os trechos de termos/privacidade que falam de anúncio de acompanhante, contato por WhatsApp, cidades e encontros para "plataforma de venda de conteúdo digital de modelos maiores de 18 anos, administrada pelo Studio Diamond"; mantenha VIP, presentes, lojinha, pagamentos, idade mínima e privacidade de dados. `__root.tsx`: meta padrão sem "acompanhantes". Nos termos, um parágrafo: "Algumas modelos do Studio Diamond são personagens criadas por inteligência artificial. O perfil delas avisa que são personagens de IA, e todo o conteúdo delas é gerado por IA; não representam pessoas reais." Em todo o site, sai a promessa "fotos reais".
- [ ] **Step 2:** o grep acima devolve só nomes de colunas/tipos (ex.: `whatsapp: string | null` em `supabase.ts`) e nenhum texto visível.
- [ ] **Step 3: Rodar** `npx vitest run` e `npx tsc --noEmit -p .`.
- [ ] **Step 4: Commit** — `copy: textos de venda de conteúdo`

---

### Task 10: Seed de modelos de teste

**Files:**
- Modify (reescrever): `supabase/seed-teste.sql`

- [ ] **Step 1:** as 8 **modelos de IA** da ficha `docs/modelos-ia.md` — use de lá, sem mudar nada, o `slug`, o nome (`nome_exibicao`), `idade`, `signo`, `altura` (texto, ex. `'1,70'`), `biotipo`, `cabelo`, `olhos`, `bio`, `plano`, `destaque`, `vip_preco` e a categoria. Todas com `user_id` nulo, `ia true`, `status 'active'`, `verificado false`, `vip_ativo true`, `termos_aceitos_em now()`. Confira os nomes das colunas (`signo`, `biotipo`, `cabelo`, `olhos`) em `supabase/atributos.sql`/`schema.sql` antes. **Sem** `cidade`, `bairro`, `telefone`, `whatsapp`, `preco_*`, `rede_*`. Mesmo esquema do seed atual: `disable trigger trg_protect_profile` só durante o insert, `on conflict (slug) do nothing`.
- [ ] **Step 2:** fotos: capa + 5 fotos de galeria por modelo com `https://picsum.photos/seed/<slug>-<n>/600/800` (só onde ainda não há foto). Categorias como no seed atual.
- [ ] **Step 3:** VIP: 4 linhas em `vip_media` por modelo apontando para `<profile id>/exemplo-<n>.jpg` (conteúdo de verdade sobe pelo painel; a prévia desfocada usa as fotos públicas). Confira as colunas obrigatórias de `vip_media` em `supabase/vip.sql` antes.
- [ ] **Step 4:** lojinha: **nenhum item** (modelos de IA vendem só VIP). Não crie presentes nem itens.
- [ ] **Step 5:** bloco final comentado para apagar: `delete from public.profiles where ia and user_id is null and slug in ('marina-duarte','juliana-prado','bianca-lacerda','larissa-moura','sabrina-reis','carol-vasques','helena-kato','yasmin-alves');`. No topo do arquivo, comentário dizendo que as fichas e os textos para gerar as imagens estão em `docs/modelos-ia.md`, e que as fotos `picsum` são só provisórias até o admin subir as imagens pelo painel.
- [ ] **Step 6: Commit** — `chore(sql): seed de modelos de teste para venda de conteúdo`

---

### Task 11: Conferência final

- [ ] `npx tsc --noEmit -p .` limpo e `npx vitest run` todo verde.
- [ ] Navegador local (`dev`, porta 3777): home sem cidades e sem filtro Valor; card sem local/preço; `/acompanhantes/<slug>` → `/modelos/<slug>`; `/cidade/sao-paulo` → `/`; `/anuncie` → `/`; perfil sem WhatsApp/redes/local/preços; topo sem "Anunciar"; `/auth` só cliente; entrada 18+ ok.
- [ ] Painel do admin (precisa de login admin do dono): "Nova modelo" e "Gerenciar" — se não houver como logar, registrar como não verificado.
- [ ] Relatar ao dono: rodar `supabase/venda-conteudo.sql` e depois `supabase/seed-teste.sql` no SQL Editor.
