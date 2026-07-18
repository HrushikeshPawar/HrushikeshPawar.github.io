# hrushikeshpawar.github.io

Source for [hrushikeshpawar.github.io](https://hrushikeshpawar.github.io/) — technical essays on learning systems, code intelligence, and evaluation.

Built with [Hugo](https://gohugo.io/) (pinned to **0.164.0**, requires ≥ 0.146 for the current template system) and a custom **Amber Phosphor** terminal theme. No external theme, no submodules, no Node, no analytics.

## Theme

- Amber-on-dark CRT terminal look, self-hosted [Monaspace Neon](https://github.com/githubnext/monaspace) (OFL)
- `theme` toggle (dark / light "teletype paper") and `crt` toggle (Full CRT mode — scanlines, vignette, glow); both persist in `localStorage`; the 404 page boots into Full CRT
- Essay pages automatically calm the scanlines and enlarge type for long reads
- MathJax (loaded only on pages with `math: true`, via Goldmark passthrough), Mermaid code fences, table of contents, print styles, RSS, sitemap, Open Graph

The theme is **frozen as-built** (see `CLAUDE.md` §5–6): no restyling until two articles have shipped; only bounded fixes tied to a named defect. The design's primary source is `notes/theme/blog-design-grill.html`.

## Local development

```bash
hugo version          # must be ≥ 0.146, ideally 0.164.0
hugo server           # http://localhost:1313/
```

Production build (what CI publishes):

```bash
hugo --gc --minify
```

Output lands in `public/` — never commit it; GitHub Actions rebuilds it.

## Writing an essay

Essays are leaf bundles so images and data live next to the prose:

```bash
hugo new content essays/my-essay-slug/index.md
```

Front matter parameters used by the templates:

| param      | purpose                                              |
|------------|------------------------------------------------------|
| `subtitle` | italic line under the title                          |
| `claim`    | the essay's central claim — shown in listings + meta |
| `status`   | `in-progress` / `planned` / `published`              |
| `track`    | `A/foundations` or `B/code-intel`                    |
| `cap`      | word cap (a cap, not a goal)                         |
| `artifact` | the one thing that required real work                |
| `weight`   | listing order                                        |
| `toc`      | `false` to hide the contents box (default shown)     |
| `math`     | `true` to load MathJax                               |

Math uses `\(...\)` inline and `$$...$$`/`\[...\]` display. Diagrams are ` ```mermaid ` code fences. See `WRITING.md` for the editorial checklist.

## Deployment

Every push to `main` deploys via `.github/workflows/hugo.yml` (official Hugo → GitHub Pages workflow, Actions as the Pages source, `HUGO_VERSION` pinned). Verify after a deploy:

- <https://hrushikeshpawar.github.io/>
- <https://hrushikeshpawar.github.io/index.xml>
- <https://hrushikeshpawar.github.io/sitemap.xml>

When upgrading Hugo: read the release notes, update `HUGO_VERSION` in the workflow, build locally, preview an essay with math and mermaid, and commit the bump separately.

## Structure

```text
.
├── .github/workflows/hugo.yml    # build + deploy to Pages
├── archetypes/essays.md          # new-essay front matter template
├── assets/css/main.css           # Amber Phosphor theme (frozen)
├── assets/js/site.js             # theme + CRT toggles
├── content/                      # home, about, now, essays/
├── layouts/                      # Hugo 0.146+ templates (baseof, home, essays/, _partials, _markup)
├── static/fonts/                 # Monaspace Neon woff2 (OFL)
├── notes/                        # research notes, theme design record
├── hugo.toml                     # site configuration
├── blog-launch-plan.md           # frozen master plan
└── WRITING.md                    # authoring workflow
```

## Design constraint

Do not customize the site while an article is in progress. Capture design ideas in `notes/backlog.md` and return to the current essay. The writing system is complete enough to publish.
