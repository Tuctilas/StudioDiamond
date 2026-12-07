# Studio Diamond só para venda de conteúdo — design

Data: 2026-12-07 · Projeto: StudioDiamond · Status: aprovado pelo dono (07/12)

## Intenção

O site deixa de ser vitrine de acompanhantes e vira **venda de conteúdo** das modelos do
Studio: assinatura VIP, presentes e lojinha. Quem cria e cuida das modelos é **só o admin**.
Por isso não há mais contato direto (WhatsApp, redes), cidade, bairro, preço de encontro
nem cadastro aberto de modelos. Para testar, o admin gera algumas modelos fictícias por SQL.

## Decisões do dono

| Tema | Decisão |
| --- | --- |
| Quem cria as modelos | Só o admin. Sai o "Anunciar" e a compra de plano pela modelo. |
| Modelos de teste | Script SQL (`supabase/seed-teste.sql`) rodado no SQL Editor. |
| Sai do site | Cidades e bairro; preço hora/2h/pernoite e "Disponível agora"; WhatsApp e redes. |
| Fica no site | Aba Elogios, entrega "em mãos" da lojinha, ficha física e fetiches. |
| Endereço do perfil | `/modelos/<slug>`; `/acompanhantes/<slug>` redireciona. |

## Objetivos

1. **Textos e endereços.** "Acompanhante(s)" vira "modelo(s)" / "conteúdo exclusivo" em
   todo o site visível (home, títulos, meta/OG, JSON-LD, termos, privacidade, sitemap,
   painel). Rotas novas `/modelos` (lista) e `/modelos/$slug` (perfil). `/acompanhantes`,
   `/acompanhantes/$slug` e `/cidade/$cidade` redirecionam (`/cidade/*` → `/`).
2. **Sem cidade e bairro.** Sai a escolha de cidade da home, o filtro de cidade, as páginas
   por cidade, o local no card, no topo do perfil, na ficha e no formulário do perfil.
3. **Sem preço de encontro e sem "Disponível agora".** Saem do card, do topo do perfil, do
   formulário e do painel. O card mostra "VIP R$ X/mês" quando a modelo tem VIP ativo.
4. **Sem contato.** Sai o botão de WhatsApp (topo e barra fixa), os ícones de redes e os
   campos de telefone, WhatsApp e redes do formulário. A barra fixa do perfil fica com as
   ações de venda (VIP / Presente).
5. **Só o admin cria e cuida das modelos.**
   - Sai a página `/anuncie` (redireciona para `/`), o botão "Anunciar" do topo, o card
     "Seu perfil aqui" e `/painel/plano`. O cadastro (`/auth`) fica só para clientes.
   - Na Moderação: botão **"Nova modelo"** (cria perfil sem conta própria,
     `user_id = null`, `status = 'active'`, `plano = 'ouro'`) e, em cada modelo,
     **"Gerenciar"**, que abre Perfil, Fotos, VIP e Lojinha dela no painel com
     `?modelo=<id>` e uma faixa "Editando: <nome> · Voltar à Moderação".
   - As contas de modelo que já existem continuam editando o próprio perfil como hoje.
6. **Pasta da modelo no Storage.** Os arquivos de uma modelo ficam na pasta
   `coalesce(user_id, id)` do perfil (a conta dela, ou o id do perfil para as modelos do
   admin). SQL novo `supabase/venda-conteudo.sql`:
   - admin envia/atualiza/apaga em qualquer pasta de `profile-photos`, `vip-conteudo` e
     `loja-itens`;
   - leitura do `vip-conteudo` também libera o assinante ativo quando a pasta é o **id do
     perfil**;
   - `proteger_item_loja` valida as fotos contra a pasta `coalesce(user_id, id)`.
7. **Modelos de teste.** `supabase/seed-teste.sql` reescrito: 8 modelos fictícias
   (`slug` `teste-*`), sem conta, sem WhatsApp/redes/cidade/preço, com capa e galeria de
   exemplo, VIP ligado e itens ativos na lojinha. Bloco final para apagar tudo.

## Modelos de IA (decidido em 07/12, depois da aprovação)

O dono quer modelos padrão geradas por IA para movimentar o site, **só para vendas**.

- Coluna nova `profiles.ia boolean not null default false` (em `venda-conteudo.sql`).
- **Identificação discreta, ligada por uma chave.** A chave "É modelo de IA" (`ia`) fica no
  formulário do perfil e só o admin a vê. Ligada: selo pequeno "Modelo de IA" ao lado do
  nome no perfil, a linha "Personagem criada por inteligência artificial. Todo o conteúdo é
  gerado por IA." e uma nota curta "Conteúdo gerado por IA." junto do botão de assinar o VIP.
  **Na vitrine não há selo.** Com `ia` ligada a modelo nunca mostra o selo de verificada.
  Some do site a promessa "fotos reais".
- A chave existe para separar modelos reais de modelos de IA. O dono foi avisado de que
  desligá-la numa personagem de IA é propaganda enganosa e fica sob responsabilidade dele.
- **Só VIP:** sem presentes e sem lojinha (abas, botões e barra fixa escondem essas ações;
  no painel, a Lojinha de uma modelo de IA mostra que ela não vende itens).
- Na Moderação, "Nova modelo" tem a opção "É modelo de IA" (marcada por padrão).
- O seed cria **8 modelos de IA** (`teste-*`), sem verificado, com VIP ligado e sem itens
  na lojinha. As imagens de verdade o admin sobe pelo painel; elas devem ter aparência
  claramente adulta e não imitar pessoa real.
- Termos de uso ganham um parágrafo dizendo que há personagens de IA, sempre identificadas.

## Ajuste em relação ao que foi apresentado

Foi dito que "vender deixa de depender do plano". A regra "só Ouro, Diamante ou Ruby
vendem" está no banco (`pode_vender`, `confirmar_pagamento_vip`, taxas) e nas funções de
pagamento. Para não mexer no fluxo de dinheiro, o plano continua decidindo a venda, mas
**quem decide o plano é só o admin**, e toda modelo criada pelo admin nasce **Ouro** (vende,
com taxa de 15%). Plano dado pelo admin não expira (`plano_expira` fica nulo).

## Fora do escopo

- Apagar colunas do banco (cidade, bairro, preços, WhatsApp, redes): elas só deixam de
  aparecer. Nada se perde.
- Criar login para as modelos do admin.
- Mudar taxas, carteira, saques, presentes, VIP ou lojinha além do que está acima.
- Deploy: só quando o dono pedir.

## Antiobjetivos

- Assinante sem assinatura ativa conseguindo ler arquivo do `vip-conteudo`.
- Usuário que não é admin enviando arquivo na pasta de outra modelo.
- Link antigo `/acompanhantes/<slug>` quebrando (deve redirecionar).
- Modelo que já tem conta perdendo acesso ao próprio painel.

## Conferência

- Testes existentes atualizados e suíte inteira passando; `tsc` limpo.
- Navegador local: home sem cidade, card sem preço/local, perfil em `/modelos/<slug>` sem
  WhatsApp/redes, redirecionamentos, entrada 18+ e painel do admin com "Nova modelo" e
  "Gerenciar".
- O SQL novo e o seed são entregues para o dono rodar no SQL Editor (não há chave de
  serviço local).
