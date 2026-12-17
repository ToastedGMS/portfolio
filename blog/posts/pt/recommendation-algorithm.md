# Como Funciona um Algoritmo de Recomendação Musical (do Zero)

Este é um projeto rápido que montei por pura curiosidade. Enquanto ouvia música, comecei a me perguntar como o serviço de streaming que eu estava usando decidia quais músicas me recomendar. Como ele sabia o que eu queria ouvir? Acabei decidindo tentar construir uma miniversão desse sistema. É claro que o meu código não vai rivalizar com a Amazon ou o Spotify tão cedo, mas ele serve como uma ferramenta para visualizar como esses algoritmos maiores decidem o que um usuário pode querer consumir em seguida — seja um filme, uma música, um post ou até a próxima camiseta.

---

## Mas o que é um Algoritmo de Recomendação?

Um algoritmo de recomendação é basicamente um sistema de pontuação para tomada de decisão, projetado para sugerir conteúdo relevante a um usuário com base em dados. Isso pode ser usado em qualquer lugar: plataformas de e-commerce, serviços de streaming, redes sociais, otimização da cadeia de suprimentos, saúde e basicamente qualquer setor onde exista uma vantagem em prever com sucesso o que o usuário pode querer a seguir.

## Tipos de Algoritmos de Recomendação

A primeira coisa com a qual me deparei foram as duas principais abordagens para resolver esse problema, que vou resumir logo abaixo:

### Abordagem Colaborativa

Funciona basicamente analisando quais títulos os usuários avaliaram e recomendando ao usuário 1 títulos que ele ainda não consumiu, mas que foram bem avaliados pelo usuário 2 — alguém que também deu boas notas aos mesmos títulos que o usuário 1 curtiu.

### Abordagem Baseada em Conteúdo

Essa abordagem funciona atribuindo subcategorias a cada título e, em seguida, recomendando aos usuários conteúdos bem avaliados que contenham subcategorias semelhantes ao que eles gostaram. Para este projeto, como a ideia é construir apenas um algoritmo demonstrativo, vamos seguir com a abordagem baseada em conteúdo, porque ela não exige uma grande base de usuários para gerar recomendações. Ela consegue funcionar mesmo a partir de uma única avaliação de um único usuário, montando imediatamente uma lista com conteúdos relacionados.

---

## Os Dados

Para começar, a primeira coisa que fiz foi pedir para uma IA criar uma lista em JSON com músicas — os dados iniciais (_seed_) que vamos ordenar e recomendar aqui. Em vez de apenas colocar tags simples de "sim ou não" nas faixas (o que rapidamente faria várias músicas diferentes receberem exatamente a mesma pontuação), cada música recebe um valor ponderado de `0.0` a `1.0` em sete categorias: rock, eletrônico, acústico, energia, valência (basicamente o quão alegre ou triste a faixa soa), dançabilidade e se é dos anos 90. Isso foi fortemente inspirado nas tags que o Spotify usa no sistema deles.

Dessa forma, uma música não fica presa em uma única caixinha. _Wonderwall_ pode ser majoritariamente rock e acústica, enquanto _Champagne Supernova_ e _Creep_ podem ambas entrar na categoria de rock dos anos 90 sem empatarem em primeiro lugar, já que _Creep_ é visivelmente mais sombria e tem menos energia. Isso dá ao algoritmo nuance suficiente para realmente ranquear as faixas em vez de cuspir uma parede de resultados idênticos.

É claro que quanto mais dados tivermos, melhor o algoritmo funciona, mas acredito que, para o propósito atual, isso já é suficiente.

---

## Escalando: de 50 Faixas para 500 Músicas Reais

Embora o protótipo inicial com 7 categorias tenha provado o conceito, catálogos reais de streaming não dependem de tags de gênero atribuídas manualmente como "rock" ou "anos 90". Para testar o motor contra dados mais realistas, expandi o dataset para 500 faixas de vários gêneros, pontuadas de `0.0` a `1.0` em 10 _audio features_ normalizadas do Spotify: `danceability`, `energy`, `valence`, `acousticness`, `instrumentalness`, `speechiness`, `liveness`, `tempo`, `loudness` e `mode`.

Como o arquivo de 500 músicas é agrupado em ordem alfabética por gênero, simplesmente lê-lo de cima para baixo enviesaria as avaliações iniciais de um novo usuário para o gênero que estiver no índice zero. Para resolver o problema do _"cold start"_ (início frio) antes de o usuário avaliar qualquer coisa, o app sorteia músicas aleatórias ainda não avaliadas até coletar feedback suficiente para começar a ranquear.

