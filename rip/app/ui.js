// Rip Along: Episodes, Rip a box, Daily five, Scores.
import { createStore } from '../kit/store.js';
import { fmt } from '../kit/fmt.js';
import { registerSW } from '../kit/pwa.js';
import { wireSwipe } from '../kit/swipe.js';
import { boxes, daily, mood, nextStop, paysOff, score, streak, tally } from './rules.js';
import { mount } from './player.js';
import { boxLine, vBox } from './boxui.js';
import { FOOT, basis, dots, esc, knobHTML, listHTML, money, month, photo, revealHTML, share, toast, tv, wireKnob, wireZoom } from './parts.js';

const store = createStore({ app: 'rip-along', schema: 1, defaults: { eps: {}, days: {} } });
const view = document.getElementById('view'), chip = document.getElementById('chip'), logo = document.getElementById('logo');
let E = [], deck = null, box = null, pl = null, leave = null;
const START = 2;   // where the slider opens
function my(ep) { return store.get().eps[ep] || { got: {} }; }
function save(ep, f) { store.update(function (d) { const m = d.eps[ep] || (d.eps[ep] = { got: {} }); f(m); m.on = Date.now(); }); }
function face(f) { logo.innerHTML = tv(f, 34); }
function top(t) { chip.textContent = t || ''; chip.hidden = !t; }
function mins(s) { return Math.round(s / 60) + ' min'; }
function by(ep) { return E.find(function (e) { return e.ep === Number(ep); }); }

// ---- Episodes ----
function vList() {
  const open = E.filter(function (e) { const t = tally(e.rounds, my(e.ep).got); return t.left; }), lead = open[0] || E[0], t = tally(lead.rounds, my(lead.ep).got);
  view.className = '';
  view.innerHTML = '<section class="hero"><span class="lead">Episode ' + lead.ep + ', ' + lead.rounds.length + ' cards to call, ' + mins(lead.len) + '</span><h1>' + (lead.told ? lead.rounds.length + ' cards. How many prices can you call?' : money(lead.paid) + ' for one box. Does it pay for itself?') + '</h1><p>' + esc(lead.product) + '. The video stops before each price. You call it first.</p><div class="two">' +
    (t.called || t.passed ? '<a class="btn dark wide" href="#rip/' + lead.ep + '">' + (t.left ? 'Carry on, ' + t.left + ' left' : 'See your score') + '</a>' : lead.told ? '<a class="btn dark wide" href="#rip/' + lead.ep + '">Play</a>' : '<a class="btn dark" data-call="yes" href="#rip/' + lead.ep + '">Yes, it does</a><a class="btn line" data-call="no" href="#rip/' + lead.ep + '">No chance</a>') + '</div></section>' +
    '<h2>More episodes</h2><div class="eps">' + E.filter(function (e) { return e !== lead; }).map(function (e, i) { const x = tally(e.rounds, my(e.ep).got); return '<a class="ep" href="#rip/' + e.ep + '"><i class="n' + i % 4 + '">' + e.ep + '</i><span>' + esc(e.title) + '<small>' + (x.left === e.rounds.length ? e.rounds.length + ' cards, ' + mins(e.len) : x.left ? x.left + ' cards left' : x.pts + ' of ' + x.max + ' points') + '</small></span></a>'; }).join('') + '</div>' + FOOT;
  view.querySelectorAll('[data-call]').forEach(function (a) { a.addEventListener('click', function () { save(lead.ep, function (m) { m.call = a.dataset.call; }); }); });
}

