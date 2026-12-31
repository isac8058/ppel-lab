// Headless smoke test for game.html (Ink Runner) and the two game cards on the homepage (#game).
// Usage:  node tests/game-smoke.mjs            (screenshots go to $OUT_DIR or the OS temp dir)
// Needs Playwright: a local `playwright` package, the folder in $PLAYWRIGHT_DIR, or the global install under /opt/node22.
// With only the Python package installed, $PLAYWRIGHT_DIR is its playwright/driver/package folder.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, extname, join, sep } from 'node:path';
import { tmpdir } from 'node:os';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = require(process.env.PLAYWRIGHT_DIR || '/opt/node22/lib/node_modules/playwright')); }

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const URL = pathToFileURL(join(ROOT, 'game.html')).href;
const OUT = process.env.OUT_DIR || join(tmpdir(), 'ink-runner-shots');
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

// The game has its own simple players (window.__ink.auto = 'top' | 'mid' | 'low'); they steer the real head in the real loop.
const PILOT = `window.__ink.auto = 'top'`;
const G = (page, expr) => page.evaluate(`(() => { const K = window.__ink, G = K.G, IN = K.IN; return ${expr}; })()`);
const until = (page, expr, timeout = 15000) => page.waitForFunction(`(() => { const G = window.__ink.G; return ${expr}; })()`, null, { timeout }).then(() => true, () => false);

// The homepage fetches its pictures, which file:// does not allow, so it is served from a small local server.
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const FRAME = '/__frame.html';   // a bare page that holds the game in a frame, for the embed=1 checks
async function serve() {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(req.url.split('?')[0]);
    if (path === FRAME) { res.writeHead(200, { 'content-type': MIME['.html'] }).end('<iframe src="game.html?lang=en&embed=1" style="width:1000px;height:640px;border:0"></iframe>'); return; }
    const file = join(ROOT, path.endsWith('/') ? path + 'index.html' : path);
    if (!file.startsWith(ROOT + sep) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file).toLowerCase()] || 'application/octet-stream', 'content-length': statSync(file).size });
    createReadStream(file).pipe(res);
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}

