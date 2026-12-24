// Comp Kit offline + smoke test (Playwright, Chromium). Copy into every app; add app checks at the marked spot.
// Run: npm i -D playwright && npx playwright install chromium && node tests/offline.js
// Env: CHROME=/path/to/chrome (use an existing browser), BASE=/<repo>/ (default: /<package name>/), SHOTS=dir (screenshots).
// Serves the repo under BASE like GitHub Pages does.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const BASE = process.env.BASE || '/' + PKG.name + '/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };

function serve() {
  const srv = http.createServer(function (req, res) {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (!p.startsWith(BASE)) { res.writeHead(404); return res.end(); }
    p = path.join(ROOT, p.slice(BASE.length));
    if (!p.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!fs.existsSync(p)) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(p).pipe(res);
  });
  return new Promise(function (r) { srv.listen(0, '127.0.0.1', function () { r(srv); }); });
}

let failures = 0;
function check(name, ok, detail) {
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' (' + detail + ')' : ''));
  if (!ok) failures++;
}

(async function () {
  const srv = await serve();
  const url = 'http://127.0.0.1:' + srv.address().port + BASE;
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const errors = [];
  ctx.on('page', function (p) {
    p.on('console', function (m) { if (m.type() === 'error') errors.push(m.text() + (process.env.DEBUG ? ' @' + JSON.stringify(m.location()) : '')); });
    p.on('pageerror', function (e) { errors.push(String(e)); });
    p.on('requestfailed', function (r) { if (process.env.DEBUG) console.log('requestfailed', r.url()); });
  });
  const page = await ctx.newPage();

  // 1. Install + precache.
  await page.goto(url);
  await page.waitForFunction(function () { return navigator.serviceWorker && navigator.serviceWorker.controller; }, null, { timeout: 15000 }).catch(function () {});
  await page.reload();
  await page.waitForFunction(function () { return !!navigator.serviceWorker.controller; }, null, { timeout: 15000 });
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const version = /VERSION = '([^']+)'/.exec(sw)[1];
  const assets = eval(/const ASSETS = (\[[\s\S]*?\]);/.exec(sw)[1]);
  const missing = assets.filter(function (a) { const f = a === './' ? 'index.html' : a.endsWith('/') ? a + 'index.html' : a; return !fs.existsSync(path.join(ROOT, f)); });
  check('every ASSETS entry exists on disk', missing.length === 0, missing.join(', '));
  const cached = await page.evaluate(async function (v) { const c = await caches.open(v); return (await c.keys()).length; }, version);
  check('SW precache count matches ASSETS', cached === assets.length, 'cache ' + cached + ' / assets ' + assets.length);
  const themed = await page.evaluate(function () { return [].some.call(document.styleSheets, function (s) { return /theme\.css$/.test(s.href || ''); }); });
  check('theme.css is linked', themed);

  // 2. Offline reload of / and /echo/.
  await ctx.setOffline(true);
  await page.reload(); await page.waitForLoadState('load');
  check('offline reload: / renders', (await page.evaluate(function () { return document.body.innerText.trim().length; })) > 0);
  const echo = await ctx.newPage();
  await echo.setViewportSize({ width: 1280, height: 800 });
  await echo.goto(url + 'echo/'); await echo.waitForLoadState('load'); await echo.waitForTimeout(400);
  check('offline /echo/ renders', (await echo.evaluate(function () { return document.body.innerText.trim().length; })) > 0);
  const fits = await echo.evaluate(function () { return document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1; });
  check('/echo/ fits 1280x800 without scrolling', fits);
  await ctx.setOffline(false);

  // 3. Demo mode shows the banner and never touches real data.
  const before = await page.evaluate(function () { return JSON.stringify(Object.assign({}, localStorage)); });
  await page.goto(url + '?demo=1'); await page.waitForSelector('.demo-banner');
  const after = await page.evaluate(function () { return JSON.stringify(Object.assign({}, localStorage)); });
  check('demo mode never touches localStorage', before === after);

  // 4. Guess the Comp.
  await echo.close(); await page.bringToFront();
  const ship = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/comps.json'), 'utf8')).comps;
  check('shipped cards all have a median, count, date and source', ship.length >= 20 && ship.every(function (c) { return c.median > 0 && c.n >= 3 && /^\d{4}-\d\d-\d\d$/.test(c.asof) && c.source; }), ship.length + ' cards');
  check('demo shows made-up cards only', await page.evaluate(function (l) { const t = document.body.innerText; return !l.some(function (n) { return t.indexOf(n) >= 0; }); }, ship.map(function (c) { return c.card; })));
  const answers = {}; ship.forEach(function (c) { answers[c.card] = c.median; });
  await page.goto(url + '#play'); await page.reload(); await page.waitForSelector('#lock');
  const shot = await page.waitForSelector('img.shot'); check('the card on screen is a real picture and it loads', await shot.evaluate(function (i) { return i.decode().then(function () { return i.naturalWidth >= 600; }); }));
  check('all five of the day have a picture', await page.evaluate(async function () { const P = (await (await fetch('data/pics.json')).json()).pics, r = JSON.parse(localStorage.getItem('guess-the-comp:data')).data.rounds[0]; return r.cards.length === 5 && r.cards.every(function (c) { return P[c.id]; }); }));
  const first = await page.textContent('.what b');
  for (let i = 0; i < 5; i++) {
    const before = await page.evaluate(function () { return document.getElementById('view').innerText; }), nm = await page.textContent('.what b');
    if (i === 0) check('the price is not on screen before you lock in', before.indexOf('sold') < 0 && !!answers[nm]);
    if (i === 0) { await page.click('[data-by="1"]'); check('step buttons move the guess', (await page.textContent('#g')) === '$10.50'); }
    await page.fill('#s', String(200 + i * 100)); await page.click('#lock');
    const after = await page.innerText('#view'); if (i === 0) { check('reveal shows median, date, count and source', after.indexOf('$' + answers[nm].toFixed(2)) >= 0 && /sold · eBay sold/.test(after)); if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/gc-reveal.png' }); }
    await page.click('#next');
  }
  check('finished round shows a score out of 500', /out of 500/.test(await page.innerText('#view')));
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/gc-end.png' });
  await page.reload(); await page.waitForSelector('#again'); check("today's five stays finished after a reload", true);
  await page.click('#again'); await page.waitForSelector('#lock'); check('another five deals a different round', (await page.evaluate(function () { return JSON.parse(localStorage.getItem('guess-the-comp:data')).data.rounds.length; })) === 2);
  const c2 = await browser.newContext(), p2 = await c2.newPage(); await p2.goto(url); await p2.waitForSelector('.what b'); check('a second device gets the same first card today', (await p2.textContent('.what b')) === first, first); await c2.close();
  await page.goto(url + '#shorts'); await page.waitForSelector('[data-new]'); await page.click('[data-new="3"]'); await page.waitForSelector('[data-film]');
  const nm3 = await page.$$eval('[data-r] .r span', function (l) { return l.map(function (x) { return x.firstChild.textContent; }).filter(function (t) { return !/^Over 30 days old/.test(t); }); });
  await page.click('[data-swap="0"]'); await page.waitForSelector('[data-c]'); await page.click('[data-c]'); const nm4 = await page.$$eval('[data-r] .r span', function (l) { return l.map(function (x) { return x.firstChild.textContent; }).filter(function (t) { return !/^Over 30 days old/.test(t); }); });
  check('Short: three cards, swap changes one', nm3.length === 3 && nm4[0] !== nm3[0] && nm4[1] === nm3[1]);
  const dl = page.waitForEvent('download'); await page.click('[data-json]'); const ex = JSON.parse(fs.readFileSync(await (await dl).path(), 'utf8'));
  check('Short: script data has price, date, count, source', ex.v === 1 && ex.rounds[0].on_screen_ok && ex.rounds[0].cards.every(function (c) { return /^\$\d/.test(c.price) && c.comp.asof && c.comp.n && c.comp.source; }));
  await page.setViewportSize({ width: 540, height: 960 }); await page.click('[data-film]'); await page.waitForSelector('.film');
  const f1 = await page.innerText('.film'); await page.click('.film'); const f2 = await page.innerText('.film'); if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/gc-film.png' });
  check('film view: name first, price on tap, covers everything', /\$ \?/.test(f1) && !/sold/.test(f1) && /\$\d/.test(f2) && await page.evaluate(function () { const r = document.querySelector('.film').getBoundingClientRect(); return r.width === innerWidth && r.height === innerHeight && document.querySelector('.film').scrollHeight <= innerHeight; }));
  for (let i = 0; i < 5; i++) await page.click('.film'); check('film view closes after the last card', !(await page.$('.film')));
  await page.goto(url + '?demo=1#shorts'); await page.reload(); await page.waitForSelector('[data-new]'); await page.click('[data-new="3"]'); await page.waitForSelector('[data-json]'); check('demo: script data cannot be downloaded', await page.evaluate(function () { return document.querySelector('[data-json]').disabled; }));
  for (const w of [[390, 844], [375, 667]]) { await page.setViewportSize({ width: w[0], height: w[1] });
    for (const t of ['play', 'scores', 'shorts', 'data']) { await page.goto(url + '?demo=1#' + t); await page.reload(); await page.waitForSelector('#view .card'); const o = await page.evaluate(function () { return [document.documentElement.scrollWidth - innerWidth, [].filter.call(document.querySelectorAll('button, .btn, .tabs a'), function (b) { const r = b.getBoundingClientRect(); return r.width && r.height < 40; }).length]; }); check(t + ' fits ' + w.join('x'), o[0] <= 0 && !o[1], o.join()); if (process.env.SHOTS && w[0] === 390) await page.screenshot({ path: process.env.SHOTS + '/gc-' + t + '.png' }); } }
  const de = await ctx.newPage(); await de.setViewportSize({ width: 1280, height: 800 }); await de.goto(url + 'echo/?demo=1'); await de.waitForSelector('#lock');
  const fit = function () { return de.evaluate(function () { const b = document.querySelector('.foot .btn').getBoundingClientRect(); return document.documentElement.scrollHeight <= 801 && b.bottom <= 800 && b.height >= 88 && document.querySelector('.play').scrollHeight <= document.querySelector('.play').clientHeight + 1; }); };
  const clash = function (pg) { return pg.evaluate(function () { const t = document.querySelector('.block .tag'), g = document.createRange(); g.selectNodeContents(t); const a = g.getBoundingClientRect(), b = t.parentElement.querySelector('.pinch').getBoundingClientRect(), n = document.querySelector('.foot').getBoundingClientRect(); return (a.right > b.left && a.left < b.right && a.bottom > b.top + 4 && a.top + 14 < b.bottom) || [].some.call(document.querySelectorAll('.block, .card'), function (x) { return x.getBoundingClientRect().bottom > n.top + 1; }); }); };
  const cl = []; for (const w of [[de, 'echo/'], [page, '']]) { await w[0].bringToFront(); await w[0].emulateMedia({ reducedMotion: 'reduce' }); await w[0].goto(url + w[1] + '?demo=1'); await w[0].waitForSelector('#s'); if (!w[1]) await w[0].setViewportSize({ width: 360, height: 740 });
    for (const v of ['100', '560', '1000']) { await w[0].fill('#s', v); if (await clash(w[0])) cl.push(w[1] + 'guess ' + v); }
    for (let i = 0; i < 5; i++) { await w[0].click('#lock'); if (await clash(w[0])) cl.push(w[1] + 'reveal ' + (await w[0].textContent('.block.pink .tag'))); await w[0].click('#next'); } }
  check('Pinch never covers a price, nothing sits under the button', !cl.length, cl.join()); await de.bringToFront(); await de.evaluate(function () { sessionStorage.clear(); }); await de.goto(url + 'echo/?demo=1'); await de.waitForSelector('#lock');
  const e1 = await fit(); await de.click('#lock'); const e2 = await fit(); if (process.env.SHOTS) await de.screenshot({ path: process.env.SHOTS + '/gc-echo.png' }); await de.click('#next'); for (let i = 0; i < 4; i++) { await de.click('#lock'); await de.click('#next'); } const e3 = await fit();
  check('Echo: guess, reveal and score all fit with the banner', e1 && e2 && e3, [e1, e2, e3].join()); await de.close();

  check('no console errors', errors.length === 0, errors.join(' | '));
  await browser.close(); srv.close();
  console.log(failures ? failures + ' check(s) failed' : 'all checks passed');
  process.exit(failures ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
