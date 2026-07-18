# Hrushikesh Pawar - Hugo blog

A theme-independent Hugo site for long, technical essays on learning systems, code intelligence, and evaluation.

The project is pinned to **Hugo 0.164.0** and requires Hugo **0.158.0 or later**. It uses plain CSS, so Hugo's standard edition is sufficient. Extended Hugo also works.

## What is included

- Responsive long-form typography and a sticky table of contents
- Light/dark theme toggle with no external UI framework
- Syntax highlighting and copy buttons
- Conditional MathJax 4 loading for mathematical essays
- Conditional Mermaid loading for diagrams
- Tags and series taxonomies
- Draft/status indicators, RSS, sitemap, robots.txt, Open Graph, and JSON-LD
- Four draft article skeletons from the editorial roadmap
- GitHub Actions deployment using the current official Pages workflow versions

There is no external Hugo theme, Git submodule, Node dependency, database, or analytics script.

## 0. Put the starter on your laptop

Download `hrushikeshpawar-hugo-blog.zip` from the handoff, then extract it.

macOS or Linux:

```bash
mkdir -p "$HOME/code"
unzip "$HOME/Downloads/hrushikeshpawar-hugo-blog.zip" -d "$HOME/code"
cd "$HOME/code/hrushikeshpawar.github.io"
```

Windows PowerShell 7:

```powershell
New-Item -ItemType Directory -Force "$HOME\code" | Out-Null
Expand-Archive -Path "$HOME\Downloads\hrushikeshpawar-hugo-blog.zip" -DestinationPath "$HOME\code"
Set-Location "$HOME\code\hrushikeshpawar.github.io"
```

If your browser added a number to the downloaded filename, use that exact filename in the extraction command.

## 1. Install Hugo and Git

Verify Git first:

```bash
git --version
```

Install Hugo using one official option for your operating system.

### macOS

