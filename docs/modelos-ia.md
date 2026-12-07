# Modelos de IA do Studio Diamond — fichas fixas

Estas 8 personagens são criadas por IA. A ficha de cada uma é **fixa**: use sempre o mesmo
texto-base para gerar as imagens, e só troque a parte de **cena** (roupa, lugar, luz). Assim o
rosto e o corpo não mudam de uma foto para outra. O seed (`supabase/seed-teste.sql`) usa
exatamente estes dados (idade, altura, biotipo, cabelo, olhos, signo, categoria e bio).

## Regras para todas

- **Aparência claramente adulta**, de 20 e poucos anos para cima. Nunca traços infantis,
  uniforme escolar, bichinhos de pelúcia ou qualquer coisa que sugira menor de idade.
- **Ninguém real:** não use nome de famosa, de influenciadora ou foto de pessoa real como
  referência.
- **Consistência:** gere primeiro o retrato de estúdio (cena 1). Escolha o melhor e use essa
  imagem como referência de personagem nas próximas (recurso "character reference",
  "image prompt" ou "face reference" do seu gerador), sempre com o mesmo texto-base.
- **Formato:** retrato vertical **3:4** (é o formato do card e da galeria). Para a faixa de
  capa do perfil, gere também uma **16:9** horizontal.
- **Texto-base em inglês:** os geradores entendem melhor. Monte assim:
  `[texto-base da modelo], [cena], [estilo de foto]`.
- **Estilo de foto (igual para todas):**
  `professional photoshoot, 85mm lens, shallow depth of field, soft cinematic lighting, warm gold and deep burgundy color grading, high detail skin texture, photorealistic`
- **Prompt negativo (igual para todas):**
  `child, teen, young-looking, school uniform, cartoon, anime, deformed hands, extra fingers, distorted face, watermark, text, logo, celebrity likeness, blurry`

## Cenas (troque só esta parte)

1. **Retrato de estúdio (referência):** `studio portrait, plain dark charcoal background, looking at camera, subtle smile, black fitted top`
2. **Ensaio fashion:** `fashion editorial, elegant black evening dress, luxury hotel suite with gold details, standing by the window at night`
3. **Praia:** `golden hour on a tropical beach, stylish one-piece swimsuit, wind in the hair, walking along the shore`
4. **Noite:** `upscale lounge bar, satin slip dress, holding a glass of champagne, bokeh city lights behind`
5. **Casual em casa:** `cozy modern apartment, oversized knit sweater, sitting on a velvet sofa, morning sunlight`
6. **Capa 16:9:** `wide cinematic banner shot, three-quarter body, dark luxurious interior with warm gold accents, space on the left side for text`

---

## 1. Marina Duarte

- **Slug:** `marina-duarte` · **Categoria:** Morenas · **Plano:** Ruby · **Destaque:** sim
- **Idade:** 26 · **Signo:** Leão · **Altura:** 1,70 · **Biotipo:** Atlética
- **Pele:** morena clara, bronzeada · **Cabelo:** castanho-escuro, longo, ondulado, repartido de lado · **Olhos:** castanhos
- **Marcas fixas:** pinta pequena acima do lábio, lado esquerdo; brinco de argola dourado fino
- **Estilo:** elegante e confiante; dourado, preto e vinho
- **Bio:** Personagem de IA do Studio. Elegante, confiante e apaixonada por ensaios à luz dourada. Os melhores estão no VIP.
- **VIP:** R$ 89/mês
- **Texto-base:** `Marina, a 26-year-old Brazilian woman, light tan olive skin, long dark brown wavy hair with a side part, warm brown eyes, small beauty mark above the left side of her upper lip, athletic toned build, 1.70 m tall, thin gold hoop earrings, confident elegant expression`

## 2. Juliana Prado

- **Slug:** `juliana-prado` · **Categoria:** Morenas · **Plano:** Diamante · **Destaque:** não
- **Idade:** 24 · **Signo:** Gêmeos · **Altura:** 1,65 · **Biotipo:** Magra
- **Pele:** oliva · **Cabelo:** preto, liso, na altura dos ombros, com franja reta · **Olhos:** castanho-escuros
- **Marcas fixas:** tatuagem fina de constelação no pulso direito
- **Estilo:** moderno e divertido; preto, branco e prata
- **Bio:** Personagem de IA do Studio. Moderna, divertida e cheia de estilo. Ensaios novos toda semana no VIP.
- **VIP:** R$ 59/mês
- **Texto-base:** `Juliana, a 24-year-old Brazilian woman, olive skin, straight black shoulder-length hair with straight blunt bangs, dark brown eyes, slim build, 1.65 m tall, fine-line constellation tattoo on her right wrist, playful modern expression`

## 3. Bianca Lacerda

- **Slug:** `bianca-lacerda` · **Categoria:** Loiras · **Plano:** Diamante · **Destaque:** sim
- **Idade:** 28 · **Signo:** Libra · **Altura:** 1,72 · **Biotipo:** Curvilínea
- **Pele:** clara · **Cabelo:** loiro mel, longo, liso, com volume nas pontas · **Olhos:** verdes
- **Marcas fixas:** colar de corrente dourada fina com pingente de gota
- **Estilo:** sofisticado; nude, champanhe e dourado
- **Bio:** Personagem de IA do Studio. Sofisticada e sensual, adora vestidos de festa e luz de hotel. Conteúdo completo no VIP.
- **VIP:** R$ 79/mês
- **Texto-base:** `Bianca, a 28-year-old Brazilian woman, fair skin, long straight honey blonde hair with soft volume at the ends, green eyes, curvy hourglass figure, 1.72 m tall, thin gold chain necklace with a small teardrop pendant, sophisticated sensual expression`

