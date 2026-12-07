-- ============================================================
--  SEED DE TESTE — as 8 modelos de IA do Studio Diamond, para
--  experimentar a vitrine, filtros, planos/selos e a assinatura VIP.
--  As fichas e os textos para gerar as imagens estão em
--  docs/modelos-ia.md (este seed usa exatamente aqueles dados).
--  As fotos picsum.photos são só provisórias, até o admin subir as
--  imagens reais pelo painel.
--  Rode depois de venda-conteudo.sql (coluna `ia`).
--  Idempotente (slugs fixos). Para remover, veja o bloco no final.
--
--  Sem login (user_id nulo), ia = true, verificado = false.
--  Sem cidade/bairro/telefone/whatsapp/preços/redes, sem lojinha e
--  sem presentes: modelos de IA vendem só o VIP.
--
--  OBS: o trigger protect_profile força status=pending / destaque=false
--  quando quem insere não é admin (no SQL Editor auth.uid() é nulo).
--  Por isso desabilitamos o trigger só durante o insert dos perfis.
--  plano_rank é coluna GERADA — não entra no insert.
-- ============================================================

alter table public.profiles disable trigger trg_protect_profile;

-- Remove os modelos de teste do seed antigo (perfis falsos "verificados",
-- slugs teste-*). Fotos, categorias, fetiches, mídia VIP etc. caem em cascata
-- (FKs on delete cascade em profiles).
delete from public.profiles where user_id is null and slug like 'teste-%';

insert into public.profiles
  (slug, nome_exibicao, idade, signo, altura, biotipo, cabelo, olhos, bio,
   status, plano, verificado, destaque, ia,
   vip_ativo, vip_preco, termos_aceitos_em)
values
  ('marina-duarte','Marina Duarte',26,'Leão','1,70','Atlética',
   'Castanho-escuro, longo, ondulado, repartido de lado','Castanhos',
   'Personagem de IA do Studio. Elegante, confiante e apaixonada por ensaios à luz dourada. Os melhores estão no VIP.',
   'active','ruby',false,true,true, true, 89, now()),
  ('juliana-prado','Juliana Prado',24,'Gêmeos','1,65','Magra',
   'Preto, liso, na altura dos ombros, com franja reta','Castanho-escuros',
   'Personagem de IA do Studio. Moderna, divertida e cheia de estilo. Ensaios novos toda semana no VIP.',
   'active','diamante',false,false,true, true, 59, now()),
  ('bianca-lacerda','Bianca Lacerda',28,'Libra','1,72','Curvilínea',
   'Loiro mel, longo, liso, com volume nas pontas','Verdes',
   'Personagem de IA do Studio. Sofisticada e sensual, adora vestidos de festa e luz de hotel. Conteúdo completo no VIP.',
   'active','diamante',false,true,true, true, 79, now()),
  ('larissa-moura','Larissa Moura',25,'Aquário','1,63','Mignon',
   'Loiro platinado, curto, corte chanel reto','Azuis',
   'Personagem de IA do Studio. Ousada, urbana e com um toque rock. Os ensaios mais livres estão no VIP.',
   'active','ouro',false,false,true, true, 49, now()),
  ('sabrina-reis','Sabrina Reis',27,'Escorpião','1,68','Curvilínea',
   'Castanho com luzes caramelo, longo e cacheado (cachos definidos)','Castanho-mel',
   'Personagem de IA do Studio. Calor latino, praia e pôr do sol. Os ensaios completos estão no VIP.',
   'active','ouro',false,false,true, true, 69, now()),
  ('carol-vasques','Carol Vasques',25,'Áries','1,67','Esguia',
   'Ruivo acobreado, longo, ondulado','Verdes',
   'Personagem de IA do Studio. Ruiva, romântica e de sardas. Os ensaios mais íntimos estão no VIP.',
   'active','ouro',false,false,true, true, 59, now()),
  ('helena-kato','Helena Kato',29,'Virgem','1,64','Magra',
   'Preto, liso, muito longo, até a cintura','Castanho-escuros, amendoados',
   'Personagem de IA do Studio. Brasileira de descendência japonesa, minimalista e refinada. Ensaios exclusivos no VIP.',
   'active','diamante',false,false,true, true, 79, now()),
  ('yasmin-alves','Yasmin Alves',24,'Sagitário','1,74','Atlética',
   'Crespo natural, volumoso, castanho-escuro','Castanho-escuros',
   'Personagem de IA do Studio. Alta, marcante e alegre, brilha em qualquer ensaio. Tudo no VIP.',
   'active','ruby',false,false,true, true, 89, now())
on conflict (slug) do nothing;

alter table public.profiles enable trigger trg_protect_profile;

-- Fotos provisórias (picsum): capa + 5 de galeria por modelo,
-- só para quem ainda não tem nenhuma foto.
insert into public.profile_photos (profile_id, url, is_capa, ordem)
select p.id,
       'https://picsum.photos/seed/' || p.slug || '-' || n.n || '/600/800',
       n.n = 1,
       n.n - 1
from public.profiles p
cross join generate_series(1, 6) as n(n)
where p.ia and p.user_id is null
  and p.slug in ('marina-duarte','juliana-prado','bianca-lacerda','larissa-moura',
                 'sabrina-reis','carol-vasques','helena-kato','yasmin-alves')
  and not exists (select 1 from public.profile_photos pp where pp.profile_id = p.id);

-- Categorias.
insert into public.profile_categories (profile_id, category_id)
select p.id, c.id
from public.profiles p
join (values
  ('marina-duarte','morenas'),
  ('juliana-prado','morenas'),
  ('bianca-lacerda','loiras'),
  ('larissa-moura','loiras'),
  ('sabrina-reis','latinas'),
  ('carol-vasques','ruivas'),
  ('helena-kato','orientais'),
  ('yasmin-alves','negras')
) as v(slug, categoria) on v.slug = p.slug
join public.categories c on c.slug = v.categoria
on conflict (profile_id, category_id) do nothing;

-- Conteúdo VIP: 4 linhas por modelo apontando para <id>/exemplo-<n>.jpg
-- no bucket privado. Os arquivos não existem aqui — o conteúdo de verdade
-- sobe pelo painel (a prévia desfocada usa as fotos públicas).
insert into public.vip_media (profile_id, path, tipo, ordem)
select p.id, p.id::text || '/exemplo-' || n.n || '.jpg', 'image', n.n - 1
from public.profiles p
cross join generate_series(1, 4) as n(n)
where p.ia and p.user_id is null
  and p.slug in ('marina-duarte','juliana-prado','bianca-lacerda','larissa-moura',
                 'sabrina-reis','carol-vasques','helena-kato','yasmin-alves')
  and not exists (select 1 from public.vip_media vm where vm.profile_id = p.id);

-- ============================================================
--  PARA REMOVER AS MODELOS DE TESTE depois (rode só este bloco):
--    delete from public.profiles
--    where user_id is null and slug like 'teste-%';
--    delete from public.profiles
--    where ia and user_id is null
--      and slug in ('marina-duarte','juliana-prado','bianca-lacerda','larissa-moura',
--                   'sabrina-reis','carol-vasques','helena-kato','yasmin-alves');
--  (fotos, categorias, mídia VIP e assinaturas caem em cascata.)
-- ============================================================
