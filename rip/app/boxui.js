// Rip a box: the page. Odds in box.js, drawings in boxart.js, 3D in stage.js.
import * as X from './box.js';
import { backArt, baseArt, cardArt, edge, kindName, packArt, paint, snap, svgBox, svgCard, svgField, svgPack, svgPouch, tint } from './boxart.js';
import { make } from './stage.js';
import { dots, esc, money, share, toast, tv } from './parts.js';
import { fmt } from '../kit/fmt.js';
const day = function (d) { return fmt.date(d + 'T12:00'); }, one = function (o) { return '1 in ' + X.whole(o); };
const FOOT = function (B) { return '<footer class="foot">Simulated packs, simulated people and play money. Nothing to buy, nothing to win. Odds: Topps\u2019 own sheet, dated ' + day(B.odds.d) + '. Card prices are dated eBay sold prices, not a value guide. Not affiliated with eBay, Topps, the NBA or any league.</footer>'; };
let P = null, stage, art = {}, tried = false;
// How often that is in boxes: "about 4 a box", "about 1 box in 25".
export function often(o, packs) { const v = packs / o; if (v >= 1.5) return 'about ' + Math.round(v) + ' a box'; if (v >= .75) return 'about 1 a box'; return o / packs < 1.75 ? 'about 2 boxes in 3' : 'about 1 box in ' + X.whole(o / packs); }
function rare(r) { return X.isHit(r) || r.o >= 100; }
function load(then) {   // the 3D parts, once. No 3D, or an error: the flat drawings stay
  if (tried) { if (stage) then(); return; } tried = true; try { stage = make(); } catch (e) { stage = null; } if (!stage) return;
  Promise.all([paint(packArt(), 3), paint(backArt(), 3)]).then(function (c) { stage.ready(c[0], c[1]); art.on = true; then(); }).catch(function () { stage = null; });
}
// One card as the 3D page wants it. Kept while its neighbours are on screen, so the next card is ready before you slide this one off.
const faces = {};
function face(k, r, i) { if (!faces[k]) { const ks = Object.keys(faces); if (ks.length > 9) delete faces[ks[0]]; faces[k] = (k === 'back' ? paint(backArt(), 4) : !r ? paint(baseArt(i), 4) : r.our ? snap(r.our) : paint(cardArt(r), 4)).then(function (cv) { return { key: k, cv: cv, foil: k === 'back' ? .5 : !r ? .12 : r.our ? .3 : r.k === 'foil' || r.v ? 1 : .6, wide: !!(r && r.our && r.our.w > r.our.h) }; }).catch(function (e) { delete faces[k]; throw e; }); } return faces[k]; }
function calm() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }
function live() { return stage && art.on && stage.ok(); }

