# Blog Launch and First Four Articles

**Owner:** Hrushikesh Pawar  
**Working date:** 18 July 2026  
**Weekly budget:** 5-8 hours  
**Primary goals:** research trajectory, deeper learning, career visibility, and a grounded voice in AI discourse

## 1. Editorial position

This is not a beginner explaining AI and not a production engineer pretending to be a theoretician. The honest and differentiated position is:

> I build production AI systems and use this site to reconstruct the theory behind them, test claims about coding agents, and publish the evidence.

The MSc in Mathematics is an asset even though there was no formal ML curriculum. The practical base is unusually relevant: PL/SQL parsing and dependency extraction, repository agents, code intelligence, graph analytics, production evaluations, and observability.

The two tracks are:

- **Track A - Foundations Rebuilt:** reconstruct modern AI from first principles, with history used to explain why ideas became necessary.
- **Track B - Code Intelligence in Practice:** test claims about code search, graphs, agents, and migrations against code and measurable evidence.

### Editorial standard for every flagship article

Every article must contain:

1. One falsifiable or sharply stated central claim.
2. Primary sources and clear separation of reported fact, interpretation, and speculation.
3. Original work: a derivation, implementation, experiment, dataset, or forensic analysis.
4. Raw results or runnable code where licensing permits.
5. Failure cases, uncertainty, and scope limits.
6. A conclusion that answers the opening question rather than merely summarizing sections.

Read several papers or systems; publish one synthesis. Do not publish one summary per source.

---

## 2. Track A - Foundations Rebuilt

## A1. The Imitation Game Was Never a Benchmark

**Working subtitle:** *Turing's 1950 proposal, modern LLM evaluations, and what it would mean to test whether a model reasons*  
**Target:** 6,000-8,000 words; 25-35 hours; 4-5 weeks

### Central claim

Turing did not give us a universal leaderboard for intelligence. He replaced an underspecified metaphysical question with an operational experiment. Modern debates about whether LLMs think or reason are therefore largely debates about constructs, protocols, judges, and alternative explanations.

### Questions the article must answer

- What did Turing actually propose in *Computing Machinery and Intelligence*?
- Why did he replace "Can machines think?" rather than define both words?
- Which of Turing's objections remain alive in current LLM discourse?
- What does behavioral indistinguishability establish, and what can it never establish by itself?
- What would a serious evaluation of "reasoning" need to control?

### Proposed structure

1. **The question Turing refused to answer** - historical setting and the operational turn.
2. **The exact imitation-game protocol** - participants, information available, judge, distribution, and success criterion.
3. **Nine objections, not nine curiosities** - group Turing's objections into behavior, consciousness, computation, originality, and human exceptionalism.
4. **From an imitation game to an evaluation specification** - construct validity, reliability, judge variance, contamination, and human baselines.
5. **Why "passes the benchmark" is not "possesses the capability"** - alternate explanations and distribution shift.
6. **A small blinded experiment** - protocol, results, uncertainty, and failure cases.
7. **Reasoning without mind-reading** - what observable evidence should raise or lower confidence in a reasoning claim?
8. **Conclusion** - Turing's lasting contribution is methodological, not a pass/fail test.

### Original work

Build and publish a small blinded evaluation:

- 24-30 prompts across reasoning, explanation, humor, self-report, and adversarial conversation.
- Length-matched human and model answers shown in randomized order.
- Judges record human/model choice, confidence, and a short rationale.
- Report judge accuracy, confidence calibration, inter-rater agreement, and performance by prompt type.
- Publish prompts, anonymized answers, randomization code, analysis notebook, and limitations.

This is exploratory evidence, not a scientific claim about all humans or all models. If volunteer recruitment threatens the deadline, reduce the number of judges and label the study honestly; do not postpone publication indefinitely.

### Scope guard

Do not attempt a complete history of AI, settle consciousness, or survey every modern benchmark. Use at most two modern reasoning evaluations as case studies.

### Done when

- The original Turing paper is the primary historical source.
- The experimental protocol is frozen before examining results.
- Data, code, and an explicit limitations section are public.
- The conclusion distinguishes imitation, competence, reasoning, and consciousness.

---

## A2. How Neural Networks Learn

**Working subtitle:** *From the perceptron to reverse-mode differentiation, derived and implemented from scratch*  
**Target:** 8,000-10,000 words; 35-45 hours; 6-7 weeks

### Central claim

Backpropagation is not a mysterious brain-inspired learning rule. It is an efficient application of the chain rule to a composed computation. The conceptual path from a perceptron to a multilayer network is a path from linear decision geometry to differentiable representation learning.

