# A1 Research Kit — The Imitation Game Was Never a Benchmark

**Reading budget:** 10–12 hours total, weeks 1–3. Reading time beyond the cap comes out of writing time, not the deadline.
**Prime directive:** every reading maps to a numbered section of the A1 outline. If a source maps to no section, it goes to the backlog, not the reading pile.
**Draft-early rule:** after the first pass through Turing (1950), immediately draft Section 2 (the exact imitation-game protocol). Do not finish the reading list before writing begins.
**Provenance note:** compiled from model memory (knowledge cutoff Jan 2026). Citations are believed accurate; verify each link/venue before citing, and check for newer versions of the 2024–25 items.

---

## Tier 1 — Primary sources (mandatory, deep annotation)

### 1. Turing, A. M. (1950). "Computing Machinery and Intelligence." *Mind* 59(236): 433–460.
The primary source for the whole article. Read the original *Mind* text, not summaries.
Annotate specifically:
- **The gender-game ambiguity (→ Section 2):** the original game is interrogator / man-pretending-to-be-woman / woman. Turing then asks what happens when a machine takes the man's part. Scholars (Sterrett, Copeland, Genova) disagree about whether the machine imitates *a woman* or plays *the deception game generally*. Your protocol section should state which reading you adopt and why.
- **The operational turn (→ Section 1):** why he declares "Can machines think?" too meaningless to discuss, rather than defining terms.
- **All nine objections (→ Section 3):** group them yourself before reading anyone else's grouping. Note objection 9 (Extra-Sensory Perception) — Turing treats the evidence for telepathy as "overwhelming" and proposes a telepathy-proof room. Evidence of how differently the 1950 intellectual landscape was shaped.
- **The prediction (→ Sections 2, 5):** ~10⁹ bits of storage, average interrogator ≤70% correct after 5 minutes, by ~2000. A falsifiable forecast — compare against Tier 3 empirical results.
- **The learning-machines section (→ Section 7 + future Track A):** the child-machine educated by rewards and punishments. Proto-RL in 1950; thread to cite again when the REINFORCE series launches.

### 2. Turing, A. M. (1948). "Intelligent Machinery." National Physical Laboratory report (unpublished until 1968; reprinted in *Machine Intelligence 5* and in Copeland's *The Essential Turing*).
The neglected precursor. Contains "unorganized machines" (A-type/B-type) — trainable random Boolean networks, i.e., proto-connectionism two decades before it had a name — plus early search/genetical ideas.
Anecdote (verify wording in Copeland or Hodges before publishing): NPL director Sir Charles Darwin — grandson of the naturalist — dismissed the report as a "schoolboy essay." Unpublished in Turing's lifetime.
Use for: Section 1 historical setting; texture on how far ahead of his institution Turing was.

### 3. (Optional) Turing's 1951–52 broadcasts and lecture: "Can Digital Computers Think?" and the BBC roundtable "Can Automatic Calculating Machines Be Said to Think?" (with Braithwaite, Jefferson, M. Newman). In Copeland, *The Essential Turing*.
Shows Turing's views in dialogue, including his more relaxed conversational claims. Skim only; mine for one good quotation.

---

## Tier 2 — Classic counterviews (pick 4 of 5; feeds Sections 3–5)

### 4. Block, N. (1981). "Psychologism and Behaviorism." *Philosophical Review* 90(1): 5–43. **[mandatory within this tier]**
The lookup-table ("Blockhead") argument: a machine storing every sensible conversation tree passes any behavioral test with zero intelligence. The single most important reading for your central claim about what behavioral indistinguishability can and cannot establish. Note the compute/storage implausibility rebuttal and why it does not fully dissolve the conceptual point.