async function run() {
  const launch = opts => chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),...opts});
  const browser = await launch();
  // external requests (fonts, CDN CSS) are aborted so the pages never wait on the network; fallbacks render instead
  const newCtx = async opts => { const c = await browser.newContext(opts); await c.route(/^https?:\/\//, r => r.abort()); return c; };
  const errors = [];
  const S = {};
  const hook = page => {
    page.on('console', m => { if (m.type() === 'error' && !/ERR_|net::/.test(m.text())) errors.push(`[console] ${m.text()}`); });
    page.on('pageerror', e => errors.push(`[pageerror] ${e.message}`));
  };

  // ---------- whole films played at once: difficulty and fairness ----------
  const films = async () => {
    const c = await newCtx({ viewport: { width: 1280, height: 720 } }), page = await c.newPage(); hook(page);
    await page.goto(URL); await sleep(400);
    S.films = await page.evaluate(() => {
      const K = window.__ink, mid = a => a.sort((x, y) => x - y)[a.length >> 1], out = { crashOnIdealLine: 0, median: {} };
      for (let i = 0; i < 200; i++) if (K.sim('top', (i * 2654435 + 17) * 4 + i % 4, { aim: 0, jit: 0, look: .7, noskill: true }).hits) out.crashOnIdealLine++;
      for (const b of ['top', 'mid', 'low', 'none']) out.median[b] = mid(Array.from({ length: 40 }, (_, i) => K.sim(b, i * 7919).score));
      out.skills = mid(Array.from({ length: 40 }, (_, i) => K.sim('low', i * 7919).skills));
      out.sameSeedSameFilm = JSON.stringify(K.makeFilm(777).objs) === JSON.stringify(K.makeFilm(777).objs);
      return out;
    });
    await c.close();
  };

  // ---------- desktop, Korean locale (default must still be English) ----------
  const desktop = async () => {
    const A = await newCtx({ viewport: { width: 1280, height: 720 }, locale: 'ko-KR', permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await A.newPage(); hook(page);
    await page.goto(URL); await sleep(800);
    S.defaultLang = await page.evaluate(() => document.documentElement.lang);
    await page.screenshot({ path: `${OUT}/01-menu-en.png` });
    await page.click('#pMenu .jLang'); await sleep(150);
    await page.screenshot({ path: `${OUT}/02-menu-ko.png` });
    await page.click('#bStart'); await page.evaluate(PILOT); await sleep(200);
    S.stateAfterStart = await G(page, 'G.state');
    await sleep(4000); await page.screenshot({ path: `${OUT}/03-play-early.png` });
    S.fps = await page.evaluate(() => new Promise(ok => { let n = 0; const t = performance.now(), f = () => { n++; performance.now() - t < 3000 ? requestAnimationFrame(f) : ok(Math.round(n / 3)); }; f(); }));
    S.energyFills = await until(page, 'G.en >= 3 && G.sint < G.ft'); S.skillSeen = await until(page, 'G.sint > G.ft && G.lv > 0'); await sleep(120); await page.screenshot({ path: `${OUT}/04-skill.png` });
    await page.keyboard.press('KeyP'); await sleep(200); S.paused = await G(page, 'G.state'); await page.screenshot({ path: `${OUT}/05-paused.png` });
    await page.keyboard.press('KeyP'); await sleep(150); S.resumed = await G(page, 'G.state');
    await G(page, 'G.ft = 51'); await sleep(3000); await page.screenshot({ path: `${OUT}/06-final-stretch.png` });
    await G(page, 'G.ft = 59.5'); S.powerSeen = await until(page, "G.state === 'power'"); await sleep(1700); await page.screenshot({ path: `${OUT}/07-power-on.png` });
    S.over = await until(page, "G.state === 'over'"); await sleep(700); await page.screenshot({ path: `${OUT}/08-result.png` });
    S.result = await page.evaluate(() => { const r = window.__ink.R; return { score: r.score, pads: r.pads, prod: r.prod, saved: JSON.parse(localStorage.getItem('ppel-ink-runner:r2')).best === r.score, shown: document.getElementById('oScore').textContent.replace(/,/g, '') === String(r.score) }; });
    await page.click('#bShare'); await sleep(200);
    S.shared = await page.evaluate(() => navigator.clipboard.readText());
    // Space starts the next run at once; then arrow keys and the mouse steer, holding lifts the head
    await page.evaluate(() => { window.__ink.auto = null; });
    await page.keyboard.press('Space'); await sleep(200);
    S.again = { state: await G(page, 'G.state'), score: await G(page, 'G.score') };
    await page.mouse.move(700, 400); await sleep(300); const u0 = await G(page, 'G.u');
    await page.keyboard.down('ArrowUp'); await sleep(300); await page.keyboard.up('ArrowUp'); await sleep(100);
    S.keyboard = { movedUp: await G(page, 'G.u') < u0 - 60 };
    await page.keyboard.down('Space'); await sleep(120); S.keyboard.liftsOnSpace = !(await G(page, 'G.printing')); await page.keyboard.up('Space');
    await page.mouse.move(700, 620); await sleep(400);
    S.mouse = { u: Math.round(await G(page, 'G.u')), printing: await G(page, 'G.printing') };
    await page.mouse.down(); await sleep(120); S.mouse.printingWhileHeld = await G(page, 'G.printing'); await page.mouse.up(); await sleep(80);
    await page.click('#bPause'); await sleep(150); S.hudPause = await G(page, 'G.state');
    // a challenge link plays the same film and asks for the same score
    const link = S.shared.split('\n').pop().replace(/^.*game\.html/, URL);
    await page.goto(link); await sleep(400); await page.click('#bStart'); await sleep(200);
    S.dare = await page.evaluate(() => ({ mode: window.__ink.G.mode, seed: window.__ink.G.film.seed.toString(36), target: window.__ink.G.target }));
    await A.close();
  };

  // ---------- reduced motion (the owner's machine) ----------
  const reduced = async () => {
    const B = await newCtx({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
    const page = await B.newPage(); hook(page);
    await page.goto(URL); await sleep(700);
    const snap = () => page.evaluate(() => document.getElementById('game').toDataURL().slice(-4000));
    const s1 = await snap(); await sleep(400); const s2 = await snap();
    await page.click('#bStart'); await page.evaluate(PILOT); await sleep(3000);
    S.reducedMotion = { menuAnimates: s1 !== s2, state: await G(page, 'G.state'), score: await G(page, 'G.score') };
    await B.close();
  };

  // ---------- phone, touch: hold and slide prints, letting go lifts ----------
  const phone = async (name, vp, along) => {
    const C = await newCtx({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR' });
    const page = await C.newPage(); hook(page);
    await page.goto(URL + '?lang=ko'); await sleep(700);
    const R = S[name] = await page.evaluate(() => { const r = document.getElementById('pMenu').getBoundingClientRect(); return { lang: document.documentElement.lang, menuFits: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth }; });
    await page.screenshot({ path: `${OUT}/${name}-menu.png` });
    await page.tap('#bStart'); await sleep(200); R.liftedBeforeTouch = !(await G(page, 'G.printing'));
    const cdp = await C.newCDPSession(page), touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
    await touch('touchStart', along(.25)); await sleep(600); R.hold = { printing: await G(page, 'G.printing'), u: Math.round(await G(page, 'G.u')) };
    await touch('touchMove', along(.7)); await sleep(500); R.moved = { printing: await G(page, 'G.printing'), u: Math.round(await G(page, 'G.u')) };
    await touch('touchEnd'); await sleep(120); R.lifted = !(await G(page, 'G.printing'));
    await page.mouse.move(...along(.5)); await sleep(500); R.mouseAfterTouchPrints = await G(page, 'G.printing || G.clog > 0');
    await page.evaluate(PILOT); await sleep(3500); await page.screenshot({ path: `${OUT}/${name}-play.png` });
    await C.close();
  };
  // ---------- broken saved data, a second run, turning the screen, tab switches ----------
  const traps = async () => {
    const C = await newCtx({ viewport: { width: 900, height: 600 } }), page = await C.newPage(); hook(page);
    await page.addInitScript(() => { if (!sessionStorage.x){ sessionStorage.x = 1; localStorage.setItem('ppel-ink-runner:lang', 'fr'); localStorage.setItem('ppel-ink-runner:r2', '{"day":{"d":1,"streak":"<b>x</b>"},"prod":null,"pace":"x","best":"9"}'); } });
    await page.goto(URL); await sleep(300);
    const R = S.traps = { opensWithBrokenData: await G(page, "G.state === 'menu'") };
    await page.click('#bStart'); await page.evaluate(PILOT); await sleep(200);
    await page.evaluate(() => { let n = 0; const K = window.__ink, f = K.SFX.run; window.__most = 0; K.SFX.run = k => { n++; f(k); }; const t = () => { window.__most = Math.max(window.__most, n); n = 0; requestAnimationFrame(t); }; t(); });
    await G(page, 'G.ft = 50.4'); R.rushFirst = await until(page, "G.rushed && !!G.call");
    await G(page, 'G.ft = 59.6'); await until(page, "G.state === 'power'"); await sleep(1300); await page.setViewportSize({ width: 500, height: 800 }); await sleep(200);
    await page.keyboard.press('Space'); await until(page, "G.state === 'over'"); R.notesInOneFrame = await page.evaluate(() => window.__most);
    await page.setViewportSize({ width: 900, height: 600 }); await sleep(600); await page.screenshot({ path: `${OUT}/09-result-after-turning.png` });
    await page.keyboard.press('Space'); await sleep(150); R.rushResets = await G(page, 'G.state === "playing" && !G.rushed');
    await G(page, 'G.ft = 50.4'); R.rushAgain = await until(page, "G.rushed && !!G.call");
    await page.evaluate(() => { window.__ink.auto = null; }); await page.mouse.move(400, 300); await page.mouse.down(); await sleep(60);
    await page.evaluate(() => dispatchEvent(new Event('blur'))); await sleep(120); R.blurLetsGo = !(await G(page, 'IN.lift')); await page.mouse.up();
    await C.close();
  };
  await Promise.all([films(), desktop(), reduced(), traps(),
    phone('phonePortrait', { width: 390, height: 844 }, k => [390 * k, 700]), phone('phoneLandscape', { width: 844, height: 390 }, k => [600, 390 * k])]);
  let page;

  // ---------- game inside a frame (embed=1) ----------
  const { server, base } = await serve();
  const E = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await E.route(u => u.origin !== base, r => r.abort());
  page = await E.newPage(); hook(page);
  await page.goto(base + FRAME);
  const frame = page.frames().find(f => f.url().includes('game.html'));
  await frame.waitForFunction(() => window.__ink && window.__ink.G.state === 'menu', null, { timeout: 8000 });
  S.embed = await frame.evaluate(() => ({
    lang: document.documentElement.lang,
    embedClass: document.body.classList.contains('embed'),
    homeLinksHidden: [...document.querySelectorAll('.foot a[data-i="home"]')].every(a => getComputedStyle(a).display === 'none'),
    linksTop: [...document.querySelectorAll('a[href]')].every(a => a.target === '_top')
  }));
  await frame.click('#bStart'); await frame.evaluate(PILOT); await sleep(2500);
  S.embedPlay = await frame.evaluate(() => ({ state: window.__ink.G.state, score: window.__ink.G.score, dist_m: Math.floor(window.__ink.G.dist / 100) }));
  await page.screenshot({ path: `${OUT}/11-embed-playing.png` });
  await E.close();

  // ---------- language parameter ----------
  const Gc = await newCtx({ viewport: { width: 1280, height: 720 }, locale: 'ko-KR' });
  page = await Gc.newPage(); hook(page);
  await page.goto(URL); await sleep(300); const l1 = await page.evaluate(() => document.documentElement.lang);
  await page.goto(URL + '?lang=ko'); await sleep(300); const l2 = await page.evaluate(() => document.documentElement.lang);
  await page.goto(URL + '?lang=en&embed=1'); await sleep(300); const l3 = await page.evaluate(() => document.documentElement.lang + '/' + document.body.classList.contains('embed'));
  S.langParam = { noParamKoLocale: l1, ko: l2, enEmbed: l3 };
  await Gc.close();

  // ---------- homepage: the two game cards, in both languages ----------
  // Quest goes to quest/ in the same tab, Ink Runner opens game.html in a new tab; both carry the site language.
  const homeCards = async (name, shot, opts) => {
    const ctx = await homeBrowser.newContext(opts);
    await ctx.route(u => u.origin !== base, r => r.abort());
    const p = await ctx.newPage(); hook(p);
    const R = S.home[name] = {};
    const press = sel => opts.hasTouch ? p.tap(sel, { timeout: 15000 }) : p.click(sel, { timeout: 15000 });
    await p.goto(base + '/?open=done');
    if (!opts.isMobile) {   // the phone keeps the tabs behind its menu button
      await press('#navlinks a[href="#game"]');
      R.tabOpensSection = await p.waitForFunction(() => { const r = document.getElementById('game').getBoundingClientRect(); return r.top < innerHeight / 2 && r.bottom > innerHeight / 2; }, null, { timeout: 8000 }).then(() => true, () => false);
    }
    for (const lang of ['en', 'ko']) {
      if (lang === 'ko') { await press('#langBtn'); await p.waitForFunction(() => document.documentElement.lang === 'ko', null, { timeout: 8000 }); }
      await p.evaluate(() => document.querySelector('#game .gm-prints').scrollIntoView({ block: 'center', behavior: 'instant' }));
      // shown = faded in, inside the screen, with its picture loaded
      const shown = sel => p.waitForFunction(sel => {
        const a = document.querySelector(sel); if (!a) return false;
        const r = a.getBoundingClientRect(), img = [...a.querySelectorAll('img')].find(i => i.getBoundingClientRect().width > 0);
        return a.checkVisibility({ visibilityProperty: true }) && +getComputedStyle(a).opacity > .95 && r.width > 100 && r.height > 100
          && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && !!img && img.complete && img.naturalWidth > 0;
      }, sel, { timeout: 10000 }).then(() => true, () => false);
      const L = R[lang] = { questShown: await shown('#game a.gm-go'), inkShown: await shown('#game a.gm-ink') };
      Object.assign(L, await p.evaluate(() => {
        const at = sel => document.querySelector(sel)?.getAttribute('href') ?? null;
        return { cards: document.querySelectorAll('#game a.gm-print').length, quest: at('#game a.gm-go'), ink: at('#game a.gm-ink'),
          tab: document.querySelector('#navlinks a[href="#game"]')?.textContent.trim() ?? null };
      }));
      await p.screenshot({ path: `${OUT}/${shot}-home-cards-${name}-${lang}.png` });
      // press the Ink Runner card: a new tab must open, the homepage must stay, and the game must really run
      const [tab] = await Promise.all([ctx.waitForEvent('page', { timeout: 15000 }).catch(() => null), press('#game a.gm-ink')]);
      if (tab) {
        hook(tab); await tab.waitForLoadState();
        L.opened = tab.url().replace(base, '');
        const ready = await tab.waitForFunction(() => window.__ink && window.__ink.G.state === 'menu', null, { timeout: 8000 }).then(() => true, () => false);
        if (ready) {
          await (opts.hasTouch ? tab.tap('#bStart') : tab.click('#bStart')); await tab.evaluate(PILOT);
          await tab.waitForFunction(() => window.__ink.G.dist > 300, null, { timeout: 15000 }).catch(() => {});
          L.game = await tab.evaluate(() => ({ lang: document.documentElement.lang, state: window.__ink.G.state, dist_m: Math.floor(window.__ink.G.dist / 100) }));
        }
        await tab.close();
      }
      L.homeStays = new RegExp('^/(\\?|#|$)').test(p.url().slice(base.length));
    }
    await ctx.close();
  };
  const homeBrowser = await launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });   // the page draws with WebGL2
  S.home = {};
  const PC = { viewport: { width: 1280, height: 800 } };
  await Promise.all([
    homeCards('pc', 12, PC),
    homeCards('pcReducedMotion', 13, { ...PC, reducedMotion: 'reduce' }),
    homeCards('phone', 14, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  ]);
  await homeBrowser.close(); server.close();

  await browser.close();
  console.log(JSON.stringify(S, null, 2));
  console.log('screenshots:', OUT);
  console.log('ERRORS:', errors.length ? errors : 'none');
  // Homepage: name every mismatch, so a wrong card says which screen and language it was.
  const homeBad = [];
  for (const [name, R] of Object.entries(S.home)) {
    const want = (what, got, exp) => { if (got !== exp) homeBad.push(`${name} ${what}: ${JSON.stringify(got)}, expected ${JSON.stringify(exp)}`); };
    if (name !== 'phone') want('Game tab opens the section', R.tabOpensSection, true);
    for (const [lang, label] of [['en', 'Game'], ['ko', '게임']]) {
      const L = R[lang];
      want(`${lang} tab label`, L.tab, label);
      want(`${lang} number of cards`, L.cards, 2);
      want(`${lang} Quest card shown`, L.questShown, true);
      want(`${lang} Ink Runner card shown`, L.inkShown, true);
      want(`${lang} Quest address`, L.quest, `quest/?lang=${lang}`);
      want(`${lang} Ink Runner address`, L.ink, `game.html?lang=${lang}`);
      want(`${lang} Ink Runner opens a new tab`, L.opened, `/game.html?lang=${lang}`);
      want(`${lang} homepage stays open`, L.homeStays, true);
      want(`${lang} game language`, L.game?.lang, lang);
      want(`${lang} game runs`, L.game?.state === 'playing' && L.game.dist_m > 0, true);
    }
  }
  console.log('HOMEPAGE:', homeBad.length ? homeBad : 'ok');
  const m = S.films.median, P = [S.phonePortrait, S.phoneLandscape];
  const ok = homeBad.length === 0 && S.defaultLang === 'en' && S.stateAfterStart === 'playing' && S.energyFills && S.skillSeen && S.paused === 'paused' && S.resumed === 'playing'
    && S.films.crashOnIdealLine === 0 && S.films.sameSeedSameFilm && S.films.skills >= 4 && m.top > m.mid * 1.4 && m.mid > m.low * 2 && m.low > m.none * 4
    && S.powerSeen && S.over && S.result.score > 0 && S.result.saved && S.result.shown && S.again.state === 'playing' && S.again.score < 100
    && S.reducedMotion.menuAnimates && S.reducedMotion.score > 0
    && S.keyboard.movedUp && S.keyboard.liftsOnSpace && S.mouse.printing && !S.mouse.printingWhileHeld && S.hudPause === 'paused'
    && S.dare.mode === 'dare' && S.dare.target === S.result.score
    && P.every(p => p.lang === 'ko' && p.menuFits && p.liftedBeforeTouch && p.hold.printing && p.moved.printing && p.moved.u > p.hold.u + 80 && p.lifted && p.mouseAfterTouchPrints)
    && S.traps.opensWithBrokenData && S.traps.rushFirst && S.traps.rushResets && S.traps.rushAgain && S.traps.notesInOneFrame <= 1 && S.traps.blurLetsGo
    && S.embed.lang === 'en' && S.embed.embedClass && S.embed.homeLinksHidden && S.embed.linksTop && S.embedPlay.state === 'playing' && S.embedPlay.dist_m > 0
    && S.langParam.noParamKoLocale === 'en' && S.langParam.ko === 'ko' && S.langParam.enEmbed === 'en/true'
    && errors.length === 0;
  console.log(ok ? 'SMOKE TEST PASSED' : 'SMOKE TEST FAILED');
  process.exit(ok ? 0 : 1);
}
run().catch(e => { console.error(e); process.exit(1); });
