# CLAUDE.md — PPEL Lab Website

Single-page lab website (`index.html` with `assets/home/`) served by GitHub Pages at
https://isac8058.github.io/ppel-lab/. Merges to `main` auto-deploy in ~1 minute.

## Critical: the owner's device reports reduced motion

The site owner's Windows/Chrome reports `prefers-reduced-motion: reduce` (OS "show
animations" is off, likely unknowingly). Motion gated only on that media query looks
**completely frozen** on their machine and gets reported as "not working" (PRs #29–#37).
The homepage therefore keeps moving under that setting; the visible pause button in the
header is the only stop. Do not add such a gate. Test both contexts.

## Homepage (nature design, v2026.12.28-2)

- `index.html` and everything in `assets/home/` are **build output** (minified). Do not edit
  them by hand. The source (sections, engine, `content.json`, `build.py`, checks) is kept outside
  this repository; the lab's Claude memory has the path. Rebuild, copy `site/index.html` and
  `site/assets/home/` here, and bump `VERSION` in `build.py`.
- An opening film leads into a garden. One WebGL2 stage behind the page draws the research objects
  as grains; the grains of one object fly on and become the next. Each research object also builds
  the screen its two films play on (`assets/home/reel/<film>-<lang>.mp4`, short silent cuts of the
  v9 films). Clicking a screen opens the full film from `Video/research/v9/` with sound.
  Without WebGL2 or JavaScript the page shows still pictures and plain film cards.
- The first screen has four seasons (0 spring to 3 winter, `data-season` on the root). A first visit
  plays the spring film and then turns to the season of the date; each later visit starts from the
  next season; staying a minute turns to the next one; the four buttons fix a season. Pictures of a
  season (`assets/home/garden/*-s1..3.webp`, `assets/home/open/last-*-s1..3.webp`) load only when it
  is shown. `?season=N` fixes one for testing.
- Day is white paper, night is dark green. Both languages live in `data-en` / `data-ko`.
  Saved keys: `ppel-lang`, `ppel-theme`, `ppel-opening`, `ppel-music`,
  `ppel-season`.
- Music is off until the visitor turns it on (`assets/home/music/bgm-day.mp3`, `bgm-night.mp3`,
  made for this site).
- `image/`, `Video/research/v9/`, `assets/quest/` and `game.html` are used as before.
- `google313b21a2f0af2ea0.html` proves ownership to Google Search Console. Never rename, edit or delete it.
- `research/`, `ko/research/`, `assets/topics/` and `sitemap.xml` are **build output** too: seven research topic
  pages in English and Korean plus their index, static HTML that reads without JavaScript. The source is
  `topics/topics.py` (text, numbers checked against the abstracts), `topics/topics.css` and `topics/build_topics.py`,
  next to the homepage source. Run `build_topics.py` after `build.py` so the stamp and `lastmod` match.
- `data/stretchable-conductors/`, `ko/data/stretchable-conductors/` and `llms.txt` are **build output**: the printed
  electronics data store (values of resistance under strain, with conditions and sources), read only. The values come from
  the store folder on the owner's PC; the pages come from `store/build_store.py` next to the homepage source. Answer texts
  are `.txt`, not `.md`, because Pages (Jekyll) would also render every `.md` as a second page. Run `build_store.py` after
  `build.py`, then `build_topics.py` keeps its addresses in `sitemap.xml`. Never change a value by hand here.
- `quest/` holds the built PPEL Quest (one small robot knight as the hero, five lands). It is build output:
  the source, models and build script live on the owner's PC, not in this repository. Replace the folder
  as a whole, and keep the Credits panel (on the pause screen). A new visitor sees a short story (`#tale`)
  and then plays the first land at once. There is no title screen and no town. Experience gives levels, and each
  level lets the player pick one of three skills. Every boss asks its puzzle in its second and third stage.
- The previous design is in the git history (last commit before this one: 6effe00). The old
  `tests/*film*` and `tests/equipment-smoke.mjs` read earlier markup and no longer apply.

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
- On the homepage the `Game` nav tab leads to the `#game` section, which holds two cards
  (`a.gm-print`). The Quest card (`.gm-go`) goes to `quest/` in the same tab. The Ink Runner card
  (`.gm-ink`) opens `game.html` in a new tab, on PC and phone alike. Their addresses carry the site
  language: `data-href-en` / `data-href-ko` end in `?lang=en` / `?lang=ko`, and the language button
  switches `href` between them. The game is no longer embedded in the homepage.
- Query params: `lang=ko|en` overrides the saved language (default is English, not the
  browser locale); `embed=1` is for showing the game inside a frame (the homepage does not use
  it now): it sets `body.embed` (links get `target=_top`, the "back to PPEL+" links are hidden).
- Its animation is a plain rAF loop that is **never gated on `prefers-reduced-motion`**
  (the owner's machine reports reduced motion, see above) — keep it that way.
- A run is always one 60-second roll of film: 128 BPM, 32 bars, no lives. Everything on the film
  sits on an eighth note, and `distAt(t)` turns time into position, so the film, the music and the
  screen never drift apart. Pads, dust, strips and clamps come from the `BARS` /
  `SCRIPT` patterns, which are laid around one guide lane so that every film can be passed.
- One rule drives the run (owner's request: big effects, energy to collect, but few extras): every pad
  fills one of ten energy cells (a gold pad three, a close call one); ten cells set off a skill by itself
  (`fire()`: lightning, laser, storm in turn, table `SKILL`) for 3.3 seconds, and each skill raises the
  nozzle one level (`G.lv`, wider reach). The last ten seconds always open with the storm. A crash costs
  the combo and half of the energy. Do not add upgrades, missions or menus back without being asked.
- On slow devices the picture steps down by itself (`qual`: lower resolution, fewer sparks); the rules never change.
- The same seed is always the same film (the film of the day, the challenge link `?s=<seed>&t=<score>`).
  The two lowest bits of the seed are the level (film speed and extra dust). `makeFilm` must stay
  deterministic: changing the patterns changes what an old challenge link plays.
- World units are used for all drawing: `(d, u)` = distance ahead of the nozzle and position across
  the film. `X()` / `Y()` map them to a film that runs sideways on wide screens and downwards on
  upright phones. Mouse: the head always prints, hold to lift. Touch: hold to print, let go to lift.
- UI strings live in the `STR` table (ko/en); `localStorage` keys are prefixed
  `ppel-ink-runner:` (`r2` holds best score, products and streak; `lang`; `mute`).
  Product pictures are one 4 x 3 sheet, `assets/game/ink-products.webp`.
- `window.__ink` is the debug hook: `auto = 'top' | 'mid' | 'low'` lets a simple player steer the
  real game, and `sim(bot, seed)` plays a whole film at once and returns its result (used to set the
  score steps in `TIER` and `levelNow`). `{ noskill: true }` plays without skills (fairness check).
- Smoke test: `node tests/game-smoke.mjs` (headless Chromium via Playwright; on the Dell set
  `PLAYWRIGHT_DIR` to the Python package's `playwright/driver/package`). It plays 200 films along the
  ideal line (no crash allowed), compares three players' scores, and checks normal and reduced-motion
  contexts, touch, keyboard, mouse, pause, power on, result, the challenge link and `embed=1` in a frame. It then serves
  the homepage locally and checks both cards in English and Korean on a PC, a reduced-motion PC
  and a phone, pressing the Ink Runner card until the game runs in its new tab. Takes about a
  minute, ends with `SMOKE TEST PASSED`, and writes screenshots to `$OUT_DIR`.
