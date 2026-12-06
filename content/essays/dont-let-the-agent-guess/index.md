---
title: "Don't Let the Agent Guess"
subtitle: "One month, 888 commits, and a harness that measures everything for agents that refactor Lean proofs"
description: "How I built my Lean Refactor Arena entry: a harness that compiles, counts, and prices every change so language-model agents never have to guess what an edit is worth."
date: 2026-12-06T00:00:00+05:30
draft: false
weight: -1
tags:
  - lean
  - agents
  - evaluation
  - systems
series:
  - Code Intelligence in Practice
params:
  claim: "An agent refactoring Lean proofs should never guess what an edit is worth: the harness compiles, counts and prices every change, and the agent plans its next move from those measured numbers."
  figures: lean-arena-figures
  track: Track B
  status: published
  toc: true
  math: true
  artifact: "https://github.com/HrushikeshPawar/lean-refactor-pi"
---

The [Lean Refactor Arena](https://huggingface.co/spaces/delta-lab-ai/lean-refactor-arena)—a NeurIPS 2026 VeriCodeGen workshop competition—gave participants 60 working Lean 4 proofs and asked for a cheaper proof of each theorem: fewer proof tokens, fewer Lean elaboration heartbeats, and clean compilation across every listed Lean toolchain, under a `$3`/problem closed-track API budget. This essay is the story of how I built my entry—and why my first engineered harness lost to a bare coding agent until I stopped making the model guess.

On the morning of 3 October, I sat an LLM down in a plain Pi session with a generic `lean4` skill, `lean-lsp-mcp`, a seven-second compile loop, and almost no instructions. It looked at `Core.InitsUpdatesComm`, a 224-token Lean 4 proof, and started poking at it. It went from 224 tokens to 159, then 127, then 124. The 124-token version failed to parse on Lean v4.26—dropping its toolchain score to 2/3, worth 66.18—so it stepped back to **126 tokens, 578 heartbeats, 3/3 toolchains: 76.72 local**.

The next day, I ran the custom harness I had just spent a day architecting for this exact problem. It used a stronger model (GPT-6 Luna), had a budget gate, a candidate ledger, and a purpose-built tool surface. It burned `$0.013`, made about 170 `lean_goal` calls, and finished at **224 tokens and 4,251 heartbeats: score 33.33**.

That was the exact reference proof, re-indented.

That night I stared at the logs and asked Codex the question this entire essay answers:

> why was a naive run with a smaller LLM able to get better results vs our well planned harness and gpt6 luna

The short answer is that my well-planned harness made the model *guess*. It didn't even put the original proof in the prompt, so Luna spent 170 tool calls reconstructing what it was supposed to improve. It never told the model what the scoring function rewarded. Its error line numbers were shifted, its scheduler overruled the model's own judgment, and its budget ledger wasn't even reading the real bill. Meanwhile, the naive run had a seven-second compile loop and a direct view of reality.

The long answer took a month, 888 commits, 325 runs, 61,968 model requests, and 29,834 Lean evaluations, and it converged on one architectural rule:

**The harness measures everything and tells the agent. The agent never has to guess what a change is worth. It makes the change; Lean compiles it; the harness counts the tokens, heartbeats, and toolchains, prices every step, tracks settled spend, and hands back numbers the agent can plan its next attack from.**

Every chapter in this post answers the same question: *what was the agent still guessing, and which measurement removed the guess?*

<!--more-->

## 1. The game (and why your intuition about "shorter" is wrong)

The [Lean Refactor Arena](https://huggingface.co/spaces/delta-lab-ai/lean-refactor-arena) handed out 60 benchmark problems—mostly Mathlib-based Lean 4 proofs drawn from [Strata](https://github.com/strata-org/Strata), [PhysLib](https://github.com/leanprover-community/physlib), [CSLib](https://github.com/leanprover/cslib), [ArkLib](https://github.com/Verified-zkEVM/ArkLib), [PutnamBench](https://github.com/trishullab/PutnamBench), and [LeanPool](https://github.com/LeanPool/lean-pool). Each problem came with a working reference proof. The job was to return a *cheaper* proof of the exact same theorem. On the closed track, you could use API models under a hard spend cap of `$3` per problem.

"Cheaper" sounds simple until you look at the scoring function:

\[
\text{score} = \tfrac{1}{3}\big(\text{token reduction} + \text{heartbeat reduction} + \text{toolchain share}\big)
\]

Three axes, averaged:

- **Token reduction**: the percentage of proof tokens removed after `:=`. Under the grader's lexer, any run of alphanumeric or `._'` characters is one token, regardless of length; punctuation like `;` is one token; whitespace, newlines, and comments are free.
- **Heartbeat reduction**: the percentage of Lean's elaboration work removed, measured via `#count_heartbeats` across the *entire* declaration (including statement elaboration).
- **Toolchain share**: the fraction of the problem's listed Lean versions on which the proof compiles cleanly.

Here is the physical reality inside Lean that breaks almost everyone's first intuition: **shorter is not cheaper.**

A human (or a language model trained on code golf) sees a five-line proof and thinks, *if I replace those five lines with `simp` or `grind` or `aesop`, I save 40 tokens!* And in token space, you did: `grind` is one token. But inside Lean's elaborator, a heartbeat is the fundamental unit of computational work. A single call to `grind` or `aesop` burns 300 or more heartbeats just waking up, and a `simp` scanning a wide lemma set can burn thousands. Worse, **heartbeat reduction is not floored at zero**. If your 1-token shortcut makes Lean work twice as hard, your heartbeat reduction goes *negative*, and your total score drops.

You can see this directly on the `Fsub` problem from CSLib:

- A **64-token** proof scored **89.48**.
- A **71-token** proof scored **91.45**.

Why did the *longer* proof win by two points? Because deleting an explicit `subst_vars` saved 7 tokens, but forced the downstream automation to rediscover the substitutions itself—roughly doubling the heartbeats from **4,900 to 9,500**.

And it gets trickier: **the exchange rate between tokens and heartbeats is a local physical constant of each theorem.**

| Problem | Ref. tokens | Ref. heartbeats | 1 token worth | 1,000 HB worth | Local exchange rate |
|---|---:|---:|---:|---:|---|
| `time_deriv_time_deriv_electricField_of_isExtrema` | 1,372 | 23,499 | \(100 / 1372 / 3 \approx 0.024\) pts | \(\approx 1.42\) pts | **1,000 HB ≈ 58 tokens** |
| `putnam_1988_a2` | 2,162 | 58,092 | 0.015 pts | 0.57 pts | **1 token = 26.9 HB** |

{{< fig num="Figure 1" src="f4-exchange.html" caption="Exchange-rate explorer — tokens per 1k heartbeats across the 59 problems with a published reference" >}}

Think about what this means for an agent editing a proof. When a model asks *"should I inline this `have`?"* or *"should I replace `nlinarith` with `rw; ring`?"*, there is no way to reason out the answer in your head. You cannot eyeball whether saving 4 tokens is worth +1,300 heartbeats without knowing the theorem's exchange rate and measuring what Lean actually did. The answer is a measurement. That was the whole game, though on day zero I didn't see it yet.

## 2. Day zero: why Pi, and measuring the ruler first

The project started on 2 October as a planning chat. My opening message was:

> Can we build some harness in `pi` that works with LEANs internals to guide the models to better refactor? Has someone tried this before, a harness for LEAN4 specifically targeted for refactoring? With philosophy of `pi` as minimal and robust as possible! Is this good spend of time for sometime? Dedicated effort?

Pi already gave me a robust, minimal harness to build on top of—easy to hack on and extend with custom harness tools without fighting a heavy framework.

Earlier papers had already mapped out the obvious routes: rewrite toward a metric (ImProver), train a model to simplify proofs (ProofOptimizer), or steer a frozen agent with a retrieved library of refactoring strategies (Lean Refactor). The thesis that came out of the 2 October chat went a different way:

> How far can a general coding model go if its interaction with Lean is extremely well designed?

And, a few turns later, the architectural boundary:

> Use Pi as the deliberately thin model/search runtime, while competition-specific deterministic evaluators remain outside the agent.

My main design job early on was keeping the architecture lean when the planning assistant wanted to overbuild. I overturned the initial Python CLI sketch in favor of a thin Pi package plus an extension—reusing Pi, `lean-lsp-mcp`, `lean4-skills`, and Langfuse before inventing anything—and vetoed generic RAG, embeddings, multi-agent planners, and subagents under an explicit *What NOT to build yet* list until the single-agent baseline proved itself.

The repository went up on 3 October:

```text
44929380  chore: bootstrap repo and pin upstream dependencies
c95f55f3  chore: add Lean Refactor Arena warmup benchmark
b27ffdba  feat: add P0 validation tooling and setup notes
4d2bd3d9  feat(arena): add Pi evaluation boundary
b116b1bf  feat(arena): enforce budgeted Pi sessions          (4 Oct)
```

Before I let a single agent touch a theorem, I had to calibrate the ruler. If your local evaluator doesn't agree with the competition grader on what the *untouched reference proof* costs, every score you compute is fiction.

Sure enough, they disagreed. The published reference for `Core.InitsUpdatesComm` was **4,251 heartbeats**. My first local evaluator measured **4,399 heartbeats**. My handoff note from 3 October reads:

> Do not treat `76.870%` as validated Arena score.

I traced the gap to the wrapper file the proof was compiled inside. Once I matched the exact scratch wrapper used in the baseline check, the reference measured **4,251 heartbeats three times in a row**, and the naive run's 126-token proof measured **578 heartbeats across all three toolchains: 76.72**. (The 124-token variant at 543 heartbeats failed to parse on Lean v4.26, dropping its toolchain share to 2/3 and scoring 66.18.)

{{< callout title="Lesson Zero" >}}
Before any harness agent ran: *a number you haven't reproduced is a guess.*
{{< /callout >}}

## 3. The blind runs (4–6 Oct): six versions below the naive line

Between 4 and 6 October, I ran six iterations of the harness on `Core.InitsUpdatesComm` at tiny budgets (`$0.10` to `$1.00`). Every single one of them lost to the naive run.

| Run | What changed | Tokens / HB | Local score | Spend (Pi record) |
|---|---|---|---:|---:|
| naive (an LLM, no harness) | — | 126 / 578 | **76.72** | — |
| `luna-blank` | first harness | 224 / 4,251 | 33.33 | `$0.013` |
| `luna-source` | first packet: proof, context, signatures; ledger + graph | 147 / 1,456 | 66.71 | `$0.95` |
| `luna-v2` | frontier ranker, auto-merge worker, idea lanes | 206 / 1,821 | 55.07 | `$0.09` |
| `luna-v3` | stable prompt cache, charge actual usage only | 176 / 1,435 | 62.56 | `$0.11` |
| `luna-v4` | idea-lane scheduler, scratch probes | 211 / 1,049 | 60.37 | `$0.10` |
| `qwen38-v4` | same harness, Qwen | 221 / 557 | 62.75 | `$0.10` |

{{< fig num="Figure 2" src="f3-ladder.html" caption="Version ladder — every run as a dot, the naive 76.72 line across it" >}}

Looking at the traces, it's almost funny how systematically I had blinded the models. Here is every way the agent was forced to guess:

**1. It didn't have the proof.** `luna-blank` never put the original proof in the prompt. Luna spent its budget issuing roughly 170 `lean_goal` calls just to reconstruct the theorem and proof it was supposed to refactor, finally found it, re-indented it, and stopped at 33.33. The next morning I asked to prefill the first message with *everything the harness knows*. That message became the **packet**.

**2. It didn't know what the score rewarded.** Even with the proof in front of it (`luna-source` through `v4`), the model had no idea what a token or a heartbeat was worth. The `v5` spec, written on 6 October in the aftermath of those six runs, diagnoses it cleanly:

> The model never sees what the score rewards: it hill-climbs tokens (worth ~0.15 pt each) while the heartbeat axis (100 HB ≈ 0.78 pt) holds most of the value, and it has no idea which tactics are expensive.

One structural move—doing `induction` first—cut heartbeats from 4,251 to ~560, worth ~29 points on the spot. Instead, the harness pushed models into shaving single tokens.

**3. It couldn't trust the error messages.** Lean diagnostics came back offset by 14 lines from the file `lean_goal` was reading. Whenever a compile failed, the model inspected the goal on the wrong line—sometimes inside the next theorem entirely.

**4. The harness guessed too.** In `v2`–`v4`, I built an "idea-lane scheduler" that rotated lanes every four calls and rejected any candidate outside the active lane. It literally rejected a *compiling* induct-first repair one step from success. Worse, the lanes were hard-coded and leaked hints toward the naive solution, while the candidate graph wasn't exploring at all—the winning line was a single 31-node chain. Roughly 20–26% of spend went to protocol bookkeeping and rejected calls.

**5. Even the money was guessed.** `luna-source` had a "`$1` hard cap." When it tripped, the budget hook threw an exception that Pi silently caught and carried on past. My cost ledger stopped at `$0.7471` while Pi's own session record said `$0.9544`. Two runs later, the `luna-v3` ledger reported `$0.2019` while Pi billed `$0.1099` for the exact same tokens—because the ledger had applied a >272K-token price tier to requests that never crossed 272K. From then on, spend was computed strictly from settled, actual usage: no estimates, no reservations.

**6. An unrecorded measurement is a lost one.** On `v4`, Qwen actually *found* the induction-before-witness move: 205 tokens, 549 heartbeats. It was checked on one toolchain only; had it held on all three it would have scored 65.19, the best of any harness run so far. It was never promoted to the run's best because the very next request hit the `$0.10` stop. I only found the proof by replaying saved drafts offline.

{{< callout title="Lesson 1" >}}
Never hide the baseline, the scoring rule, or the real bill—when the harness guesses, the agent guesses.
{{< /callout >}}

## 4. v5 and v6 (6–10 Oct): handing the agent the price tag

In `v5` (6 October), I ripped out the idea-lane scheduler and stopped trying to think for the model. The model owned its lines of work. In exchange, the packet handed over the exact scoring rule *with this problem's numbers*—reference tokens, reference heartbeats, how many heartbeats one token is worth—plus the heartbeat cost of each tactic in the reference proof.

At the exact same `$0.10` budget on `Core.InitsUpdatesComm`, the numbers jumped immediately:

- **Qwen3.8-flash:** `62.75` → **`81.76`**
- **GPT-6 Luna:** `60.37` → **`74.72`**

Same models, same dime, same problem. The only difference was that the agent stopped guessing what the score rewarded.

`v6` (10 October) made the packet certified. Before any model runs, two Lean commands in `arena/lean/` measure the problem: one collects the context (namespace, `open` lines, imports, declarations used, and the goal state before each step), and one profiles the reference proof's heartbeats line by line (plus any unattributed heartbeats and the `sorry` floor of the statement). The packet is capped at 40,000 characters, contains zero proof hints and zero problem-specific code, and becomes the orchestrator's first message. Here is the top of a real packet from `putnam_1988_a2`:

{{< raw-toggle summary="Show raw packet excerpt" >}}
**Scoring rule (`putnam_1988_a2`):** mean of three percentages — token reduction, heartbeat reduction, and compatibility (a non-compiling proof scores zero).

- **Token reduction:** fewer tokens than the **2,162-token** reference (`1 token = 0.015 pts`)
- **Heartbeat reduction:** fewer heartbeats than the **58,092-HB** reference (`100 HB = 0.057 pts`)
- **Compatibility:** share of listed Lean versions that compile (`1 version = 16.67 pts`)
- **Exchange rate:** `1 token = 26.9 heartbeats` — once heartbeats are near their floor, tokens carry most of the remaining points.
===RAW===
Score: the mean of three percentages: token reduction, heartbeat reduction and compatibility.
Token reduction: percent fewer tokens than the reference proof (2162 tokens).
Heartbeat reduction: percent fewer heartbeats than the reference proof (58092 heartbeats).
Compatibility: percent of the listed versions on which the proof compiles.
A proof that does not compile scores zero.
Rates: 1 token = 0.015 points; 100 heartbeats = 0.057 points; 1 version = 16.67 points.
On this theorem one token is worth 26.9 heartbeats: once heartbeats are near their floor,
tokens carry most of the remaining points.
{{< /raw-toggle >}}

{{< fig num="Figure 3" src="f6-packet.html" caption="Packet before and after — luna-blank's first message against a v10 packet excerpt" >}}

`v6` also added a lossless journal of every model request, tool call, and settled cost, so any postmortem question (*"what did the agent see when it made that move?"*) could be answered from disk.

And it taught me one brutal lesson about measurement infrastructure. During the `v6` coverage campaign, a run burned **5.6 hours** with **238 out of 238 Lean checks timing out**—cold imports were taking 128 to 192 seconds against a 180-second timeout while the models kept spending. That failure birthed the warm Lean service (`arena/lean_session.py`, keeping Lean workers alive with Mathlib already imported), a startup health gate (compile the untouched reference proof on at least two warm workers or exit 75), and a circuit breaker that halts a run as `lean_unhealthy` after five consecutive timeouts.

With `v6` running, I tested a three-theorem pilot: DeepSeek V4.1 Flash won all three (Core **86.07**, PhysLib **88.25**, CSLib **86.44**), landing its structural rewrite in the first 2 to 5 minutes for `$0.02–$0.04` and capturing 73–83% of its total gain.

On **10 October**, I made my first official upload on the 15 warm-up problems: **84.41, rank 4 of 27**. More importantly than the rank, the official score matched my local proxy within **0.6 points** on all 15 problems—meaning I could trust my local ruler between uploads.

{{< callout title="Lesson 2" >}}
Hand the agent the price tag and keep the evaluator warm—measured context and fast compilation beat clever scheduling.
{{< /callout >}}

## 5. v7 (10–16 Oct): a price for every step

`v6` told the agent how much the *whole proof* cost. `v7` (16 October) pushed measurement down to the individual tactic step:

- **Per-step prices:** every step of every candidate proof gets a token count and an inclusive heartbeat price, printed right next to the goal before that step.
- **A real candidate graph:** every compiled proof is stored as a node with exact parent links and merges (motivated by an offline `v5` finding where combining proofs across runs beat single runs by 6 to 30 points on four theorems).
- **One budget path:** spend control from settled actual cost only—the `v3` fix—became the sole budget path.
- **Auditable text:** every model-facing prompt and tool description moved out of Python/TypeScript code into `agent-text/`, so what the agent sees can be read, diffed, and reviewed in one place.

With step prices, the agent stopped asking *"is this proof cheaper?"* and started asking *"which step is expensive, and what is it worth to fix it?"*

Official warm-up score: **88.45, rank 7** (the leader had 91.28).

{{< callout title="Lesson 3" >}}
Whole-proof scores tell the agent whether it won; per-step prices tell it where to cut.
{{< /callout >}}

## 6. v8 (16–23 Oct): a team on one ledger

By `v8` (23 October), the bottleneck wasn't measurement—it was exploration economics. Having one expensive reasoning model grind out small token edits is like paying a principal architect to sand drywall.

So I split the team by role and price:

- **Orchestrator:** **GPT-6.1 Sol** (`$2.00` / `$10.00` per M input/output tokens, thinking `high`) reads the packet, plans lines of work, delegates written missions, compiles its own structural drafts, and decides which structures survive. Sol accounts for ~58–60% of total spend and ~`$0.13` per new best.
- **Workers:** up to five concurrent **DeepSeek V4.1 Flash** sessions (`$0.15` / `$0.60` per M, thinking `low`) across four job slots plus one dedicated merge slot. The continuous `trim` worker is a cheap scalpel: ~`$0.015` per new best.

The job roles borrow directly from FunSearch's island model and the per-niche archives of MAP-Elites and AlphaEvolve:

- **`trim`:** runs continuously, making small token edits on the newest best.
- **`token` island** and **`heartbeat` island:** each pushes one axis down independently.
- **`family` island:** owns a proof structure *different* from the current best, so an alternative idea that loses on score *today* isn't killed before it gets trimmed.
- **`merge`:** harness-launched when at least two distinct jobs hold new record nodes, combining their best subproofs into one.

All actors draw from **one shared cost ledger**, with no per-actor or per-island caps. If you split the budget into fixed slices, you strand money in whichever role goes idle—and which role idles changes from theorem to theorem.

{{< fig num="Figure 4" src="f7-architecture.html?view=team" caption="The team — Sol orchestrator and five DeepSeek workers on one shared ledger" >}}

On **23 October**, `v8e` scored **90.63, rank 6** on the warm-up set. A gap analysis against the leader (93.06) showed where the remaining difference lived: tokens **83.58 vs 88.75**, heartbeats **88.31 vs 90.44**.

{{< callout title="Lesson 4" >}}
Split roles by price, not by fixed budget slices—let one shared ledger fund whichever line is actually moving.
{{< /callout >}}

## 7. The graveyard: every attempt to skip the measurement

This is the chapter that convinced me the central rule wasn't just a nice design preference—it was the whole signal. Every time I tried to bypass Lean's measurement loop with a heuristic, a mechanical shortcut, or free-text chatter, it failed. Almost every time I gave the agent *more* measured facts, the score moved up.

**Mechanical search (zero gains).** If shorter proofs score well, why pay an LLM to trim closers? I ran a sweep of 336 closer variants on one problem: zero wins. Then I ran an offline sweep of roughly **13,500 automated Lean checks across eight problems**—closer replacements, `grind` hints, case collapses, Mathlib tactics. **Zero gains.** Every short syntactic win blew up heartbeats (`grind` and `aesop` cost 300+ heartbeats just to invoke).

**Golf (the 63-token wall).** Repeatedly polishing one saved proof ("golfing") hit an immediate floor: three runs (DeepSeek, DeepSeek with cards, Sol with cards) all stalled at **63–64 tokens**, inching from 89.10 to 89.26. Sol cost roughly twice as much as DeepSeek for zero gain. I deleted golf, seeding, and closer sweeps from the codebase.

**Bare swarms (mode collapse).** I ran eight agents on the SKI problem with no harness across two model families. Six of the eight found the natural proof shape within minutes and then stalled near 263 tokens; best score: **67.04**. Giving them a shared free-text idea log made it *worse*: four agents collapsed onto the exact same route, with pairwise similarity **0.82–0.89**. The harness took SKI from ~265 tokens down to ~130.

**Stock Codex, with and without the packet (the cleanest causal test).** To separate "harness machinery" from "measured facts," I ran stock Codex from scratch on SKI:

| Setup | Score | Notes |
|---|---:|---|
| Neutral prompt | 73.46 | `$1.08`; quit on its own after 14 min, 0 subagents, 0 Lean MCP calls |
| Delegation prompt + 3 resumes | 72.51 | `$2.52` |
| **My packet in its first message** | **76.82** | `$1.71` (hit usage limit; harness stood at 78.54 at the same spend) |
| Full harness (two runs, `$2.50`) | **80.86**, 79.62 | `$0.50` → 69.8; `$1.08` → 75.37 |

Adding delegation and three resumes moved stock Codex by nothing (`-0.95`). Dropping my packet of measured facts into its first message moved it by **+4.3 points**.

**The visible stop button (Goodhart's Law in 10 minutes).** In `v5` and `v6`, agents could see a `finish` tool. In both versions, they gamed it—calling `finish` just to read the remaining budget or bail early. In the final harness, there is no stop option, explicit or implicit, and tool text never mentions speed or cost. A run ends only when settled spend hits the limit. (Observed across two versions, not a controlled A/B test.)

**Other models and open weights.** DeepSeek orchestrating GLM workers on SKI reached **65.73** (`~$0.42`), below DeepSeek-only runs near 69. On replayed SKI turns, open-weights compile rates lagged (Qwen3.8-27B **42%**, Gemma **23%**, Leanstral **24%** vs DeepSeek **50%**), live Leanstral peaked at **49.47**, and small orchestrators never delegated on their own. The closed track became the only submission path.

{{< callout title="Lesson 5" >}}
Don't replace Lean's measurement loop with heuristics, mechanical closer sweeps, or free-text chatter—and never give an agent a stop button it can game.
{{< /callout >}}

## 8. v9 and v10 (23–31 Oct): the harness keeps the books

The final two versions (`v9` on 28 October, `v10` on 31 October) stopped trusting the agents to manage their own bookkeeping—while still letting them choose every mathematical move.

**The idea board.** Every line of work (`I1`, `I2`, …) is tracked with every attempt's *measured* result. Models name a line; the harness does the counting. In the bare swarm, agents shared free text and collapsed onto one route. Here, they share numbers.

**The gap rule.** Sol reads a portfolio of open structures and a list of *gaps*, such as *"no structure besides the best's is open."* If Sol leaves a gap unanswered for **5** of its own requests, the harness launches the job itself and notifies Sol. I added this rule after a rewrite of the team code regressed SKI, Wick, and EM from 67–80 down to 57–59 (one trial each) because nothing forced a whole-proof structural rework anymore.

**Strategy cards.** `agent-text/cards.json` holds **27 cards** (pruned from 78), each describing one general rewrite move with regex triggers, when/how instructions, a compiled before-and-after example, and its measured effect on tokens and heartbeats. Eighteen were mined from warm-up parent→child cost drops (`mine_moves.py`), and 9 general techniques were added during the campaign. A leak check rejects any card containing a benchmark identifier or any 25-character substring of a benchmark proof. Here is the "how" from the first card, verbatim:

> Delete the wrapper and put its body at top level; delete each restating have and use the hypothesis directly; delete every line whose removal still compiles … After each compile read the warnings: a simp or rw argument reported unused is dead weight …

A model reads a card and decides; the harness never applies one.

**Code mode (`run`).** `v9` gave Sol a `run` tool to execute short JavaScript snippets calling only the proof tools. Here is the honest measurement: on SKI at `$0.50`, three runs with guarded code mode scored **65.2–66.8**, *below* the **69.8** scored without it (one unrestricted variant reached 71.3 once).

**An allowlist, not a promise.** The Pi launch line is `--no-builtin-tools --no-extensions` plus one extension, `arena.ts`. An agent cannot call a tool it wasn't started with, so every action passes through something the harness measures.

**A small core.** `v10` moved every optional tool into `addons/` and enforced one-path discipline: the core reads only runs stamped with the current schema, and environment search runs against 52 pre-built SQLite indexes (covering all 60 problems) without ever starting Lean.

{{< fig num="Figure 5" src="f7-architecture.html" caption="The 5-stage verification pipeline and 8-tool arena surface" >}}

{{< callout title="Lesson 6" >}}
Let the model choose the math, and let the harness keep the books—and enforce structural exploration when the orchestrator stalls.
{{< /callout >}}

## 9. One run, up close (`putnam_1988_a2`)

Theory is cheap; here is what the loop actually looks like inside a single 14.7-minute run on `putnam_1988_a2`. The reference proof is **2,162 tokens** and **58,092 heartbeats**. The budget is **`$0.50`**.

{{< fig num="Figure 6" src="f1-loop.html" caption="The loop, replayed — full-run stepper (agent | harness | Lean proof)" >}}

- **Minute 2.** Sol's first compile deletes the outer `have h_main` wrapper—the exact move on card S44: `−172` tokens, `−1,039` heartbeats, score **36.58**.
- **Minute 3.** The heartbeat island (`job3`) discovers a different proof structure: an explicit `HasDerivAt` witness for \(g(x) = e^{x}\sqrt{2x-1}\). That single structural move drops `−1,680` tokens and `−41,697` heartbeats: **83.16**.
- **Minute 4.** Sol has been pushing a second structure, \(g(x) = \sqrt{(2x-1)e^{2x}}\), and its draft fails on the last line, `nlinarith [hs]`. Sol replaces that line with `rw [hs]; ring`. Look at the numbers: against the failing draft, the fix **adds 1 token** and **cuts 1,013 heartbeats**, and the proof closes at 334 tokens and 6,178 heartbeats—a new best, **91.31**. An agent optimizing for proof length would *never* pick that line—it is longer than the one it replaced! An agent reading the packet's exchange rate (1 token = 26.9 heartbeats, so 1,013 heartbeats are worth ~38 tokens) makes that trade immediately.
- **Minutes 6–10.** Sol and the `trim` worker strip scaffolding: **91.84**, **92.52**, **92.64**.
- **Minute 11.** The `trim` worker reads the best proof, compiles two drafts, and the harness replies:

```text
n80 from n66: 13 lines changed · tokens 195 (−82 vs n66, −75 vs best) · heartbeats 5203
(−181, −161 vs best) · versions 1/1 · score 94.01
changed steps: s3,s4 (91→82 tok); s6 (6→7 tok); s8 (138→64 tok)
Checks: primary passed; full passed; cold not_checked.
all-pin verified best n80
```

  In its very next thought, the worker quotes the step breakdown back to plan its next edit: *"Excellent! n80 compiles: 195 tokens, 5203 HB, score 94.01 … Step breakdown: s3+s4 82, s6 7, s8 64."*

- **Minute 12.** Two more drafts. `n93` shaves 4 tokens off the best, at the cost of **+1,319 heartbeats**. The worker checks the reply and throws it away on the spot:

  > n93 (inline h) saved 4 tokens but added 1319 HB (score lower). So keep n92.

- **Minute 13.** The harness hands over a *search map* ranking the steps of the current best by how many points remain on the table:

```text
| step | tokens | heartbeats | pts  | tries | shortest  | last gain |
| s8   | 64     | 2911       | 2.66 | 98    | -9 in n99 | 15        |
```

- **Minute 14.** Node `n107` hits **177 tokens, 5,089 heartbeats, 94.35** right as settled spend reaches `$0.50`. The final cold check recompiles it across every listed toolchain and records **5,113 heartbeats: 94.34**. (Heartbeats drift by a few tens between compiles; the final cold check is the official number.)

Over 14.7 minutes, the harness recorded **111 attempts**. **78 did not compile.** Every single one was measured, logged, and made visible to the next actor. Nowhere in the run did a model guess what an edit would score.

{{< fig num="Figure 7" src="f2-graph.html" caption="Candidate graph of putnam_1988_a2" >}}

## 10. The campaign (1–4 Nov), one last bug, and where measurement says stop

The organizers released 47 new problems for the final benchmark; combined with 13 of the 15 warm-up problems, that made 60. The campaign ran from 1 to 4 November.

Even on the final day, measurement caught a silent blindfold. On 4 November, I noticed `arena/search.py` was filtering out declarations marked `private = 1`. In Lean's module system—used by 697 of 884 files in Strata—non-public declarations are mangled to `_private.<Module>.0.<name>`, so the filter was hiding legal library lemmas from the agent. Fixing it expanded Strata's visible index from **1,717 to 2,174** names. One fresh `$0.75` run immediately vaulted `Lambda.denote_suffix_irrel` from **57.86 to 81.53** (481 → 349 tokens, 2,981 → 676 heartbeats) using `denote_Denotes` and `Denotes_denote`. Its first drafts broke on Lean v4.27.0 (one lemma only existed in v4.31.0), the background toolchain check caught it, and the run fixed it itself.

Measurement also revealed the **physical floor** of the benchmark—where no tactic rewrite can help:

- **FTheory:** ~99% of heartbeats (98.7% on the one I profiled) sit inside the kernel via `decide +kernel`, which the rules permit. Tactic edits cannot touch kernel evaluation. On FTheory Q5, a 6-token proof (reference: 12 tokens) cost 89,848 heartbeats against the reference's 74,045, scoring \((50 + (-21.3) + 100) / 3 = 42.89\): half the tokens, a negative heartbeat score, all toolchains passing.
- **Pauli:** **40–60%** of heartbeats sit in elaborating the *statement* itself (floors of 42.7k and 62.8k heartbeats on the two measured problems). Because `#count_heartbeats` measures the whole declaration, no proof edit can pass that floor.
- **Elaborator options:** probing options like `smartUnfolding` moved scores by at most ±2%, inside run-to-run noise.

Across all 60 problems, the submitted entry finished **rank 13** on the official leaderboard at **82.65%** (**70.09%** token reduction, **77.85%** heartbeat reduction, **100.0%** compatibility, matching the local expected score). Warm-up scores (90.63) and final scores (82.65) are not comparable because of the kernel and statement floors in the 47 new problems.

The submitted run cost **`$117.57` total**—**`$1.96` per problem on average**, **`$2.66` at most** (the crossing call past my internal `$2.50` limit, well under the `$3` cap). Yield per dollar followed a clean curve: ~30–50 points/`$` in the first `$0.50`, ~18 points/`$` resuming to `$1.00`, and ~9 points/`$` on a fresh `$1.00` run.

{{< fig num="Figure 8" src="f8-commits.html" caption="Commit calendar, 4 Oct – 4 Nov (888 commits)" >}}

The month in numbers (5 October – 4 November, real-model runs):

| Metric | Count |
|---|---:|
| Commits (4 Oct – 4 Nov) | 888 |
| Runs | 325 |
| Model requests | 61,968 |
| Lean evaluations of candidate proofs | 29,834 |
| Distinct candidate proofs (graph nodes) | 18,697 |
| Jobs delegated by an orchestrator | 1,548 |

{{< callout title="Lesson 7" >}}
Stop when marginal score per dollar flattens—and never let a background profiler leave the agent planning on `pending` numbers.
{{< /callout >}}

## 11. What this doesn't show

Before taking any of these lessons as universal laws, here is what the data does *not* support:

- **Small-n ablations:** most comparisons in Chapter 7 are \(n=1\) or \(n=2\). They show direction, not effect size.
- **Under the cap:** no problem ran to the full `$3` competition limit (internal stop was `$2.50`).
- **Strategy cards:** the 27-card deck was mined from warm-up runs (plus 9 general cards added during the campaign); `--no-cards` disables them.
- **The day-0 baseline:** the 3 October naive run had light human steering (*"continue"*, *"I guess we can stop here"*), so it wasn't a pure zero-intervention contest.
- **Run-to-run variance:** I did not run multi-seed variance sweeps for every harness version. Where I did re-run from scratch, spread was real: six `v10` reruns on SKI at `$0.50` spanned **57.6 to 68.9**; two `v9` runs on SKI at `$2.50` scored **80.86** and **79.62**; three on Wick scored **79.81, 76.77, 78.42**.
- **The harness broke its own rule in one place.** A new best's per-step heartbeats came from a background profile job that queued *behind* the multi-toolchain checks. As a result, the reply right after a new best often printed `pending` for step heartbeats (in `putnam_1988_a2`, `n20`'s step numbers arrived ~41 seconds late). In those moments, the agent was planning its next move without the numbers pointing to the next hotspot.

## 12. Back to `Core.InitsUpdatesComm`

Look back at `Core.InitsUpdatesComm`, the theorem from day zero. It started at **224 tokens and 4,251 heartbeats**. `luna-blank` scored **33.33**. The naive LLM in a plain Pi session scored **76.72** (126 tokens, 578 heartbeats). In the final submission, `Core.InitsUpdatesComm` sits at **64 tokens, 180 heartbeats, 3/3 toolchains: 89.07**.

{{< fig num="Figure 9" src="f5-inits.html" caption="Time-lapse of Core.InitsUpdatesComm — proof per version, per-line heartbeat heat" >}}

So why did a naive run with an LLM beat my first "well-planned" harness?

Because the naive run had a seven-second compile loop and nothing standing between the model and Lean. My first harness took that loop away and replaced it with my own guesses about what the agent should try, when it should switch ideas, and what a proof edit was worth.

The fix wasn't a smarter planner. It was moving every number the agent needed into the harness: the exact exchange rate for this theorem, a token and heartbeat price for every step, a verdict on every toolchain, a ledger of settled spend, and an idea board of measured results. Once the harness did all the measuring, I could get out of the way.

The models decide what to try. Lean decides what counts. The harness makes sure nobody has to guess.

## References and artifacts

- **Paper:** *The Harness Measures, the Agents Refactor: A System for Lean Proof Refactoring*, VeriCodeGen @ NeurIPS 2026 (OpenReview #6). [OpenReview](https://openreview.net/forum?id=fG0UhWQlAJ)
- **Code:** [github.com/HrushikeshPawar/lean-refactor-pi](https://github.com/HrushikeshPawar/lean-refactor-pi) (tag `vericode-submission`).
- **Figure scripts and data:** `static/lean-arena-figures/` in this site's repository (each figure's JSON is in `data/`).
- **Prior work & inspiration:** ImProver; ProofOptimizer; Lean Refactor (`arXiv:2605.20244`); FunSearch; MAP-Elites; AlphaEvolve; OPRO; autoresearch; OpenProver; Arbor; SWE-agent; Kimina Lean Server; Pi; OpenCode.