## Modelando o Usuário como um Vetor

Em vez de armazenar uma lista de gêneros favoritos, o perfil do usuário espelha exatamente o mesmo esquema de 10 atributos de uma música, inicializado com `0` em todas as métricas.

Sempre que o usuário avalia uma faixa, o motor percorre dinamicamente todas as 10 chaves:

- **Curtir (`+`)** soma os atributos de áudio da música ao vetor de gosto do usuário.
- **Não curtir (`-`)** subtrai esses valores.
- **Histórico** registra o ID da música para que faixas já avaliadas sejam filtradas das recomendações futuras.

## Por que a Similaridade do Cosseno Vence o Produto Escalar Bruto

Assim que o usuário tem um vetor de gosto, o motor precisa de uma forma de pontuar cada música não avaliada em relação a ele. Um produto escalar bruto (multiplicar cada preferência do usuário por cada atributo da música e somar os resultados) tem uma falha grave: músicas altas e cheias de energia têm números maiores em praticamente tudo, então tendem a dominar o ranking mesmo quando não combinam com o perfil real do usuário.

Em vez disso, usei **similaridade do cosseno**:

$$\text{Similaridade} = \frac{A \cdot B}{\|A\| \times \|B\|}$$

Ao dividir o produto escalar pelo produto das magnitudes dos dois vetores, cada música recebe uma pontuação normalizada entre `-1` e `1` baseada no **ângulo** (proporção) das preferências, em vez do volume bruto. Também adicionei uma trava contra magnitude zero para que, quando um novo usuário começar com `0` em todos os atributos, o motor retorne `0.000` de forma limpa em vez de quebrar com um erro de divisão por zero (`NaN`).

## Construindo uma Interface "Caixa de Vidro"

Para realmente ver a matemática em movimento em vez de ficar encarando logs no terminal, separei o núcleo do motor de recomendação em TypeScript de uma interface leve no navegador. A interface renderiza barras de progresso ao vivo tanto para a música aleatória atual quanto para o vetor de gosto do usuário conforme ele muda, reordenando as 8 melhores combinações em tempo real a cada clique.

## O que Quebrou na Prática: o Bug do Gosto "Todo Negativo"

Testar o motor em 500 músicas reais expôs imediatamente um caso de borda (_edge case_) que nunca havia aparecido no protótipo pequeno. Enquanto eu navegava e dava dislike em ~30 faixas aleatórias de gêneros diferentes — e curtia apenas ~6 — minhas recomendações de repente se encheram de peças calmas de piano clássico solo, logo depois de eu ter curtido uma faixa do Tom Petty.

Olhar para o vetor de gosto ao vivo revelou o motivo: **todos os valores tinham caído lá para baixo no negativo.**

Ao contrário de tags binárias (`0` ou `1`), quase toda música moderna compartilha valores de base altos para `loudness`, `energy` e `danceability`. Subtrair valores brutos de `0.0–1.0` a cada dislike arrastou todas as dimensões para baixo de zero, transformando meu perfil em _"eu odeio música alta, energética e dançável"_. Quando a similaridade do cosseno multiplicava esse vetor de gosto todo negativo pelos vetores positivos das músicas, todas as faixas do catálogo recebiam pontuação negativa — e as combinações "menos negativas" acabavam sendo justamente as gravações mais calmas de piano clássico do dataset.

### Corrigindo a Escala com _Mean-Centering_ (Centralização na Média)

A causa raiz era tratar `0.0` como o ponto médio de uma escala de `0.0` a `1.0`, quando na verdade `0.5` é o valor médio. Ao subtrair `0.5` de cada atributo musical tanto na atualização de gosto quanto nas comparações de similaridade, a escala muda para `[-0.5, +0.5]` em torno de um centro real em `0.0`:

- Atributos acima da média se tornam positivos (`+0.0` a `+0.5`).
- Atributos abaixo da média se tornam negativos (`-0.5` a `0.0`).

Com a centralização na média ativa, dar dislike em uma música lenta e baixa (`-0.4 * -1`) empurra ativamente o gosto do usuário na direção de mais energia e volume (`+0.4`), mantendo o vetor equilibrado e as recomendações alinhadas com o que o usuário realmente gosta.

## Por que Pesos Iguais para Dislikes Explodiram o Vetor de Gosto