// ---- One episode, played along ----
function vRip(ep) {
  const e = by(ep); if (!e) { location.hash = '#rip'; return; }
  const m0 = my(ep), first = nextStop(e.rounds, m0.got); let now = null, wait = 0, last = null, begun = false;
  view.className = 'ripping';
  view.innerHTML = '<div class="screen" id="screen"><p>Loading the video</p></div><div class="side"><div id="dots"></div><section class="panel" id="panel" aria-live="polite"></section></div>' + FOOT;
  const panel = document.getElementById('panel'), got = function () { return my(ep).got; };
  const at = function (r) { return e.rounds.indexOf(r) + 1; };
  function bar(i) { const g = got(), t = tally(e.rounds, g); document.getElementById('dots').innerHTML = dots(e.rounds.map(function (r) { return g[r.id]; }), i, t.called + t.passed + ' of ' + e.rounds.length + ' cards done'); top(t.called ? t.pts + ' of ' + t.called * 100 : ''); }
  function set(r, x) { save(ep, function (m) { m.got[r.id] = x; }); }
  function said() { const c = my(ep).call; return c ? 'You called ' + (c === 'yes' ? '\u201CYes, it does\u201D' : '\u201CNo chance\u201D') + '.' : ''; }

  function pReady() {
    face('wait'); bar(-1); const c = my(ep).call, t = tally(e.rounds, got());
    panel.innerHTML = '<div class="mid">' + tv('wait', 96) + '<h1>' + (t.left < e.rounds.length ? 'Press play to carry on.' : e.rounds.length + ' prices to call. Press play.') + '</h1><p>' + (c ? said() + ' ' : '') + 'The video stops by itself just before each price. Playing on without a guess is a pass.</p></div>';
  }
  function pWatch() {
    now = null; const r = nextStop(e.rounds, got()); face(last ? mood(last.x.s) : 'wait'); bar(-1);
    const line = r ? (last ? 'It stops again at card ' : 'First stop is card ') + at(r) + ' of ' + e.rounds.length + '.' : 'That was the last card. Your score is ready.';
    panel.innerHTML = (last ? revealHTML(last.r, last.x, last.x.pass ? 'wait' : mood(last.x.s)) : '<div class="mid">' + tv('wait', 96) + '<h1>Watch for card ' + (r ? at(r) : e.rounds.length) + '.</h1><p>' + said() + ' The video stops by itself just before the price.</p></div>') + '<div class="next"><span>' + line + '</span>' + (r ? '<button type="button" class="btn soft" id="skip">Skip ahead</button>' : '<button type="button" class="btn lime" id="end">See your score</button>') + '</div>';
    const k = document.getElementById('skip'); if (k) k.addEventListener('click', function () { if (pl.now() < r.stop - 4) pl.seek(r.stop - 3); if (!pl.playing()) pl.play(); });
    const z = document.getElementById('end'); if (z) z.addEventListener('click', pEnd);
  }
  function pAsk(r) {
    now = r; face('wait'); bar(at(r) - 1);
    panel.innerHTML = '<div class="q">' + photo(r, 'shot') + '<div><h1>' + (r.ask ? esc(r.ask) : (at(r) === 1 ? 'First pull.' : 'Next pull.') + ' What did it sell for?') + '</h1><span>' + esc(r.card) + '</span>' + (r.ask ? '' : '<small>Going rate in ' + month(r.d) + '</small>') + '</div></div>' + knobHTML(START) + '<button type="button" class="btn lime wide" id="lock">Lock it in and play</button>';
    const v = wireKnob(panel, START); document.getElementById('lock').addEventListener('click', function () { const g = v(); reveal(r, { g: g, s: score(g, r.p), p: r.p }); pl.play(); });
  }
  // Show the price together with the video, or after 2 s if the video is slow to start.
  function reveal(r, x) {
    set(r, x); now = null; last = { r: r, x: x }; bar(at(r) - 1);
    panel.innerHTML = '<div class="mid">' + tv('wait', 96) + '<h1>' + (x.pass ? 'Passed.' : 'Locked in at ' + money(x.g) + '.') + '</h1><p>Watch the video.</p></div>';
    clearTimeout(wait); const t0 = Date.now(); (function look() { wait = setTimeout(function () { if (pl && pl.now() < r.at + .15 && Date.now() - t0 < 4000) look(); else pWatch(); }, 60); })();
  }
  function pEnd() {
    clearTimeout(wait); now = null; const g = got(), t = tally(e.rounds, g), c = my(ep).call, yes = paysOff(e), right = c && (c === 'yes') === yes; last = null; bar(-1); face(t.called ? mood(t.pts / t.called) : 'ok');
    if (!t.left) save(ep, function (m) { m.done = m.done || fmt.day(); });
    const nx = E.find(function (x) { return x !== e && tally(x.rounds, my(x.ep).got).left; });
    panel.innerHTML = '<div class="sold"><div class="row between"><b class="lead">Episode ' + e.ep + '</b>' + tv(t.called ? mood(t.pts / t.called) : 'ok', 64) + '</div><div class="price">' + t.pts + '</div><span class="basis">of ' + t.max + (t.passed ? ', ' + t.passed + ' passed' : '') + (t.left ? ', ' + t.left + ' not played' : '') + '</span></div>' +
      '<div class="verdict"><b>' + (yes ? 'Yes, it paid for itself.' : 'No, it did not pay for itself.') + (c ? (right ? ' You called it.' : ' You said otherwise.') : '') + '</b><span>Paid ' + money(e.paid) + '. The cards added up to ' + money(e.worth) + ' when the episode came out, before selling fees.' + (e.now ? ' With prices from ' + fmt.date(e.now.d + 'T12:00') + ' it is ' + money(e.now.worth) + (e.now.worth >= e.paid !== yes ? ', so today the answer flips.' : '.') : '') + '</span></div>' +
      '<div class="two">' + (nx ? '<a class="btn lime" href="#rip/' + nx.ep + '">Play episode ' + nx.ep + '</a>' : '<a class="btn lime" href="#daily">Play the daily five</a>') + '<button type="button" class="btn soft" id="share">Share</button></div>' + listHTML(e.rounds, g) + '<button type="button" class="btn soft wide" id="again">Play it again</button>';
    document.getElementById('share').addEventListener('click', function () { share('Rip Along, episode ' + e.ep + '\n' + t.pts + ' of ' + t.max + '\n' + boxes(e.rounds.map(function (r) { return g[r.id]; })), toast); });
    document.getElementById('again').addEventListener('click', function () { save(ep, function (m) { m.best = Math.max(m.best || 0, t.pts); m.got = {}; delete m.call; }); route(); });
  }
  pl = mount(document.getElementById('screen'), {
    id: e.yt, start: first && first !== e.rounds[0] ? Math.max(0, first.stop - 6) : 0,
    stop: function () { return now ? null : nextStop(e.rounds, got()); },
    onStop: function (r) { clearTimeout(wait); pAsk(r); },
    onTime: function (t) {   // dragged past a price: that card is a pass
      const miss = e.rounds.filter(function (r) { return !got()[r.id] && r !== now && t > r.at + .4; });
      if (miss.length) { save(ep, function (m) { miss.forEach(function (r) { m.got[r.id] = { pass: 1, p: r.p }; }); }); last = null; pWatch(); }
    },
    onState: function (s, t) {
      if (s === 'play') { if (now) { const r = now; if (t >= r.stop - .3) reveal(r, { pass: 1, p: r.p }); else { now = null; pWatch(); } } else if (!begun) pWatch(); begun = true; }
      if (s === 'end') pEnd();
    },
    onFail: function (w) { document.getElementById('screen').innerHTML = '<p>' + (w === 'offline' || w === 'slow' ? 'The video needs a connection.' : 'YouTube could not play this one here.') + '</p>'; if (!begun) panel.innerHTML = '<div class="mid">' + tv('flat', 96) + '<h1>No video right now.</h1><p>The daily five works without one.</p><a class="btn lime wide" href="#daily">Play the daily five</a></div>'; }
  });
  leave = function () { clearTimeout(wait); if (pl) pl.stop(); pl = null; };   // never plays in the background
  if (first) pReady(); else pEnd();
}

