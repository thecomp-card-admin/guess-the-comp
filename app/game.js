// Guess the Comp rules. Pure functions. A card can only be played if its price is a real comp:
// a sold median, a count, a date and a source.
export const ROUND = 5;
export const LO = 0.25, HI = 1000;
export function validComp(c) {
  return !!(c && Number(c.median) > 0 && Number(c.n) >= 1 && /^\d{4}-\d\d-\d\d$/.test(String(c.asof || '')) && String(c.source || '').trim());
}
// The Board can hold a newer 30-day median than the one said in the episode. The game asks about the newest.
export function newest(c) {
  const r = c && c.raw2; if (!r || !validComp(r) || (validComp(c) && !(r.asof > c.asof))) return c;
  return Object.assign({}, c, { median: r.median, n: r.n, asof: r.asof, source: r.source });
}
export function monthOf(asof) { const p = String(asof).split('-'); return ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(p[1]) - 1] + ' ' + p[0]; }
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function seedOf(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

// The slider moves in equal steps of proportion, so $1 to $2 is as wide as $100 to $200.
export function toPrice(x) { return nice(LO * Math.pow(HI / LO, Math.min(1, Math.max(0, x)))); }
export function toSlide(p) { return Math.log(Math.min(HI, Math.max(LO, p)) / LO) / Math.log(HI / LO); }
export function nice(p) { const s = p < 5 ? 0.25 : p < 20 ? 0.5 : p < 50 ? 1 : p < 200 ? 5 : p < 500 ? 10 : 25; return Math.round(p / s) * s; }

// 100 for within 2%, down to 0 at five times too high or too low.
export function score(guess, actual) {
  if (!(guess > 0) || !(actual > 0)) return 0;
  if (Math.abs(guess - actual) / actual <= 0.02) return 100;
  return Math.max(0, Math.round(100 * (1 - Math.abs(Math.log(guess / actual)) / Math.log(5))));
}
export function verdict(s) { return s >= 90 ? 'Nailed it' : s >= 70 ? 'Close' : s >= 40 ? 'Warm' : 'Way off'; }
export function offBy(guess, actual) { const p = Math.round(Math.abs(guess - actual) / actual * 100); return p === 0 ? 'Spot on' : p + '% too ' + (guess > actual ? 'high' : 'low'); }

// Deal a round with a spread: one card from the top of the range, two from the middle, the rest from
// the cheap end, then shuffled. Two cards of the same player never share a round.
export function deal(comps, seed, size, skip) {
  size = size || ROUND; const r = rng(seed), no = skip || {};
  let pool = comps.filter(function (c) { return validComp(c) && !no[c.id]; });
  if (pool.length < size) pool = comps.filter(validComp);
  if (pool.length < size) return null;
  const s = pool.slice().sort(function (a, b) { return b.median - a.median || (a.id < b.id ? -1 : 1); });
  const a = Math.max(1, Math.ceil(s.length * 0.18)), b = Math.max(a + 2, Math.ceil(s.length * 0.5));
  const bands = [s.slice(0, a), s.slice(a, b), s.slice(b)], plan = [0, 1, 2, 1, 2, 2, 1, 2].slice(0, size), out = [], who = {};
  plan.forEach(function (k) {
    const free = function (l) { return l.filter(function (c) { return out.indexOf(c) < 0 && !who[player(c)]; }); };
    let l = free(bands[k]); if (!l.length) l = free(s); if (!l.length) l = s.filter(function (c) { return out.indexOf(c) < 0; });
    const c = l[Math.floor(r() * l.length)]; out.push(c); who[player(c)] = 1;
  });
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = out[i]; out[i] = out[j]; out[j] = t; }
  return out;
}
export function player(c) { return String(c.card).toLowerCase().split(/\s+/).slice(0, 2).join(' '); }

export function card(c) { return { id: c.id, card: c.card, product: c.product || '', guess: null, score: null, comp: { id: c.id, median: c.median, n: c.n, asof: c.asof, source: c.source } }; }
export function total(r) { return r.cards.reduce(function (s, c) { return s + (c.score || 0); }, 0); }
export function done(r) { return r.cards.every(function (c) { return c.score != null; }); }
export function shareText(r, label) {
  return 'Guess the Comp, ' + label + '\n' + total(r) + ' of ' + r.cards.length * 100 + '\n' +
    r.cards.map(function (c) { return c.score >= 90 ? '\u{1F7E9}' : c.score >= 70 ? '\u{1F7E8}' : c.score >= 40 ? '\u{1F7E7}' : '\u{1F7E5}'; }).join('');
}
export function roundOut(r) {
  const cards = r.cards.map(function (c) { return { card: c.card, product: c.product, guess: c.guess, score: c.score, price: validComp(c.comp) ? '$' + Number(c.comp.median).toFixed(2) : '[NEED COMP]', comp: validComp(c.comp) ? { median: c.comp.median, n: c.comp.n, asof: c.comp.asof, source: c.comp.source, board_id: c.comp.id || '' } : null }; });
  return { round: r.id, kind: r.kind, episode: r.episode || '', played: r.made, score: done(r) ? total(r) : null, cards: cards, oldest_comp: cards.reduce(function (m, c) { return c.comp && (!m || c.comp.asof < m) ? c.comp.asof : m; }, ''), on_screen_ok: cards.length > 0 && cards.every(function (c) { return c.comp; }) };
}
// A 30-day median goes stale after 30 days: re-check it before it goes in a video.
export function stale(c, today) { return (Date.parse(today) - Date.parse(c.asof)) / 864e5 > 30; }
