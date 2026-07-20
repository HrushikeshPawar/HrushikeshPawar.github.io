# A1 — Draft spec: Sections 1–3

**This is a spec, not a draft.** It's a self-review checklist compiled from decisions already reached (grilling session + synthesis note in the Research Vault) — it names what each section needs to contain and what still has to be verified before the section counts as done. It does not contain article prose, and isn't meant to be pasted in.

Companion doc: `A1-turing-1950-synthesis.md` (Research Vault, `02 - Working Notes/`) — the full reasoning and source annotations behind every point below live there. This spec is the compressed, section-shaped version of it.

---

## Decision log entry (2026-07-20): artifact pivot

The essay's committed artifact changed from a self-run judged pilot to a **forensic comparison of Turing's 1950 prediction against Jones & Bergen's (2024–25) published results** — no judges recruited, no live experiment run. Recorded here and in `content/essays/imitation-game/index.md` frontmatter (`artifact` field, updated). The research kit's "Experiment — week-1 actions" checklist (`A1-research-kit.md`) is now moot for this piece; left as-is in the kit rather than edited, since the kit is a reading/planning document, not the source of truth for the current artifact (the frontmatter is).

This spec covers Sections 1–3 only. Sections 4–6 depend on Block (1981) and Zheng (2023), not yet read — out of scope here.

---

## Section 1 — The question Turing refused to answer

**Central point:** Turing declares "Can machines think?" too meaningless to discuss and replaces it with an operational question. This section sets up why an operational reframing was the move, not a dodge.

**Must include:**
- The operational turn itself — why Turing declines to define terms and substitutes the imitation game instead.
- Historical setting: how far ahead of the intellectual mainstream this move was.

**Open dependency — not yet resourced:** Turing 1948 ("Intelligent Machinery") is the kit's called-for reading for this section's historical texture — the "unorganized machines" precursor and the Sir Charles Darwin "schoolboy essay" dismissal anecdote. **Unread.** Section 1 is draftable without it (the core operational-turn argument stands on Turing 1950 alone), but the historical texture will be thin until this is read. The anecdote specifically needs wording verified against Copeland or Hodges before use — do not quote from memory.

**Done-when:**
- [ ] States the operational-turn argument in your own words, sourced to specific 1950 passages (already annotated, p.1–2).
- [ ] Either includes 1948-sourced historical texture, or explicitly notes its absence as a deliberate scope call for this draft.
- [ ] No claim about the 1948 report or Darwin anecdote appears without a verified citation.

---

## Section 2 — The exact imitation-game protocol

**Central point:** state and justify the general behavioral-indistinguishability reading of the game (not the literal gendered-mimicry reading), as your own adopted position.

**Fully resourced — no open dependency.** This is the one section with nothing blocking it.