Na primeira versão do motor, curtir uma música somava `+1.0` dos seus atributos de áudio ao perfil do usuário, e não curtir subtraía `-1.0`. No papel, tratar feedback positivo e negativo de forma simétrica parece totalmente lógico: se um like puxa o algoritmo em direção a um som, um dislike deveria empurrá-lo para longe exatamente na mesma medida.

Na prática, essa simetria desmorona no instante em que um usuário começa a navegar por um catálogo aleatório.

Quando você ouve faixas aleatórias de uma base inteira de músicas, naturalmente rejeita muito mais músicas do que ama — às vezes quatro ou cinco dislikes para cada único like. Como as duas ações tinham o mesmo peso, cada sessão de navegação rapidamente virava um loop desbalanceado de subtração. Dar dislike em 15 ou 20 faixas arrastava o vetor de gosto completamente fora de proporção (`-12.0`, `-15.0`), sufocando totalmente o punhado de músicas que o usuário realmente curtiu.

### Corrigindo com Pesos Assimétricos

Sistemas de recomendação reais raramente tratam um dislike ou um _skip_ como o oposto matemático exato de um like. Curtir uma faixa é um sinal forte e explícito de preferência, enquanto não curtir uma sugestão aleatória geralmente é apenas uma filtragem casual.

Para manter o perfil do usuário equilibrado, mudei os pesos em `updateTaste` para que:

- **Curtir (`+`)** aplique o peso cheio de `1.0` dos atributos centralizados da música.
- **Não curtir (`-`)** aplique uma penalidade muito mais leve de `-0.25`.

Com essa proporção de `4:1`, rejeitar algumas faixas apenas afasta suavemente o algoritmo daquele som sem apagar as músicas que o usuário gostou de verdade — mantendo o vetor de gosto proporcional e permitindo que a similaridade do cosseno acerte a _vibe_ em apenas alguns cliques.

## O que o Teste ao Vivo Revelou: Números de Áudio vs. Rótulos de Gênero

Com a centralização na média e os pesos assimétricos funcionando, fiz uma nova sessão de teste com 33 músicas — curtindo faixas de AC/DC, Foo Fighters, Red Hot Chili Peppers e blink-182 enquanto dava dislike em faixas acústicas, folk, house e pop.

Dessa vez, o vetor de gosto ao vivo se manteve equilibrado (`energy: 3.00`, `loudness: 3.36`, `acousticness: -3.88`, `instrumentalness: -5.16`), e 6 das 8 principais recomendações acertaram em cheio a _vibe_: _Mary On A Cross_ (Ghost), _Fake It_ (Seether), _You're Gonna Go Far, Kid_ (The Offspring), _EDGING_ (blink-182), _Toxicity_ (System Of A Down) e _Smells Like Teen Spirit_ (Nirvana) — todas pontuando acima de `0.910`.

O que chamou a atenção, porém, foram as outras duas faixas ali dentro do top 8 com `0.911`: _Where'd All the Time Go?_ da banda Dr. Dog (classificada como `folk`) e _Tek It_ da Cafuné (classificada como `indie`).

À primeira vista, ver uma música `folk` bem entre blink-182 e System Of A Down parece um erro. Na realidade, isso destaca a característica central de um recomendador baseado puramente em atributos de áudio: **o motor é completamente cego ao rótulo de gênero.**

O `compare.ts` nunca lê a string `"folk"` ou `"rock"` — ele mede apenas o ângulo entre 10 números. Como a faixa do Dr. Dog é uma gravação de estúdio animada, elétrica, não acústica e com quase zero _speechiness_ ou _instrumentalness_, o perfil de áudio dela espelha o de uma música de rock. E como meu vetor de gosto tinha valores fortemente negativos para `instrumentalness` (`-5.16`) e `acousticness` (`-3.88`), qualquer faixa de estúdio com vocais e `0.00` de `acousticness` recebia um impulso matemático.

Esse detalhe mostra por que plataformas reais de streaming não dependem apenas de vetores de áudio baseados em conteúdo — elas combinam atributos de áudio com metadados de gênero/artista e filtragem colaborativa para evitar que as recomendações escapem para cenas adjacentes.

## O que Eu Realmente Aprendi

Construir isso do zero — e ver tudo quebrar com dados reais — me ensinou algumas coisas sobre motores de recomendação que a gente só valoriza de verdade quando precisa debugar na prática:

