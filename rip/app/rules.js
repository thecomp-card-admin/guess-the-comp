// Rip Along rules. Pure functions, no page access. Score and slider come from Guess the Comp.
export const LO = 0.25, HI = 1000;
export function stepAt(v, up) { return v < 5 || (v === 5 && !up) ? 0.25 : v < 20 || (v === 20 && !up) ? 0.5 : v < 50 || (v === 50 && !up) ? 1 : v < 200 || (v === 200 && !up) ? 5 : v < 500 || (v === 500 && !up) ? 10 : 25; }
export function nice(p) { const s = stepAt(p, true); return Math.round(p / s) * s; }
export function clamp(p) { return Math.min(HI, Math.max(LO, nice(p))); }
export function toPrice(x) { return nice(LO * Math.pow(HI / LO, Math.min(1, Math.max(0, x)))); }
export function toSlide(p) { return Math.log(Math.min(HI, Math.max(LO, p)) / LO) / Math.log(HI / LO); }
// 100 for within 2%, down to 0 at five times too high or too low.
export function score(guess, actual) {
  if (!(guess > 0) || !(actual > 0)) return 0;
  if (Math.abs(guess - actual) / actual <= 0.02 + 1e-9) return 100;
  return Math.max(0, Math.round(100 * (1 - Math.abs(Math.log(guess / actual)) / Math.log(5))));
}
export function off(guess, actual) { const p = Math.round(Math.abs(guess - actual) / actual * 100); return { pct: p + '%', label: p === 0 ? 'Off by' : guess > actual ? 'Too high by' : 'Too low by' }; }
export function mood(s) { return s == null ? 'wait' : s >= 70 ? 'happy' : s >= 40 ? 'ok' : 'flat'; }

// One episode's guesses: { roundId: { g, s } | { pass: 1 } }
export function tally(rounds, got) {
  const t = { pts: 0, called: 0, passed: 0, left: 0, max: rounds.length * 100 };
  rounds.forEach(function (r) { const x = (got || {})[r.id]; if (!x) t.left++; else if (x.pass) t.passed++; else { t.called++; t.pts += x.s; } });
  return t;
}
// The next card to stop for at time t. Cards already called or passed are skipped.
export function nextStop(rounds, got) { return rounds.find(function (r) { return !(got || {})[r.id]; }) || null; }
export function paysOff(e) { return e.worth >= e.paid; }
export function boxes(list) { return list.map(function (x) { return !x ? '\u2B1C' : x.pass ? '\u2B1C' : x.s >= 90 ? '\u{1F7E9}' : x.s >= 70 ? '\u{1F7E8}' : x.s >= 40 ? '\u{1F7E7}' : '\u{1F7E5}'; }).join(''); }

// ---- the daily five ----
export function seedOf(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; }
export function who(card) { return String(card).toLowerCase().split(/\s+/).slice(0, 2).join(' '); }
function addDay(d) { const p = d.split('-').map(Number), x = new Date(Date.UTC(p[0], p[1] - 1, p[2] + 1)); return x.toISOString().slice(0, 10); }
// Same five for everyone. Works forward from the first day and always takes the cards that have rested longest, so a card
// comes back only after the rest of the deck has had a turn. `tier` (dear, middle, cheap) and `since` (first day in the deck)
// never change once set, so adding a card or a new price leaves today and every past day alone.
export function daily(deck, day, size) {
  size = size || 5; if (day < deck.start) day = deck.start;
  const last = {}; let out = [], n = 0;
  for (let d = deck.start; ; d = addDay(d)) {
    n++; const pool = deck.cards.filter(function (c) { return c.since <= d; }); if (pool.length < size) return [];
    const rest = pool.slice().sort(function (a, b) { return (last[a.id] || 0) - (last[b.id] || 0) || seedOf(d + a.id) - seedOf(d + b.id); });
    out = []; const names = {}, take = function (c) { out.push(c); names[who(c.card)] = 1; }, free = function (c) { return out.indexOf(c) < 0 && !names[who(c.card)]; };
    const fresh = rest.slice(0, Math.max(size + 3, Math.ceil(pool.length * .4)));      // only well-rested cards can be dealt
    [0, 1, 2].forEach(function (t) { const c = fresh.find(function (x) { return x.tier === t && free(x); }); if (c) take(c); });
    fresh.concat(rest).forEach(function (c) { if (out.length < size && free(c)) take(c); });
    out.forEach(function (c) { last[c.id] = n; });
    if (d >= day) break;
  }
  return out.sort(function (a, b) { return seedOf(day + '/' + a.id) - seedOf(day + '/' + b.id); });
}
export function streak(days, today) {   // finished days in a row, ending today or yesterday
  const back = function (d) { const p = d.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2] - 1)).toISOString().slice(0, 10); };
  let d = days[today] ? today : back(today), n = 0; while (days[d]) { n++; d = back(d); } return n;
}