### Questions the article must answer

- What can a linear threshold unit represent?
- Why does the perceptron learning rule work on linearly separable data?
- What exactly fails on XOR?
- Why do differentiable activations and losses change the learning problem?
- How does reverse-mode differentiation reuse intermediate derivatives?
- How do scalar equations become the matrix operations used in actual frameworks?

### Proposed structure

1. **A neuron as geometry, not biology** - affine maps, thresholds, and decision boundaries.
2. **The perceptron learning rule** - derivation, geometric intuition, and convergence assumptions.
3. **The XOR boundary** - an executable counterexample and why adding depth changes the representation.
4. **Making learning differentiable** - sigmoid/tanh/ReLU, squared error versus cross-entropy, and gradients.
5. **A network as a computation graph** - local derivatives and the chain rule.
6. **Backpropagation derived twice** - scalar graph first, then vectorized matrix form.
7. **Implementation from scratch** - forward pass, cached intermediates, backward pass, SGD, and tests.
8. **Gradient checking and framework parity** - finite differences and comparison with PyTorch autograd.
9. **Experiments** - separable data, XOR, and two-moons; decision boundaries and learning curves.
10. **What backprop does not explain** - initialization, optimization, generalization, and why these become Article A3.

### Original work

- A small scalar reverse-mode autodiff engine or an equivalently transparent computation-graph implementation.
- A vectorized NumPy multilayer perceptron using manually written gradients.
- Deterministic tests and numerical gradient checking.
- Equivalent PyTorch model with matching initialization for output and gradient comparison.
- Plots showing the perceptron's failure and the hidden layer's learned representation.

### Scope guard

One hidden-layer MLP is sufficient. Do not include CNNs, RNNs, Adam, batch normalization, or a full optimizer survey. MNIST belongs in the next article about why deep learning began to work at scale.

### Done when

- Every equation maps to a named variable in the implementation.
- Numerical and analytical gradients agree to a declared tolerance.
- All figures are generated from committed code.
- The article explains both capability and limitation without presenting the perceptron as a museum piece.

---

## 3. Track B - Code Intelligence in Practice

## B1. Do Coding Agents Need Code Graphs?

**Working subtitle:** *A token-budgeted benchmark of lexical search, syntax indexes, repository maps, and dependency graphs*  
**Target:** 6,000-8,000 words; 40-50 hours; 6-8 weeks

### Central claim

"Graphs understand repositories" and "grep is enough" are both underspecified claims. A representation is useful only if it helps a system retrieve change-relevant context more accurately or cheaply under a fixed budget.

### Research questions

- Under a fixed context budget, do graph-expanded results retrieve more patched files and symbols than lexical search?
- Which task types benefit: multi-file changes, indirect dependencies, unfamiliar terminology, or high-level architectural requests?
- When do graphs add high-degree noise or stale/incorrect edges?
- Does better localization improve downstream agent performance on a small controlled subset?
- What are the indexing, latency, storage, and implementation costs?

### Benchmark design