Install [Homebrew](https://brew.sh/) if it is not already present, then:

```bash
brew install git hugo
```

### Windows 10/11

Run in Windows Terminal. The Hugo documentation recommends modern PowerShell 7, Git Bash, or WSL for the later Hugo commands—not the legacy Windows PowerShell application.

```powershell
winget install --id Git.Git -e
winget install --id Hugo.Hugo.Extended -e
```

Close and reopen the terminal after installation so that `PATH` is refreshed.

### Linux

Ubuntu/Debian with Snap:

```bash
sudo apt update
sudo apt install git
sudo snap install hugo
```

Ubuntu/Debian repositories also provide `sudo apt install hugo`, but distribution packages can lag. Confirm that the resulting version is at least 0.158.0. Use Hugo's official prebuilt binary instructions if Snap is unavailable.

From the extracted project directory, verify both installations:

```bash
git --version
hugo version
```

The Hugo output must report v0.158.0 or later. This project and its deployment workflow are currently tested with v0.164.0.

Official references:

- [Hugo installation](https://gohugo.io/installation/)
- [macOS](https://gohugo.io/installation/macos/)
- [Windows](https://gohugo.io/installation/windows/)
- [Linux](https://gohugo.io/installation/linux/)

## 2. Preview the site

From the repository root:

```bash
hugo server --buildDrafts
```

The short form is:

```bash
hugo server -D
```

Open the URL printed by Hugo, normally `http://localhost:1313/`.

Check the home page and all four draft essays. Test both theme modes and narrow the browser window to a phone-like width. Press `Ctrl+C` in the terminal when finished.

The production site contains no unfinished essays yet. `-D` is important because the four starter articles are drafts.

If `make` is available:

```bash
make dev
```

## 3. Create an essay

Use a leaf page bundle so that the Markdown file, images, data, and downloadable artifacts can live together:

```bash
hugo new content essays/my-essay-slug/index.md
```

Or:

```bash
make new slug=my-essay-slug
```

Hugo uses `archetypes/essays.md` to create the front matter and article outline.

Place article images beside `index.md`:

```text
content/essays/my-essay-slug/
├── index.md
├── experiment-setup.png
└── results.csv
```

Then reference an image normally:

```markdown
![Description of the experiment](experiment-setup.png)
```

See [WRITING.md](WRITING.md) for math, diagrams, citations, code, callouts, and the publishing checklist.

## 4. Build exactly what production will publish

```bash
hugo --cleanDestinationDir --gc --minify
```

The generated site appears under `public/`. Do **not** commit that directory; GitHub Actions rebuilds it.

Before publishing an article:

1. Set `draft: false`.
2. Set an accurate `date`, `lastmod`, `description`, tags, and series.
3. Run the production build. `--cleanDestinationDir` removes stale draft files left by local preview builds.
4. Inspect the page at desktop and mobile widths.
5. Check every external link and artifact URL.

## 5. Create the GitHub Pages repository

Sign in to GitHub and open [github.com/new](https://github.com/new). Use these values:

- **Owner:** `HrushikeshPawar`
- **Repository name:** `HrushikeshPawar.github.io`
- **Visibility:** Public
- **Add a README:** unchecked
- **Add .gitignore:** None
- **Choose a license:** None for now

Then click **Create repository**. The exact repository name makes this a GitHub user site at `https://hrushikeshpawar.github.io/`.

Check your Git identity in the project directory:

```bash
git config --get user.name
git config --get user.email
```

If either command prints nothing, configure this repository. Replace the example email with an email verified on your GitHub account, or your GitHub-provided `noreply` address:

```bash
git config user.name "Hrushikesh Pawar"
git config user.email "YOUR_VERIFIED_GITHUB_EMAIL"
```

Initialize, review, commit, and push the project over HTTPS:

```bash
git init -b main
git add .
git status
git commit -m "feat: launch Hugo technical blog"
git remote add origin https://github.com/HrushikeshPawar/HrushikeshPawar.github.io.git
git push -u origin main
```

GitHub does not accept an account password for Git operations. Follow the browser or credential-manager sign-in shown by Git. If SSH is already configured on your account, use this remote instead:

```bash
git remote set-url origin git@github.com:HrushikeshPawar/HrushikeshPawar.github.io.git
git push -u origin main
```

If `git init -b main` says the repository already exists, continue with `git add .`; do not delete the existing `.git` directory.

## 6. Enable GitHub Pages

In the GitHub repository:

1. Open **Settings**.
2. Select **Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. Open the **Actions** tab and watch `Build and deploy Hugo site`.
5. When both jobs are green, open the URL shown by the deploy job.

If the workflow ran once before you changed the Pages source and failed, open that run and choose **Re-run all jobs**. Alternatively, trigger a fresh deployment from the laptop:

```bash
git commit --allow-empty -m "chore: trigger Pages deployment"
git push
```

Finally verify these URLs:

```text
https://hrushikeshpawar.github.io/
https://hrushikeshpawar.github.io/index.xml
https://hrushikeshpawar.github.io/sitemap.xml
```

Every push to `main` now rebuilds and deploys the site. The workflow follows Hugo's current official Pages guidance and pins Hugo to `.hugo-version`/`HUGO_VERSION` 0.164.0.

Official reference: [Host Hugo on GitHub Pages](https://gohugo.io/host-and-deploy/host-on-github-pages/).

## 7. Normal writing and publishing loop

```bash
git pull --ff-only
hugo new content essays/my-essay/index.md
hugo server -D
# Write, run experiments, and review the page.
hugo --cleanDestinationDir --gc --minify
git add .
git commit -m "feat: publish my essay"
git push
```

Use smaller commits while an article is in progress. A draft can be pushed safely because Hugo excludes it from the production build.

For the four supplied article skeletons, edit the existing `content/essays/<slug>/index.md` file instead of creating a duplicate. Keep `draft: true` during research. Change it to `draft: false` only when the article is ready to appear publicly.

## 8. Change site identity

Edit `hugo.yaml`:

- `baseURL`: final GitHub Pages URL or custom domain
- `title`: site title
- `params.description`: default search/social description
- `params.tagline`: header and home-page motif
- `params.github` and `params.linkedin`: external profiles

Edit these content files:

- `content/_index.md`: home introduction and research queue
- `content/about/index.md`: biography and editorial promise
- `content/now/index.md`: current public research log

## 9. Add a custom domain later

The GitHub Pages URL is sufficient for launch. When a domain is ready:

1. Configure the custom domain in **Repository Settings > Pages**.
2. Add the exact DNS records GitHub currently documents for an apex domain or subdomain.
3. Change `baseURL` in `hugo.yaml` to the canonical HTTPS URL with a trailing slash.
4. Enable **Enforce HTTPS** after DNS verification succeeds.

Do not copy old DNS IP addresses from a blog post. Use GitHub's current [custom-domain documentation](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

## 10. Updating Hugo

Hugo is pinned in two places:

- `.hugo-version`
- `.github/workflows/hugo.yaml` as `HUGO_VERSION`

When upgrading:

1. Read the Hugo release notes.
2. Install the target version locally.
3. Update both pins.
4. Run `hugo --cleanDestinationDir --gc --minify`.
5. Preview all article types, taxonomy pages, math, and Mermaid.
6. Commit the version bump separately.

## 11. Common first-deployment failures

- **The live site is blank:** confirm the repository is public, Pages source is GitHub Actions, and both Actions jobs are green. The four supplied essays are drafts, so the production essays list is intentionally empty until one is published.
- **`hugo: command not found`:** reopen the terminal after installation and run `hugo version` again.
- **The wrong repository is deployed:** the user-site repository must be owned by `HrushikeshPawar` and named `HrushikeshPawar.github.io`.
- **Push authentication fails:** use Git's browser/credential-manager flow or configure an SSH key; do not enter your GitHub account password.
- **A removed draft remains in `public/`:** run `hugo --cleanDestinationDir --gc --minify`. Never commit `public/`.
- **The first workflow failed before Pages was enabled:** select GitHub Actions in Settings > Pages, then re-run the workflow.

## Project structure

```text
.
├── .github/workflows/hugo.yaml   # GitHub Pages build and deployment
├── archetypes/essays.md          # New-essay template
├── assets/css/main.css           # Site design
├── assets/js/main.js             # Theme, code copy, reading progress
├── content/                      # Home, pages, and essays
├── layouts/                      # Hugo templates, partials, hooks, shortcodes
├── static/                       # Favicon and web manifest
├── hugo.yaml                     # Hugo configuration
└── WRITING.md                    # Authoring and editorial workflow
```

## Design constraint

Do not customize the site while an article is blocked. Capture design ideas in an issue or backlog and return to the current experiment. The writing system is complete enough to launch.
