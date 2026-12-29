// Headless smoke test for game.html (Ink Runner) and the two game cards on the homepage (#game).
// Usage:  node tests/game-smoke.mjs            (screenshots go to $OUT_DIR or the OS temp dir)
// Needs Playwright: a local `playwright` package, or the global install under /opt/node22.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, extname, join, sep } from 'node:path';
import { tmpdir } from 'node:os';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const URL = pathToFileURL(join(ROOT, 'game.html')).href;
const OUT = process.env.OUT_DIR || join(tmpdir(), 'ink-runner-shots');
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Autopilot that runs inside the page: steers to the nearest pad / crack gap, lifts over dust.
const PILOT = `
(() => {
  const K = window.__ink, G = K.G, IN = K.IN;
  if (window.__pilotTimer) clearInterval(window.__pilotTimer);
  window.__pilotTimer = setInterval(() => {
    if (G.state !== 'playing') return;
    const NX = K.NX;
    const ahead = G.objs.map(o => ({ o, sx: o.x - G.dist })).filter(a => a.sx > NX - 40 && a.sx < NX + 420).sort((a, b) => a.sx - b.sx);
    let ty = null;
    const crack = ahead.find(a => a.o.type === 'crack' && a.sx > NX - 20 && a.sx < NX + 260);
    if (crack) {
      const cr = ahead.filter(a => a.o.type === 'crack' && Math.abs(a.sx - crack.sx) < 5).map(a => a.o);
      const laneH = (K.PLAY_BOT - K.PLAY_TOP) / 6;
      let bestY = null, bestD = 1e9;
      for (let i = 0; i < 6; i++) {
        const y = K.PLAY_TOP + (i + .5) * laneH;
        const blocked = cr.some(c => y > c.y1 - 14 && y < c.y2 + 14);
        if (!blocked && Math.abs(y - G.ny) < bestD) { bestD = Math.abs(y - G.ny); bestY = y; }
      }
      if (bestY !== null) ty = bestY;
    }
    if (ty === null) {
      const pad = ahead.find(a => a.o.type === 'pad' && !a.o.done && a.sx > NX - 10);
      const ink = G.ink < 55 ? ahead.find(a => a.o.type === 'ink' && a.sx > NX - 10) : null;
      const flash = ahead.find(a => a.o.type === 'flash' && a.sx > NX - 10);
      const tgt = [pad, ink, flash].filter(Boolean).sort((a, b) => a.sx - b.sx)[0];
      if (tgt) ty = tgt.o.type === 'ink' ? tgt.o.yb : tgt.o.y;
    }
    if (ty !== null) G.ty = ty;
    const danger = ahead.some(a => a.o.type === 'dust' && a.sx > NX - 34 && a.sx < NX + 34 && Math.abs(a.o.y - G.ny) < 34);
    IN.key = !danger;
  }, 30);
})();
`;
const jump = px => `(() => { const G = window.__ink.G; G.dist += ${px}; G.spawnX += ${px}; for (const o of G.objs) o.x += ${px}; })()`;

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

  // ---------- desktop, Korean locale (default must still be English) ----------
  const A = await newCtx({ viewport: { width: 1280, height: 720 }, locale: 'ko-KR' });
  let page = await A.newPage(); hook(page);
  await page.goto(URL); await sleep(1000);
  S.defaultLang = await page.evaluate(() => document.documentElement.lang);
  await page.screenshot({ path: `${OUT}/01-menu-en.png` });
  await page.click('#pMenu .jLang'); await sleep(150);
  await page.screenshot({ path: `${OUT}/02-menu-ko.png` });

  await page.click('#bStart'); await sleep(300);
  S.stateAfterStart = await page.evaluate(() => window.__ink.G.state);
  await page.evaluate(() => { window.__frames = 0; const f = () => { window.__frames++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await page.evaluate(PILOT);
  await sleep(4000);
  await page.screenshot({ path: `${OUT}/03-play-early.png` });
  await sleep(8000);
  S.fps = Math.round(await page.evaluate(() => window.__frames) / 12);
  S.at12s = await page.evaluate(() => { const G = window.__ink.G; return { score: G.score, pads: G.pads, maxCombo: G.maxCombo, lives: G.lives, ink: Math.round(G.ink), dist_m: Math.floor(G.dist / 100) }; });

  // later stage: dust, cracks, and a forced sintering flash
  await page.evaluate(jump(14000));
  await page.evaluate(() => { const G = window.__ink.G; G.flashNext = 0; G.sinceFlash = 1e9; });
  let sinterSeen = false; const t1 = Date.now();
  while (Date.now() - t1 < 12000) { if (await page.evaluate(() => window.__ink.G.flash > 0)) { sinterSeen = true; break; } await sleep(100); }
  if (sinterSeen) await page.screenshot({ path: `${OUT}/04-sinter.png` });
  await sleep(3000);
  await page.screenshot({ path: `${OUT}/05-play-late.png` });
  S.late = await page.evaluate(() => { const G = window.__ink.G; return { score: G.score, pads: G.pads, maxCombo: G.maxCombo, lives: G.lives, ink: Math.round(G.ink), stage: G.stage, dist_m: Math.floor(G.dist / 100), speed: Math.round(G.speed), objs: G.objs.length, tracePts: G.traces.reduce((s, t) => s + t.length, 0) }; });
  S.sinterSeen = sinterSeen;

  // pause / resume
  await page.keyboard.press('KeyP'); await sleep(250);
  S.paused = await page.evaluate(() => window.__ink.G.state);
  await page.screenshot({ path: `${OUT}/06-paused.png` });
  await page.keyboard.press('KeyP'); await sleep(200);
  S.resumed = await page.evaluate(() => window.__ink.G.state);

  // real game-over path: one life left, print blindly into hazards at a high stage
  await page.evaluate(() => { clearInterval(window.__pilotTimer); const K = window.__ink; K.G.lives = 1; K.IN.key = true; K.G.ty = 300; });
  await page.evaluate(jump(12000));
  const t2 = Date.now();
  while (Date.now() - t2 < 25000) { if ((await page.evaluate(() => window.__ink.G.state)) === 'over') break; await sleep(200); }
  S.overState = await page.evaluate(() => window.__ink.G.state);
  await sleep(400);
  await page.screenshot({ path: `${OUT}/07-gameover.png` });
  S.bestStored = await page.evaluate(() => localStorage.getItem('ppel-ink-runner:best'));
  await page.click('#bCopy'); await sleep(200);
  S.copyLabel = await page.evaluate(() => document.getElementById('bCopy').textContent);

  // restart with R, keyboard + mouse control
  await page.keyboard.press('KeyR'); await sleep(300);
  S.afterR = await page.evaluate(() => { const G = window.__ink.G; return { state: G.state, score: G.score, lives: G.lives }; });
  const y0 = await page.evaluate(() => window.__ink.G.ny);
  await page.keyboard.down('ArrowUp'); await page.keyboard.down('Space'); await sleep(700);
  await page.keyboard.up('ArrowUp'); await page.keyboard.up('Space');
  S.keyboard = await page.evaluate(y0 => { const G = window.__ink.G; return { movedUp: G.ny < y0 - 100, tracePts: G.traces.reduce((s, t) => s + t.length, 0), inkUsed: G.ink < 100 }; }, y0);
  await page.mouse.move(900, 600); await sleep(400);
  const yMouse = await page.evaluate(() => Math.round(window.__ink.G.ny));
  await page.mouse.down(); await sleep(250);
  const printing = await page.evaluate(() => window.__ink.G.printing);
  await page.mouse.up(); await sleep(100);
  S.mouse = { yMouse, printingWhileHeld: printing, printingAfterRelease: await page.evaluate(() => window.__ink.G.printing) };
  await page.click('#bPause'); await sleep(150);
  S.hudPause = await page.evaluate(() => window.__ink.G.state);
  await A.close();

  // ---------- reduced motion (the owner's machine) ----------
  const B = await newCtx({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  page = await B.newPage(); hook(page);
  await page.goto(URL); await sleep(700);
  const snap = () => page.evaluate(() => document.getElementById('game').toDataURL().slice(-80));
  const s1 = await snap(); await sleep(400); const s2 = await snap();
  await page.click('#bStart'); await page.evaluate(PILOT); await sleep(3000);
  S.reducedMotion = { menuAnimates: s1 !== s2, ...(await page.evaluate(() => ({ state: window.__ink.G.state, dist_m: Math.floor(window.__ink.G.dist / 100), score: window.__ink.G.score }))) };
  await B.close();

  // ---------- phone, landscape (touch) ----------
  const Cx = await newCtx({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR' });
  page = await Cx.newPage(); hook(page);
  await page.goto(URL + '?lang=ko'); await sleep(700);
  S.phoneMenu = await page.evaluate(() => { const r = document.getElementById('pMenu').getBoundingClientRect(); const o = document.getElementById('overlay'); return { lang: document.documentElement.lang, panelTop: Math.round(r.top), scrollable: o.scrollHeight > o.clientHeight }; });
  await page.screenshot({ path: `${OUT}/08-phone-landscape-menu.png` });
  await page.tap('#bStart'); await sleep(300);
  const cdp = await Cx.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 600, y: 120 }] }); await sleep(500);
  const hold = await page.evaluate(() => ({ printing: window.__ink.G.printing, ny: Math.round(window.__ink.G.ny) }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 600, y: 300 }] }); await sleep(500);
  const moved = await page.evaluate(() => ({ printing: window.__ink.G.printing, ny: Math.round(window.__ink.G.ny) }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(150);
  const released = await page.evaluate(() => ({ printing: window.__ink.G.printing }));
  S.touch = { hold, moved, released };
  await page.screenshot({ path: `${OUT}/09-phone-landscape-play.png` });
  await Cx.close();

  // ---------- phone, portrait ----------
  const D = await newCtx({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page = await D.newPage(); hook(page);
  await page.goto(URL); await sleep(700);
  S.portrait = await page.evaluate(() => ({ hint: getComputedStyle(document.getElementById('rot')).display, panelTop: Math.round(document.getElementById('pMenu').getBoundingClientRect().top) }));
  await page.screenshot({ path: `${OUT}/10-phone-portrait-menu.png` });
  await D.close();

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
  const ok = homeBad.length === 0 && S.defaultLang === 'en' && S.stateAfterStart === 'playing' && S.late.score > 0 && S.overState === 'over'
    && S.reducedMotion.menuAnimates && S.reducedMotion.dist_m > 0
    && S.keyboard.movedUp && S.mouse.printingWhileHeld && !S.mouse.printingAfterRelease && S.touch.hold.printing && !S.touch.released.printing
    && S.embed.lang === 'en' && S.embed.embedClass && S.embed.homeLinksHidden && S.embed.linksTop && S.embedPlay.state === 'playing' && S.embedPlay.dist_m > 0
    && S.langParam.noParamKoLocale === 'en' && S.langParam.ko === 'ko' && S.langParam.enEmbed === 'en/true'
    && errors.length === 0;
  console.log(ok ? 'SMOKE TEST PASSED' : 'SMOKE TEST FAILED');
  process.exit(ok ? 0 : 1);
}
run().catch(e => { console.error(e); process.exit(1); });
