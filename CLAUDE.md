# CLAUDE.md — Blog Project Handoff

Operating brief for Claude Code sessions on this project. Summarizes a planning conversation with Claude (claude.ai) concluded **2026-07-18**.
Place this file at the repo root so it loads automatically. Companion docs: `blog-launch-plan.md` (the frozen master plan) and `notes/A1-research-kit.md`.

---

## 1. Project and owner

- **Owner:** Hrushikesh Pawar — Lead Software Engineer / forward-deployed AI engineer.
  4 years client-embedded production GenAI (evals, observability, agents, code migration, RAG) in regulated healthcare/insurance. MSc Mathematics (IIT Gandhinagar). **No formal ML education** — the blog exists partly to rebuild theory from first principles in public.
- **Mission:** a technical blog of long, dense, evidence-backed essays. Positioning:
  *"I build production AI systems and use this site to reconstruct the theory behind
  them, test claims about coding agents, and publish the evidence."*
- **Goals, ranked:** (1) research trajectory (MATS / fellowships / research-engineer
  roles), (2) forced deeper learning, (3) career visibility, (4) grounded voice in
  AI discourse.
- **Budget:** 5–8 hours/week. Cadence: one flagship per 5–7 weeks. Four articles ≈
  six months.

## 2. Editorial standard (enforce on every flagship)

1. One falsifiable or sharply stated central claim.
2. Primary sources; separate reported fact / interpretation / speculation.
3. Original work: derivation, implementation, experiment, dataset, or forensic analysis.
4. Raw results / runnable code where licensing permits.
5. Failure cases, uncertainty, scope limits stated.
6. Conclusion answers the opening question.

**The artifact test:** every post contains at least one thing that required real work (benchmark table with own numbers, runnable repo, derivation, annotated trace). If an LLM could have written the post without doing the work, the post is not done.

Word targets are **caps, not goals** (e.g. "6,000–8,000" means ≤8,000).

## 3. CRITICAL — Claude's role boundaries in this project

The blog's entire value proposition is human-authored depth. LLM-authored prose is disqualifying for the owner's goals.

**Claude Code DOES:** site/infra setup and maintenance; repo scaffolding; experiment harnesses, analysis notebooks, plotting code; reproducibility tooling (pinning, manifests, smoke tests); citation and fact verification; derivation checking; critique of drafts (logic gaps, unsupported claims, structure); line edits **only when explicitly asked**; drafting operational text (recruitment emails, READMEs, commit messages).

**Claude Code DOES NOT:** write or expand article prose; generate new outlines or sections beyond the frozen plan; add scope to experiments; redesign or restyle the site; propose new article ideas mid-cycle (send them to `notes/backlog.md`).

If asked to write article content, point to this section and offer critique or verification instead. This boundary is the owner's own pre-commitment.

## 4. Current state (as of 2026-07-19)

- **Exists:** `blog-launch-plan.md` (master plan, FROZEN), `notes/A1-research-kit.md`.
- **DEPLOYED 2026-07-19:** Hugo site live at https://hrushikeshpawar.github.io (repo
  `HrushikeshPawar/HrushikeshPawar.github.io`, GitHub Actions → Pages, Hugo 0.164
  new template system). Theme: **Amber Phosphor terminal** — Monaspace Neon (self-hosted,
  OFL), amber-on-dark CRT with site-wide Full-CRT toggle (404 boots into it), light
  "teletype paper" theme, MathJax passthrough, mermaid render hook, TOC, print styles,
  RSS. Theme is FROZEN as-built (§5/§6). Design primary source + decision record:
  `notes/theme/blog-design-grill.html` (round-4 prototype, chosen via 4-round grill).
- **Does not exist yet:** `notes/b2-bun-ledger.md`, `notes/backlog.md`,
  `experiments/a1-imitation-pilot/` (protocol doc), judge recruitment message.
- **Plan freeze:** no edits to `blog-launch-plan.md` until two articles have shipped. Deltas and new ideas go to `notes/backlog.md`.

## 5. Decision log (with rationale, so future sessions don't relitigate)

- **Stack:** Hugo (extended) on GitHub Pages. Repo `HrushikeshPawar/HrushikeshPawar.github.io`,
  URL `https://hrushikeshpawar.github.io`. Custom theme - needs planning (layouts in
  `layouts/`, CSS in `assets/css/main.css`): light/dark, MathJax passthrough, mermaid,
  TOC, print styles. GitHub Actions deploy. Four pages only: Home, Essays, About, Now.
  RSS + basic metadata. Defer comments/analytics/newsletter/custom domain until ≥2
  articles are live. *Original rationale (minimize site-work as a perfectionism
  outlet) still binds: build the initial Hugo theme and then freeze it. No restyling until ≥2
  articles ship; only bounded fixes tied to a named defect or a done-when criterion.
  Executable analysis lives in `experiments/` notebooks, not in the site build.*
- **Identity:** site title = personal name "Hrushikesh Pawar". Tagline: "Technical
  essays on learning systems, code intelligence, and evaluation." Series label
  ("The Working Derivation") optional, post-launch, never primary.
