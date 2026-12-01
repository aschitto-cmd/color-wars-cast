# Color Wars Cast: economics

## 1. What one viewer costs

Where the numbers come from: Langfuse project `color-wars-cast` (US cloud), session (broadcast) ids `102da0b6-f9b3-47ea-8f85-01cbfe0e651d` (Charon) and `0fabf882-8257-46a4-acc1-8416ec31bb40` (Aoede).
Game: `r01-s06` (red `Bot 9` vs blue `Bot 5`). Voice: `Charon`. Persona: `Turbo`.

| Number                                   | Value   | Where I found it                            |
| ---------------------------------------- | ------- | ------------------------------------------- |
| Lines in the broadcast                   | 17      | Langfuse: generations in the trace          |
| Cost per line (average)                  | $0.0087 | Langfuse: trace cost / lines ($0.1484 / 17) |
| Cost per game (one 2-minute broadcast)   | $0.1484 | Langfuse: the trace's total cost            |
| Latency (update to first audio, average) | 938 ms  | Langfuse: the generations' latency          |
| Audio seconds per game                   | 118.5 s | Langfuse metadata `audioSeconds`            |
| Cost per viewer-hour                     | $4.32   | $0.1484 x (60 / 2.06 minutes)               |

Note: this Charon run stopped just before the final call and the wrap-up (about 2 lines), so a full game costs a little more. The Aoede run below is a full game, so I use it as the upper bound.

Which part costs the most: text in, audio in, text out (thinking) or audio out?
Audio in costs the most: 59% of the game ($0.088 of $0.148). The model hears its own past lines again on every line. Audio out is 25%, text in 11% and thinking 5%.

## 2. Two voices or two personas

I compared: two voices, Charon and Aoede, with the same Turbo persona, on the same game (`r01-s06`).

|                               | Option A: Charon                             | Option B: Aoede                            |
| ----------------------------- | -------------------------------------------- | ------------------------------------------ |
| Cost per game                 | $0.1484 (17 lines, stopped before the final) | $0.1640 (17 lines, full game with wrap-up) |
| Cost per line                 | $0.0087                                      | $0.0096                                    |
| Audio seconds per game        | 118.5                                        | 137.0                                      |
| Latency (average)             | 938 ms                                       | 1,047 ms                                   |
| Which sounded better, and why | Good: a deep, steady announcer voice         | Good: lighter and brighter                 |

Which is cheaper? Which is better? Is the better one worth its cost?
Charon is cheaper per line (about 10% less), talks a bit shorter (fewer audio seconds) and answers a little faster. Both sounded good to me, so the extra cost of Aoede is not worth it. I keep Charon.

## 3. My price

Model (pick one): sponsor read. The cast is free for viewers. A sponsor pays for a short read at the start of each game.

|                                       | Value                                       |
| ------------------------------------- | ------------------------------------------- |
| Price                                 | $0.40 per game watched, paid by the sponsor |
| Cost to serve that unit               | $0.164 (one full game, upper bound)         |
| Gross margin = (price - cost) / price | ($0.40 - $0.164) / $0.40 = 59%              |

How I worked out the cost of one unit:
One unit is one viewer watching one game. My full-game run cost $0.164 in Langfuse. The Charon run cost $0.148, so $0.164 is the safe number. At $0.148 the margin is 63%.

Why a customer would pay this price:
The viewer pays nothing, so more people watch. The sponsor gets a live voice saying its name to a viewer who is listening closely for the whole game.

What a viewer sees on the pricing page:
**Watch every Color Wars replay free, with live play-by-play from Turbo. Each game opens with a short word from our sponsor.**

## 4. One residual risk

Cost grows with every line. Each line, the model hears all its past lines again, so in my Charon run line 1 cost $0.0058 and line 17 cost $0.0128. A longer game, or a chattier commentator, costs much more than my 2-minute test. If a broadcast passes about $0.40, the sponsor read loses money. What I would do: watch cost per game in Langfuse, cap the commentator at a set number of lines, and start a fresh live session for long games.