// ---- Daily five ----
function vDaily() {
  const day = fmt.day(), five = daily(deck, day); view.className = '';
  const st = store.get().days[day] || { got: {} }; let seen = null;
  const kept = Object.keys(st.got).length ? five.map(function (c) { return st.got[c.id] && st.got[c.id].p ? Object.assign({}, c, { p: st.got[c.id].p }) : c; }) : five;
  function got() { return (store.get().days[day] || { got: {} }).got; }
  function draw() {
    const g = got(), i = seen != null ? seen : kept.findIndex(function (c) { return !g[c.id]; }), t = tally(kept, g); top(t.called ? t.pts + ' of ' + t.called * 100 : '');
    if (i < 0) { end(); return; } const c = kept[i], bar = dots(kept.map(function (x) { return g[x.id]; }), i, 'Card ' + (i + 1) + ' of 5');
    if (seen == null) {
      face('wait');
      view.innerHTML = '<div class="day">' + bar + '<div class="mat">' + photo(c, 'big') + '<div><h1>' + esc(c.card) + '</h1><span>Card ' + (i + 1) + ' of today\u2019s 5. Going rate in ' + month(c.d) + '?</span></div></div>' + knobHTML(START) + '<button type="button" class="btn lime wide" id="lock">Lock it in</button></div>' + FOOT;
      const v = wireKnob(view, START); document.getElementById('lock').addEventListener('click', function () { const x = v(); store.update(function (d) { const y = d.days[day] || (d.days[day] = { got: {} }); y.got[c.id] = { g: x, s: score(x, c.p), p: c.p }; }); seen = i; draw(); window.scrollTo(0, 0); });
    } else {
      const x = g[c.id]; face(mood(x.s));
      view.innerHTML = '<div class="day">' + bar + '<div class="who">' + photo(c, 'thumb') + '<b>' + esc(c.card) + '</b></div>' + revealHTML(c, x, mood(x.s)) + '<button type="button" class="btn lime wide" id="next">' + (t.left ? 'Next card' : 'See your score') + '</button></div>' + FOOT;
      document.getElementById('next').addEventListener('click', function () { seen = null; draw(); window.scrollTo(0, 0); });
    }
  }
  function end() {
    const g = got(), t = tally(kept, g); face(mood(t.pts / 5)); store.update(function (d) { const y = d.days[day]; if (y && y.pts == null) y.pts = t.pts; });
    const done = store.get().days, s = streak(Object.fromEntries(Object.keys(done).filter(function (k) { return done[k].pts != null; }).map(function (k) { return [k, 1]; })), day);
    view.innerHTML = '<div class="day"><div class="sold"><div class="row between"><b class="lead">Today\u2019s five</b>' + tv(mood(t.pts / 5), 64) + '</div><div class="price">' + t.pts + '</div><span class="basis">of 500' + (s > 1 ? ', ' + s + ' days in a row' : '') + '. New five at midnight.</span></div><div class="two"><a class="btn lime" href="#rip">Play an episode</a><button type="button" class="btn soft" id="share">Share</button></div>' + listHTML(kept, g) + '</div>' + FOOT;
    document.getElementById('share').addEventListener('click', function () { share('Rip Along daily five, ' + fmt.date(day + 'T12:00') + '\n' + t.pts + ' of 500\n' + boxes(kept.map(function (c) { return g[c.id]; })), toast); });
  }
  if (!five.length) { view.innerHTML = '<div class="mid"><h1>No cards today.</h1></div>' + FOOT; return; }
  draw();
}

