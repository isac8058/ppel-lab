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

## game.html (Sandwich Press)

- Standalone canvas game (`/ppel-lab/game.html`, pictures in `assets/game/sandwich-*.webp`). It shares nothing with
  `index.html`; editing it does not require the index build-stamp bump unless `index.html` itself changes.
- On the homepage the `Game` nav tab leads to the `#game` section, which holds two cards
  (`a.gm-print`). The Quest card (`.gm-go`) goes to `quest/` in the same tab. The Sandwich Press card
  (`.gm-ink`, the class name is from the former game) opens `game.html` in a new tab, on PC and phone alike. Their
  addresses carry the site language: `data-href-en` / `data-href-ko` end in `?lang=en` / `?lang=ko`, and the language
  button switches `href` between them. The game is no longer embedded in the homepage.
- Query params: `lang=ko|en` overrides the saved language (default is English, not the
  browser locale); `t=<metres>` is a challenge; `embed=1` is for showing the game inside a frame (the homepage does not
  use it now): it sets `body.embed` (links get `target=_top`, the "back to PPEL+" links are hidden).
- Its animation is a plain rAF loop that is **never gated on `prefers-reduced-motion`**
  (the owner's machine reports reduced motion, see above). Keep it that way.
- The idea is the owner's: a first-time player must understand it at once, so the lab's screen printing makes a sandwich.
  One button. A wooden screen swings over the tower and crosses the middle every second beat (`swing(t)`, four tempo
  sections, 60 seconds). Pressing lowers it and the squeegee moves for as long as the press lasts: a longer press gives a
  thicker layer, the gold band is best, past the end it bursts (two layers fly off, height x0.8, three energy cells lost).
  A press beside the middle cuts off what hangs over. There is no game over.
- Exact and thick layers fill eight energy cells; with a full gauge the next press is a print rush (16 layers while it is
  held). Height grows by a ratio, from 3 cm past a cat, a tower and the clouds to the Moon (`LM`, real values).
  Do not add shops, missions or menus without being asked.
- After a print the frame is locked for `LOCK` seconds; without it two thumbs in turn never have to aim. The press keeps its
  own delay (`G.p.d`), so the gold band on the screen and the judgement use the same clock.
- Outlined words are cached (`word()`): stroking letters at a new size in every frame halves the frame rate of a phone.
  On slow devices the picture steps down by itself (`qual`); the rules never change.
- `window.__sand` holds the test hooks: `auto = 'top'|'good'|'mid'|'low'|'tap'` plays in the real loop and `sim(name)` plays a
  whole minute at once. After any change to rules or speeds run `node tests/game-smoke.mjs` (about a minute; the last line must
  be SMOKE TEST PASSED).
- Saved keys: `ppel-sandwich:s1`, `ppel-sandwich:lang`, `ppel-sandwich:mute`.