## 4. Larissa Moura

- **Slug:** `larissa-moura` · **Categoria:** Loiras · **Plano:** Ouro · **Destaque:** não
- **Idade:** 25 · **Signo:** Aquário · **Altura:** 1,63 · **Biotipo:** Mignon
- **Pele:** clara, com sardas leves no nariz · **Cabelo:** loiro platinado, curto, corte chanel reto · **Olhos:** azuis
- **Marcas fixas:** piercing pequeno de argola prateada no nariz, lado direito
- **Estilo:** urbano e ousado; preto, prata e couro
- **Bio:** Personagem de IA do Studio. Ousada, urbana e com um toque rock. Os ensaios mais livres estão no VIP.
- **VIP:** R$ 49/mês
- **Texto-base:** `Larissa, a 25-year-old Brazilian woman, fair skin with light freckles across the nose, platinum blonde straight chin-length bob haircut, blue eyes, petite build, 1.63 m tall, small silver hoop nose piercing on the right side, bold edgy expression`

## 5. Sabrina Reis

- **Slug:** `sabrina-reis` · **Categoria:** Latinas · **Plano:** Ouro · **Destaque:** não
- **Idade:** 27 · **Signo:** Escorpião · **Altura:** 1,68 · **Biotipo:** Curvilínea
- **Pele:** bronzeada · **Cabelo:** castanho com luzes caramelo, longo e cacheado (cachos definidos) · **Olhos:** castanho-mel
- **Marcas fixas:** tatuagem pequena de flor de hibisco no tornozelo esquerdo
- **Estilo:** quente e tropical; terracota, coral e dourado
- **Bio:** Personagem de IA do Studio. Calor latino, praia e pôr do sol. Os ensaios completos estão no VIP.
- **VIP:** R$ 69/mês
- **Texto-base:** `Sabrina, a 27-year-old Brazilian Latina woman, sun-kissed tan skin, long defined curly brown hair with caramel highlights, honey brown eyes, curvy figure, 1.68 m tall, small hibiscus flower tattoo on her left ankle, warm magnetic expression`

## 6. Carol Vasques

- **Slug:** `carol-vasques` · **Categoria:** Ruivas · **Plano:** Ouro · **Destaque:** não
- **Idade:** 25 · **Signo:** Áries · **Altura:** 1,67 · **Biotipo:** Esguia
- **Pele:** muito clara, com sardas no rosto e nos ombros · **Cabelo:** ruivo acobreado, longo, ondulado · **Olhos:** verdes
- **Marcas fixas:** sardas marcadas no rosto e ombros; anel dourado fino no indicador direito
- **Estilo:** romântico; verde-esmeralda, creme e cobre
- **Bio:** Personagem de IA do Studio. Ruiva, romântica e de sardas. Os ensaios mais íntimos estão no VIP.
- **VIP:** R$ 59/mês
- **Texto-base:** `Carol, a 25-year-old Brazilian woman, very fair skin with prominent freckles on face and shoulders, long wavy copper red hair, green eyes, slender build, 1.67 m tall, thin gold ring on her right index finger, romantic soft expression`

## 7. Helena Kato

- **Slug:** `helena-kato` · **Categoria:** Orientais · **Plano:** Diamante · **Destaque:** não
- **Idade:** 29 · **Signo:** Virgem · **Altura:** 1,64 · **Biotipo:** Magra
- **Pele:** clara · **Cabelo:** preto, liso, muito longo, até a cintura · **Olhos:** castanho-escuros, amendoados
- **Marcas fixas:** brincos de pérola pequenos; delineado gatinho fino
- **Estilo:** minimalista e refinado; preto, branco e vermelho
- **Bio:** Personagem de IA do Studio. Brasileira de descendência japonesa, minimalista e refinada. Ensaios exclusivos no VIP.
- **VIP:** R$ 79/mês
- **Texto-base:** `Helena, a 29-year-old Brazilian woman of Japanese descent, fair skin, very long straight black hair reaching her waist, dark brown almond-shaped eyes with thin winged eyeliner, slim build, 1.64 m tall, small pearl stud earrings, refined minimalist elegant expression`

## 8. Yasmin Alves

- **Slug:** `yasmin-alves` · **Categoria:** Negras · **Plano:** Ruby · **Destaque:** não
- **Idade:** 24 · **Signo:** Sagitário · **Altura:** 1,74 · **Biotipo:** Atlética
- **Pele:** negra retinta · **Cabelo:** crespo natural, volumoso, castanho-escuro · **Olhos:** castanho-escuros
- **Marcas fixas:** brincos de argola dourados grandes; pequena tatuagem de lua crescente atrás da orelha esquerda
- **Estilo:** marcante e alegre; dourado, amarelo e branco
- **Bio:** Personagem de IA do Studio. Alta, marcante e alegre, brilha em qualquer ensaio. Tudo no VIP.
- **VIP:** R$ 89/mês
- **Texto-base:** `Yasmin, a 24-year-old Black Brazilian woman, deep dark skin, voluminous natural dark brown afro-textured coily hair, dark brown eyes, tall athletic build, 1.74 m tall, large gold hoop earrings, small crescent moon tattoo behind her left ear, radiant joyful expression`
