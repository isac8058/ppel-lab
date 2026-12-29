// Quick acceptance check for the homepage (index.html) and the quest game (quest/index.html).
// Usage: node .claude/skills/verify/site-check.mjs [--out <folder for screenshots>] [--skip-video]
// Needs Playwright: a local or NODE_PATH `playwright`, or the global install of a cloud session.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
for (const name of ['playwright', '/opt/node22/lib/node_modules/playwright', 'playwright-core']) {
  try { ({ chromium } = require(name)); break; } catch { /* try the next one */ }
}
if (!chromium) { console.error('Playwright not found'); process.exit(2); }

const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const OUT = path.resolve(opt('--out') || path.join(tmpdir(), 'ppel-site-check'));
const SKIP_VIDEO = argv.includes('--skip-video');
mkdirSync(OUT, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.avif': 'image/avif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.vtt': 'text/vtt',
  '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const server = createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.resolve(ROOT, '.' + (p.endsWith('/') ? p + 'index.html' : p));
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
  let st; try { st = statSync(file); if (!st.isFile()) throw 0; } catch { res.writeHead(404).end(); return; }
  const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  // bytes=a-b, bytes=a- and bytes=-n (the last n bytes)
  const tail = m && !m[1] && m[2], last = st.size - 1;
  const start = tail ? Math.max(0, st.size - +m[2]) : m && m[1] ? +m[1] : 0, end = !tail && m && m[2] ? Math.min(+m[2], last) : last;
  if (!st.size && !m) { res.writeHead(200, { 'content-type': type, 'content-length': 0 }).end(); return; }
  if (start > end) { res.writeHead(416, { 'content-range': `bytes */${st.size}` }).end(); return; }
  res.writeHead(m ? 206 : 200, { 'content-type': type, 'content-length': end - start + 1, 'accept-ranges': 'bytes',
    ...(m ? { 'content-range': `bytes ${start}-${end}/${st.size}` } : {}) });
  createReadStream(file, { start, end }).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;

let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok || !detail ? '' : ` | ${detail}`}`); };
const isVideo = (u) => /\/Video\//.test(u);
const SECTIONS = ['home', 'research', 'welcome', 'professor', 'members', 'stats', 'publications', 'simulation', 'patents',
  'collaborations', 'equipment', 'game'];

const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], CLOUD_CHROMIUM = '/opt/pw-browsers/chromium';
const browser = await chromium.launch({ args }).catch((e) => {
  if (!existsSync(CLOUD_CHROMIUM)) throw e;
  return chromium.launch({ args, executablePath: CLOUD_CHROMIUM });
});
async function open(name, url, ctxOpts, settle, body) {
  const ctx = await browser.newContext(ctxOpts);
  // Never let a headless page grab the real mouse of the PC that runs the check.
  await ctx.addInitScript(() => { Element.prototype.requestPointerLock = () => Promise.resolve(); });
  const page = await ctx.newPage();
  const errors = [], missing = [];
  page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 160)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 160)); });
  page.on('response', (r) => { if (r.url().startsWith(base) && r.status() >= 400 && !(SKIP_VIDEO && isVideo(r.url()))) missing.push(`${r.status()} ${r.url().slice(base.length)}`); });
  // A cancelled video range is normal (ERR_ABORTED); any other broken transfer is not.
  page.on('requestfailed', (r) => { const why = r.failure()?.errorText || ''; if (r.url().startsWith(base) && why !== 'net::ERR_ABORTED') missing.push(`${why} ${r.url().slice(base.length)}`); });
  try {
    await page.goto(base + url, { waitUntil: 'load', timeout: 45000 });
    await page.waitForTimeout(settle);
    await body(page);
    await page.screenshot({ path: path.join(OUT, `${name}.png`), timeout: 120000 }); // software rendering of the game can take over 30 s
  } catch (e) { check(`${name}: opens`, false, String(e.message).split('\n')[0]); }
  check(`${name}: no script error`, errors.length === 0, [...new Set(errors)].slice(0, 3).join(' || '));
  check(`${name}: no missing file on this site`, missing.length === 0, [...new Set(missing)].slice(0, 5).join(', '));
  await ctx.close();
}

const home = (name) => async (page) => {
  const r = await page.evaluate((ids) => {
    const de = document.documentElement;
    const dead = [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href').slice(1))
      .filter((id) => id && !document.getElementById(id));
    return { noSection: ids.filter((id) => !document.getElementById(id)), dead: [...new Set(dead)], over: de.scrollWidth - de.clientWidth,
      height: de.scrollHeight, styled: [...document.styleSheets].length, stamp: (document.body.textContent.match(/v20\d\d\.\d\d\.\d\d-\d+/) || [''])[0] };
  }, SECTIONS);
  check(`${name}: all ${SECTIONS.length} sections present`, r.noSection.length === 0, r.noSection.join(', '));
  check(`${name}: every #link has a target`, r.dead.length === 0, r.dead.join(', '));
  check(`${name}: no sideways scroll`, r.over <= 1, `${r.over}px too wide`);
  check(`${name}: page is laid out`, r.styled > 0 && r.height > 3000, `styles ${r.styled}, height ${r.height}`);
  check(`${name}: build stamp`, !!r.stamp, 'no vYYYY.MM.DD-N text');
  if (r.stamp) console.log(`INFO ${name}: stamp ${r.stamp}, height ${r.height}`);
};
// Share of the pixels that changed between two pictures of the same size, in percent.
const changed = (page, a, b) => page.evaluate(async (shots) => {
  const [p, q] = await Promise.all(shots.map(async (d) => {
    const i = new Image(); i.src = `data:image/png;base64,${d}`; await i.decode();
    const g = new OffscreenCanvas(i.width, i.height).getContext('2d'); g.drawImage(i, 0, 0);
    return g.getImageData(0, 0, i.width, i.height).data;
  }));
  let n = 0;
  for (let k = 0; k < p.length; k += 4) if (Math.abs(p[k] - q[k]) + Math.abs(p[k + 1] - q[k + 1]) + Math.abs(p[k + 2] - q[k + 2]) > 24) n++;
  return 400 * n / p.length;
}, [a.toString('base64'), b.toString('base64')]);
// The owner's PC reports reduced motion and the page must keep moving there. On 2026-12-29 the moving first screen
// changed 15 to 57 % of its pixels in 1.5 s and the paused one 0 to 0.7 %, so the line is drawn at 3 %.
const moving = async (page) => {
  await home('home-reduced-motion')(page);
  const a = await page.screenshot(); await page.waitForTimeout(1500); const b = await page.screenshot();
  const pct = await changed(page, a, b);
  check('home-reduced-motion: first screen keeps moving', pct > 3, `only ${pct.toFixed(2)} % of the pixels changed in 1.5 s`);
};
const quest = async (page) => {
  // Opened with the light picture (?q=low): without a GPU the rich one is timed, found too slow, and the page opens a second time.
  // A new visitor sees the short story first, then the page goes straight into the first land, without a title and without a press.
  const t0 = Date.now();
  check('quest: the opening story is there', await page.evaluate(() => !!document.querySelector('#tale p')), 'no #tale on the page');
  const ready = await page.waitForFunction(() => document.body.classList.contains('road') && !document.body.classList.contains('boot') && document.querySelector('#hud')?.offsetWidth > 0,
    null, { timeout: 170000, polling: 500 }).then(() => true, () => false);
  check('quest: the first land is played at once', ready, 'the first land is not there after 170 s');
  console.log(`INFO quest: in the first land after ${Math.round((Date.now() - t0) / 1000)} s`);
};
const PC = { viewport: { width: 1280, height: 800 } };
await Promise.all([
  open('home-desktop', '/', PC, 2500, home('home-desktop')),
  open('home-reduced-motion', '/?open=done', { ...PC, reducedMotion: 'reduce' }, 2500, moving),
  open('home-phone', '/', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, 2500, home('home-phone')),
  open('quest', '/quest/?q=low', { viewport: { width: 1280, height: 720 } }, 1500, quest),
]);
await browser.close(); server.close();
console.log(`INFO screenshots: ${OUT}`);
console.log(failed ? `RESULT FAIL (${failed})` : 'RESULT PASS');
process.exit(failed ? 1 : 0);