Use a pre-declared sample of approximately 30 tasks from [SWE-bench Verified](https://github.com/swe-bench/SWE-bench), stratified across repositories and single-file versus multi-file patches. The merged patch supplies imperfect but reproducible ground-truth files and symbols.

Primary retrieval conditions:

1. **Lexical baseline:** issue-derived terms with ripgrep/BM25-style ranking.
2. **Syntax baseline:** Tree-sitter or ast-grep definitions and references.
3. **Repository map:** Aider-style symbol map and graph ranking.
4. **Dependency graph:** a thin, inspectable implementation seeded by lexical hits and expanded over import/reference/call edges.

GitNexus, Graphify, and similar tools should be included quantitatively only if they expose a deterministic, scriptable export or query interface. Otherwise, analyze them qualitatively rather than manufacturing incomparable numbers.

### Metrics

- Patched-file recall at fixed file and token budgets.
- Mean reciprocal rank of the first patched file.
- Patched-symbol recall where extraction is reliable.
- Precision per 2K/4K/8K context tokens.
- Index build time, query latency, index size, and peak memory.
- Tool calls/tokens to first relevant file in a small fixed-agent sanity check.
- Failure taxonomy: lexical mismatch, dynamic dispatch, configuration edges, generated code, tests, and graph hubs.

### Proposed structure

1. **The false binary: graph versus grep.**
2. **What each representation actually stores.**
3. **Claims made by current tools** - including [Aider's repository map](https://aider.chat/docs/repomap.html).
4. **Benchmark protocol and pre-registered hypotheses.**
5. **Results under equal token budgets.**
6. **Failure-case autopsies.**
7. **Small downstream agent experiment.**
8. **Cost-benefit analysis: when an index earns its complexity.**
9. **Implications for migrations and repository agents.**

### Reproducible artifact

- A Python CLI with a common adapter interface for retrieval methods.
- A pinned task manifest and repository commits.
- Raw JSON/CSV results plus an analysis notebook.
- One command that reproduces a five-task smoke benchmark.
- Documentation of model, prompts, seeds, token counting, hardware, and excluded tasks.

### Scope guard

This is a context-localization study, not a new knowledge-graph product and not a full coding-agent leaderboard. Do not build a UI. Keep end-to-end patch generation to a small secondary study.

### Done when

- Dataset and hypotheses are frozen before the full run.
- Every condition receives the same ground truth and token budget.
- At least three representative failures are manually audited per condition.
- Raw results make it possible for readers to challenge the conclusion.

---

## B2. Bun's Zig-to-Rust Rewrite Was Not a Prompt

**Working subtitle:** *Anatomy and bounded reproduction of an LLM-driven migration system*  
**Target:** 6,000-8,000 words; 30-40 hours; 4-5 weeks

### Central claim

The interesting unit in Bun's rewrite is not the model call. It is the closed-loop migration system: a porting specification, an externalized lifetime analysis, task sharding, compiler feedback, a language-independent test oracle, adversarial review, and continuous human supervision.

The public account reports roughly 535K lines of Zig, 1,448 source files, about 50 dynamic workflows, and an 11-day path to the full test suite passing across platforms. These are reported facts to audit, not results that can be casually reproduced. See [Bun's original account](https://bun.com/blog/bun-in-rust).

### Questions the article must answer

- What evidence is public, what is inferable from the repository, and what remains private or unverifiable?
- Which parts of the workflow encode global knowledge: `PORTING.md`, `LIFETIMES.tsv`, compiler errors, tests, or repository structure?
- Did the system need a code graph, or did mechanical file pairing plus verification dominate?
- What did adversarial review catch that compilation did not?
- Which workflow components transfer to ordinary enterprise migrations?

### Proposed structure

1. **Claim map** - reported facts, repository evidence, inference, and unknowns.
2. **Why this rewrite became thinkable** - language choice, memory-safety motivation, and the language-independent test suite.
3. **Specification before generation** - `PORTING.md` and the semantic role of `LIFETIMES.tsv`.
4. **The migration factory** - sharding, per-file commits, implementer/reviewer/fixer separation, and human monitoring.
5. **Compiler errors as a work queue.**
6. **Tests as the behavioral oracle** - what passing tests proves and what it does not.
7. **Adversarial review beyond compilation** - classify publicly described bugs.
8. **A bounded workflow ablation** - direct prompting versus progressively stronger feedback loops.
9. **What code graphs would and would not add.**
10. **Lessons for PL/SQL-to-Java and other enterprise migrations.**

### Original work: bounded reproduction

Do not attempt to reproduce the Bun rewrite. Test the workflow hypothesis on a small, fully testable subject:

- Select a 1K-5K LOC Zig library or a self-contained Bun-adjacent module with a stable external behavior and usable tests.
- Compare three conditions: direct translation; translation with an explicit porting guide; porting guide plus compile/test loop and independent adversarial reviewer.
- Use the same model, source, tests, and token/cost ceiling.
- Record compile success, tests passed, behavioral differential tests, iterations, human interventions, tokens/cost, elapsed time, and unsafe Rust usage.
- If no Bun subset can be tested independently, use a small OSS Zig library and state clearly that this is a workflow ablation inspired by Bun, not a reproduction of Bun.

### Scope guard

Do not litigate Zig versus Rust generally, benchmark an inaccessible pre-release model, or infer private prompts and internal systems. Keep language claims tied to the bug classes and evidence actually examined.

### Done when

- Every major statement is tagged in notes as source, observation, inference, or speculation.
- The mini-migration and measurements are reproducible.
- At least one condition fails in an informative way; a suspiciously perfect experiment must be stress-tested.
- The conclusion separates model capability, orchestration, verification, and human labor.

---

## 4. Publication order and cadence

Article numbering is conceptual; publication order is strategic. Because the Bun post was published on 8 July 2026, the timely order is:

| Weeks | Deliverable | Reason |
|---|---|---|
| 0 | Site online, About page, article skeletons | Remove launch as a separate future project |
| 1-5 | **B2 - Bun Zig-to-Rust** | Current discussion; strongest time-sensitive opening |
| 6-10 | **A1 - Turing and evaluations** | Evergreen statement of intellectual approach |
| 11-18 | **B1 - Code-graph benchmark** | Larger benchmark after publishing rhythm exists |
| 19-25 | **A2 - Perceptron to backprop** | Deepest derivation and implementation of the first set |

Target one flagship every five to seven weeks, not weekly output. At 5-8 hours per week, four strong articles are approximately a six-month program.

### Weekly rhythm

- **Session 1 (2 hours):** reading and annotated notes.
- **Session 2 (2-3 hours):** implementation or experiment.
- **Session 3 (1-2 hours):** synthesis and prose.
- **Optional hour:** citations, figures, and reproducibility cleanup.

Draft sections while researching. Do not wait for all research to finish before writing.

---

## 5. Hosting decision

### Recommendation: Quarto on GitHub Pages

Use:

- Repository: `HrushikeshPawar/HrushikeshPawar.github.io`
- Initial URL: `https://hrushikeshpawar.github.io`
- Authoring: Quarto `.qmd` plus Python/Jupyter where required
- Deployment: GitHub Actions to GitHub Pages
- Execution: `freeze: auto` so unchanged computational posts are not rerun on every global build
- Theme: an unmodified built-in light theme

Why this stack:

- Quarto supports executable Python, equations, citations, cross-references, figures, tables, code listings, and notebooks in one source format.
- GitHub Pages is static, versioned with the writing, and supports a custom domain later.
- The source remains portable to another static host.
- It minimizes front-end work while preserving the features dense technical articles need.

Useful official documentation:

- [Quarto blogs](https://quarto.org/docs/websites/website-blog.html)
- [Executable Python in Quarto](https://quarto.org/docs/computations/python.html)
- [Cross-references](https://quarto.org/docs/authoring/cross-references.html)
- [Publishing Quarto to GitHub Pages](https://quarto.org/docs/publishing/github-pages.html)
- [GitHub Pages custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)

Astro is a good later choice if bespoke interactive components become central. It is not the launch choice because it creates more opportunities to work on the site instead of the articles.

### Launch surface

Only four pages are needed:

1. **Home** - latest essays and the two-track premise.
2. **Essays** - chronological list with Track A/Track B labels.
3. **About** - short background, intellectual position, and links.
4. **Now** - the current article and public research checklist.

Include RSS and basic metadata. Defer comments, analytics, a newsletter, a logo, custom typography, elaborate tags, and theme customization until at least two articles are published.

### Four-hour setup cap

The site must be publicly deployed in one setup session even if it contains only the About page and four article abstracts. Any styling idea not completed inside the cap goes into a post-launch backlog.

---

## 6. Name and identity

### Recommended decision

**Site title:** Hrushikesh Pawar  
**Tagline:** Technical essays on learning systems, code intelligence, and evaluation.  
**Short motif:** Models, systems, evidence.

Use the personal name because the goals are research and career visibility, and because the subject mix will evolve. A clever publication name creates distance between the work and the person who should receive credit for it.

Suggested About-page opening:

> I build production AI systems. This is where I reconstruct the theory behind them, test claims about coding agents and migrations, and publish the derivations, experiments, and failures.

If a publication-style label is still desirable after launch, use **The Working Derivation** as a series name, not as the primary identity. Other workable series names are **Gradient & Graph** and **Mechanisms & Evidence**, but choosing among them must not delay the personal-name site.

Use the GitHub Pages URL immediately. Add a personal custom domain later if an appropriate one is available; GitHub Pages supports this without changing the writing stack.

---

## 7. Anti-perfectionism rules

1. Hosting receives four hours before first deployment and no more than one hour per week afterward.
2. Each article has one claim, one primary artifact, and a fixed scope guard.
3. Research notes can expand indefinitely; the published article cannot.
4. Freeze the protocol before running the main experiment.
5. Publish with documented limitations rather than waiting to remove all limitations.
6. A new idea enters the backlog; it does not replace the current article unless the current premise is falsified.
7. The next article is chosen before the current article is published.

## Immediate next actions

1. Create and deploy the minimal Quarto repository.
2. Publish the About statement and four abstracts.
3. Start B2 with a source/claim ledger for the Bun article.
4. Run a two-hour feasibility spike on candidate mini-migration subjects.
5. Freeze the B2 experiment scope by the end of Week 1.

