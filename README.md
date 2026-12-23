# GitHub Stats & Achievements

A modular, self-updating kit for your GitHub profile. One GitHub Action, four components. Switch on what you like, ignore the rest.
Everything below is rendered from **demo data**, nothing here is a real person's profile.

## Install in one step

Pick one. Both ask you the same questions: which GitHub account, which components, whether you want the **dashboard website** (as a new GitHub Pages site, or added to a website you already have), and whether you use **WakaTime**.
Your tokens are typed in by you and stored as repo secrets with `gh secret set`, nobody prints or reads them.

### A) With Claude Code (paste this prompt)

```text
Set up the "GitHub Stats & Achievements" kit for my GitHub profile.
Source: https://github.com/nkunze2306/github-achievements-by-niounze (read its README first). Use `@stable` as the version so the workflow upgrades itself.

1. Account: run `gh auth status` and `gh api user --jq .login`. Tell me the account name and ask if it is the right one.
   If not, help me with `gh auth switch` or `gh auth login`. Everything below happens on exactly that account.
2. Repo: use my profile repo <login>/<login>. If it does not exist, ask before creating it (public, with a README).
3. Ask which components I want: stats card, achievements (both default yes) and the Master Road.
4. Ask me clearly: "Do you want the dashboard website too?" Options:
   (a) no,
   (b) yes, as a new GitHub Pages site on my profile repo,
   (c) yes, add it to my existing website (ask for that repo and a subfolder, default `stats/`).
   Enable GitHub Pages only for (b), and only after I said yes.
5. Ask if I use WakaTime. If yes, send me to https://wakatime.com/settings/api-key and have me store the key myself:
   `! gh secret set WAKATIME_API_KEY -R <repo>` (I type it, you never see or print it).
6. Token: have me create a classic personal access token with the scopes repo and read:org
   (https://github.com/settings/tokens/new?scopes=repo,read:org&description=stats-kit) and store it the same way:
   `! gh secret set STATS_TOKEN -R <repo>`. Without it only public data is counted.
7. Create .github/workflows/stats.yml from the kit's examples/minimal-workflow.yml (or full-workflow.yml if I want everything) with my choices:
   components, output-dir, my time zone (ask), the WakaTime line only if I use it, `@stable`. Ask me for folders that are not my code (asset packs, imported libraries) and add them as `exclude-lines`. Show me the file first.
8. After I confirm: commit, push, run `gh workflow run stats.yml`, follow it with `gh run watch` and fix errors.
   Finally give me the README snippet for stats.svg and, if I chose the dashboard, its URL and the hint that "Customize" in its footer opens the settings.

If a step fails, tell me the cause, fix it and continue with the next step. Never start over or redo finished steps. Check that a token really works before you store it.
Rules: never print token or secret values. Ask before every push, repo creation and Pages activation. Change only files that belong to this setup.
```

### B) With git and Node (no Claude)