- **Escalas ruins geram matemática ruim:** Se um atributo estiver em uma escala de `50–200` (como BPM bruto) enquanto todo o resto está entre `0.0` e `1.0`, essa única métrica vai sequestrar completamente o produto escalar. Normalizar e centralizar cada atributo em uma escala compartilhada `[-0.5, +0.5]` em torno de um ponto médio real em `0.0` é o que dá um voto justo a todos os 10 atributos.
- **Direção importa mais que volume bruto:** Usar similaridade do cosseno em vez de um produto escalar simples mede o _ângulo_ (proporção) das preferências em vez da magnitude bruta, impedindo que faixas altas ou cheias de energia vençam automaticamente só porque seus números são maiores.
- **O comportamento humano não é matematicamente simétrico:** Em um feed de descoberta aleatória, as pessoas rejeitam muito mais músicas do que amam. Tratar um dislike (`-1.0`) como o oposto exato de um like (`+1.0`) arrasta rapidamente o perfil de gosto para o fundo do negativo — suavizar os dislikes para `-0.25` impede que a navegação casual apague o que o usuário realmente curtiu.
- **Atributos de áudio não ligam para rótulos de gênero:** Um motor puramente baseado em áudio só enxerga números, não strings como `"rock"` ou `"folk"`. É por isso que uma faixa indie-folk animada e não acústica pode ficar lado a lado com Nirvana — e por que serviços reais de streaming misturam vetores de áudio com metadados e filtragem colaborativa.

## Limitações e Imprecisões Matemáticas

Assim como em um artigo de pesquisa de verdade, vale ser honesto sobre onde este protótipo pega atalhos e o que realmente limita sua precisão:

- **Variância dos Atributos e Peso Implícito (`mode` vs. `speechiness`):** Mesmo que todas as métricas estejam na escala `[0.0, 1.0]` e centralizadas em `0.0`, elas não têm a mesma dispersão. `mode` é estritamente binário (`0` ou `1`), o que significa que ele oscila `±0.5` inteiros em cada faixa. Enquanto isso, atributos de baixa variância como `speechiness` ou `liveness` ficam agrupados firmemente em torno de `0.02–0.15` (ou seja, ficam quase sempre perto de `-0.4` após a centralização). Como resultado, `mode` e atributos de "ausência" de baixa variância acabam carregando muito mais peso na similaridade do cosseno do que nuances musicais mais ricas. Corrigir isso de verdade exigiria **padronização por _z-score_** (escalonar pelo desvio padrão em vez de min-max).
- **Colapso de Gosto em Vetor Único:** Representar um usuário como um único vetor de 10 dimensões parte do princípio de que você só tem _um_ humor. Se você gosta tanto de metal agressivo (alta energia, baixo acústico) quanto de folk acústico calmo (baixa energia, alto acústico), somar os dois tira a média do seu vetor bem no meio — recomendando músicas pop sem graça de ritmo médio que não combinam com nenhum dos seus interesses reais. Sistemas reais resolvem isso com **clusterização** (múltiplos vetores de gosto por usuário) ou **modelos baseados em grafos/colaborativos**.
- **Cegueira para Contexto, Época e Letras:** A similaridade do cosseno sobre 10 métricas de áudio tem zero noção de década de lançamento, idioma, letras ou cena cultural. Para o motor, um rock clássico dos anos 70 e um pop-punk dos anos 2020 com BPM, energia e volume parecidos são matematicamente intercambiáveis.
- **Ausência de Métricas de Avaliação (Testes Offline):** Como este é um sandbox interativo, a precisão é julgada apenas no olho ("testando a vibe") nos 8 primeiros resultados. Em um pipeline de produção, você esconderia 20% das músicas curtidas do usuário como conjunto de teste e mediria métricas formais como **Precision@K** ou **NDCG** (_Normalized Discounted Cumulative Gain_) para provar se um ajuste matemático realmente melhorou a qualidade do ranking.
- **Viés de Catálogo Estático e Curado:** Filtrar o dataset do Kaggle para 500 faixas populares em 20 gêneros _mainstream_ resolveu a frustração do início frio para quem visita a demo, mas introduz **viés de seleção** — eliminando a descoberta de cauda longa (_long-tail_), que é um dos problemas mais difíceis que motores de recomendação reais precisam resolver.

## Fontes de Pesquisa

- https://www.scientificamerican.com/article/how-recommendation-algorithms-work-and-why-they-may-miss-the-mark/
- https://www.tigergraph.com/glossary/recommendation-algorithms/
