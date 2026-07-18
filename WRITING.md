# Writing technical essays

This guide describes the authoring conventions built into the site.

## Front matter

New essays use this shape:

```yaml
---
title: A precise title
description: One sentence that states the question or contribution.
date: 2026-07-18T00:00:00+05:30
lastmod: 2026-07-18T00:00:00+05:30
draft: true
tags:
  - evaluation
series:
  - Foundations Rebuilt
params:
  track: Track A
  status: Researching
  toc: true
  math: false
  artifact: ''
---
```

- `description` is used by article cards, search engines, and social metadata.
- `draft: true` keeps unfinished work out of production.
- `series` should normally be either `Foundations Rebuilt` or `Code Intelligence in Practice`.
- `params.math: true` loads MathJax only for pages that need it.
- `params.toc: true` shows the sticky table of contents.
- `params.artifact` can link to a companion repository, notebook, or dataset.

## Excerpt boundary

Place this after the opening claim or abstract:

```markdown
<!--more-->
```

Hugo uses the text before it as the manual summary when needed.

## Mathematics

Set:

```yaml
params:
  math: true
```

Use `\(...\)` for inline expressions:

```markdown
The loss \(L(\theta)\) depends on the parameters.
```

Use `\[...\]` or `$$...$$` for display equations:

```markdown
\[
\nabla_{\theta} L = \frac{\partial L}{\partial f}
\frac{\partial f}{\partial \theta}.
\]
```

The single-dollar inline delimiter is intentionally disabled. This prevents ordinary currency such as `$10` from being interpreted as mathematics. The configuration follows Hugo's current [mathematics documentation](https://gohugo.io/content-management/mathematics/).

## Mermaid diagrams

Use a fenced code block:

````markdown
```mermaid
flowchart LR
    A[Question] --> B[Experiment]
    B --> C[Evidence]
```
````

The custom render hook loads Mermaid only on pages containing a Mermaid block, following Hugo's [diagram documentation](https://gohugo.io/content-management/diagrams/).

## Code

Always specify a language:

````markdown
```python
def loss(y, y_hat):
    return -(y * log(y_hat)).sum()
```
````

For a filename or important constraint, introduce the block in prose. Avoid screenshots of code.

## Citations and references

Prefer primary sources. Use a direct link for ordinary attribution and a footnote when the source needs commentary:

```markdown
The result depends on the evaluation distribution.[^distribution]

[^distribution]: Author, *Paper title*, venue/year, DOI or canonical URL. Explain exactly what the source supports.
```

End research essays with a `## References` section. Do not cite search-result pages, generated summaries, or a secondary article when the original paper is available.

## Callouts

Use callouts sparingly:

```markdown
{{</* aside type="warning" title="Threat to validity" */>}}
This metric rewards patched-file overlap, not semantic correctness.
{{</* /aside */>}}
```

Supported visual types are `note`, `warning`, and `result`.

## Collapsible derivations

Keep the main argument readable while preserving detail:

```markdown
{{</* details summary="Full matrix derivation" */>}}
The complete derivation goes here.
{{</* /details */>}}
```

Do not hide a step required to understand the central claim.

## Images and downloadable data

Use leaf bundles:

```text
content/essays/code-graphs/
├── index.md
├── benchmark-design.png
└── raw-results.csv
```

Include descriptive alt text. A caption can follow an image as italic prose until a dedicated figure shortcode is genuinely necessary.

## Editorial structure

A strong default structure is:

1. The question and central claim
2. Why the question is underspecified or contested
3. Prior work and definitions
4. Experimental or derivational method
5. Results
6. Failure-case autopsies
7. Limitations and alternative explanations
8. What changed in my understanding
9. References and artifacts

Do not force this structure when the argument needs something else.

## Pre-publication checklist

### Argument

- [ ] The opening states one central claim.
- [ ] Every section contributes to that claim.
- [ ] Reported fact, observation, inference, and speculation are distinguishable.
- [ ] The conclusion answers the opening question.

### Evidence

- [ ] Primary sources support material claims.
- [ ] The protocol was frozen before the main experiment.
- [ ] Raw results and exclusions are available.
- [ ] At least three meaningful failures were audited.
- [ ] Limitations include plausible alternative explanations.

### Reproducibility

- [ ] Code runs from a clean environment.
- [ ] Seeds, model versions, prompts, hardware, budgets, and dates are recorded.
- [ ] Figures and tables are generated from committed data/code.
- [ ] The artifact URL works without private credentials.

### Site quality

- [ ] `draft` is `false`.
- [ ] Title, description, tags, series, date, and lastmod are accurate.
- [ ] `hugo --cleanDestinationDir --gc --minify` completes without errors.
- [ ] The page works in light, dark, mobile, and print views.
- [ ] Heading links, table of contents, footnotes, math, diagrams, and code overflow correctly.
- [ ] External links are checked.

Publish with explicit limitations instead of waiting for a limitation-free article.
