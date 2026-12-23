# CLAUDE.md — PPEL Lab Website

Single-page lab website (`index.html` with `assets/home/`) served by GitHub Pages at
https://isac8058.github.io/ppel-lab/. Merges to `main` auto-deploy in ~1 minute.

## Critical: the owner's device reports reduced motion

The site owner's Windows/Chrome reports `prefers-reduced-motion: reduce` (OS "show
animations" is off, likely unknowingly). Motion gated only on that media query looks
**completely frozen** on their machine and gets reported as "not working" (PRs #29–#37).
The homepage therefore keeps moving under that setting; the visible pause button in the
header is the only stop. Do not add such a gate. Test both contexts.

## Homepage (particle design, v2026.12.24-1)

- `index.html` and everything in `assets/home/` are **build output** (minified). Do not edit
  them by hand. The source (sections, engine, shapes, `content.json`, `build.py`, design and
  contract notes, checks) is kept outside this repository; the lab's Claude memory has the path.
  Rebuild, copy `site/index.html` and `site/assets/home/` here, and bump `VERSION` in `build.py`.
- One WebGL2 particle field runs through the page and changes shape per section. Without
  WebGL2 the page shows still pictures from `assets/home/still/`.
- Dark is the default; the header button switches to light. Both languages live in
  `data-en` / `data-ko`. Saved keys: `ppel-lang`, `ppel-theme`, `ppel-motion`, `ppel-music`.
- The first screen asks "game or homepage". `?view=classic` skips it (used by `quest/`).
- `image/`, `Video/research/v8/`, `assets/quest/`, `quest/` and `game.html` are used as before.
- The previous design is in the git history (last commit before this one: 817d0cc). The old
  `tests/*film*` and `tests/equipment-smoke.mjs` read the previous markup and no longer apply.

## Conventions

- **Footer build stamp**: `vYYYY.MM.DD-N` next to the copyright. Bump it on every
  deploy that touches the page — it is how the owner distinguishes a cached copy from
  the live version (GitHub Pages caches HTML ~10 min; the owner often gets stale HTML).
- **Squash merges**: PRs are squash-merged, so before any follow-up work, restart the
  working branch from `origin/main` (`git checkout -B <branch> origin/main`) and
  cherry-pick/re-apply; otherwise the next PR hits merge conflicts.
- Verify changes in headless Chromium (`playwright-core` with
  `executablePath: '/opt/pw-browsers/chromium'`), testing **both** a normal context and
  `reducedMotion: 'reduce'` — the latter emulates the owner's machine. Useful checks:
  computed-transform sampling over time, canvas `toDataURL()` deltas, pixel-diff between
  timed screenshots.
- The owner communicates in Korean; reply in Korean.

## game.html (Ink Runner arcade)

- Standalone single-file canvas game (`/ppel-lab/game.html`). It shares nothing with
  `index.html` except the colour tokens and the logo-mark SVG; editing it does not
  require the index build-stamp bump unless `index.html` itself changes.
- On the homepage it is the `Game` nav tab → `#game` section (`.arcade`): an SVG poster
  with a `Play here` button that injects an `<iframe src="game.html?lang=<site lang>&embed=1">`
  (phones navigate to the full page instead), plus a footer `Navigate` link. All site
  links to the game carry class `game-link`; `applyLang()` rewrites their `?lang=`.
- Query params: `lang=ko|en` overrides the saved language (default is English, not the
  browser locale); `embed=1` sets `body.embed` (links get `target=_top`, the
  "back to PPEL+" links are hidden).
- Its animation is a plain rAF loop that is **never gated on `prefers-reduced-motion`**
  (the owner's machine reports reduced motion, see above) — keep it that way.
- UI strings live in the `STR` table (ko/en); `localStorage` keys are prefixed
  `ppel-ink-runner:` (best score, language, mute).
- Smoke test: `node tests/game-smoke.mjs` (headless Chromium via Playwright; an in-page
  autopilot plays through the `window.__ink` debug hook, checks normal + reduced-motion
  contexts, touch, keyboard, mouse, pause, game over, and writes screenshots to
  `$OUT_DIR`).
