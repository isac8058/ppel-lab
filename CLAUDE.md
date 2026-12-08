# CLAUDE.md — PPEL Lab Website

Single-page lab website (`index.html`, all CSS/JS inline) served by GitHub Pages at
https://isac8058.github.io/ppel-lab/. Merges to `main` auto-deploy in ~1 minute.

## Critical: the owner's device reports reduced motion

The site owner's Windows/Chrome reports `prefers-reduced-motion: reduce` (OS "show
animations" is off, likely unknowingly). Any animation gated only on that media query
or on the JS `REDUCED` flag will look **completely frozen** on their machine, and they
will report the effect as "not working". This caused a long debugging saga (PRs #29–#37).

Rules that must survive future edits:

- Nothing in the hero script (`assets/hero-interface.js`) is gated on
  `prefers-reduced-motion`; do not add such a gate. The only stop is the visible
  `.hero-motion` pause button.
- The hero keeps a **self-heal detector** (end of `assets/hero-interface.js`): every 1s it
  compares the computed transform of `.hero-scene`; if it has not changed and no frame was
  drawn for 900ms, it swaps the rAF loop for a 33ms `setInterval` driver (rAF gets
  throttled by battery/efficiency modes). It stands down while the user has paused, the
  stage is off screen or the tab is hidden. Do not remove it.

## Hero 3D architecture

- Markup in `index.html`, styles in `assets/hero-immersive.css`, motion in
  `assets/hero-interface.js`. `.hero-interface` > `.hero-stage` (`perspective:1200px`) >
  `.hero-scene` (`preserve-3d`), holding the `.hero-art` images (light at
  `translateZ(-8px)`, dark at `translateZ(0)`) and the `canvas.hero-signals` particles at
  `translateZ(26px)`.
- The rAF `draw()` loop writes `.hero-scene` `style.transform` (slow drift plus pointer
  tilt on fine pointers) and repaints the particles.
- The earlier watercolor hero (`.hero--cover`, `.hero-sway`, `ANIM`/`REDUCED` flags,
  PRs #29–#37) is gone; older notes that mention it no longer apply.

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

## Section rhythm, at-a-glance and reveal (v2026.10.28-2)

- Reveal-on-scroll uses the Web Animations API (`revealEls` / `io` in the main script), not CSS
  transitions, so it also plays on the owner's reduced-motion machine. The old global
  `*{animation-duration:.001ms;transition-duration:.001ms}` reduced-motion rule was removed on
  purpose (owner chose visible motion, 2026-10-28); only smooth scrolling is turned off there.
- `#glance` (bento after `#welcome`) re-reads every number from its source section at load
  (stats band, patent summary chips, members, collaborations, equipment counts, first publication);
  the HTML numbers are only fallbacks. Update the source sections, not the tiles.
- Folding: publications show 8, patents 6, alumni 0 until the fold button; the year filter
  unfolds publications. Equipment groups are click/keyboard accordions (first open).
- Big outline section numbers (`.rh-num`) are still added by script, but the design layer below
  hides them (v2026.12.08-1); section numbers now come from a CSS counter on `.sec-head .eyebrow::before`.

## Design layer (v2026.12.08-1)

- The original inline CSS and `assets/hero-immersive.css` (pulled in with `@import ... layer(legacy)`)
  sit in `@layer legacy`. The redesign is the unlayered `<style id="nx-layer">` at the end of `<head>`.
  Unlayered rules beat layered ones whatever their specificity, so restyle by adding rules to
  `nx-layer`, not by raising specificity in the legacy block. An `!important` inside the legacy layer
  still beats everything unlayered.
- `<script id="nx-js">` at the end of `<body>` marks the menu item of the section in view
  (`aria-current`) and runs the theme toggle through a View Transition (circular reveal); the
  original theme handler still does the switch.
- Reading progress bar: `body::before` with `animation-timeline: scroll(root)` inside `@supports`.
- Header becomes a floating pill once `header.scrolled`; hero headline is `--nx-hero`
  (`clamp(40px,5.8vw,88px)`); publications, patents and simulation papers are ruled rows with full
  titles (no line clamp) at every width.
- There is no separate build step: edit `nx-layer` in `index.html` directly.