// ---- Scores ----
function vScores() {
  const d = store.get(), days = Object.keys(d.days).filter(function (k) { return d.days[k].pts != null; }).sort().reverse(), pts = days.map(function (k) { return d.days[k].pts; });
  face('ok'); top(''); view.className = '';
  const s = streak(Object.fromEntries(days.map(function (k) { return [k, 1]; })), fmt.day());
  view.innerHTML = '<div class="day"><h1 class="big-h">Your eye for a price</h1><div class="tiles"><div class="pts"><span>Day streak</span><b>' + s + '</b></div><div><span>Best five</span><b>' + (pts.length ? Math.max.apply(null, pts) : '\u2013') + '</b></div><div><span>Average</span><b>' + (pts.length ? Math.round(pts.reduce(function (a, b) { return a + b; }, 0) / pts.length) : '\u2013') + '</b></div></div><h2>Episodes</h2><div class="list">' +
    E.map(function (e) { const m = my(e.ep), t = tally(e.rounds, m.got), n = t.called + t.passed; return '<a class="li" href="#rip/' + e.ep + '"><span>Episode ' + e.ep + '<small>' + (n ? n + ' of ' + e.rounds.length + ' cards' : 'Not played yet') + (m.best ? ', best ' + m.best : '') + '</small></span><b>' + (n ? t.pts : '\u2013') + '</b></a>'; }).join('') + '</div>' +
    (days.length ? '<h2>Daily five</h2><div class="list">' + days.slice(0, 14).map(function (k) { return '<div class="li"><span>' + fmt.date(k + 'T12:00') + '</span><b>' + d.days[k].pts + '</b></div>'; }).join('') + '</div>' : '') + boxLine(box, d.box) +
    '<h2>Light or dark</h2><div id="look"></div><h2>What this page keeps</h2><p class="fine">Your guesses, scores and boxes stay in this browser. We don\u2019t get them, and there is nothing to sign in to. The video is YouTube\u2019s own player and loads only when you open an episode. By playing it you agree to the <a href="https://www.youtube.com/t/terms" rel="noopener" target="_blank">YouTube Terms of Service</a>. YouTube collects data as set out in the <a href="https://policies.google.com/privacy" rel="noopener" target="_blank">Google Privacy Policy</a>.</p><h2>How a price is picked</h2><p class="fine">Each price is the middle one of the eBay sales in the 30 days before the date shown. 100 points if you are within 2%, and 0 if you are five times off.</p><button type="button" class="btn soft wide" id="wipe">Clear my scores</button></div>' + FOOT;
  CompLook.mount(document.getElementById('look'));
  document.getElementById('wipe').addEventListener('click', function () { if (confirm('Clear every guess, score and box in this browser?')) { store.reset(); vScores(); toast('Cleared'); } });
}