Needs Node 20+, git and the [GitHub CLI](https://cli.github.com). If you are not logged in, the script starts the login for you.

```bash
npx github:nkunze2306/github-achievements-by-niounze        # add --dry-run at the end to only see what it would do
```

That is the whole install: everything else is asked and done by the script. Without npx: `git clone https://github.com/nkunze2306/github-achievements-by-niounze && node github-achievements-by-niounze/tools/setup.mjs`.

The script checks the logged-in account, asks the questions above, stores your tokens as secrets (hidden input), writes `.github/workflows/stats.yml`, pushes it after you confirm and starts the first run. It then prints the README line and the dashboard URL.
Prefer to do it by hand? See [Quick start](#quick-start-5-minutes).

<p align="center"><img src="docs/img/stats-demo.svg" alt="Stats card with intro, lines of code, coding time, achievements, heatmap, languages" width="100%"></p>

<p align="center"><img src="docs/img/overview.svg" alt="Overview: your data goes into the action, which has four components and commits files to your repo" width="100%"></p>

## What you get

| Component | Turns on | What it writes | Looks like |
| --- | --- | --- | --- |
| `stats` | the stats card | `stats.svg`, `stats.json` | the image at the top: commits, lines of code (human vs AI-assisted), contributions, streaks, coding time, languages, 6 achievement highlights, optional animated themes |
| `achievements` | 34 achievements with levels | `achievements.svg`, `achievements-all.svg`, `achievements-closest.svg`, `achievements.json`, `achievements.html` | pixel icons, level rings and tier frames, see below |
| `dashboard` | an interactive website | `index.html`, `assets/` | the full dashboard with tabs for highlights, all achievements, the skill tree and the Master Road. Enable GitHub Pages to publish it |
| `road` | the Master Road | `road.json`, `road-state.json` (created once, never overwritten) | 23 pro-level challenges, only the next one is visible |

Choose with one line: `components: stats,achievements` (default) or `components: stats,achievements,dashboard,road`.
The `dashboard` shows `stats` and `achievements` data, so switch those on too.

### Achievements

<p align="center"><img src="docs/img/achievements-highlights.png" alt="Highlights view with six achievement tiles" width="100%"></p>

Every achievement has levels. The frame shows how far you are: `Locked`, `Common`, `Uncommon`, `Rare`, `Epic` and `Legendary` (gold, shining). The README card shows your six best **highlights**, ranked by weight in the config.
Also generated: a card with the achievements closest to their next level, and one with all of them.

<p align="center"><img src="docs/img/achievements-all.png" alt="All achievements grouped" width="100%"></p>

### Skill tree

Hover or tap a node for the description, progress and level pips. The golden frame in the middle shows your progress to **Grandmaster**.

<p align="center"><img src="docs/img/achievements-tree.png" alt="Skill tree with branches for collaboration, consistency, craft and more" width="100%"></p>

### Master Road

Unlocks at 100 reached achievement levels (`gate` in `road.json`). A single long road with 23 challenges at professional level. **The tasks are hard and meant as real challenges**, not quick wins: each takes weeks or months of focused work. From "make a real app 5x faster" to "become maintainer of a big open-source project".
Only the next station is visible, behind it there is fog. Hover a station for the goal, why it matters, how it is checked, the proof you need and a step-by-step path. See [`docs/ROAD.md`](docs/ROAD.md).

<p align="center"><img src="docs/img/master-road.png" alt="Master Road with four finished stations and the next station explained in a tooltip" width="100%"></p>

### Dashboard

<p align="center"><img src="docs/img/dashboard.png" alt="Dashboard website" width="70%"></p>

### Themes for the stats card

<!-- THEMES:START (generated by tools/make-readme-themes.mjs) -->
Animated, pure SVG overlays (no script, no web fonts), so they also run inside a README image. Pick them in `theme.json` or with the dashboard settings below. Several overlays can be combined. More detail and examples: [`docs/THEMES.md`](docs/THEMES.md).

<table>
<tr><td width="50%" valign="top"><img src="docs/img/theme-autumn.svg" alt="Autumn (default) theme" width="100%"><br><b>Autumn (default)</b><br>Falling leaves, piles on the card edges.</td><td width="50%" valign="top"><img src="docs/img/theme-butterflies.svg" alt="Butterflies theme" width="100%"><br><b>Butterflies</b><br>Pixel butterflies landing on the cards.</td></tr>
<tr><td width="50%" valign="top"><img src="docs/img/theme-snow.svg" alt="Snow theme" width="100%"><br><b>Snow</b><br>Parallax snowfall, snow piles on card edges, icicles.</td><td width="50%" valign="top"><img src="docs/img/theme-sakura.svg" alt="Sakura theme" width="100%"><br><b>Sakura</b><br>Cherry blossom branches above the cards, drifting petals that settle on the cards.</td></tr>
<tr><td width="50%" valign="top"><img src="docs/img/theme-rain.svg" alt="Rain theme" width="100%"><br><b>Rain</b><br>Rain in two depth layers, splashes, puddles, mist, optional lightning.</td><td width="50%" valign="top"><img src="docs/img/theme-night.svg" alt="Night theme" width="100%"><br><b>Night</b><br>Dark sky, stars and fireflies.</td></tr>
</table>

<details>
<summary><b>All settings</b> (general and per overlay)</summary>

| Setting | What it does | Values | Default |
| --- | --- | --- | --- |
| `overlays` | Which overlays are drawn | list of overlay ids | `["autumn"]` |
| `ring` | Progress ring style of the achievement tiles | `classic`, `orbit`, `rank`, `rarity` | `classic` |
| `density` | Amount in Autumn and Butterflies | integer 1 to 5 | `3` |
| `piles` | Autumn: leaves lying on card edges | true / false | `true` |
| `wind` | Autumn: gusts | true / false | `true` |
| `reduceMotion` | Stop all movement for visitors who prefer reduced motion | true / false | `true` |

| Overlay | Setting (`options.<id>`) | What it does | Values | Default |
| --- | --- | --- | --- | --- |
| **Snow** | `flakes` | Snowflakes | number: 0 to 150, step 5 | `60` |
|  | `piles` | Piles per card | number: 0 to 3 | `2` |
|  | `wind` | Wind | number: 0 to 100, step 5 (%) | `40` |
|  | `icicles` | Icicles | true / false: on or off | `true` |
|  | `sparkle` | Sparkle | true / false: on or off | `true` |
|  | `tint` | Snow tint | colour (#rrggbb): any hex colour, presets: `#dff1ff` `#ffffff` `#cfe0ff` `#e6dcff` `#ffe2ec` | `#dff1ff` |
| **Sakura** | `color` | Blossom colour | colour (#rrggbb): any hex colour, presets: `#ff9ac8` `#ffd0e4` `#ffffff` `#c7a6ff` `#ff7aa8` `#9fd8ff` | `#ff9ac8` |
|  | `branches` | Branches | number: 0 to 2 | `2` |
|  | `blossoms` | Blossom density | number: 20 to 140, step 10 (%) | `70` |
|  | `petals` | Drifting petals | number: 0 to 60, step 2 | `28` |
|  | `landing` | Petals landing per card | number: 0 to 8 | `4` |
|  | `sway` | Branch sway | true / false: on or off | `true` |
| **Rain** | `drops` | Raindrops | number: 10 to 200, step 10 | `70` |
|  | `angle` | Wind angle | number: -30 to 30, step 2 (°) | `12` |
|  | `dim` | Darkening | number: 0 to 50, step 2 (%) | `22` |
|  | `puddles` | Puddles & drips | true / false: on or off | `true` |
|  | `splashes` | Splashes | true / false: on or off | `true` |
|  | `mist` | Mist | true / false: on or off | `true` |
|  | `lightning` | Lightning | true / false: on or off | `false` |
|  | `tint` | Rain colour | colour (#rrggbb): any hex colour, presets: `#9fc8ff` `#c8d6e6` `#8fe0d8` `#b8b0ff` | `#9fc8ff` |
| **Night** | `dark` | Darkness | number: 0 to 60, step 2 (%) | `28` |
|  | `fireflies` | Fireflies | number: 0 to 60, step 2 | `28` |
|  | `stars` | Stars | number: 0 to 60, step 2 | `24` |

</details>
<!-- THEMES:END -->

### Dashboard settings ("Theme & look")

The dashboard has a settings bar for everything above, so you never have to edit `theme.json` by hand. It is only shown to you as the owner: open the dashboard once with `#settings` at the end of the URL (or sign in, see [`docs/SETUP-LOGIN.md`](docs/SETUP-LOGIN.md)). Everyone else sees the normal page.

<p align="center"><img src="docs/img/dashboard-settings.png" alt="The Theme and look bar of the dashboard, opened" width="90%"></p>

| Control | What it changes | Setting in `theme.json` |
| --- | --- | --- |
| **Overlay theme** | Which animations run on the stats card. Click several to combine them, "None" switches them all off. | `overlays` |
| **Ring design** | Style of the progress rings: Classic, Orbit, Rank, Rarity. | `ring` |
| **Density** | How much happens in Autumn and Butterflies (Sparse to Storm). | `density` |
| **Leaves settle on the cards** | Autumn: leaves stay lying on card edges. | `piles` |
| **Wind gusts blow them away** | Autumn: gusts sweep the leaves off. | `wind` |
| **Pause when "reduce motion" is on** | Respects the visitor's system setting. | `reduceMotion` |
| **Extra sliders of a theme** | Appear inside the opened bar as soon as Snow, Sakura, Rain or Night is selected (flakes, petals, drops, stars and so on). | `options.<id>` |
| **Live preview** | A small animated preview of what you picked. | none |
| **Save & rebuild** | Opens a pre-filled GitHub issue. The `apply-theme` workflow applies it only if it comes from you, writes `theme.json` and rebuilds the card. | none |
| **Copy JSON** | Copies the finished `theme.json` so you can paste it yourself. | none |

## Quick start (5 minutes)

1. Use your profile repo `<you>/<you>` (create it if it does not exist).
2. Add the secret **`STATS_TOKEN`** in the repo settings: a personal access token with the `repo` and `read:org` scopes counts private repos too (they show up anonymised as "private repo 1"). Without it only public data is used.
3. Create `.github/workflows/stats.yml` from [`examples/minimal-workflow.yml`](examples/minimal-workflow.yml):

```yaml
name: Update stats
on:
  schedule:
    - cron: '0 * * * *'
  workflow_dispatch:
permissions:
  contents: write
jobs:
  update:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: nkunze2306/github-achievements-by-niounze@stable
        with:
          token: ${{ secrets.STATS_TOKEN }}
          components: stats,achievements
          commit: 'true'
```

4. Run the workflow once (Actions > Update stats > Run workflow).
5. Show it in your profile README:

```md
![Stats](stats.svg)
```

The first run can take a few minutes for big accounts, because every branch of every repo is read. Hourly updates are plenty.

## Inputs

| Input | Default | Meaning |
| --- | --- | --- |
| `token` | required | GitHub token. A PAT with `repo` + `read:org` includes private repos |
| `components` | `stats,achievements` | any of `stats`, `achievements`, `dashboard`, `road` |
| `login` | repo owner | whose profile to evaluate |
| `output-dir` | `.` | folder for generated files **and** your own config files (`theme.json`, `intro.json`, ...) |
| `commit` | `false` | `true` commits and pushes the generated files (needs `contents: write`) |
| `timezone` | config default | time zone for night, early and weekend commits, for example `Europe/Berlin` |
| `card-hide-languages` | `Markdown` | comma separated languages left off the stats card (the website still lists them) |
| `full-recount` | `false` | `true`: ignore and rebuild the line filter cache, read every large commit again, and **fail the run** when anything could not be read. For a daily schedule, see below |
| `wakatime-key` | none | optional WakaTime key: adds coding time, language and editor cards and 3 achievements |
| `gitlab-sources` | none | optional JSON list of GitLab hosts and tokens, see below |
| `gitlab-author-emails` | none | your commit e-mails on GitLab |
| `dashboard-auth-client-id`, `dashboard-auth-worker` | none | optional owner login of the dashboard, see [`docs/SETUP-LOGIN.md`](docs/SETUP-LOGIN.md) |

## Make it yours

All of these files are optional and live next to the generated files (`output-dir`):

| File | What it does |
| --- | --- |
| `intro.json` | the greeting at the top of the stats card: `{ "title": "Hey, I'm Alex 👋", "lines": ["I build **small tools**.", "Second line."] }`. Without it the card uses your GitHub name and bio |
| `theme.json` | animated overlays and options, see [`docs/THEMES.md`](docs/THEMES.md) |
| `road.json` | the stations and the unlock level of the Master Road. Edit names, texts and order |
| `road-state.json` | your Master Road progress: `{ "completed": [ { "id": "bottleneck-buster", "proof": "https://github.com/.../pull/1", "date": "2027-01-15" } ] }`. Stations unlock strictly in order |
| `tokens.json` | optional token-usage card for Claude Code, written locally by `tools/track-tokens.mjs`. Only numbers are stored, never conversations |

The achievement list and thresholds come from [`achievements.config.json`](achievements.config.json) of this repo at the version you pin, they cannot be changed from your side.
Want other thresholds? Fork this repo, edit the config and point `uses:` at your fork.

### Which lines count as your code?

Raw commit numbers include a lot nobody typed: a Unity project added in one commit can be 80,000 lines. For every commit of 100 or more changed lines the kit reads the file list and **leaves these out automatically**:

| Left out | Examples |
| --- | --- |
| Dependencies and build output | `node_modules`, `vendor`, `dist`, `out`, `target`, `bin`, `obj`, `Pods`, `.gradle`, `__pycache__` |
| Lock files | `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `Cargo.lock`, `poetry.lock`, `go.sum`, ... |
| Generated code | `*.min.js`, `*.map`, `*.designer.cs`, `*.g.cs`, `*.pb.go`, `*_pb2.py`, `*.generated.*` |
| Unity projects | `*.meta`, scenes, prefabs, materials, animations, `Library/`, `ProjectSettings/`, `Packages/`, `Assets/Plugins`, `TextMesh Pro` (only when the commit really is a Unity project) |
| Unreal and Godot projects | `*.uasset`, `*.umap`, `Intermediate/`, `Binaries/`, `.godot/`, `*.tscn`, `*.tres` |
| IDE project files | `*.sln`, `*.csproj`, `*.pbxproj`, `.idea`, `.vs` |
| Data and exports | `*.csv`, `*.ipynb`, `*.svg`, 3D exports (`*.fbx`, `*.obj`, `*.gltf`), logs, licence files |

Merge commits never count. A huge commit that cannot be read (for example a private repo without a token) counts as a bulk import and is skipped. The result is cached in `lines-cache.json`, so only new large commits cost API calls. GitLab commits go through the same filter.

Something specific to your project (an asset pack inside `Assets/`)? Add it with `exclude-lines: 'Assets/ThirdParty/**,*.dump.txt'` (`*` = one folder level, `**` = any depth). `line-filter: off` shows the raw numbers. The "total in all repos" figure on the card comes from GitHub's repo statistics for all authors and cannot be filtered.

#### When GitLab is not reachable

A university or company GitLab is not always reachable from GitHub's runners. The last known commits are kept in `gitlab-cache.json` (next to the stats, so it is committed): commit id, time rounded to the hour, line counts, languages, merge and AI flag, no messages and no project names. While a host cannot be read, the numbers stay as they were and the run shows a warning. New commits on that host appear once it answers again.

#### Daily full recount

Every run already counts all repos and branches again (nothing is carried over except the answers for large commits in `lines-cache.json`). A run can still come out incomplete when GitHub or GitLab has a bad moment: the hourly run is tolerant and publishes what it got. Add a second, daily schedule that is strict, so an incomplete count is a **red run** (GitHub mails you) instead of a quiet green one. A strict run that fails does not publish, the next hourly run does.

```yaml
on:
  schedule:
    - cron: '0 * * * *'     # hourly
    - cron: '17 3 * * *'    # daily full recount
  workflow_dispatch:
    inputs:
      full-recount:
        description: 'Full recount (ignore the cache, fail when something cannot be read)'
        type: boolean
        default: false
...
      - uses: nkunze2306/github-achievements-by-niounze@stable
        with:
          full-recount: ${{ github.event.schedule == '17 3 * * *' || github.event.inputs.full-recount == 'true' }}
```

The recount ignores the cache and rebuilds it, so a wrong old answer cannot stay in it. It fails when a repo or branch was skipped, a GitLab source could not be read, a commit has no readable line counts, or the budget of 5000 API calls ran out.

### Data sources

- **GitHub:** all branches of all repos you can see, commits de-duplicated by id, merge commits excluded from line counts. Numbers are higher than GitHub's own contribution counter.
- **WakaTime** (optional): `wakatime-key` adds coding time. The free plan only returns a few days, so the daily values are summed up run after run in `wakatime.json`.
  The **Marathon** achievement is the longest coding session: activity blocks less than `marathonGapMinutes` (30, set in `achievements.config.json`) apart count as one session, also across midnight.
- **GitLab** (optional): pass hosts and tokens (scope `read_api`) and your commit e-mails. **Only commits whose author e-mail is yours are counted**, merge commits are skipped and nothing is logged except totals.

```yaml
gitlab-sources: '[{"host":"https://gitlab.com","token":"${{ secrets.GITLAB_TOKEN }}"}]'
gitlab-author-emails: 'you@example.com,you@university.edu'
```

### Full setup

[`examples/full-workflow.yml`](examples/full-workflow.yml) switches everything on (all four components, WakaTime, GitLab, README image pinning). For saving the theme from the dashboard add [`examples/apply-theme.yml`](examples/apply-theme.yml).

## Built-in achievement metrics

`commits`, `longestStreak`, `activeDays`, `nightCommits`, `earlyCommits`, `weekendCommits`, `maxCommitsPerDay`, `prsMerged`, `reviews`, `issuesClosed`, `foreignRepos`, `foreignMergedPRs`, `quickdraws`, `stars`, `forks`, `followers`, `linesAdded`, `linesDeleted`, `languages`, `topLanguageLines`, `ownRepos`, `handLines`, `aiCommits`, `wakaHours`, `marathonHours`, `consistentDays`, `unicornCommits`, `christmasCommits`, `newYearCommits`, `monsterPRs`, `cleanSweeps`, `maxRepoStars`.
Add your own with a GitHub search, for example `{ "id": "my-prs", "group": "collaboration", "name": "My PRs", "metric": "search", "query": "type:pr author:{login} is:merged", "unit": "PRs", "tiers": [1, 10, 100] }`.

## Run it locally

```bash
node run.mjs --demo --out out                                  # sample data, no token
COMPONENTS=stats,achievements STATS_TOKEN=... STATS_LOGIN=you node run.mjs --out out
node tools/make-docs-images.mjs                                # rebuilds the images in docs/img from demo data
```

Needs Node 20 or newer.

## Privacy and trust

- The action only reads your data and writes files into **your own repo**. It sends nothing to third parties.
- Private repos are counted but never named, they appear as "private repo 1, 2, ...".
- AI-assisted code is detected from commit trailers (`Co-authored-by: Claude / Copilot / ...`). No code is read or judged.
- **Updates:** the setup uses `@stable`, a branch that only moves forward after a release was tested, so every install gets new versions by itself. If you prefer a frozen version (the code that runs with your token never changes), write a tag instead, for example `@v10`, and change it yourself when you want to update.

## Repo layout

```
action.yml / run.mjs          entry point, runs the selected components
achievements.mjs + web/       achievements component and its UI
stats/                        stats card, themes, fonts
site/                         dashboard page and the default Master Road
gitlab.mjs                    optional GitLab source (own commits only)
apply-theme/                  small action behind the dashboard "Save & rebuild"
tools/                        setup.mjs (guided install), token usage tracker, login worker, docs images
docs/ examples/               documentation and ready-to-copy workflows
```

by niounze