### 5. Searle, J. (1980). "Minds, Brains, and Programs." *Behavioral and Brain Sciences* 3(3): 417–457.
Chinese Room. Read the target article **and the open peer commentaries** in the same BBS issue — the commentaries (and Searle's reply) are the views-counterviews goldmine; the Systems Reply and Robot Reply matter more for your essay than the thought experiment itself. Keep your usage narrow: Searle attacks "understanding," not test methodology — say so explicitly to avoid the standard conflation.

### 6. French, R. (1990). "Subcognition and the Limits of the Turing Test." *Mind* 99(393): 53–65.
Argues the test probes human subcognitive association structure, making it a test of *being human*, not of intelligence. Directly useful for Section 5 (distribution shift, what the test over-measures).

### 7. Hayes, P. & Ford, K. (1995). "Turing Test Considered Harmful." *IJCAI 1995.*
The engineering counterview: the test as a goal misdirected the field toward imitation instead of useful intelligence. Pairs well with your "not a leaderboard" thesis.

### 8. Dennett, D. (1985). "Can Machines Think?" (in Shafto, ed., *How We Know*; reprinted widely.)
Defense of the test as much harder than its pop reputation. Useful foil so Sections 3–5 don't read as a pile-on.

**Shortcut option:** Shieber, S. (ed., 2004). *The Turing Test: Verbal Behavior as the Hallmark of Intelligence.* MIT Press — anthology containing most of the above plus Turing 1950. One-book route if PDF-hunting drags.

**Judge-gullibility thread (skim, → Sections 5–6):**
- Weizenbaum, J. (1966). "ELIZA — A Computer Program for the Study of Natural Language Communication Between Man and Machine." *CACM* 9(1). The ELIZA effect: people attribute understanding under minimal cues — your judges will too.
- Shieber, S. (1994). "Lessons from a Restricted Turing Test." *CACM* 37(6). The Loebner Prize autopsy; what goes wrong when the protocol is weak. Cautionary template for your experiment's design choices.

---

## Tier 3 — Modern bridge (Sections 4–7 + experiment design)

### Mandatory anchors
- **Jones, C. & Bergen, B. (2024–25).** UCSD controlled Turing tests: "People cannot distinguish GPT-4 from a human in a Turing test" (2024) and the follow-up ("Large Language Models Pass the Turing Test," 2025) where a persona-prompted model was judged human ~73% — more often than actual humans. **Check for the newest version before citing.** This is your empirical anchor and your experiment's design template: they published prompts, interface, and analysis. Your Section 6 pilot should explicitly borrow and cite their protocol choices (session length, pairing, judge instructions).
- **Zheng, L. et al. (2023).** "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena." *NeurIPS 2023 D&B.* Position bias, verbosity bias, self-enhancement bias. Feeds your experiment design AND bridges to your production-evals identity. Cite when specifying judge instructions and randomization.

### Case studies — pick exactly TWO (scope guard: "at most two modern reasoning evaluations")
- Mirzadeh, I. et al. (2024). "GSM-Symbolic: Understanding the Limitations of Mathematical Reasoning in LLMs." (Apple.) Performance drops under surface perturbation of GSM8K — construct validity in action.
- Zhang, H. et al. (2024). "A Careful Examination of LLM Performance on Grade School Arithmetic" (GSM1k, Scale AI). Contamination measured by building a fresh clone of the benchmark.
- McCoy, R. T. et al. (2023/24). "Embers of Autoregression." Teleological account: LLM accuracy varies with task/answer *probability*, not just difficulty — the sharpest "alternate explanations" framework for Section 5.
- Dziri, N. et al. (2023). "Faith and Fate: Limits of Transformers on Compositionality." *NeurIPS 2023.* Compositional-task degradation; pairs with either math paper.

Selection guidance: GSM-Symbolic + Embers gives one perturbation study + one explanatory framework (recommended). GSM1k substitutes cleanly for GSM-Symbolic if you prefer the contamination angle.

### Methodology framing — pick ONE
- Chollet, F. (2019). "On the Measure of Intelligence." Skill vs. intelligence; generalization-difficulty framing; ARC. Strong fit for Section 7.
- Raji, I. D. et al. (2021). "AI and the Everything in the Whole Wide World Benchmark." *NeurIPS 2021 D&B.* Construct-validity critique of general benchmarks.
- Bowman, S. & Dahl, G. (2021). "What Will It Take to Fix Benchmarking in Natural Language Understanding?" *NAACL 2021.* Reliability/validity checklist you can mirror in Section 4.

---

## Section → reading map

| A1 section | Readings |
|---|---|
| 1. The question Turing refused to answer | Turing 1950 (opening); Turing 1948; Copeland/Hodges context |
| 2. The exact imitation-game protocol | Turing 1950 (close reading + gender-game ambiguity) |
| 3. Nine objections, grouped | Turing 1950; Dennett 1985 |
| 4. From game to evaluation specification | Zheng 2023; Bowman & Dahl / Raji / Chollet (chosen one); Shieber 1994 |
| 5. "Passes the benchmark" ≠ "possesses the capability" | Block 1981; French 1990; chosen two case studies; McCoy if selected |
| 6. The blinded pilot experiment | Jones & Bergen (protocol template); Zheng 2023; Weizenbaum 1966 |
| 7. Reasoning without mind-reading | Chollet 2019 (if chosen); synthesis |
| 8. Conclusion | Hayes & Ford 1995 as the counterview to answer |

---

## Reading protocol (per source, timeboxed)

1. Tag notes in the B2 claim-ledger style: **source / observation / inference / speculation.**
2. One paragraph summary *in your own words* — if you can't write it, you haven't read it.
3. One line: **"What this changes in my draft."** If the answer is nothing twice in a row, stop reading and write.
4. Timebox: 45–75 min per paper (Turing 1950 gets 2 sessions; Searle+commentaries gets 90 min max).

## Experiment — week-1 actions (critical path)

- [ ] Day 1–2: recruitment message sent to judge candidates (before finishing any reading).
- [ ] Lock the minimum viable experiment: 24 prompts × 5 categories, 3–5 judges, length-matched answers, randomized order.
- [ ] Freeze protocol document (prompts, judge instructions, analysis plan) **before** collecting any responses; commit the frozen version to the repo for timestamped pre-registration.
- [ ] Borrow protocol details from Jones & Bergen and cite the borrowing.

## Out of scope (park in backlog, do not read for A1)

Consciousness literature beyond Searle; full history of AI; benchmark surveys beyond the two case studies; Loebner Prize deep history beyond Shieber 1994; anything about RL (that's the next series).