function route() {
  if (leave) { leave(); leave = null; }
  const h = location.hash.slice(1).split('/'), t = ['rip', 'box', 'daily', 'scores'].indexOf(h[0]) < 0 ? 'rip' : h[0];
  document.querySelectorAll('nav.tabs a').forEach(function (a) { if (a.getAttribute('href') === '#' + t) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  face('wait'); top(''); if (t === 'box') leave = vBox({ B: box, view: view, store: store, face: face, top: top }); else if (t === 'daily') vDaily(); else if (t === 'scores') vScores(); else if (h[1]) vRip(h[1]); else vList();
}
window.addEventListener('hashchange', function () { route(); window.scrollTo(0, 0); });
// Tapping Episodes while in one goes back to the list (the hash is different, so this is a normal link).
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && /^#daily/.test(location.hash) && view.dataset.day && view.dataset.day !== fmt.day()) route(); view.dataset.day = fmt.day(); });
const get = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); }); };
Promise.all([get('data/episodes.json'), get('data/daily.json'), get('data/box.json')]).then(function (a) { E = a[0].episodes; deck = a[1]; box = a[2]; view.dataset.day = fmt.day(); route(); wireSwipe({ ignore: '.knob, .screen' }); wireZoom(); })
  .catch(function () { view.innerHTML = '<div class="mid"><h1>That did not load.</h1><p>Check your connection and try again.</p></div>'; });
registerSW('sw.js');
