// Guess the Comp: storage, sync and actions.
import { createStore } from './kit/store.js';
import { createAccount } from './kit/account.js';
import { createSync } from './kit/sync.js';
import { fmt } from './kit/fmt.js';
import { SUPABASE } from './config.js';
import { ROUND, card, deal, done, score, seedOf, total, validComp } from './app/game.js';
import { readFeed, readPics } from './app/feed.js';

export const APP_VER = '0.3.0';
export function defaults() { return { set: {}, feed: { gen: '' }, rounds: [], comps: [] }; }
export const store = createStore({ app: 'guess-the-comp', schema: 1, defaults: defaults(), migrate: {}, demoSeedUrl: new URL('./demo/seed.json', import.meta.url).href });
export function toRecords(d) {
  const o = [{ store: 'set', id: 'main', data: d.set }, { store: 'set', id: 'feed', data: d.feed }];
  // The copy with more cards answered wins, so opening the day's five on the Echo can never wipe a round finished on the phone.
  d.rounds.forEach(function (r) { o.push({ store: 'round', id: r.id, data: r, u: r.cards.filter(function (c) { return c.score != null; }).length * 1e13 + (r.mod || r.made) }); }); d.comps.forEach(function (c) { o.push({ store: 'comp', id: c.id, data: c }); });
  return o;
}
export function applyRecord(d, s, id, v) {
  if (s === 'set') { if (v && id === 'main') d.set = v; else if (v && id === 'feed') d.feed = v; return; }
  const k = { round: 'rounds', comp: 'comps' }[s]; if (!k) return;
  const i = d[k].findIndex(function (r) { return String(r.id) === id; });
  if (v == null) { if (i >= 0) d[k].splice(i, 1); } else if (i >= 0) d[k][i] = v; else d[k].push(v);
}
export const acct = createAccount(SUPABASE);
export const sync = createSync({ acct: acct, store: store, app: 'guess-the-comp', appVer: APP_VER, toRecords: toRecords, apply: applyRecord, empty: defaults });
export function hasUserData() { return store.get().rounds.length > 0; }

let shipped = [], pics = {}; export let goal = 0;
export const ready = store.ready.then(function () {
  if (store.demo) return;    // demo plays made-up cards only
  const get = function (f) { return fetch(new URL(f, import.meta.url).href).then(function (r) { return r.text(); }); };
  return Promise.all([
    get('./data/comps.json').then(function (t) { const f = readFeed(t); if (f.ok) shipped = f.comps; }).catch(function () {}),
    get('./data/pics.json').then(function (t) { const f = readPics(t); pics = f.pics; goal = f.goal; }).catch(function () {})
  ]);
});
export function pic(id) { const p = pics[id]; return p ? { src: new URL('./' + p.file, import.meta.url).href, w: p.w, h: p.h } : null; }
// Only cards with a real picture are dealt. Demo cards are made up, so they keep the drawing.
function pictured(l) { return store.demo ? l : l.filter(function (c) { return pics[c.id]; }); }
export function deckSize() { return pictured(shippedPool()).length; }
function preload(r) { if (r) r.cards.forEach(function (c) { const p = pic(c.id); if (p) new Image().src = p.src; }); return r; }
// Every card you can play: the ones shipped with the app, with your own feed on top.
export function pool() { const m = {}; shipped.concat(store.get().comps).forEach(function (c) { if (validComp(c)) m[c.id] = c; }); return Object.keys(m).map(function (k) { return m[k]; }); }
export function shippedPool() { return store.demo ? pool() : shipped; }

function save(r) { r.mod = Date.now(); store.update(function (d) { const i = d.rounds.findIndex(function (x) { return x.id === r.id; }); if (i >= 0) d.rounds[i] = r; else d.rounds.push(r); }); return r; }
export function round(id) { return store.get().rounds.find(function (r) { return r.id === id; }) || null; }
export function removeRound(id) { store.update(function (d) { d.rounds = d.rounds.filter(function (r) { return r.id !== id; }); }); }
// The day's five are dealt from the shipped cards only, so every phone and the Echo get the same ones.
export function daily(day) {
  day = day || fmt.day(); const id = 'd-' + day, r = round(id); if (r) return preload(r);
  const c = deal(pictured(shippedPool()), seedOf('gtc ' + day), ROUND); return c ? preload(save({ id: id, kind: 'daily', day: day, made: Date.now(), cards: c.map(card) })) : null;
}
export function extra() {
  const seen = {}; store.get().rounds.slice(-3).forEach(function (r) { r.cards.forEach(function (c) { seen[c.id] = 1; }); });
  const n = Date.now(), c = deal(pictured(pool()), n % 4294967291, ROUND, seen); return c ? preload(save({ id: 'x-' + n.toString(36) + Math.random().toString(36).slice(2, 5), kind: 'extra', made: n, cards: c.map(card) })) : null;
}
export function newShort(size) {
  const used = {}; store.get().rounds.forEach(function (r) { if (r.kind === 'short') r.cards.forEach(function (c) { used[c.id] = 1; }); });
  const n = Date.now(), c = deal(pictured(pool()), n % 4294967291, size, used); return c ? save({ id: 's-' + n.toString(36) + Math.random().toString(36).slice(2, 5), kind: 'short', episode: '', made: n, cards: c.map(card) }) : null;
}
export function guess(id, i, g) { const r = JSON.parse(JSON.stringify(round(id))); if (!r || r.cards[i].score != null) return r; r.cards[i].guess = g; r.cards[i].score = score(g, r.cards[i].comp.median); return save(r); }
export function editRound(id, p) { return save(Object.assign({}, round(id), p)); }
export function swapCard(id, i, c) { const r = JSON.parse(JSON.stringify(round(id))); r.cards[i] = card(c); return save(r); }
export function loadFeed(t) { const f = readFeed(t); if (f.ok) store.update(function (d) { d.comps = f.comps.map(function (c) { return { id: c.id, card: c.card, product: c.product, median: c.median, n: c.n, asof: c.asof, source: c.source }; }); d.feed = { gen: f.gen }; }); return f; }
export function stats() {
  const p = store.get().rounds.filter(function (r) { return r.kind !== 'short' && done(r); });
  let streak = 0, day = fmt.day(); const days = {}; p.forEach(function (r) { if (r.kind === 'daily') days[r.day] = 1; });
  if (!days[day]) day = fmt.addDays(day, -1); while (days[day]) { streak++; day = fmt.addDays(day, -1); }
  return { played: p.length, best: p.reduce(function (m, r) { return Math.max(m, total(r)); }, 0), avg: p.length ? Math.round(p.reduce(function (s, r) { return s + total(r); }, 0) / p.length) : 0, streak: streak };
}
