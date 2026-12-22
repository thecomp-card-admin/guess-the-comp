// Phone screens: Play · Scores · Shorts · Data.
import * as A from '../app.js';
import { mountPlay, art, endList, esc, basis, thumb } from './play.js';
import { done, roundOut, shareText, stale, total } from './game.js';
import { findComps } from './feed.js';
import { face, pinch } from './pinch.js';
import { fmt } from '../kit/fmt.js';
import { mountBackup, demoBanner, toast } from '../kit/backup.js';
import { registerSW, wireInstall, wireOnline } from '../kit/pwa.js';
import { wireSwipe } from '../kit/swipe.js';
import { mountAccount, mountSyncChip } from '../kit/account-ui.js';

const store = A.store, $ = function (id) { return document.getElementById(id); }, view = $('view'), TABS = ['play', 'scores', 'shorts', 'data'];
let cur = '', busy = false;
function label(r) { return r.kind === 'daily' ? fmt.date(r.day + 'T12:00') : 'practice round'; }

function vPlay() {
  let r = cur ? A.round(cur) : null; if (!r) { r = A.daily(); cur = r ? r.id : ''; }
  if (!r) { view.innerHTML = '<section class="card"><h1>Not enough cards yet</h1><p>A round needs five cards with a dated sold price. Load the comps feed in Data.</p></section>'; return; }
  busy = true;
  mountPlay(view, r.id, { onEnd: function (x) {
    busy = false; const s = A.stats();
    view.innerHTML = '<section class="block mint" style="margin-top:1.5rem">' + pinch(face(total(x) / x.cards.length), true) + '<p>' + (x.kind === 'daily' ? "Today's five" : 'Practice round') + '</p><div class="tag">' + total(x) + '</div><p>out of ' + x.cards.length * 100 + (total(x) >= s.best && s.played > 1 ? ', your best yet' : '') + '</p></section><section><div class="row wrap gap"><button class="btn" id="again">Play another five</button><button class="btn ghost" id="share">Share</button></div></section><section class="card rows">' + endList(x) + '</section>';
    $('again').addEventListener('click', function () { const n = A.extra(); if (n) { cur = n.id; vPlay(); window.scrollTo(0, 0); } });
    $('share').addEventListener('click', function () { const t = shareText(x, label(x)); if (navigator.share) navigator.share({ text: t }).catch(function () {}); else navigator.clipboard.writeText(t).then(function () { toast('Copied'); }).catch(function () { toast(t); }); });
  } });
}
function vScores() {
  const s = A.stats(), p = store.get().rounds.filter(function (r) { return r.kind !== 'short' && done(r); }).sort(function (a, b) { return b.made - a.made; });
  view.innerHTML = '<section class="card"><h1>Your eye for a price</h1><div class="nums"><div><b>' + s.best + '</b><span>Best</span></div><div><b>' + s.avg + '</b><span>Average</span></div><div><b>' + s.played + '</b><span>Rounds</span></div><div><b>' + s.streak + '</b><span>Day streak</span></div></div></section>' + (p.length ? '<section class="card rows">' + p.slice(0, 30).map(function (r) { return '<div class="r"><span>' + (r.kind === 'daily' ? "Day's five" : 'Practice') + '<small>' + fmt.date(r.made) + '</small></span><b>' + total(r) + '</b></div>'; }).join('') + '</section>' : '<section class="card"><p class="muted">Finish a round and it shows up here.</p></section>');
}
// Shorts: a set of cards to put on screen. Shows only sourced comps, and saves the script data for the export.
function vShorts() {
  const l = store.get().rounds.filter(function (r) { return r.kind === 'short'; }).sort(function (a, b) { return b.made - a.made; });
  view.innerHTML = '<section class="card"><h1>Build a Short</h1><p>Deals cards with a spread of prices that have not been in a Short yet. Swap any you do not like, then film it.</p><div class="row wrap gap"><button class="btn" data-new="3">3 cards</button><button class="btn ghost" data-new="5">5 cards</button></div></section>' +
    l.map(function (r) { return '<section class="card rows" data-r="' + r.id + '"><div class="row between gap"><h2 style="margin:0">' + esc(r.episode || 'Untitled Short') + '</h2><small>' + fmt.date(r.made) + '</small></div>' + r.cards.map(function (c, i) { return '<div class="r">' + thumb(c) + '<span>' + esc(c.card) + '<small>' + fmt.money(c.comp.median) + ' · ' + basis(c.comp) + (stale(c.comp, fmt.day()) ? '<br><span class="warn">Over 30 days old. Re-check before posting.</span>' : '') + '</small></span><button class="btn ghost" data-swap="' + i + '">Swap</button></div>'; }).join('') + '<div class="row wrap gap" style="margin-top:.75rem"><button class="btn" data-film>Film it</button><button class="btn ghost" data-name>Name it</button><button class="btn ghost" data-json' + (store.demo ? ' disabled' : '') + '>Download script data</button><button class="btn ghost danger" data-rm>Delete</button></div></section>'; }).join('');
  view.querySelectorAll('[data-new]').forEach(function (b) { b.addEventListener('click', function () { if (!A.newShort(Number(b.dataset.new))) toast('Not enough sourced cards for that', true); vShorts(); }); });
  view.querySelectorAll('[data-r]').forEach(function (s) {
    const id = s.dataset.r;
    s.addEventListener('click', function (e) {
      const b = e.target.closest('button'); if (!b) return; const r = A.round(id);
      if (b.dataset.swap != null) swap(id, Number(b.dataset.swap));
      else if (b.hasAttribute('data-film')) film(r);
      else if (b.hasAttribute('data-name')) { const n = prompt('Short name or episode id', r.episode || ''); if (n != null) { A.editRound(id, { episode: n.trim().slice(0, 80) }); vShorts(); } }
      else if (b.hasAttribute('data-rm')) { if (confirm('Delete this Short?')) { A.removeRound(id); vShorts(); } }
      else if (b.hasAttribute('data-json') && !store.demo) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ schema: 'guess-the-comp/rounds', v: 1, gen: new Date().toISOString(), rounds: [roundOut(r)] }, null, 2)], { type: 'application/json' })); a.download = 'guess-the-comp.json'; document.body.appendChild(a); a.click(); a.remove(); }
    });
  });
}
function swap(id, i) {
  const s = document.createElement('div'); s.className = 'acct-sheet'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-label', 'Swap card'); s.setAttribute('data-noswipe', '');
  s.innerHTML = '<div class="acct-box card rows"><div class="row between"><h2 style="margin:0">Swap in</h2><button class="btn ghost" data-x>Close</button></div><label class="small">Find a card<input type="search" style="width:100%" placeholder="Player or card #"></label><div data-l></div></div>';
  document.body.appendChild(s); const have = {}; A.round(id).cards.forEach(function (c) { have[c.id] = 1; });
  const list = function (q) { const p = A.pool().filter(function (c) { return !have[c.id]; }); return (q ? findComps(p, q, 12) : p.sort(function (a, b) { return b.median - a.median; }).slice(0, 12)); };
  const draw = function (q) { s.querySelector('[data-l]').innerHTML = list(q).map(function (c) { return '<div class="r">' + thumb(c) + '<span>' + esc(c.card) + '<small>' + (A.pic(c.id) || store.demo ? '' : 'No picture yet · ') + fmt.money(c.median) + ' · ' + basis(c) + '</small></span><button class="btn ghost" data-c="' + esc(c.id) + '">Use</button></div>'; }).join('') || '<p class="muted">No sourced card like that.</p>'; }; draw('');
  s.querySelector('input').addEventListener('input', function (e) { draw(e.target.value); });
  s.addEventListener('click', function (e) { const b = e.target.closest('[data-c]'); if (b) { A.swapCard(id, i, A.pool().find(function (c) { return c.id === b.dataset.c; })); s.remove(); vShorts(); } else if (e.target === s || e.target.closest('[data-x]')) s.remove(); });
}
// Clean full-screen cards for a screen recording: name, tap, price, tap. Nothing else on screen.
function film(r) {
  const f = document.createElement('div'); f.className = 'film'; f.setAttribute('data-noswipe', ''); f.tabIndex = 0; f.setAttribute('role', 'button'); f.setAttribute('aria-label', 'Tap for the next step');
  document.body.appendChild(f); let i = 0, open = false;
  const draw = function () { const c = r.cards[i]; f.classList.toggle('open', open); f.innerHTML = (store.demo ? '<div class="demo-banner">Demo cards</div>' : '') + '<div class="steps">' + r.cards.map(function (x, k) { return '<i class="' + (k < i ? 'on' : k === i ? 'now' : '') + '"></i>'; }).join('') + '</div><div class="mid">' + (A.pic(c.id) ? art(c, i) : '') + '<b>' + esc(c.card) + '</b><span class="muted">' + esc(c.product) + '</span><div class="tag">' + (open ? fmt.money(c.comp.median) : '$ ?') + '</div><span class="small muted" style="min-height:1.5em">' + (open ? basis(c.comp) : '') + '</span></div>'; };
  const go = function () { if (!open) open = true; else { open = false; i++; if (i >= r.cards.length) { f.remove(); return; } } draw(); };
  f.addEventListener('click', go); f.addEventListener('keydown', function (e) { if (e.key === 'Escape') f.remove(); else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); go(); } }); draw(); f.focus();
}
function vData() {
  const d = store.get();
  view.innerHTML = '<section class="card"><h1>Cards in play</h1><p><b>' + fmt.plural(A.pool().length, 'card') + '</b> with a dated sold price' + (d.comps.length ? ', ' + d.comps.length + ' from your feed (' + fmt.date(d.feed.gen.slice(0, 10) + 'T12:00') + ')' : '') + '.' + (store.demo ? '' : ' <b>' + A.deckSize() + ' of ' + A.goal + '</b> are in the deck with our own picture.') + '</p><label class="btn">Load feed file<input type="file" id="feed" accept="application/json,.json" hidden></label><p class="small muted">The day\'s five always come from the cards shipped with the app. Your feed adds cards to practice rounds and Shorts.</p></section><section class="card"><h2>Light or dark</h2><div id="look"></div><p class="small muted" style="margin:.5rem 0 0">Auto follows this device. On the Echo it also goes dark from 9 PM to 6 AM.</p></section><section class="card"><h2>Account and sync</h2><div id="account"></div></section><section class="card"><h2>Backup</h2><div id="backup"></div></section><section class="card"><p class="small"><a href="echo/">Echo version</a> · <a href="?demo=1">Demo cards</a> · <a href="./">Real cards</a></p></section>';
  $('feed').addEventListener('change', function (e) { const f = e.target.files && e.target.files[0]; if (f) f.text().then(function (t) { const r = A.loadFeed(t); toast(r.ok ? fmt.plural(r.comps.length, 'card') + ' loaded' + (r.bad ? ', ' + r.bad + ' skipped with no source' : '') : r.error, !r.ok); if (r.ok) vData(); }); });
  CompLook.mount($('look')); mountAccount($('account'), A.acct, A.sync, { store: store, hasData: A.hasUserData, demo: store.demo }); mountBackup($('backup'), store, { onImport: vData });
}
function route() {
  let t = location.hash.slice(1); if (TABS.indexOf(t) < 0) t = 'play'; busy = false;
  document.querySelectorAll('nav.tabs a').forEach(function (a) { if (a.getAttribute('href') === '#' + t) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  ({ play: vPlay, scores: vScores, shorts: vShorts, data: vData })[t]();
}
window.addEventListener('hashchange', function () { route(); window.scrollTo(0, 0); });
demoBanner(store); wireInstall($('install')); wireOnline($('net')); registerSW('sw.js'); wireSwipe({ ignore: '.knob, .film' });
A.ready.then(function () {
  route(); mountSyncChip($('syncChip'), A.acct, A.sync, { store: store, hasData: A.hasUserData, demo: store.demo });
  A.sync.on(function (s) { if (s.state === 'ok' && s.changed && !busy && !document.querySelector('.acct-sheet, .film') && !/INPUT/.test((document.activeElement || {}).tagName || '')) route(); });
  A.sync.start();
});
