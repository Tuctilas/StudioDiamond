# Lojinha da modelo (venda e leilão) — design

Data: 2026-12-05 · Projeto: StudioDiamond · Status: aguardando aprovação do dono

## Intenção

O dono quer que cada modelo tenha uma **Lojinha** dentro do perfil para vender itens
pessoais (sapato, calcinha, o que ela quiser), por **preço fixo** ou em **leilão** com
lances. O objetivo é deixar o perfil mais divertido, render um dinheiro extra para a modelo
e receita para o site, no mesmo espírito do VIP e dos presentes que já existem.

## Objetivos

- A modelo cadastra, edita, pausa e acompanha os próprios itens pelo painel.
- O cliente compra ou dá lance na aba "Lojinha" do perfil, e paga por Pix dentro do site.
- O dinheiro passa pelo site (Pix Asaas), com a mesma taxa do VIP, e fica retido até a
  entrega (proteção contra golpe).
- Leilão justo: lance mínimo crescente, sem vitória no último segundo e com segunda
  chance quando o vencedor não paga.

## Fora do escopo (primeira versão)

- Cálculo de frete no site (a modelo inclui no preço ou combina com o cliente).
- Avaliações ou notas de compra.
- Devolução e estorno automáticos (o admin estorna pela Asaas quando preciso, como hoje).
- Notificações por e-mail ou push. Os avisos aparecem no site, no painel e na área do
  cliente.
- Lance automático ("até R$ X").

## Antiobjetivos (o que faria isso fracassar mesmo "funcionando")

- Qualquer caminho em que o item é marcado como pago, ou o dinheiro entra na carteira, sem
  pagamento confirmado pelo webhook da Asaas.
- Endereço do cliente visível para outra pessoa além da modelo dona do item, ou guardado
  depois da entrega.
- Foto explícita ou item ilegal publicado sem passar pela moderação.
- Um lance, ou uma compra, que passe por cima de outro por corrida (dois clientes ao mesmo
  tempo).
- Telefone, @ ou link nas descrições ou recados para tirar a venda do site (mesma regra
  `sanitizarRecado` dos presentes).

## Restrições (do projeto atual)

- Stack: TanStack Start + React 19 + Tailwind v4, Supabase (Postgres + RLS + Storage +
  Edge Functions em Deno), deploy Cloudflare Workers. Testes com Vitest + jsdom.
- O pagamento reaproveita a Edge Function `asaas-criar-cobranca` com um novo
  `tipo: 'loja'`, e o `asaas-webhook` chama uma nova `confirmar_pedido_loja(p_payment_id,
  p_valor_pago)`, no-op quando o pagamento não é dela. Mesmo padrão de
  `confirmar_presente`: idempotente e confere o valor pago contra o cobrado.
- Taxa: a mesma regra do VIP e dos presentes. 15% para Ouro e Diamante, 0% para Ruby.
  **Só modelos Ouro, Diamante ou Ruby podem vender** (mesma regra dos presentes).
- Carteira: `wallet_entries` já tem o status `pendente`, e o saque só soma `confirmado`.
  O crédito da venda entra como **pendente** e vira **confirmado** na liberação.
- 18+: compra e lance exigem conta logada. Quem paga confirma a idade pela data de
  nascimento no servidor, como nos presentes.
- Ações de servidor (lance, fechar leilão, liberar dinheiro) vivem em funções Postgres
  `security definer` com checagem de dono e cliente, nunca em update direto pelo
  navegador. O RLS bloqueia escrita direta nas tabelas de pedido e de lance.
- As tarefas com hora marcada (encerrar leilões, vencer o prazo de 24h, liberar após 7
  dias) rodam por **pg_cron** (extensão disponível no projeto, ainda não ligada; ligar faz
  parte da entrega). Como defesa, a tela sempre trata como encerrado o leilão cujo
  `termina_em` já passou, mesmo que o cron atrase.

## Abordagens consideradas

- **A. Tudo pelo site (escolhida pelo dono).** Pix na compra e no fim do leilão, dinheiro
  retido até a entrega, taxa do site. Mais segura e com receita, porém maior (≈3–4 dias).
- **B. Só vitrine.** Mostra item, maior lance e cronômetro, e a modelo fecha pelo
  WhatsApp. Rápida, mas sem receita e sem garantia ao cliente. Descartada pelo dono.
- **C. Leilão com pré-autorização do valor no lance.** Garante o pagamento, mas o Pix não
  tem pré-autorização e cartão traria outra integração. Descartada.

## Como funciona (decidido com o dono)

### Item

- Campos: até 4 fotos, nome, descrição, modo (`fixo` ou `leilao`), quantidade (só no fixo;
  leilão é sempre 1) e entrega aceita (`encontro`, `correios` ou as duas, pelo menos uma).
- Preço fixo: `preco`. Leilão: `lance_inicial` e `termina_em` (de 1 a 7 dias a partir da
  publicação, escolha da modelo).
- Status: `rascunho` → `em_analise` → `ativo` (aprovado pelo admin) | `recusado`;
  `pausado` pela modelo; `vendido` / `encerrado` pelo sistema. Editar foto, nome ou
  descrição de um item ativo volta para `em_analise`. Não dá para editar nada de um leilão
  com lance.
- As fotos ficam num bucket público `loja-itens`, na pasta do dono (mesmo padrão das
  fotos de perfil). As fotos de itens não aprovados não aparecem no perfil. A listagem
  pública só mostra `ativo`, `vendido` e `encerrado` (os dois últimos com selo, por 7
  dias).

### Compra por preço fixo

1. O cliente toca em Comprar, escolhe a entrega e, se for Correios, informa o endereço.
   Depois informa nome, CPF e data de nascimento, como no Pix do VIP.
