# Construindo um Algoritmo Básico de Recomendação Musical (do Zero)

Esse é um projeto rápido que montei por pura curiosidade. Enquanto eu ouvia música, comecei a pensar em como o streaming que eu estava usando decidia o que me recomendar. Como ele sabia o que eu queria ouvir? Acabei resolvendo tentar construir uma versão simplificada desse sistema. Claro que o meu código não vai bater de frente com a Amazon ou o Spotify tão cedo, mas serve como uma forma de visualizar como esses algoritmos gigantes decidem o que a gente pode querer consumir em seguida — seja um filme, uma música, um post ou até a próxima camiseta.

**Veja você mesmo:** [Demo ao Vivo](https://toastedgms.github.io/recommendation_algorithm/) · [Código-Fonte no GitHub](https://github.com/ToastedGMS/recommendation_algorithm)

---

## Mas o que é um Algoritmo de Recomendação?

Um algoritmo de recomendação é basicamente um sistema de pontuação pra tomada de decisão, feito pra sugerir coisas relevantes pro usuário com base em dados. Dá pra usar isso em praticamente qualquer lugar: e-commerce, streaming, redes sociais, logística, saúde e qualquer área onde exista vantagem em acertar o que a pessoa vai querer depois.

## Tipos de Algoritmos de Recomendação

Existem basicamente duas grandes abordagens pra esse problema:

### Abordagem Colaborativa

Funciona olhando quais títulos os usuários avaliaram e recomendando pro usuário 1 coisas que ele ainda não viu, mas que foram bem avaliadas pelo usuário 2 — alguém que também curtiu as mesmas coisas que o usuário 1.

### Abordagem Baseada em Conteúdo

Aqui cada item recebe suas subcategorias, e o sistema recomenda coisas parecidas com o que o usuário já gostou. Como a ideia desse projeto é só montar um algoritmo demonstrativo, fui de abordagem baseada em conteúdo, porque não precisa de uma base gigante de usuários pra funcionar. Ela já roda mesmo com uma única avaliação de um único usuário, gerando uma lista de coisas relacionadas na hora.

---

## Os Dados

![Dataset Inicial](/images/recommendation-algorithm/initial_data.webp)

Pra começar, pedi pra uma IA gerar uma lista em JSON com músicas — os dados iniciais que a gente vai ordenar e recomendar aqui. Em vez de só jogar tags simples de "sim ou não" nas faixas (o que ia fazer um monte de música diferente empatar com a mesma nota), cada faixa ganhou um valor de `0.0` a `1.0` em sete categorias: rock, eletrônico, acústico, energia, valência (o quão alegre ou triste a música soa), dançabilidade e se é dos anos 90. Me inspirei bastante nas tags que o Spotify usa.

Desse jeito, a música não fica presa numa caixinha só. _Wonderwall_ pode ser bem rock e bem acústica, enquanto _Champagne Supernova_ e _Creep_ podem ambas entrar no balaio do rock dos anos 90 sem empatar em primeiro lugar, já que _Creep_ é bem mais sombria e tem menos energia. Isso dá pro algoritmo o mínimo de nuance pra conseguir ranquear de verdade em vez de devolver uma parede de resultados iguais.

Claro que quanto mais dados, melhor ele funciona, mas pra esse começo, esse formato já dava conta do recado.

> **Teste você mesmo:** [Demo ao vivo](https://toastedgms.github.io/recommendation_algorithm/) · [Código-fonte no GitHub](https://github.com/ToastedGMS/recommendation_algorithm)

---

## Escalando: de 50 Faixas para 500 Músicas Reais

O protótipo de 7 categorias provou a ideia, mas catálogos de verdade não dependem de tags manuais tipo "rock" ou "anos 90". Pra testar o motor com dados mais reais, subi o dataset pra 500 faixas de vários gêneros, com notas de `0.0` a `1.0` em 10 _audio features_ normalizadas do Spotify: `danceability`, `energy`, `valence`, `acousticness`, `instrumentalness`, `speechiness`, `liveness`, `tempo`, `loudness` e `mode`. Pra isso usei o [Kaggle Spotify Tracks Dataset](https://www.kaggle.com/datasets/maharshipandya/-spotify-tracks-dataset) e filtrei de mais de 100 mil músicas pra 500, só pra manter o projeto leve.

Como o arquivo de 500 músicas vem agrupado em ordem alfabética por gênero, ler de cima pra baixo ia enviesar logo de cara as avaliações de quem entra no site pro gênero que estiver no índice zero. Pra resolver esse problema do _"cold start"_, antes de ter qualquer feedback, o app sorteia músicas aleatórias que ainda não foram avaliadas até juntar informação suficiente pra começar a ranquear.

Uma coisa que vale mencionar é que o gênero de várias músicas é bizarro. Tipo _Johnny B. Goode_ estar como RnB, ou _Here Comes The Sun_ como `"british"`. Isso é culpa do Spotify: eles classificam o gênero do artista, não da música, e aí aparecem essas combinações sem noção o tempo todo.

![Dados Atuais](/images/recommendation-algorithm/current_data.webp)

## Modelando o Usuário como um Vetor

Em vez de guardar uma lista de gêneros favoritos, o perfil do usuário tem exatamente o mesmo esquema de 10 atributos de uma música, começando zerado em tudo.

Toda vez que o usuário avalia uma faixa, o código passa por todas as 10 chaves:

- **Curtir (`+`)** soma os atributos de áudio da música no vetor de gosto do usuário.
- **Não curtir (`-`)** subtrai esses valores.
- **Histórico** guarda o ID da música pra não ficar recomendando o que já foi avaliado.

## Por que a Similaridade do Cosseno Ganha do Produto Escalar Bruto

Com o vetor de gosto pronto, o motor precisa dar uma nota pra cada música que ainda não foi avaliada. Fazer um produto escalar bruto (multiplicar cada preferência do usuário por cada atributo da música e somar tudo) tem um problema sério: músicas altas e cheias de energia têm números maiores em tudo, então elas acabam dominando o ranking mesmo sem combinar com o perfil de quem tá usando.

Por isso usei a **similaridade do cosseno**:

<div class="my-6 flex items-center justify-center gap-3 font-mono text-sm sm:text-base bg-slate-50 border border-slate-200 rounded-xl p-4">
  <span>Similaridade =</span>
  <div class="flex flex-col items-center">
    <span class="border-b border-slate-800 px-3 pb-1">A · B</span>
    <span class="px-3 pt-1">‖A‖ × ‖B‖</span>
  </div>
</div>

Dividindo o produto escalar pela multiplicação do tamanho (magnitude) dos dois vetores, toda música ganha uma nota normalizada entre `-1` e `1` baseada no **ângulo** (proporção) das preferências, não no volume bruto. Também botei uma trava pra magnitude zero: quando um usuário novo começa com tudo zerado, o código devolve `0.000` numa boa em vez de quebrar com um erro de divisão por zero (`NaN`).

## Construindo uma Interface "Caixa de Vidro"

Pra conseguir ver a matemática acontecendo de verdade em vez de ficar olhando log no terminal, separei o motor de recomendação em TypeScript de uma interface leve pro navegador. Ela mostra barras de progresso ao vivo tanto pra música aleatória da vez quanto pro vetor de gosto do usuário mudando, reordenando o top 8 em tempo real a cada clique.

![Comparação dos atributos da música com o gosto do usuário](/images/recommendation-algorithm/song_features.webp)

## O que Quebrou na Prática: o Bug do Gosto "Todo Negativo"

Testar o motor em 500 músicas reais mostrou na hora um problema que nunca tinha aparecido no protótipo pequeno. Enquanto eu ia ouvindo e dando dislike em ~30 faixas aleatórias de gêneros diferentes — e curtindo só umas 6 — as recomendações de repente encheram de piano clássico calmo, logo depois de eu ter curtido uma música do Tom Petty.

Olhando o vetor de gosto ao vivo, ficou óbvio o porquê: **todos os valores tinham afundado no negativo.**

Diferente de tags binárias (`0` ou `1`), quase toda música moderna tem valores altos em `loudness`, `energy` e `danceability`. Subtrair valores brutos de `0.0–1.0` a cada dislike jogou todas as dimensões pra baixo de zero, transformando meu perfil em _"eu odeio música alta, energética e dançável"_. Quando a similaridade do cosseno multiplicou esse vetor todo negativo pelos vetores positivos das músicas, o catálogo inteiro ficou com nota negativa — e os "menos negativos" acabaram sendo justamente as gravações mais quietas de piano clássico.

### Arrumando a Escala com _Mean-Centering_

O erro era tratar `0.0` como o meio de uma escala de `0.0` a `1.0`, quando o meio de verdade é `0.5`. Subtraindo `0.5` de cada atributo tanto na hora de atualizar o gosto quanto na comparação, a escala vira `[-0.5, +0.5]` com o centro real no `0.0`:

- Tudo acima da média fica positivo (`+0.0` a `+0.5`).
- Tudo abaixo da média fica negativo (`-0.5` a `0.0`).

Com isso, dar dislike numa música lenta e baixa (`-0.4 * -1`) empurra o gosto do usuário pra cima em energia e volume (`+0.4`), mantendo o vetor equilibrado e as recomendações fazendo sentido.

## Por que Pesos Iguais para Dislikes Explodiram o Vetor de Gosto

Na primeira versão, curtir uma música somava `+1.0` dos atributos dela no perfil do usuário, e dar dislike subtraía `-1.0`. No papel isso parece super lógico: se um like puxa pra um som, um dislike empurra pro lado oposto na mesma força.

Na prática, isso vai pro espaço assim que você começa a navegar num catálogo aleatório.

Quando você cai em músicas aleatórias de uma base inteira, você naturalmente rejeita muito mais faixa do que curte — às vezes quatro ou cinco dislikes pra cada like. Como os dois tinham o mesmo peso, qualquer sessão virava um loop desbalanceado de subtração. Uns 15 ou 20 dislikes já jogavam o vetor de gosto pro buraco (`-12.0`, `-15.0`), engolindo as poucas músicas que você realmente gostou.

### Arrumando com Pesos Assimétricos

Sistemas de recomendação de verdade raramente tratam um dislike ou _skip_ como o oposto exato de um like. Curtir é um sinal forte e direto de gosto; pular uma sugestão aleatória geralmente é só filtragem casual.

Pra manter o perfil equilibrado, mudei o peso dos dislikes assim:

- **Curtir (`+`)** aplica o peso cheio de `1.0` dos atributos centralizados da música.
- **Não curtir (`-`)** aplica uma penalidade bem mais leve de `-0.25`.

Com essa proporção `4:1`, dar dislike em algumas faixas só afasta o algoritmo de leve daquele som, sem apagar o que você realmente curtiu — mantendo o vetor proporcional e deixando a similaridade do cosseno achar a _vibe_ certa em poucos cliques.

## O que o Teste ao Vivo Mostrou: Números de Áudio vs. Rótulos de Gênero

![Top 8 faixas após uma sessão rápida de avaliações](/images/recommendation-algorithm/top_8.webp)

Com a centralização na média e os pesos assimétricos no lugar, fiz um teste novo com 33 músicas — curtindo AC/DC, Foo Fighters, Red Hot Chili Peppers e blink-182, e dando dislike em acústico, folk, house e pop.

Dessa vez o vetor de gosto ficou bem equilibrado (`energy: 3.00`, `loudness: 3.36`, `acousticness: -3.88`, `instrumentalness: -5.16`), e 6 das 8 recomendações acertaram a _vibe_ na mosca: _Mary On A Cross_ (Ghost), _Fake It_ (Seether), _You're Gonna Go Far, Kid_ (The Offspring), _EDGING_ (blink-182), _Toxicity_ (System Of A Down) e _Smells Like Teen Spirit_ (Nirvana) — todas acima de `0.910`.

O que chamou atenção foram as outras duas faixas ali no meio do top 8 com `0.911`: _Where'd All the Time Go?_ da Dr. Dog (com tag de `folk`) e _Tek It_ da Cafuné (com tag de `indie`).

Olhando de relance, ver uma música `folk` entre blink-182 e System Of A Down parece erro. Mas na real isso mostra exatamente como funciona um recomendador puramente baseado em áudio: **o motor é totalmente cego pro rótulo de gênero.**

Ele nunca lê a string `"folk"` ou `"rock"` — só mede o ângulo entre 10 números. Como a música do Dr. Dog é animada, elétrica, não acústica e quase sem fala ou parte puramente instrumental, o perfil de áudio dela bate igual a um rock. E como o meu vetor de gosto tava bem negativo em `instrumentalness` (`-5.16`) e `acousticness` (`-3.88`), qualquer música de estúdio com vocal e `0.00` de `acousticness` ganhava um empurrão matemático.

É por isso que streamings de verdade não usam só vetores de áudio — eles misturam isso com metadados de gênero/artista e filtragem colaborativa pras recomendações não fugirem demais da cena.

## O que Eu Aprendi de Verdade

Fazer isso do zero — e ver quebrar com dados reais — me ensinou algumas coisas sobre algoritmos de recomendação que a gente só percebe quando precisa debugar na raça:

- **Escala ruim dá matemática ruim:** Se um atributo tá numa escala de `50–200` (tipo BPM bruto) e o resto tá entre `0.0` e `1.0`, essa métrica sozinha sequestra o produto escalar. Normalizar e centralizar tudo em `[-0.5, +0.5]` ao redor do `0.0` é o que faz os 10 atributos terem peso justo.
- **Direção importa mais que volume bruto:** A similaridade do cosseno olha o _ângulo_ (proporção) das preferências em vez do tamanho bruto, evitando que música alta ou agitada ganhe só porque os números dela são maiores.
- **Comportamento humano não é simétrico na matemática:** Num feed aleatório a gente pula e rejeita muito mais coisa do que curte. Tratar dislike (`-1.0`) igual like (`+1.0`) afunda o perfil pro negativo rapidinho — baixar o dislike pra `-0.25` impede que a filtragem casual apague o que a pessoa gostou.
- **Números de áudio não ligam pra rótulo de gênero:** Um motor baseado só em áudio enxerga número, não texto tipo `"rock"` ou `"folk"`. É por isso que um indie-folk animado pode aparecer do lado de Nirvana — e por que streamings misturam vetores de áudio com metadados e filtragem colaborativa.

## Limitações e Imprecisões Matemáticas

Claro que vale ser sincero sobre onde esse protótipo corta caminho e o que derruba a precisão dele:

- **Variância dos Atributos e Peso Implícito (`mode` vs. `speechiness`):** Mesmo com tudo na escala `[0.0, 1.0]` e centralizado no `0.0`, nem toda métrica varia igual. `mode` é binário (`0` ou `1`), então ele pula `±0.5` inteiro em cada música. Já atributos que quase não variam, tipo `speechiness` ou `liveness`, ficam presos ali entre `0.02–0.15` (ou seja, quase sempre perto de `-0.4` depois de centralizar). No fim, `mode` e esses atributos de "ausência" acabam pesando bem mais no cosseno do que diferenças musicais de verdade. Pra arrumar isso direito precisaria de **padronização por _z-score_** (usando desvio padrão em vez de min-max).
- **Colapso de Gosto em um Único Vetor:** Representar o usuário como um único vetor de 10 dimensões parte do princípio de que você só tem _um_ humor. Se você curte metal pesado (alta energia, baixo acústico) e folk acústico calmo (baixa energia, alto acústico), somar os dois joga sua média bem pro meio — e ele vai te recomendar um pop morno que não tem nada a ver com nenhum dos dois. Sistemas reais resolvem isso com **clusterização** (vários vetores de gosto por usuário) ou **modelos em grafo/colaborativos**.
- **Cegueira pra Contexto, Época e Letra:** Similaridade do cosseno em 10 métricas de áudio não faz ideia de década, idioma, letra ou cena cultural. Pro algoritmo, um rock clássico dos anos 70 e um pop-punk dos anos 2020 com BPM, energia e volume parecidos são praticamente a mesma coisa.
- **Sem Métricas de Avaliação (Testes Offline):** Como isso aqui é um sandbox interativo, a precisão é medida só no olho ("testando a vibe") no top 8. Em produção mesmo, você esconderia 20% das músicas curtidas como conjunto de teste e mediria métricas formais tipo **Precision@K** ou **NDCG** (_Normalized Discounted Cumulative Gain_) pra provar se uma mudança na conta realmente melhorou o ranking.
- **Viés de Catálogo Estático e Curado:** Filtrar o dataset do Kaggle pra 500 faixas populares de 20 gêneros _mainstream_ tirou a frustração do início frio pra quem testa a demo, mas cria um **viés de seleção** — matando a descoberta de coisa menos conhecida (_long-tail_), que é um dos problemas mais difíceis em sistemas de recomendação reais.

## Leitura Complementar

- [How Recommendation Algorithms Work—And Why They May Miss the Mark — Scientific American](https://www.scientificamerican.com/article/how-recommendation-algorithms-work-and-why-they-may-miss-the-mark/) — Visão geral sobre sistemas de recomendação e suas peculiaridades no mundo real.
- [Recommendation Algorithms — TigerGraph](https://www.tigergraph.com/glossary/recommendation-algorithms/) — Explicação detalhada sobre filtragem colaborativa vs. baseada em conteúdo.
- [Cosine Similarity — GeeksforGeeks](https://www.geeksforgeeks.org/cosine-similarity/) — Explicação visual e direta da matemática por trás da similaridade baseada em ângulo vs. produto escalar bruto.
- [Feature Scaling: Normalization vs. Standardization (Z-Score) — Documentação do scikit-learn](https://scikit-learn.org/stable/modules/preprocessing.html#standardization-or-mean-removal-and-variance-scaling) — Por que a centralização e o escalonamento pelo desvio padrão (z-score) importam quando os atributos têm variâncias diferentes.
- [Evaluating Recommender Systems: Precision@K, Recall@K, and NDCG — Evidently AI](https://www.evidentlyai.com/ranking-metrics/evaluating-recommender-systems) — Como métricas de avaliação offline medem a qualidade do ranqueamento além do "olhômetro".
- [The Cold Start Problem in Recommender Systems — Wikipedia](<https://en.wikipedia.org/wiki/Cold_start_(recommender_systems)>) — Contexto sobre por que novos usuários e catálogos esparsos são difíceis de ranquear.