export function vBox(o) {
  const B = o.B, view = o.view, store = o.store, rnd = Math.random; P = P || X.prep(B); let gone = false, busy = false, tick = 0;
  const get = function () { return store.get().box || {}; }, save = function (f) { store.update(function (d) { d.box = d.box || {}; f(d.box); }); };
  const cur = function () { const c = get().cur; return c && c.id === B.id ? c : null; };
  function show(h, f, play) { view.className = 'boxing'; view.innerHTML = '<div class="day' + (play ? ' play' : '') + '">' + h + '</div>' + FOOT(B); o.face(f || 'wait'); o.top('Fake packs, real odds'); window.scrollTo(0, 0); }
  function on(id, f) { const e = document.getElementById(id); if (e) e.addEventListener('click', f); }
  function fresh() { save(function (b) { b.cur = { id: B.id, packs: X.openBox(P, rnd), n: 0, c: 0, up: false }; }); vPack(); }
  function head(c, now, strip) { return '<div class="spend"><div><span>Spent so far</span><b aria-live="polite">' + money(X.spent(B, c.n)) + '</b></div><span>Pack ' + now + ' of ' + B.packs + '</span></div>' + (strip || dots(c.packs.map(function (p, i) { return i < c.n; }), now - 1, c.n + ' of ' + B.packs + ' packs opened')); }
  function ours(r, t) { const u = r.our; return '<div class="ours"><img src="' + esc(u.pic) + '" width="' + u.w + '" height="' + u.h + '" data-zoom class="' + (u.w > u.h ? 'wide' : '') + '" alt="Our own ' + esc(u.who + ', ' + r.n) + '"><div><b>' + (t || 'We pulled ' + esc(u.who) + ': ' + money(u.p) + '.') + '</b><small>' + (t ? esc(u.who) + '. ' : '') + (u.n === 2 ? 'Middle of 2' : 'Middle price of ' + u.n) + ' eBay sales, 30 days to ' + day(u.d) + '</small></div></div>'; }

  function vStart() {
    show('<section class="hero sealed"><span class="lead">' + esc(B.product) + '</span><h1>' + money(B.paid) + ' a box. How lucky are you?</h1><div class="art">' + svgBox() + '</div><button type="button" class="btn dark" id="open">Open the box</button></section>' +
      '<div class="tiles"><div><span>Cards a pack</span><b>' + B.cards + '</b></div><div><span>Cost a pack</span><b>' + money(X.spent(B, 1)) + '</b></div><div class="pts"><span>Auto or relic</span><b>1 a box</b></div></div>' +
      '<h2>How the odds work</h2><p class="fine">Every card type in Topps\u2019 <a href="' + B.odds.page + '" rel="noopener" target="_blank">odds sheet</a> is in here, ' + (B.odds.rows - 1) + ' of them plus base cards, at the odds for a hobby box. Topps says there is <a href="' + B.pack.page + '" rel="noopener" target="_blank">one auto or relic in every box</a>. The sheet adds up to a little more than that, so about 1 box in ' + Math.round(1 / P.extra) + ' here has a second one. The sheet gives no odds for one player, so most cards here have no player on them. Where we pulled one ourselves, you see our own photo of it.</p><p class="fine">' + money(B.paid) + ' is what we paid for ours, tax and shipping included. Shop prices move. The extra Silver pack some boxes come with is not in here.</p>');
    on('open', fresh);
  }

  function vPack() {
    const c = cur(), now = c.n + 1, left = B.packs - now; busy = false;
    show(head(c, now) + '<section class="mat pack tearing"><div class="hold" id="hold" data-noswipe></div><div><h1>Pull the strip across</h1><span>or use the button. ' + (left ? left + (left === 1 ? ' pack' : ' packs') + ' left after this one.' : 'This is the last pack.') + '</span></div></section><div class="two"><button type="button" class="btn lime" id="tear">Tear it</button><button type="button" class="btn soft" id="rest">Rip the rest</button></div>', 'wait', 1);
    const hold = document.getElementById('hold'); let t = 0, from = null;
    const flat = function () { hold.innerHTML = svgPack(Math.round(t * 100)); }; if (live()) stage.pack(hold); else { flat(); load(function () { if (!gone && !busy && !t && from === null && hold.isConnected) { hold.innerHTML = ''; stage.pack(hold); } }); }
    if (stage) stage.onlost = function () { if (hold.isConnected) { if (busy) opened(); else flat(); } };
    const put = function () { if (live() && hold.contains(stage.el)) stage.tear(t); else flat(); };
    const done = function () { if (busy) return; busy = true; if (live() && hold.contains(stage.el)) { stage.finish(opened); clearTimeout(tick); tick = setTimeout(opened, 2500); } else opened(); };   // the timer: never stuck if the phone pauses drawing
    hold.addEventListener('pointerdown', function (e) { if (busy) return; from = { x: e.clientX, t: t }; try { hold.setPointerCapture(e.pointerId); } catch (x) {} });
    hold.addEventListener('pointermove', function (e) { if (!from || busy) return; const w = Math.min(hold.clientWidth, 260); t = Math.max(from.t, Math.min(1, from.t + (e.clientX - from.x) / (w * .8))); put(); if (t > .8) { from = null; done(); } });
    ['pointerup', 'pointercancel'].forEach(function (n) { hold.addEventListener(n, function () { from = null; }); });
    on('tear', done); on('rest', rest);
    function opened() { if (gone || !hold.isConnected) return; clearTimeout(tick); save(function (b) { b.cur.n++; b.cur.c = 0; b.cur.up = false; b.cur.fan = 1; }); vFan(); }
  }

  // The 12 cards of the pack you are on: base cards first, the rarest last.
  function pile(c) { const p = c.packs[c.n - 1], base = B.cards - p.length; return { base: base, any: p.length, last: p.length ? P.by[p[p.length - 1]] : null, at: function (i) { return i < base ? null : P.by[p[i - base]]; } }; }
  function edges(c, d, to) { return '<div class="edges" role="img" aria-label="Card ' + (to + 1) + ' of ' + B.cards + '">' + Array.from({ length: B.cards }, function (x, i) { const e = edge(d.at(i)); return '<i class="' + (i === to ? 'now' : i < to ? 'done' : '') + '" style="background:' + e.c + '"></i>'; }).join('') + '</div>'; }
  function tease(d) {   // what the edges give away, and no more than that
    const all = [], seen = {}; for (let i = d.base; i < B.cards; i++) all.push(edge(d.at(i))); const odd = all.filter(function (e) { return e.s !== 'white' && !seen[e.s] && (seen[e.s] = 1); }), n = all.filter(function (e) { return e.s !== 'white'; }).length, z = all[all.length - 1];
    if (!n) return ['All white edges.', 'White is a base card. Nearly always.'];
    const w = n > 1 ? n + ' edges that aren\u2019t white.' : z.thick ? 'One is thicker than the rest.' : (/^[aeio]/.test(odd[0].s) ? 'An ' : 'A ') + odd[0].s + ' edge at the back.';
    return [w, all.some(function (e) { return e.thick; }) ? 'Thick means there is cloth in it.' : odd.some(function (e) { return e.s === 'peach'; }) ? 'Peach is an insert, or an auto.' : 'A color means a rarer version.'];
  }

  function vFan() {
    const c = cur(), d = pile(c), N = B.cards - 1, t = tease(d); let p = calm() ? N : 0, from = null, run = 0; busy = false;
    show(head(c, c.n) + '<section class="mat pack fanning"><div class="fan" id="fan" data-noswipe>' + Array.from({ length: B.cards }, function (x, i) { i = N - i; const r = d.at(i), e = edge(r); return '<i class="ed' + (e.thick ? ' thick' : '') + (e.s === 'shiny' ? ' shiny' : '') + (e.s === 'checkered' ? ' check' : '') + '" data-i="' + i + '" style="--e:' + e.c + ';--in:' + (r ? '#163300' : '#e2f6d5') + '"></i>'; }).join('') + '<div class="pouch">' + svgPouch() + '</div></div><div class="tell" aria-live="polite"><h1 id="tell"></h1><span id="tell2"></span></div></section><div class="two" id="do"></div>', 'wait', 1);
    const fan = document.getElementById('fan'), eds = [].slice.call(fan.querySelectorAll('.ed')), pouch = fan.querySelector('.pouch'); let H, step, open = null;
    function lay() { const w = fan.clientWidth; H = fan.clientHeight; const px = H / Math.max(4.05, 2.85 * H / w), pw = 2.32 * px, y = H * .66; pouch.style.cssText = 'width:' + pw + 'px;top:' + y + 'px;left:' + (w - pw) / 2 + 'px'; step = (y - 22) / (N + .7); eds.forEach(function (e) { e.style.width = pw * .925 + 'px'; e.style.height = pw * .925 * 1.4 + 'px'; e.style.left = (w - pw * .925) / 2 + 'px'; e.style.top = y + 'px'; e.style.setProperty('--b', Math.max(8, Math.min(12, step * .46)) + 'px'); }); put(); }
    function put() { eds.forEach(function (e) { e.style.transform = 'translateY(' + -(step * (.7 + Math.min(Number(e.dataset.i), p))).toFixed(1) + 'px)'; }); const full = p >= N - .02; if (full !== open) { open = full; words(); } }
    function words() {
      document.getElementById('tell').textContent = open ? t[0] : 'Pull the cards up'; document.getElementById('tell2').textContent = open ? t[1] : 'Slowly. The edges give something away.';
      document.getElementById('do').innerHTML = open ? '<button type="button" class="btn lime" id="go">Flip through</button><button type="button" class="btn soft" id="' + (d.any ? 'skip' : 'pass') + '">' + (d.any ? 'Skip base cards' : c.n < B.packs ? 'Next pack' : 'See how you did') + '</button>' : '<button type="button" class="btn lime" id="spread">Pull them up</button><button type="button" class="btn soft" id="rest">Rip the rest</button>';
      on('spread', spread); on('rest', rest); on('go', function () { leaveFan(0); }); on('skip', function () { leaveFan(d.base); }); on('pass', done);
    }
    // By button: slower where an edge isn't white, and slowest at the very end.
    function spread() { if (run) return; const q = []; let s = 0; for (let i = 1; i <= N; i++) q.push(s += d.at(i) ? 420 : i > 8 ? 230 : 120); const p0 = p, t0 = performance.now() - (p0 >= 1 ? q[Math.floor(p0) - 1] : 0); run = 1; (function go(now) { if (gone || !fan.isConnected || !run) return; const x = now - t0; let i = 0; while (i < N && q[i] <= x) i++; const a = i ? q[i - 1] : 0; p = Math.max(p, i >= N ? N : i + (1 - Math.pow(1 - (x - a) / (q[i] - a), 2))); put(); if (p < N) requestAnimationFrame(go); else run = 0; })(performance.now()); }
    fan.addEventListener('pointerdown', function (e) { if (p >= N) return; run = 0; from = { y: e.clientY, p: p, m: 0 }; try { fan.setPointerCapture(e.pointerId); } catch (x) {} });
    fan.addEventListener('pointermove', function (e) { if (!from) return; from.m = Math.max(from.m, Math.abs(e.clientY - from.y)); p = Math.max(0, Math.min(N, from.p + (from.y - e.clientY) / step)); if (p > N - .25) { p = N; from = null; } put(); });
    fan.addEventListener('pointerup', function () { if (from && from.m < 8) { from = null; spread(); } from = null; }); fan.addEventListener('pointercancel', function () { from = null; });
    const fit = function () { if (fan.isConnected) lay(); else removeEventListener('resize', fit); }; addEventListener('resize', fit); lay();
    for (let i = 0; i < 2; i++) if (live()) { const r = d.at(i); face(r ? r.id : 'b' + (c.n * 12 + i) % 8 + tint(c.n * 12 + i), r, c.n * 12 + i).catch(function () {}); }
  }
  function leaveFan(i) { save(function (b) { b.cur.c = i; b.cur.up = false; b.cur.fan = 0; }); vCard(); }

  function vCard() {
    const c = cur(), d = pile(c), i = Math.min(c.c, B.cards - 1), r = d.at(i), lastPack = c.n === B.packs, end = i === B.cards - 1, big = !!r && rare(r), hide = big && !c.up, hit = !!r && X.isHit(r), dud = end && !d.any, k = c.n * 12; busy = false;
    const id = function (j) { const q = d.at(j); return q ? q.id : 'b' + (k + j) % 8 + tint(k + j); };
    const two = hide ? '<div class="two solo"><button type="button" class="btn dark" id="turn">Slide it off</button></div>' : '<div class="two' + (end && lastPack ? ' solo' : '') + '"><button type="button" class="btn lime" id="next">' + (!end ? 'Next card' : lastPack ? 'See how you did' : 'Next pack') + '</button>' + (i < d.base && d.any ? '<button type="button" class="btn soft" id="skip">Skip base cards</button>' : i < d.base && !end ? '<button type="button" class="btn soft" id="pass">' + (lastPack ? 'See how you did' : 'Next pack') + '</button>' : lastPack ? '' : '<button type="button" class="btn soft" id="rest">Rip the rest</button>') + '</div>';
    const said = hide ? '<b class="nm">Hold on.</b><span class="basis">There is one more behind this. It is rarer than 1 in 100. Slide this up, slowly.</span>' :
      !r ? '<b class="nm">' + (dud ? 'That\u2019s the pack.' : 'Base card') + '</b><span class="basis">' + (dud ? B.cards + ' base cards for ' + money(X.spent(B, 1)) + '.' : 'Card ' + (i + 1) + ' of ' + B.cards + '.') + '</span>' :
      '<div class="price odds" data-n="' + one(r.o).length + '">' + one(r.o) + '</div><span class="basis"><b>' + esc(r.n) + '.</b> ' + (hit ? 'A hit! ' : '') + often(r.o, B.packs).replace(/^a/, 'A') + '.' + (r.our ? '<span class="mine">Ours: ' + esc(r.our.who) + ', ' + money(r.our.p) + '. ' + (r.our.n === 2 ? 'Middle of 2' : 'Middle price of ' + r.our.n) + ' eBay sales to ' + day(r.our.d) + '.</span>' : '') + '</span>';
    show(head(c, c.n, edges(c, d, i)) + '<section class="table ' + (hide ? 'dark' : big ? 'hot' : r ? 'warm' : '') + '"><div class="cardbox" id="cardbox" data-noswipe></div><div class="cap"><div aria-live="polite">' + said + '</div>' + tv(hide ? 'wait' : big ? 'happy' : dud ? 'flat' : 'ok', 60) + '</div></section>' + two, hide ? 'wait' : big ? 'happy' : dud ? 'flat' : 'ok', 1);
    load(function () {}); const box = document.getElementById('cardbox'), seen = function () { return live() && box.contains(stage.el); };
    const flat = function () { box.innerHTML = hide ? svgCard(backArt()) : !r ? svgCard(baseArt(k + i)) : r.our ? '<img data-zoom src="' + esc(r.our.pic) + '" width="' + r.our.w + '" height="' + r.our.h + '" alt="Our own ' + esc(r.our.who + ', ' + r.n) + '">' : svgCard(cardArt(r)); };
    if (live()) {
      const key = hide ? 'back' : id(i), show3 = function (f) { if (gone || !box.isConnected || !live()) return; box.innerHTML = ''; box.setAttribute('role', 'img'); box.setAttribute('aria-label', hide ? 'A card, face down' : r ? r.n + (r.our ? ', our own photo of ' + r.our.who : '') : 'A base card'); stage.onlost = flat; stage.card(box, f); const j = hide ? i : i + 1; if (j < B.cards) { const q = d.at(j), cover = !hide && q && rare(q); face(cover ? 'back' : id(j), cover ? null : q, k + j).then(function (f2) { if (box.isConnected && live()) stage.under(f2); }).catch(function () {}); if (cover) face(id(j), q, k + j).catch(function () {}); } };
      if (stage.has(key)) { box.appendChild(stage.el); show3(stage.has(key)); } else face(key, hide ? null : r, k + i).then(show3).catch(flat);
    } else flat();
    // Slide the top card away: x or y in card widths, then `then`.
    const away = function (x, y, ms, then, slow) { if (busy) return; busy = true; const go = function () { clearTimeout(tick); if (!gone && box.isConnected) then(); }; if (seen()) { stage.fly(x, y, ms, go, slow); tick = setTimeout(go, ms + 900); } else go(); };
    const up = function () { save(function (z) { z.cur.up = true; }); vCard(); }, turn = function () { away(0, 1, 2100, up, true); }, step = function (x) { if (end) done(); else away(x || -1, 0, 230, function () { save(function (b) { b.cur.c = i + 1; b.cur.up = false; }); vCard(); }); };
    on('turn', turn); on('next', function () { step(-1); }); on('rest', rest); on('pass', done); on('skip', function () { leaveFan(d.base); });
    let f = null; box.addEventListener('pointerdown', function (e) { if (busy) return; f = { x: e.clientX, y: e.clientY, t: performance.now(), m: 0 }; try { box.setPointerCapture(e.pointerId); } catch (x) {} });
    box.addEventListener('pointermove', function (e) { if (seen()) { const q = box.getBoundingClientRect(); if (!f) stage.lean((e.clientX - q.left) / q.width - .5, (e.clientY - q.top) / q.height - .5); } if (!f || busy) return; const x = e.clientX - f.x, y = e.clientY - f.y; f.m = Math.max(f.m, Math.hypot(x, y)); if (seen() && (hide || !end)) stage.drag(hide ? x * .15 : x, hide ? Math.min(0, y) : y * .3); });
    const drop = function (e) { if (!f || busy) { f = null; return; } const x = e.clientX - f.x, y = e.clientY - f.y, ms = performance.now() - f.t, tap = f.m < 8 && ms < 400, w = box.clientWidth, h = box.clientHeight; f = null; if (e.type === 'pointercancel') { if (seen()) stage.back(); return; }
      if (hide) { if (tap) turn(); else if (y < -h * .45 || y < -40 && -y / ms > .9) away(0, 1, 320, up); else if (seen()) stage.back(); }
      else if (tap ? !box.querySelector('img') : Math.abs(x) > w * .22 || Math.abs(x) > 30 && Math.abs(x) / ms > .5) step(x > 0 ? 1 : -1); else if (seen()) stage.back(); };
    box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop); box.addEventListener('pointerleave', function () { if (seen() && !f) stage.lean(0, 0); });
  }
  function done() { const c = cur(); save(function (b) { b.cur.c = -1; b.cur.fan = 0; }); if (c.n < B.packs) vPack(); else vEnd(); }
  function rest() { save(function (b) { b.cur.n = B.packs; b.cur.c = -1; b.cur.fan = 0; }); vEnd(); }

  function vEnd() {
    const c = cur(), top = X.rarest(P, c.packs), n = X.hitCount(P, c.packs), cards = X.all(P, c.packs);
    if (!c.res) { const k = X.rank(X.crowd(P, 1000, rnd), top.o); save(function (b) { b.cur.res = k; b.boxes = (b.boxes || 0) + 1; if (!b.best || top.o > P.by[b.best].o) b.best = top.id; }); }
    const k = cur().res, has = cards.some(function (r) { return P.chase.has(r.id); }), A = P.by[B.chase.ids[0]], b = get(), half = X.boxesFor(P, .5), list = {}; cards.forEach(function (r) { list[r.id] = (list[r.id] || 0) + 1; });
    const good = k.more < 350 ? 'happy' : k.more < 700 ? 'ok' : 'flat';
    show('<section class="sold crowd"><div class="row between"><b class="lead">Out of 1,000 people</b>' + tv(good, 58) + '</div><div class="price">' + k.more + '</div><span class="basis lead">opened the same box and pulled a rarer card than your ' + one(top.o) + '.</span>' + svgField([[k.more, 'f1'], [k.same, 'f2'], [k.less, 'f3']], k.more + Math.floor(k.same / 2), '1,000 squares, one per person. ' + k.more + ' did better than you, ' + k.same + ' the same, ' + k.less + ' worse.') +
      '<div class="key"><span><i class="f1"></i>' + k.more + ' luckier</span><span><i class="f2"></i>' + k.same + ' the same</span><span><i class="f3"></i>' + k.less + ' not as lucky</span><span><i class="you"></i>You</span></div></section>' +
      '<div class="tiles"><div class="pts"><span>Spent</span><b>' + money(B.paid) + '</b></div><div><span>Auto or relic</span><b>' + n + '</b></div><div><span>Inserts, foils</span><b>' + (cards.length - n) + '</b></div></div>' +
      '<div class="real"><img data-zoom src="' + esc(A.our.pic) + '" width="' + A.our.w + '" height="' + A.our.h + '" alt="Our own ' + esc(A.our.who) + ' New Applicants auto"><p><b>Our real box had two: this auto and a relic.</b> ' + k.two + ' of the 1,000 got two. ' + ['', '', '', '', '', '', '', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'][B.ours.cards] + ' of our cards came to ' + money(B.ours.worth) + ', eBay sold prices, ' + day(B.ours.d0).replace(/, \d{4}$/, '') + ' to ' + day(B.ours.d1) + '.</p></div>' +
      (has ? '<p class="rest">You already have a ' + B.chase.n + '. It takes most people more than ' + (half - 1) + ' boxes.</p>' : '<button type="button" class="btn lime wide" id="chase">Keep ripping until I hit the auto</button><p class="rest">' + B.chase.n + ', any version: ' + one(X.packs1in(P)) + ' packs.<br>Even odds at ' + half + ' boxes, ' + money(half * B.paid) + '.</p>') +
      '<div class="two"><button type="button" class="btn ' + (has ? 'lime' : 'soft') + '" id="new">New box</button><button type="button" class="btn soft" id="share">Share</button></div>' + (b.boxes > 1 ? '<p class="rest">That makes ' + b.boxes + ' boxes, ' + money(b.boxes * B.paid) + ' of play money.</p>' : '') +
      '<h2>What was in your box</h2><div class="list">' + Object.keys(list).map(function (i) { return P.by[i]; }).sort(function (x, y) { return y.o - x.o; }).map(function (r) { return '<div class="li"><span>' + esc(r.n) + '<small>' + one(r.o) + ' packs</small></span><b>' + list[r.id] + '</b></div>'; }).join('') + '<div class="li"><span>Base cards</span><b>' + (B.packs * B.cards - cards.length) + '</b></div></div>', good);
    on('new', fresh); on('chase', function () { const r = X.chase(P, rnd), all = r.boxes + 1; save(function (z) { z.cur.ch = { boxes: all, pack: r.pack, id: r.id, had: X.crowdChase(P, 1000, all, rnd) }; z.boxes += r.boxes; if (P.by[r.id].o > P.by[z.best].o) z.best = r.id; }); vChase(true); });
    on('share', function () { share('Rip a box: my rarest card was ' + one(top.o) + ' packs.\n' + k.more + ' of 1,000 people did better.', toast); });
  }

  function vChase(run) {
    const h = cur().ch, r = P.by[h.id], A = P.by[B.chase.ids[0]], total = h.boxes * B.paid, half = X.boxesFor(P, .5), most = X.boxesFor(P, .9), cheap = h.had < 500;
    show('<section class="sold crowd"><div class="row between"><b class="lead">You hit the auto. It took</b>' + tv(cheap ? 'happy' : 'flat', 58) + '</div><div class="price cash" data-n="' + money(total).length + '" id="sum">' + money(total) + '</div><span class="basis lead">' + h.boxes + ' boxes. It was in pack ' + h.pack + ' of the last one' + (r.v ? ', the ' + r.v + ' version' : '') + '.</span>' + svgField([[h.had, 'f1'], [1000 - h.had, 'f3']], h.had, '1,000 squares, one per person. ' + h.had + ' had the auto by box ' + h.boxes + '.') +
      '<div class="key"><span><i class="f1"></i>' + h.had + ' of 1,000 had it by box ' + h.boxes + '</span><span><i class="f3"></i>' + (1000 - h.had) + ' still ripping</span><span><i class="you"></i>You</span></div></section>' + ours(A, 'The one we pulled goes for ' + money(A.our.p) + '.') +
      '<div class="tiles duo"><div><span>Half have it by box ' + half + '</span><b>' + money(half * B.paid) + '</b></div><div><span>9 in 10 by box ' + most + '</span><b>' + money(most * B.paid) + '</b></div></div><div class="two"><button type="button" class="btn lime" id="new">New box</button><button type="button" class="btn soft" id="share">Share</button></div>', cheap ? 'happy' : 'flat');
    on('new', fresh); on('share', function () { share('Rip a box: I kept going until I hit the auto.\n' + h.boxes + ' boxes, ' + money(total) + ' of play money.', toast); });
    if (run && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const e = document.getElementById('sum'), t0 = performance.now(), T = Math.min(1800, 500 + h.boxes * 40); (function step(t) { if (gone || !e.isConnected) return; const x = Math.min(1, (t - t0) / T); e.textContent = money(Math.max(1, Math.round(h.boxes * x)) * B.paid); if (x < 1) requestAnimationFrame(step); })(t0); }
  }

  const c = cur(); if (!c) vStart(); else if (c.ch) vChase(); else if (c.res || c.n >= B.packs && c.c < 0) vEnd(); else if (c.n && c.c >= 0) { if (c.fan) vFan(); else vCard(); } else vPack();
  return function () { gone = true; clearTimeout(tick); };
}
// For the Scores page.
export function boxLine(B, b) { if (!b || !b.boxes) return ''; const r = B.rows.find(function (x) { return x.id === b.best; }); return '<h2>Rip a box</h2><div class="list"><a class="li" href="#box"><span>Boxes ripped<small>' + money(b.boxes * B.paid) + ' of play money</small></span><b>' + b.boxes + '</b></a>' + (r ? '<a class="li" href="#box"><span>Rarest card<small>' + esc(r.n) + '</small></span><b>' + one(r.o) + '</b></a>' : '') + '</div>'; }