2. Cria o pedido `aguardando_pagamento` e **reserva uma unidade por 30 minutos**. Se não
   pagar, a reserva cai sozinha (cron).
3. Webhook confirmado → pedido `pago`, estoque baixa, crédito **pendente** na carteira
   (líquido de taxa).

### Leilão

- Lance: logado, maior que `max(lance_inicial, maior_lance + R$ 5)`. A modelo não dá lance
  nos próprios itens. Função `dar_lance(item, valor)` com `for update` no item, para dois
  lances simultâneos não passarem um por cima do outro.
- Antissniping: um lance nos últimos 5 minutos empurra `termina_em` para agora + 5 min.
- Quem foi superado vê "Seu lance foi superado" no item e na área "Meus lances".
- Encerramento (cron ou leitura): o maior lance vira pedido `aguardando_pagamento`, com
  **24h** para pagar. O vencedor escolhe a entrega no momento do pagamento.
- Não pagou em 24h: o pedido é `cancelado` e o próximo maior lance de **outro cliente**
  ganha 24h. Acabaram os lances: item `encerrado`, sem venda.

### Depois do pagamento

- A modelo vê o pedido no painel (item, valor, entrega, endereço se for Correios) e marca
  `enviado` (com código de rastreio, opcional no "encontro") e depois `entregue`.
- O cliente vê em "Minhas compras" e pode tocar em **"Recebi"**.
- Liberação do dinheiro: ao "Recebi" ou **7 dias depois de `enviado`**, o que vier
  primeiro. O crédito `pendente` vira `confirmado`. Se a modelo nunca marcar enviado, o
  dinheiro fica retido e o admin decide (estorno manual).
- Na liberação, o endereço do pedido é apagado (`null`).

### Moderação

- A tela do admin ganha a fila "Itens da lojinha" (aprovar ou recusar com motivo), no
  mesmo lugar onde ele aprova perfis hoje.

## Telas

- **Perfil → aba "Lojinha"** (depois de Elogios e antes de Presentes; só aparece se a
  modelo pode vender e tem pelo menos um item visível). Grade de cards: foto, nome,
  preço ou "LEILÃO · R$ maior lance · N lances · ⏱ tempo", e o botão Comprar ou Dar lance.
  O item abre num painel com fotos, descrição, entrega aceita e histórico de lances
  (apelido mascarado, "J•••a", valor e hora).
- **Painel da modelo → "Lojinha"**: lista dos itens com status, botão "Novo item",
  formulário e aba de pedidos.
- **Área do cliente**: "Minhas compras" e "Meus lances", ao lado de "Minhas assinaturas".
- **Admin**: fila de aprovação de itens e lista de pedidos.

## Casos de borda (decisões do construtor, marcadas para o dono conferir)

- **Validade do Pix:** a cobrança Asaas é criada com vencimento no fim da janela (30 min
  no fixo, 24h no leilão). Quando um pedido é cancelado (reserva caiu, prazo venceu), o
  sistema também cancela a cobrança na Asaas (`DELETE /payments/{id}`), quando ainda der.
- **Pagamento que chega para pedido cancelado** (Pix atrasado ou em dobro): nunca credita a
  carteira. O pedido fica `pago_cancelado` e entra na lista do admin como "estornar". Exceção
  no preço fixo: se ainda houver estoque, o pedido é aceito normalmente.
- **Taxa congelada no pedido:** o percentual (15 ou 0) é lido no plano da modelo quando o
  pedido é criado e gravado nele. Mudar de plano depois não altera pedidos em andamento. A
  taxa incide só sobre o valor do item.
- **Estorno:** o admin tem o botão "Estornar" no pedido (ele estorna na Asaas, como hoje, e
  marca no site). O pedido vira `estornado` e o crédito pendente vira `rejeitado`. O
  webhook `PAYMENT_REFUNDED` faz o mesmo sozinho.
- **Modelo perde o plano que permite vender:** os itens somem da vitrine (sem compras nem
  lances novos), mas pedidos pagos e leilões que já têm lance terminam normalmente.
- **Pausar ou editar com pedido em andamento:** pausar só tira o item da vitrine, e os
  pedidos e a janela de 24h do vencedor continuam. Leilão com lance não pode ser pausado
  nem editado.
- **Endereço:** fica só no pedido, legível pela modelo dona e pelo admin (RLS), e é apagado
  na liberação ou no estorno.
- **"Entrego no encontro":** depois do pagamento, o cliente vê o botão de WhatsApp da modelo
  no pedido para combinar (o mesmo contato que já é público no perfil, então não conflita
  com a regra anti-telefone, que vale para descrições e recados). A modelo marca direto
  como `entregue`. O prazo de 7 dias conta a partir de `enviado` ou `entregue`, o que vier
  primeiro.
- **Segunda chance no leilão:** quem não pagou fica fora para sempre daquele item. O próximo
  paga **o próprio maior lance**.
- **pg_cron:** ligar a extensão e criar o job no banco de produção é feito na publicação, com
  o ok do dono no momento (como foi com a coluna "Disponível agora").

## Ficou para quem construir decidir

- O layout exato das telas, seguindo o visual atual (preto e dourado, cards `vidro`,
  abas cápsula).
- Os nomes das tabelas e funções (sugestão: `loja_itens`, `loja_lances`, `loja_pedidos`,
  `dar_lance`, `confirmar_pedido_loja`, `processar_lojinha`).
- Como atualizar o cronômetro e o maior lance na tela (atualizar ao abrir e a cada 15 s
  com a aba visível basta; realtime é opcional).
- A divisão em etapas da entrega (sugestão: 1) itens e moderação, 2) preço fixo com Pix,
  3) leilão, 4) liberação, cron e área do cliente).
