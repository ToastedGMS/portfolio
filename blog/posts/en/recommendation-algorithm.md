# Building a Basic Music Recommendation Algorithm (From Scratch)

This is a quick project I put together out of curiosity. During a music listening session I started wondering about how the streaming service I was using decided how to recommend songs to me. How did it know what I wanted to listen to? I ended up deciding to attempt to build a mini version of this system. Of course my code is not gonna rival Amazon or Spotify any time soon, but it serves as a tool to visualize how these bigger algorithms decide what a user might be inclined to consume next, be it a movie, a song, a post or even their next T-shirt.

> **Try it yourself:** [Live Demo](https://toastedgms.github.io/recommendation_algorithm/) · [Source Code on GitHub](https://github.com/ToastedGMS/recommendation_algorithm)

---

## But What is a Recommendation Algorithm?

A recommendation algorithm is basically a decision making scoring system, designed to suggest relevant content to a user based on data. This can be used anywhere, from e-commerce platforms, to streaming services, social networks, supply chain optimization, healthcare, and basically any industry where there is an advantage to be had in successfully predicting what a user might want next.

## Types of Recommendation Algorithms

There are basically two major approaches for this:

### Collaborative Approach

Basically works by analyzing which titles users have rated, and recommending to user 1 titles that they have not yet consumed, that have been rated well by user 2 which has highly rated the same titles that user 1 did.

### Content-Based Approach

This approach works by giving each title its sub-categories, and then recommending to users content which has been rated well and contains similar sub-categories to the content they liked. For this project, since the idea is building just a demonstrative algorithm, we will go with content-based approach, because it doesn't require a big user-base to determine recommendations. This approach can work even from a single rating by a single user, putting together a list with all related content immediately.

---

## The Data

![Initial Dataset](/images/recommendation-algorithm/initial_data.webp)

To get started, the first thing I did was have an AI create a JSON list of songs, the seeded data we're actually going to be sorting and recommending here. Instead of just slapping simple "yes or no" tags on tracks — which would quickly end up giving a bunch of different songs the exact same score — each song got a weighted value from 0.0 to 1.0 across seven categories: rock, electronic, acoustic, energy, valence (basically how happy or sad the track sounds), danceability, and whether it was from the 90s. This was highly inspired by the tags Spotify uses on their system.

That way, a song isn't forced into a single box. _Wonderwall_ can be mostly rock and mostly acoustic, while _Champagne Supernova_ and _Creep_ can both sit in that 90s rock bucket without tying for first place, since _Creep_ is noticeably darker and lower energy. It gives the algorithm just enough nuance to actually rank things instead of throwing back a wall of identical matches.

Of course the more data we have, the better the algorithm works, but at this point, this current format was enough.

---

## Scaling Up: From 50 Tracks to 500 Real Songs

While the initial 7-category prototype proved the concept, real streaming catalogs don't rely on manually assigned genre tags like "rock" or "90s." To test the engine against more realistic data, I expanded the dataset to 500 tracks across multiple genres, scored from `0.0` to `1.0` across 10 normalized Spotify audio features: `danceability`, `energy`, `valence`, `acousticness`, `instrumentalness`, `speechiness`, `liveness`, `tempo`, `loudness`, and `mode`. For this I used the [Kaggle Spotify Tracks Dataset](https://www.kaggle.com/datasets/maharshipandya/-spotify-tracks-dataset), and filtered it down from over 100 thousand songs to 500, to keep the project lightweight.

Because the 500-song file is grouped alphabetically by genre, simply reading it from top to bottom would bias a new user's initial ratings toward whatever genre sits at index zero. To solve the "cold start" problem before a user has rated anything, the app picks random unrated songs until enough feedback is collected to start ranking.

One thing that's worth mentioning is that many of the genres of songs are bizarre. Like _Johnny B. Goode_ being RnB, or _Here Comes The Sun_ being "british". This is Spotify's fault. They rank not the song's genres, but the artist's, and more often than not you get weird combinations such as these.

![Current Data](/images/recommendation-algorithm/current_data.webp)

## Modeling the User as a Vector

Instead of storing a list of favorite genres, the user's profile mirrors the exact same 10-feature schema as a song, initialized to `0` across every metric.

Whenever the user rates a track, the engine loops dynamically over all 10 keys:

- **Liking (`+`)** adds the song's audio features to the user's taste vector.
- **Disliking (`-`)** subtracts them.
- **Tracking history** records the song's ID so already-rated tracks are filtered out of future recommendations.

## Why Cosine Similarity Beats a Raw Dot Product

Once the user has a taste vector, the engine needs a way to score every unrated song against it. A raw dot product (multiplying each user preference by each song feature and summing the results) has a major flaw: loud, high-energy songs have larger numbers across the board, so they tend to dominate the rankings even when they don't match the user's actual profile.

Instead, I used **cosine similarity**:

<div class="my-6 flex items-center justify-center gap-3 font-mono text-sm sm:text-base bg-slate-50 border border-slate-200 rounded-xl p-4">
  <span>Similarity =</span>
  <div class="flex flex-col items-center">
    <span class="border-b border-slate-800 px-3 pb-1">A · B</span>
    <span class="px-3 pt-1">‖A‖ × ‖B‖</span>
  </div>
</div>

By dividing the dot product by the product of both vectors' magnitudes, every song gets a normalized score between `-1` and `1` based on the **angle** (proportion) of preferences rather than raw volume. I also added a zero-magnitude guard so that when a fresh user starts at `0` across all features, the engine cleanly returns `0.000` instead of crashing on a zero-division `NaN` error.

## Building a "Glass-Box" Interface

To actually see the math in motion rather than staring at terminal logs, I separated the core TypeScript recommendation engine from a lightweight browser UI. The interface renders live progress bars for both the current random song and the user's shifting taste vector, re-ranking the top 8 matches in real time with every click.

![Comparison of song features to user's taste](/images/recommendation-algorithm/song_features.webp)

## What Broke in Practice: The "All-Negative" Taste Bug

Testing the engine on 500 real songs immediately exposed an edge case that never showed up in the tiny prototype. While browsing and disliking ~30 random tracks across different genres—and only liking ~6—my recommendations suddenly filled up with quiet solo classical piano pieces, right after I had liked a Tom Petty track.

Looking at the live taste vector revealed why: **every single value had dropped deep into the negatives.**

Unlike binary tags (`0` or `1`), almost all modern music shares high baseline values for `loudness`, `energy`, and `danceability`. Subtracting raw `0.0–1.0` values on every dislike dragged every dimension below zero, turning my profile into _"I hate loud, energetic, danceable music."_ When cosine similarity multiplied that all-negative taste vector against all-positive song vectors, every track in the catalog got a negative score—and the "least negative" matches happened to be the quietest classical piano recordings in the dataset.

### Fixing the Scale with Mean-Centering

The root issue was treating `0.0` as the midpoint of a `0.0` to `1.0` scale, when `0.5` is actually average. By subtracting `0.5` from every song feature during both taste updates and similarity comparisons, the scale shifts to `[-0.5, +0.5]` around a true `0.0` center:

- Above-average features become positive (`+0.0` to `+0.5`).
- Below-average features become negative (`-0.5` to `0.0`).

With mean-centering in place, disliking a slow, quiet song (`-0.4 * -1`) actively pushes the user's taste toward higher energy and volume (`+0.4`), keeping the vector balanced and the recommendations aligned with what the user actually enjoys.

## Why Equal Dislike Weights Blew Up the Taste Vector

In the first version of the engine, liking a song added `+1.0` of its audio features to the user's profile, and disliking a song subtracted `-1.0`. On paper, treating positive and negative feedback symmetrically feels completely logical—if a like pulls the algorithm toward a sound, a dislike should push it away by the exact same amount.

In practice, that symmetry breaks down the moment a user starts browsing a randomized catalog.

When you listen to random tracks across an entire music database, you naturally reject far more songs than you love—sometimes four or five dislikes for every single like. Because both actions carried equal weight, every browsing session quickly turned into a lopsided subtraction loop. Disliking 15 or 20 tracks dragged the user's taste vector way out of proportion (`-12.0`, `-15.0`), completely drowning out the handful of songs the user actually liked.

### Fixing It with Asymmetric Weighting

Real recommendation systems rarely treat a dislike or a skip as the exact mathematical opposite of a like. Liking a track is an explicit, strong signal of preference, while disliking a random suggestion is usually just casual filtering.

To keep the user's profile balanced, I changed the weighting of dislikes so that:

- **Liking (`+`)** applies the full `1.0` weight of the song's centered features.
- **Disliking (`-`)** applies a much lighter `-0.25` penalty.

With that `4:1` ratio in place, disliking a few tracks gently nudges the algorithm away from a sound without erasing the songs the user genuinely enjoyed—keeping the taste vector proportional and letting cosine similarity lock onto the right vibe within just a few clicks.

## What the Live Test Revealed: Audio Numbers vs. Genre Labels

![Top 8 tracks after a quick rating session](/images/recommendation-algorithm/top_8.webp)

With mean-centering and asymmetric weighting in place, I ran a fresh 33-song test session—liking tracks from AC/DC, Foo Fighters, Red Hot Chili Peppers, and blink-182 while disliking acoustic, folk, house, and pop tracks.

This time, the live taste vector stayed balanced (`energy: 3.00`, `loudness: 3.36`, `acousticness: -3.88`, `instrumentalness: -5.16`), and 6 of the top 8 recommendations locked right onto the vibe: _Mary On A Cross_ (Ghost), _Fake It_ (Seether), _You're Gonna Go Far, Kid_ (The Offspring), _EDGING_ (blink-182), _Toxicity_ (System Of A Down), and _Smells Like Teen Spirit_ (Nirvana)—all scoring above `0.910`.

What stood out, though, were the other two tracks sitting inside that top 8 at `0.911`: _Where'd All the Time Go?_ by Dr. Dog (tagged as `folk`) and _Tek It_ by Cafuné (tagged as `indie`).

At first glance, seeing a `folk` song right between blink-182 and System Of A Down looks like a miss. In reality, it highlights the core trait of a pure audio-feature recommender: **the engine is completely blind to the genre label.**

The comparison engine never reads the string `"folk"` or `"rock"` — it only measures the angle between 10 numbers. Because Dr. Dog's track is an upbeat, electric, non-acoustic studio recording with almost zero speechiness or instrumentalness, its audio profile mirrors a rock song. And because my taste vector had strong negative values for `instrumentalness` (`-5.16`) and `acousticness` (`-3.88`), any vocal studio track with `0.00` acousticness got a mathematical boost.

That single quirk shows why real streaming platforms don't rely on content-based audio vectors alone—they combine audio features with genre/artist metadata and collaborative filtering to keep recommendations from drifting across adjacent scenes.

## What I Actually Learned

Building this from scratch — and watching it break on real data — taught me a few things about recommendation engines that you don't really appreciate until you have to debug them yourself:

- **Garbage scales make garbage math:** If one feature sits on a `50–200` scale (like raw BPM) while everything else sits between `0.0` and `1.0`, that single metric will completely hijack the dot product. Normalizing and centering every feature onto a shared `[-0.5, +0.5]` scale around a true `0.0` midpoint is what lets all 10 attributes get a fair vote.
- **Direction matters more than raw volume:** Using cosine similarity instead of a plain dot product measures the _angle_ (proportion) of preferences rather than raw magnitude, keeping loud or high-energy tracks from automatically winning just because their numbers are bigger.
- **User behavior isn't mathematically symmetrical:** In a random discovery feed, people reject way more songs than they love. Treating a dislike (`-1.0`) as the exact opposite of a like (`+1.0`) quickly drags a taste profile deep into the negatives — softening dislikes to `-0.25` keeps casual browsing from erasing what the user actually enjoyed.
- **Audio features don't care about genre labels:** A pure content-based audio engine only sees numbers, not strings like `"rock"` or `"folk"`. That's why an upbeat, non-acoustic indie-folk track can rank right alongside Nirvana — and why real streaming services blend audio vectors with metadata and collaborative filtering.

## Limitations & Mathematical Inaccuracies

Of course, it is worth being honest about where this prototype cuts corners and what actually breaks its accuracy:

- **Feature Variance & Implicit Weighting (`mode` vs. `speechiness`):** Even though every metric is scaled to `[0.0, 1.0]` and centered around `0.0`, they do not share the same spread. `mode` is strictly binary (`0` or `1`), which means it swings a full `±0.5` on every single track. Meanwhile, low-variance features like `speechiness` or `liveness` cluster tightly around `0.02–0.15` (so they sit almost permanently near `-0.4` after centering). As a result, `mode` and low-variance "absence" features quietly carry way more weight in the cosine similarity score than nuanced musical differences. Fixing this properly would require **z-score standardization** (scaling by standard deviation instead of min-max).
- **Single-Vector Taste Collapse:** Representing a user as a single 10-dimensional vector assumes you only have _one_ mood. If you like both aggressive metal (`high energy, low acousticness`) and quiet acoustic folk (`low energy, high acousticness`), adding them together averages your taste vector right into the middle—recommending bland, mid-tempo pop songs that match neither of your actual interests. Real systems solve this with **clustering** (multiple taste vectors per user) or **graph/collaborative models**.
- **Blindness to Context, Era, and Lyrics:** Cosine similarity on 10 audio metrics has zero awareness of release decade, language, lyrics, or cultural scene. To the engine, a 1970s classic rock track and a 2020s pop-punk track with similar BPM, energy, and loudness are mathematically interchangeable.
- **No Evaluation Metrics (Offline Testing):** Because this is an interactive sandbox, accuracy is judged purely by "vibe checking" the top 8 results. In a production pipeline, you would hide 20% of a user's liked songs as a test set and measure formal metrics like **Precision@K** or **NDCG** (Normalized Discounted Cumulative Gain) to prove whether a math tweak actually improved ranking quality.
- **Static, Curated Catalog Bias:** Filtering the Kaggle dataset down to 500 popular tracks across 20 mainstream genres solved the cold-start frustration for demo visitors, but it introduces **selection bias**—eliminating long-tail discovery, which is one of the hardest problems real recommendation engines have to solve.

## Further Reading

- [How Recommendation Algorithms Work—And Why They May Miss the Mark — Scientific American](https://www.scientificamerican.com/article/how-recommendation-algorithms-work-and-why-they-may-miss-the-mark/) — General overview of recommender systems and their real-world quirks.
- [Recommendation Algorithms — TigerGraph](https://www.tigergraph.com/glossary/recommendation-algorithms/) — Breakdown of collaborative vs. content-based filtering.
- [Cosine Similarity — GeeksforGeeks](https://www.geeksforgeeks.org/cosine-similarity/) — A straightforward visual explanation of the math behind angle-based similarity vs. raw dot products.
- [Feature Scaling: Normalization vs. Standardization (Z-Score) — scikit-learn Documentation](https://scikit-learn.org/stable/modules/preprocessing.html#standardization-or-mean-removal-and-variance-scaling) — Why centering and scaling by standard deviation (z-score) matters when features have different variances.
- [Evaluating Recommender Systems: Precision@K, Recall@K, and NDCG — Evidently AI](https://www.evidentlyai.com/ranking-metrics/evaluating-recommender-systems) — How offline evaluation metrics measure ranking quality beyond "vibe checking."
- [The Cold Start Problem in Recommender Systems — Wikipedia](<https://en.wikipedia.org/wiki/Cold_start_(recommender_systems)>) — Context on why new users and sparse catalogs are tricky to rank.
