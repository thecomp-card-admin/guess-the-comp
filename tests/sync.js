// Guess the Comp sync, end to end against the local Supabase stand-in (real Postgres running supabase/slate.sql).
// Run: CHROME=/usr/bin/google-chrome node tests/sync.js
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const S = require('./supa-standin.js');
const ROOT = path.resolve(__dirname, '..'), BASE = '/guess-the-comp/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png' };
let failures = 0;
function check(n, ok, d) { console.log((ok ? 'PASS ' : 'FAIL ') + n + (d ? ' (' + d + ')' : '')); if (!ok) failures++; }
function serve(cfg) {
  const srv = http.createServer(function (req, res) {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (!p.startsWith(BASE)) { res.writeHead(404); return res.end(); }
    if (p === BASE + 'config.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(cfg); }
    p = path.join(ROOT, p.slice(BASE.length)); if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!fs.existsSync(p)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); fs.createReadStream(p).pipe(res);
  });
  return new Promise(function (r) { srv.listen(0, '127.0.0.1', function () { r(srv); }); });
}
const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
async function until(fn, ms, what) { const end = Date.now() + ms; while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch (e) {} await sleep(150); } throw new Error('timeout: ' + what); }
(async function () {
  const sb = await S.start(); await sb.addUser('vp@example.com');
  const srv = await serve("export const SUPABASE = { url: '" + sb.url + "', key: '" + sb.key + "' };");
  const url = 'http://127.0.0.1:' + srv.address().port + BASE;
  const br = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const errs = [];
  async function dev(w, h) { const c = await br.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); p.on('pageerror', function (e) { errs.push(String(e)); }); p.on('dialog', function (d) { d.accept(); }); return p; }
  async function code(p, root) { await p.waitForSelector(root + ' [data-k=email]'); await p.fill(root + ' [data-k=email]', 'vp@example.com'); await p.click(root + ' form button[type=submit]'); await p.waitForSelector(root + ' [data-k=code]'); await p.fill(root + ' [data-k=code]', sb.code('vp@example.com')); await p.click(root + ' form[data-f=code] button[type=submit]'); await p.waitForSelector(root + ' [data-a=out]'); }

  const play = async function (p, n) { for (let i = 0; i < n; i++) { await p.waitForSelector('#lock'); await p.click('#lock'); await p.waitForSelector('#next'); await p.click('#next'); } };
  const ph = await dev(390, 844); await ph.goto(url + '?demo=1'); await ph.waitForSelector('#lock'); await ph.click('#lock'); check('demo makes no server calls', sb.log.length === 0);
  await ph.goto(url + '#data'); await code(ph, '#account'); await ph.goto(url + '#play'); await play(ph, 5); await ph.waitForSelector('#again'); const sc = await ph.textContent('.tag');
  await until(async function () { const r = await sb.rows("where app='guess-the-comp' and store='round'"); return r.length === 1 && r[0].data.cards.every(function (c) { return c.score != null; }); }, 8000, 'round up');
  // The Echo opens the same day's five BEFORE signing in, answers one card, then signs in: the finished round must survive.
  const ec = await dev(1280, 800); await ec.goto(url + 'echo/'); await play(ec, 1); await ec.goto(url + '#data'); await code(ec, '#account'); await sleep(2500); await ec.goto(url + 'echo/'); await ec.waitForSelector('#again');
  check("phone's finished round wins over a half-played one on the Echo", (await ec.textContent('.tag')) === sc, sc);
  const row = (await sb.rows("where app='guess-the-comp' and store='round'"))[0]; check('account still holds the finished round', row.data.cards.every(function (c) { return c.score != null; }));
  await ec.click('#again'); await play(ec, 5); await ec.waitForSelector('#again'); await sleep(1800); await ph.evaluate(function () { window.dispatchEvent(new Event('online')); }); await sleep(1800); await ph.goto(url + '#scores'); await ph.reload(); await ph.waitForSelector('.nums');
  check('a round played on the Echo counts on the phone', /2\s*Rounds/.test(await ph.innerText('.nums')));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await br.close(); srv.close(); if (sb.stop) await sb.stop();
  console.log(failures ? failures + ' failed' : 'all sync checks passed'); process.exit(failures ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
