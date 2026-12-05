# Restauração visual — Início "Palco" + Perfil "Clube"

Data: 2026-12-05 · Protótipo de referência: branch `prototipo/visual` (`npm run prototipo`)

## Intenção

Renovar o visual do Studio Diamond sem perder a essência (preto/grafite + dourado,
Playfair + Inter, o palco com a moça dançando, clima de luxo) e deixar o site
confortável em qualquer aparelho: celular em pé e deitado, tablet e computador.
O site mistura anúncio de acompanhantes (contato direto) com assinatura de
conteúdo VIP, por isso o perfil passa a dar mais destaque à assinatura.

## Decisões do dono

- **Início = estilo A "Palco"** do protótipo.
- **Perfil = estilo C "Clube"** do protótipo.
- O fundo da moça dançando tem que funcionar em qualquer tela.

## Metas

- Nenhuma página transborda para os lados de 320 px a 1440 px+.
- Dançarina inteira em qualquer proporção de tela.
- Alvos de toque com pelo menos 40 px no celular; nenhum texto menor que 11 px.
- Campos com 16 px no celular (o iPhone não dá zoom sozinho) e mais contraste.

## Fora do escopo

- Painel da modelo/cliente (só o menu dele, ver abaixo), páginas de termos/privacidade.
- Novas funções de negócio: favoritos, "online agora", notas/estrelas, planos de
  3/6 meses. O protótipo mostrava, mas **não existem no banco**; o perfil usa só
  dados reais.

## Anti-metas

- Não pode virar "outro site": paleta, fontes, logo e palco continuam.
- Não pode esconder o WhatsApp nem os preços, que são o principal para quem anuncia.
- Não mexer em pagamentos, Supabase ou lógica de assinatura: só apresentação.

## Abordagens consideradas

1. **A · Palco** — essência atual refinada. Escolhido para o Início.
2. **B · Vitrine** — catálogo primeiro (busca no topo, "online agora"). Descartado.
3. **C · Clube** — assinatura em primeiro plano. Escolhido para o Perfil.

## O que muda

### Global (todas as páginas)
- **Fundo:** vídeo vertical deixa de ser esticado até cobrir a largura. Em telas mais
  largas que 9:16 fica na altura da tela, centralizado, laterais esfumadas (máscara)
  na névoa dourada; em celular em pé continua cobrindo tudo.
- **Campos:** estilo único (borda dourada suave, fundo vidro, foco com halo),
  16 px no celular e 14 px a partir de 768 px. Mantém a correção de altura já no ar.
- **Cabeçalho:** 64 px no celular / 80 px no PC, botões com 40 px+.
- **Menu inferior no celular** (só < 768 px): Início, Anunciar, Conta
  (Conta = painel se logado, senão Entrar). *Escolha minha:* sem "Buscar"/"VIP",
  que não têm página própria hoje.
- Rodapé com links de 40 px de altura e espaço para o menu inferior.
- **Painel:** os botões do menu viram uma linha que rola para o lado no celular
  (em vez de quebrar em 4 linhas).

### Início (A · Palco)
- Título centralizado maior, subtítulo legível (15 px).
- Cidades em botões de 42 px que rolam para o lado no celular e quebram centralizados no PC.
- Filtros: barra lateral no PC (como hoje); no celular, botão "Filtros (n)" que
  abre uma folha de baixo para cima com os mesmos blocos.
- Cards: selo do plano 11 px, selo "verificado" ao lado do nome, bairro + UF e preço
  no rodapé do card. Grade 2 → 3 → 4 colunas.

### Perfil (C · Clube, com dados reais)
- **Topo:** faixa de capa (a foto/vídeo de capa ampliada e escurecida) + foto
  redonda com anel dourado + nome, verificado, selo do plano, bairro · cidade.
- **Números:** fotos, vídeos e elogios (contagens reais).
- **Preços** 1h / 2h / pernoite logo abaixo (do perfil real; o protótipo C não tinha).
- **Ações:** WhatsApp (principal) e Presente (se o plano permite); no celular o
  WhatsApp fica fixo embaixo, acima do menu inferior.
- **Cartão VIP** no estilo Clube, com o preço mensal real e o fluxo de assinatura/Pix
  que já existe (`VipArea`), só reestilizado.
- **Abas:** Fotos · VIP · Sobre · Elogios (+ Presentes, só se o plano permite).
  "Sobre" junta bio, características, fetiches, observações e redes sociais.

## Fica com quem implementar
- Detalhes de espaçamento e tamanho dentro do que o protótipo mostra.
- Como dividir `acompanhantes.$slug.tsx` em componentes.
- Verificar em 320, 390, 768, 1024, 1440 px e no celular deitado antes do deploy.
