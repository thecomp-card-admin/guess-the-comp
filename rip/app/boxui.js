// Rip a box: the page. Odds in box.js, drawings in boxart.js, 3D in stage.js.
import * as X from './box.js';
import { backArt, cardArt, kindName, packArt, paint, svgBox, svgCard, svgField, svgPack } from './boxart.js';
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
function live() { return stage && art.on && stage.ok(); }

export function vBox(o) {
  const B = o.B, view = o.view, store = o.store, rnd = Math.random; P = P || X.prep(B); let gone = false, busy = false, tick = 0;
  const get = function () { return store.get().box || {}; }, save = function (f) { store.update(function (d) { d.box = d.box || {}; f(d.box); }); };
  const cur = function () { const c = get().cur; return c && c.id === B.id ? c : null; };
  function show(h, f, play) { view.className = 'boxing'; view.innerHTML = '<div class="day' + (play ? ' play' : '') + '">' + h + '</div>' + FOOT(B); o.face(f || 'wait'); o.top('Fake packs, real odds'); window.scrollTo(0, 0); }
  function on(id, f) { const e = document.getElementById(id); if (e) e.addEventListener('click', f); }
  function fresh() { save(function (b) { b.cur = { id: B.id, packs: X.openBox(P, rnd), n: 0, c: 0, up: false }; }); vPack(); }
  function head(c, now) { return '<div class="spend"><div><span>Spent so far</span><b aria-live="polite">' + money(X.spent(B, c.n)) + '</b></div><span>Pack ' + now + ' of ' + B.packs + '</span></div>' + dots(c.packs.map(function (p, i) { return i < c.n; }), now - 1, c.n + ' of ' + B.packs + ' packs opened'); }
  function ours(r, t) { const u = r.our; return '<div class="ours"><img src="' + esc(u.pic) + '" width="' + u.w + '" height="' + u.h + '" class="' + (u.w > u.h ? 'wide' : '') + '" alt="Our own ' + esc(u.who + ', ' + r.n) + '"><div><b>' + (t || 'We pulled ' + esc(u.who) + ': ' + money(u.p) + '.') + '</b><small>' + (t ? esc(u.who) + '. ' : '') + (u.n === 2 ? 'Middle of 2' : 'Middle price of ' + u.n) + ' eBay sales, 30 days to ' + day(u.d) + '</small></div></div>'; }

  function vStart() {
    show('<section class="hero sealed"><span class="lead">' + esc(B.product) + '</span><h1>' + money(B.paid) + ' a box. How lucky are you?</h1><div class="art">' + svgBox() + '</div><button type="button" class="btn dark" id="open">Open the box</button></section>' +
      '<div class="tiles"><div><span>Cards a pack</span><b>' + B.cards + '</b></div><div><span>Cost a pack</span><b>' + money(X.spent(B, 1)) + '</b></div><div class="pts"><span>Auto or relic</span><b>1 a box</b></div></div>' +
      '<h2>How the odds work</h2><p class="fine">Every card type in Topps\u2019 <a href="' + B.odds.page + '" rel="noopener" target="_blank">odds sheet</a> is in here, ' + (B.odds.rows - 1) + ' of them plus base cards, at the odds for a hobby box. Topps says there is <a href="' + B.pack.page + '" rel="noopener" target="_blank">one auto or relic in every box</a>. The sheet adds up to a little more than that, so about 1 box in ' + Math.round(1 / P.extra) + ' here has a second one. The sheet gives no odds for one player, so a card here has no player on it.</p><p class="fine">' + money(B.paid) + ' is what we paid for ours, tax and shipping included. Shop prices move. The extra Silver pack some boxes come with is not in here.</p>');
    on('open', fresh);
  }

  function vPack() {
    const c = cur(), now = c.n + 1, left = B.packs - now; busy = false;
    show(head(c, now) + '<section class="mat tearing"><div class="hold" id="hold" data-noswipe></div><div><h1>Pull the strip across</h1><span>or use the button. ' + (left ? left + (left === 1 ? ' pack' : ' packs') + ' left after this one.' : 'This is the last pack.') + '</span></div></section><div class="two"><button type="button" class="btn lime" id="tear">Tear it</button><button type="button" class="btn soft" id="rest">Rip the rest</button></div>', 'wait', 1);
    const hold = document.getElementById('hold'); let t = 0, from = null;
    const flat = function () { hold.innerHTML = svgPack(Math.round(t * 100)); }; if (live()) stage.pack(hold); else { flat(); load(function () { if (!gone && !busy && !t && from === null && hold.isConnected) { hold.innerHTML = ''; stage.pack(hold); } }); }
    if (stage) stage.onlost = function () { if (hold.isConnected) { if (busy) opened(); else flat(); } };
    const put = function () { if (live() && hold.contains(stage.el)) stage.tear(t); else flat(); };
    const done = function () { if (busy) return; busy = true; if (live() && hold.contains(stage.el)) { stage.finish(opened); clearTimeout(tick); tick = setTimeout(opened, 2500); } else opened(); };   // the timer: never stuck if the phone pauses drawing
    hold.addEventListener('pointerdown', function (e) { if (busy) return; from = { x: e.clientX, t: t }; try { hold.setPointerCapture(e.pointerId); } catch (x) {} });
    hold.addEventListener('pointermove', function (e) { if (!from || busy) return; const w = Math.min(hold.clientWidth, 260); t = Math.max(from.t, Math.min(1, from.t + (e.clientX - from.x) / (w * .8))); put(); if (t > .8) { from = null; done(); } });
    ['pointerup', 'pointercancel'].forEach(function (n) { hold.addEventListener(n, function () { from = null; }); });
    on('tear', done); on('rest', rest);
    function opened() { if (gone || !hold.isConnected) return; clearTimeout(tick); save(function (b) { b.cur.n++; b.cur.c = 0; b.cur.up = false; }); vCard(); }
  }

  function vCard() {
    const c = cur(), pack = c.packs[c.n - 1], r = P.by[pack[c.c]], base = B.cards - pack.length, last = c.n === B.packs, more = c.c < pack.length - 1; busy = false;
    const foot = '<div class="two' + (last ? ' solo' : '') + '"><button type="button" class="btn lime" id="next">' + (more ? 'Next card' : last ? 'See how you did' : 'Next pack') + '</button>' + (last ? '' : '<button type="button" class="btn soft" id="rest">Rip the rest</button>') + '</div>';
    if (!r) { show(head(c, c.n) + '<section class="mat none">' + tv('flat', 120) + '<div><h1>' + B.cards + ' base cards.<br>Nothing else.</h1><span>That was ' + money(X.spent(B, 1)) + '.</span></div></section>' + foot, 'flat', 1); on('next', next); on('rest', rest); return; }
    const big = rare(r), hide = big && !c.up, a = cardArt(r), b = hide ? backArt() : a, hit = X.isHit(r);
    show(head(c, c.n) + '<section class="sold pull' + (big ? '' : ' small') + '"><div class="q2"><div class="cardbox" id="cardbox" data-noswipe></div><div class="say"><b id="say">' + (hide ? 'Hold on.' : hit ? 'That\u2019s a hit!' : big ? 'That\u2019s rare!' : kindName(r)) + '</b>' + tv(hide ? 'wait' : big ? 'happy' : 'ok', 104) + '</div></div><div aria-live="polite"><div class="price odds" data-n="' + one(r.o).length + '">' + (hide ? '1 in ?' : one(r.o)) + '</div><span class="basis">' + (hide ? 'This one is rarer than most. Turn it over.' : '<b>' + esc(r.n) + '.</b> ' + one(r.o) + ' packs, ' + often(r.o, B.packs) + '.') + '</span></div></section>' +
      (hide ? '' : r.our ? ours(r) : '<p class="rest">' + (more ? pack.length - c.c - 1 + ' more to look at in this pack, and ' : 'The rest of this pack: ') + base + ' base cards.</p>') + (hide ? '<div class="two solo"><button type="button" class="btn dark" id="turn">Turn it over</button></div>' : foot), hide ? 'wait' : big ? 'happy' : 'ok', 1);
    load(function () {}); const box = document.getElementById('cardbox'), flat = function () { box.innerHTML = svgCard(b); };
    if (live() && !vCard.stay) paint(a, 3).then(function (cv) { if (gone || !box.isConnected || !live()) return; box.innerHTML = ''; stage.onlost = flat; stage.card(box, cv, r.k === 'foil' || r.v ? 1 : .6, hide); }).catch(flat);
    else if (live()) { box.innerHTML = ''; box.appendChild(stage.el); } else flat();
    vCard.stay = false;
    box.addEventListener('pointermove', function (e) { if (live()) { const q = box.getBoundingClientRect(); stage.lean((e.clientX - q.left) / q.width - .5, (e.clientY - q.top) / q.height - .5); } }); box.addEventListener('pointerleave', function () { if (live()) stage.lean(0, 0); });
    const turn = function () { if (busy) return; busy = true; const go = function () { if (gone || !box.isConnected) return; clearTimeout(tick); save(function (z) { z.cur.up = true; }); vCard.stay = live() && box.contains(stage.el); vCard(); }; if (live() && box.contains(stage.el)) { stage.turn(go); tick = setTimeout(go, 1500); } else go(); };
    if (hide) { on('turn', turn); box.addEventListener('click', turn); } on('next', next); on('rest', rest);
  }
  function next() { const c = cur(); if (c.c < c.packs[c.n - 1].length - 1) { save(function (b) { b.cur.c++; b.cur.up = false; }); vCard(); } else if (c.n < B.packs) { save(function (b) { b.cur.c = -1; }); vPack(); } else vEnd(); }
  function rest() { save(function (b) { b.cur.n = B.packs; b.cur.c = -1; }); vEnd(); }

  function vEnd() {
    const c = cur(), top = X.rarest(P, c.packs), n = X.hitCount(P, c.packs), cards = X.all(P, c.packs);
    if (!c.res) { const k = X.rank(X.crowd(P, 1000, rnd), top.o); save(function (b) { b.cur.res = k; b.boxes = (b.boxes || 0) + 1; if (!b.best || top.o > P.by[b.best].o) b.best = top.id; }); }
    const k = cur().res, has = cards.some(function (r) { return P.chase.has(r.id); }), A = P.by[B.chase.ids[0]], b = get(), half = X.boxesFor(P, .5), list = {}; cards.forEach(function (r) { list[r.id] = (list[r.id] || 0) + 1; });
    const good = k.more < 350 ? 'happy' : k.more < 700 ? 'ok' : 'flat';
    show('<section class="sold crowd"><div class="row between"><b class="lead">Out of 1,000 people</b>' + tv(good, 58) + '</div><div class="price">' + k.more + '</div><span class="basis lead">opened the same box and pulled a rarer card than your ' + one(top.o) + '.</span>' + svgField([[k.more, 'f1'], [k.same, 'f2'], [k.less, 'f3']], k.more + Math.floor(k.same / 2), '1,000 squares, one per person. ' + k.more + ' did better than you, ' + k.same + ' the same, ' + k.less + ' worse.') +
      '<div class="key"><span><i class="f1"></i>' + k.more + ' luckier</span><span><i class="f2"></i>' + k.same + ' the same</span><span><i class="f3"></i>' + k.less + ' not as lucky</span><span><i class="you"></i>You</span></div></section>' +
      '<div class="tiles"><div class="pts"><span>Spent</span><b>' + money(B.paid) + '</b></div><div><span>Auto or relic</span><b>' + n + '</b></div><div><span>Inserts, foils</span><b>' + (cards.length - n) + '</b></div></div>' +
      '<div class="real"><img src="' + esc(A.our.pic) + '" width="' + A.our.w + '" height="' + A.our.h + '" alt="Our own ' + esc(A.our.who) + ' New Applicants auto"><p><b>Our real box had two: this auto and a relic.</b> ' + k.two + ' of the 1,000 got two. ' + ['', '', '', '', '', '', '', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'][B.ours.cards] + ' of our cards came to ' + money(B.ours.worth) + ', eBay sold prices, ' + day(B.ours.d0).replace(/, \d{4}$/, '') + ' to ' + day(B.ours.d1) + '.</p></div>' +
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

  const c = cur(); if (!c) vStart(); else if (c.ch) vChase(); else if (c.res || c.n >= B.packs && c.c < 0) vEnd(); else if (c.n && c.c >= 0) vCard(); else vPack();
  return function () { gone = true; clearTimeout(tick); };
}
// For the Scores page.
export function boxLine(B, b) { if (!b || !b.boxes) return ''; const r = B.rows.find(function (x) { return x.id === b.best; }); return '<h2>Rip a box</h2><div class="list"><a class="li" href="#box"><span>Boxes ripped<small>' + money(b.boxes * B.paid) + ' of play money</small></span><b>' + b.boxes + '</b></a>' + (r ? '<a class="li" href="#box"><span>Rarest card<small>' + esc(r.n) + '</small></span><b>' + one(r.o) + '</b></a>' : '') + '</div>'; }
