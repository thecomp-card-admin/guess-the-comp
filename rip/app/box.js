// Rip a box: the odds. Pure functions, no page access. Every number comes from data/box.json (Topps' own sheet, hobby column).
// Two kinds of roll:
//  - inserts and foils: each pack is its own roll, at the odds on the sheet
//  - autos and relics: Topps promises one in every box, and their rows on the sheet add up to 1.098 a box. So every box gets one, 9.8% get a second,
//    and which one it is follows the sheet. Rolled pack by pack instead, 1 box in 3 would have none
export function prep(B) {
  const by = {}; B.rows.forEach(function (r) { by[r.id] = r; });
  const hits = B.rows.filter(function (r) { return isHit(r); }), rest = B.rows.filter(function (r) { return !isHit(r); });
  let s = 0; const cum = hits.map(function (r) { return s += 1 / r.o; }), in_ = B.chase.ids.reduce(function (t, i) { return t + 1 / by[i].o; }, 0);
  const extra = s * B.packs - 1, q = in_ / s;
  return { B: B, by: by, hits: hits, rest: rest, cum: cum, sum: s, extra: extra, chase: new Set(B.chase.ids), pChase: 1 - (1 - q) * (1 - extra * q) };
}
export function isHit(r) { return r.k === 'auto' || r.k === 'relic'; }
export function rng(seed) { let s = seed | 0; return function () { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function oneHit(P, rnd) { const x = rnd() * P.sum; let a = 0, b = P.cum.length - 1; while (a < b) { const m = a + b >> 1; if (P.cum[m] > x) b = m; else a = m + 1; } return P.hits[a]; }
function hitsIn(P, rnd) { return rnd() < P.extra ? 2 : 1; }
// One box: 20 packs, each a list of card ids from common to rare. What is left of the 12 is base cards.
export function openBox(P, rnd) {
  const B = P.B, packs = Array.from({ length: B.packs }, function () { return P.rest.filter(function (r) { return rnd() < 1 / r.o; }); });
  for (let k = hitsIn(P, rnd); k > 0; k--) packs[Math.floor(rnd() * B.packs)].push(oneHit(P, rnd));
  return packs.map(function (p) { return p.sort(function (a, b) { return a.o - b.o; }).slice(-B.cards).map(function (r) { return r.id; }); });
}
export function all(P, packs) { return packs.reduce(function (t, p) { return t.concat(p); }, []).map(function (i) { return P.by[i]; }); }
export function rarest(P, packs) { return all(P, packs).reduce(function (m, r) { return !m || r.o > m.o ? r : m; }, null); }
export function hitCount(P, packs) { return all(P, packs).filter(isHit).length; }
export function spent(B, packs) { return Math.round(packs * B.paid / B.packs * 100) / 100; }
// n made-up people open the same box. Same roll as openBox, without keeping the cards: the odds of each one's rarest card.
export function crowd(P, n, rnd) {
  const out = [], B = P.B, rare = P.rest.map(function (r) { return { o: r.o, p: 1 - Math.pow(1 - 1 / r.o, B.packs) }; }).sort(function (a, b) { return b.o - a.o; });
  for (let i = 0; i < n; i++) { const k = hitsIn(P, rnd); let m = 0; for (let j = 0; j < k; j++) m = Math.max(m, oneHit(P, rnd).o); for (let j = 0; j < rare.length && rare[j].o > m; j++) if (rnd() < rare[j].p) m = rare[j].o; out.push({ best: m, hits: k }); }
  return out;
}
export function rank(people, o) { const r = { more: 0, same: 0, less: 0, two: 0 }; people.forEach(function (x) { r[x.best > o ? 'more' : x.best === o ? 'same' : 'less']++; if (x.hits > 1) r.two++; }); return r; }
// Whole boxes until one has the auto. Returns how many more boxes, the pack it was in and which version.
export function chase(P, rnd) {
  for (let n = 1; ; n++) for (let k = hitsIn(P, rnd); k > 0; k--) { const r = oneHit(P, rnd); if (P.chase.has(r.id)) return { boxes: n, pack: 1 + Math.floor(rnd() * P.B.packs), id: r.id }; }
}
export function byBox(P, n) { return 1 - Math.pow(1 - P.pChase, n); }
export function boxesFor(P, share) { let n = 1; while (byBox(P, n) < share) n++; return n; }
// Of n made-up people, how many had it by box b.
export function crowdChase(P, n, b, rnd) { let k = 0; for (let i = 0; i < n; i++) if (Math.ceil(Math.log(1 - rnd()) / Math.log(1 - P.pChase)) <= b) k++; return k; }
export function packs1in(P) { return 1 / P.B.chase.ids.reduce(function (t, i) { return t + 1 / P.by[i].o; }, 0); }
export function whole(n) { return Math.round(n).toLocaleString('en-US'); }
