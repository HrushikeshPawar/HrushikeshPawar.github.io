# Backlog

Deltas and new ideas that surface mid-cycle go here instead of touching `blog-launch-plan.md` (frozen until two articles ship) or the theme (frozen as-built, per `CLAUDE.md` §4/§5 — no restyling until ≥2 articles ship, only bounded fixes tied to a named defect).

---

## Sticky sidebar table of contents (site styling)

**Date logged:** 2026-07-20
**Status:** parked — layout change, not a bounded fix, hits the theme-freeze rule.
**Trigger:** while reviewing the imitation-game essay draft, wanted TOC visible while scrolling instead of only at the top of the article.

**Current state:** TOC exists and is now enabled (`toc: true` in the imitation-game essay frontmatter, was `false`). It renders as an inline bordered block above the article body (`layouts/essays/page.html:7-12`, styled in `assets/css/main.css:115-119` — `.toc`, `.toc .tt`, `.toc a`). Hugo's TOC config is already set: `[markup.tableOfContents]` in `hugo.toml` — `startLevel = 2`, `endLevel = 3`.

**What a sticky sidebar version would need** (researched via [gohugo.io/content-management/toc](https://gohugo.io/content-management/toc/) and community examples):

1. Hugo's `.TableOfContents` template method is inline-only by design — the official docs cover only `startLevel`/`endLevel`/`ordered` config, nothing about sidebar or sticky positioning. That part has to be hand-built in the layout/CSS, not toggled via config.
2. Layout change needed in `layouts/essays/page.html`: wrap the article body and the `.toc` block in a two-column grid container (e.g. `<div class="article-nav">` with the article and a `<nav>`/`<aside>` holding `.TableOfContents`), rather than the current single-column flow.
3. CSS needed, roughly:
   ```css
   @media (min-width: 1025px) {
     .article-nav { display: grid; grid-template-columns: 1fr 15em; gap: 2rem; align-items: start; }
     .article-nav .toc { position: sticky; top: 2rem; align-self: start; }
   }
   @media (max-width: 1024px) {
     .article-nav { display: block; } /* TOC falls back to inline/top on narrow screens */
   }
   ```
   The `align-items: start` (on the grid parent) or `align-self: start` (on the sticky item) is required — without it, grid/flex stretches the sidebar to fill the row height and sticky has no room to stick. This tripped people up in more than one of the reference examples.
4. Needs a decision on mobile/narrow-viewport behavior — sidebar doesn't make sense below ~1024px, so the existing inline-top layout should probably stay as the fallback rather than being replaced everywhere.
5. Cross-browser note from research: some older guidance still adds `position: -webkit-sticky;` before `position: sticky;` for Safari; likely unnecessary at this point but worth a quick check if it ships.

**Why parked instead of just doing it now:** this is a layout/CSS change to the shared essay template, not a fix to something broken — it hits the frozen-theme rule squarely. Revisit after two articles have shipped, or bring it up explicitly as a deliberate override if it's wanted sooner.