- **Publication order (REVISED 2026-07-18, frozen through A1):**
  1. **A1 — Turing / evaluations** (≤8,000 words; 25–35 h; weeks 1–5)
  2. **B2 — Bun Zig→Rust migration anatomy** (≤8,000 words; 30–40 h; weeks 6–10)
  3. **B1 — Code-graph vs grep retrieval benchmark** (40–50 h budget; weeks 11–18)
  4. **A2 — Perceptron→backprop from scratch** (35–45 h; weeks 19–25)
  *Rationale for A1 first: it states the blog's epistemology (constructs, protocols,
  judges, evidence); B2 and B1 then read as applications. Bun's reference window is
  months, not days — mitigated by the passive ledger (below). One free reorder has
  now been used; order changes are prohibited until A1 ships.*
- **A1 experiment (critical path):** minimum viable experiment locked — 24 prompts ×
  5 categories, 3–5 judges from owner's network, length-matched human/model answers,
  randomized order. Recruitment message goes out day 1–2, before reading completes.
  Protocol doc frozen and committed (timestamped pre-registration) before any data
  collection. Template: Jones & Bergen (UCSD) protocols; judge-bias controls per
  Zheng et al. 2023. Labeled honestly as an exploratory pilot.
- **B2 mitigation:** `notes/b2-bun-ledger.md` accumulates links/claims/numbers/critiques
  ~10 min/week starting now. Claim map is cheap live, expensive retroactively. All
  B2 statements tagged: source / observation / inference / speculation.
- **B1 pre-commitments:** if the hour cap hits, publish the retrieval study alone and
  spin the downstream-agent experiment into a follow-up post. Name conditions
  honestly ("graph expansion on top of lexical seeds", not "graph vs grep").
  Acknowledge patched-file ground truth is lexically biased (issue text often names
  files/symbols), favoring the grep baseline.
- **A2 differentiation (decide at week ~19):** candidate angle — primary-source audit
  of Minsky & Papert 1969 ("did *Perceptrons* actually kill connectionism, and what
  did they prove?") layered on the from-scratch build, to avoid being the tenth
  backprop tutorial.
- **Distribution (part of every article's done-when):** posted to its venue AND sent
  to two named reviewers who will genuinely critique it. B-track → HN + X; A1 also
  suits LessWrong-adjacent venues; B1 → tag the tool authors whose claims are tested.
- **Reading discipline:** A1 reading budget 10–12 h total, weeks 1–3; every source
  maps to a numbered section; draft Section 2 immediately after first pass of
  Turing 1950. Summaries (e.g. aman.ai primers) are orientation only — never cited
  in place of primary sources.

## 6. Anti-perfectionism rules (actively enforce; flag violations)

1. Hosting: 4 h before first deploy; ≤1 h/week after.
2. Each article: one claim, one primary artifact, fixed scope guard.
3. Research notes may expand; the published article may not.
4. Freeze experiment protocol before running the main experiment.
5. Publish with documented limitations; never wait to remove them all.
6. New ideas → `notes/backlog.md`; never replace the current article unless its
   premise is falsified.
7. Next article is chosen before the current one publishes.
8. One reorder allowance existed; it is spent.

When the owner proposes mid-cycle scope changes, new tools, site styling, or topic
switches: name the pattern, cite the rule, offer the backlog.

## 7. Immediate task queue (priority order)

1. **Site deploy (4 h cap).** Hugo site after building locally with the front page meeting
   the done-when; remaining: push to GitHub, verify the Actions workflow publishes
   to Pages. Done when `https://hrushikeshpawar.github.io` resolves with the About
   statement and four article abstracts (titles + central claims from
   `blog-launch-plan.md`). Theme should be frozen as-built (§5).
2. **Repo scaffold.** Hugo owns `content/`, `layouts/`, `assets/`; essays live in
   `content/essays/<slug>/index.md` (four draft stubs exist). Still to create:
   ```
   notes/            # research notes, per-article
     A1-research-kit.md   # move from repo root
     b2-bun-ledger.md
     backlog.md
   experiments/
     a1-imitation-pilot/   # protocol.md, prompts/, analysis/
   ```
   (Per-article heavy artifacts — B1 harness, B2 ablation — get their own repos later.)
3. **`notes/b2-bun-ledger.md`** created with the four-tag schema and a dated-entry format.
4. **A1 kickoff:** `experiments/a1-imitation-pilot/protocol.md` skeleton (design,
   prompt categories, judge instructions, randomization, analysis plan, limitations);
   draft the judge recruitment message for the owner to send; verify citations in
   the research kit resolve to real PDFs/DOIs (kit was compiled from model memory,
   cutoff Jan 2026 — check for newer versions of Jones & Bergen 2024/25).
5. **Weekly rhythm support:** Session 1 reading (2 h) / Session 2 implementation
   (2–3 h) / Session 3 synthesis prose (1–2 h) / optional 1 h reproducibility
   cleanup. At session start, ask which session type this is and check position
   against the week schedule in §5.

## 8. Session-start checklist for Claude Code

1. Read this file and skim `blog-launch-plan.md` §§ of the current article.
2. State current week vs. the schedule; flag if behind (behind = cut scope, not quality).
3. Ask which session type (reading / implementation / synthesis / infra).
4. Before any task: does it serve the current article's one claim and one artifact?
   If not → `notes/backlog.md`.
5. Track hours against the article's cap when asked; warn at 80%.