**Must include:**
- Turing's literal three-person setup (interrogator / man A / woman B) and the specific ambiguity when a machine takes A's part.
- Your adopted reading: general deception/behavioral-indistinguishability, not literal woman-mimicry — stated as your own position with the one-sentence justification (Turing's own de-gendered restatement two paragraphs later, and every empirical descendant of the test implementing the general version).
- Frame this as a stated position, not a survey of the Sterrett/Copeland/Genova split — you're not writing a literature review here.

**Done-when:**
- [ ] The adopted reading is stated as a decision with reasoning, not hedged as "some scholars think X, others think Y."
- [ ] Directly quotes or closely paraphrases the two specific passages (p.1 setup, p.7 de-gendered restatement) that ground the reading.

---

## Section 3 — Nine objections, grouped

**Central point:** your own grouping of Turing's nine objections, organized around what serves the central claim — not a reproduction of Turing's own taxonomy.

**Grouping to use** (from the synthesis note):
1. **Evidentiary-status objections** (carry the section's weight, proto-versions of your thesis): Argument from Consciousness, Lady Lovelace's Objection.
2. **Capability-doubt objections, closed at the crude/1950 level, deeper version deferred to Section 5**: Various Disabilities, Argument from Informality of Behaviour.
3. **Named-and-parked, deliberately not solved**: "Heads in the Sand" (Pandora's box, orthogonal to test-validity), Continuity in the Nervous System (one-sentence continuous-internals point, explicitly not given full justice, no quantum-computing tangent).
4. **Dismissed as historically contingent**: Theological Objection, Extra-Sensory Perception — with the one citable observation that Turing treats these two inconsistently (waves off Theological, takes ESP oddly seriously).
5. **Already resolved from first-pass annotations**: Mathematical Objection (Gödel/self-referential questions).

**Load-bearing precision to protect:** Section 3 closes the *crude* capability-doubt claims (Disabilities, Informality) — it must not let that closure quietly imply the deeper evidentiary question is also closed. That deeper question is Section 5's job. Check this explicitly on re-read; it's the easiest place for the essay to accidentally contradict itself.

**Open dependencies — not yet resourced:**
- ~~§6 re-read (verification pass)~~ — **done, 2026-07-20.** Reread, then discussed; positions below are source-checked (note: no new Zotero highlights were added during the reread, so the check is on the author's word rather than a visible annotation trail).
- **Dennett (1985):** kit-specified reading so this section doesn't read as a one-sided pile-on. Unread.
- **Citations to verify before use** (do not draft with these unsourced):
  - Demis Hassabis "consciousness question left open" — quote/source not yet found.
  - Fly connectome claim — use precisely: **FlyWire Consortium** (Princeton, Murthy & Seung, NIH, *Nature* 2024) for "complete adult fly connectome"; Google Research's actual contribution was the 2020 **hemibrain** project (partial map, tooling only, Janelia-led). Don't conflate the two.
  - AlphaEvolve and Erdős-problem claims (feeds Lovelace's Objection) — already verified with sources in the synthesis note; carry the citations forward, don't re-cite from memory.

**Structural note to use, not lose:** the three-way callback — Lovelace's Objection ↔ Turing's own "digital computer with a random element" aside (p.5, declines to call it free will) ↔ the planned proto-RL closing subsection. Worth making explicit rather than letting these sit as three unconnected points.

**Done-when:**
- [ ] All nine objections are accounted for somewhere (grouped, resolved, or explicitly parked) — none silently dropped.
- [x] §6 has been re-read and the grouping checked against the actual text, not just against this spec. *(done 2026-07-20)*
- [ ] Dennett read, and Section 3 checked against it for one-sidedness.
- [ ] Every citation above is verified before it appears in the draft — none shipped from memory.
- [ ] The crude-capability-closed / deeper-question-deferred-to-Section-5 distinction is explicit in the text, not implied.

---

## Pointer for later: AlphaGo Move 37 → Section 5, not Section 3

Decided 2026-07-20: Section 3's Lovelace's Objection paragraph uses AlphaEvolve, not Move 37 — AlphaEvolve gives an objectively verifiable result (a correct 48-multiplication algorithm), where Move 37's "creativity" is expert Go players' subjective aesthetic judgment; AlphaEvolve is also on-theme for an LLM-evaluation essay where Move 37 is a pre-LLM tangent.

Move 37 is held for **Section 5** instead: its actual arc — looked like inexplicable genius in the moment, later understood as a legitimately strong move once analysis caught up, not mysticism — mirrors Section 5's core argument that passing a benchmark impressively doesn't mean what observers initially assume it means. Use it there, not here.

---

## Cross-section checks before calling any of 1–3 "done"

- [ ] Editorial standard (`CLAUDE.md` §2): sources separated into fact / interpretation / speculation where relevant, especially in Section 3's historical claims.
- [ ] No citation appears that hasn't been verified this cycle (Hassabis quote, connectome attribution, 1948 anecdote wording).
- [ ] Loose-end annotations not yet assigned (Laplace's-demon/chaos aside, p.6; self-modifying-programs aside, p.13) — either given a home or deliberately cut, not left dangling.
