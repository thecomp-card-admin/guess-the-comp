// Shared pieces: the TV, the slider, the reveal, the card photo.
import { clamp, off, stepAt, toPrice, toSlide } from './rules.js';
import { fmt } from '../kit/fmt.js';
import { saveProblem } from '../kit/merge.js';
export function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
const FACE = {
  wait: '<path d="M15.5 19.5V26.5M24.5 19.5V26.5" stroke-width="4"/>',
  happy: '<path d="M12 22Q14.5 18.500 17 22M23 22Q25.500 18.500 28 22" stroke-width="2.600"/><path d="M16 25Q20 29.500 24 25Z" fill="currentColor" stroke="none"/>',
  ok: '<path d="M14.500 20V22.500M25.500 20V22.500" stroke-width="3.400"/><path d="M16.500 27H23.500" stroke-width="2.400"/>',
  flat: '<path d="M12.500 21.500H17M23 21.500H27.500" stroke-width="2.600"/><path d="M17 28Q20 25 23 28" stroke-width="2.400"/>'
};
// The TV: pause bars for eyes while it waits, smiles when you were close.
export function tv(face, size) { return '<svg class="tv" width="' + size + '" height="' + size + '" viewBox="0 0 40 40" aria-hidden="true"><path class="tv-ant" d="M13 3 20 10 27 3"/><rect class="tv-body" x="2" y="9" width="36" height="28" rx="9"/><rect class="tv-glass" x="7" y="14" width="26" height="18" rx="5"/><g class="tv-face" fill="none" stroke="currentColor" stroke-linecap="round">' + FACE[face] + '</g></svg>'; }
export function month(d) { return new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); }
export function basis(r) { return (r.n === 2 ? 'Middle of 2' : 'Middle price of ' + r.n) + ' eBay sales, 30 days to ' + fmt.date(r.d + 'T12:00'); }
// Tap a card photo to see it as big as the screen.
export function wireZoom() {
  const open = function (i) { const d = document.createElement('dialog'); d.className = 'zoom'; d.innerHTML = '<img src="' + esc(i.getAttribute('src')) + '" alt="' + esc(i.alt) + '"><button type="button" class="btn lime">Close</button>'; const shut = function () { d.close(); }; d.addEventListener('click', shut); d.addEventListener('close', function () { d.remove(); }); document.body.appendChild(d); d.showModal(); };
  document.addEventListener('click', function (e) { const i = e.target.closest && e.target.closest('img[data-zoom]'); if (i) open(i); });
}
export function photo(r, cls) { return r.pic ? '<img data-zoom class="' + cls + (r.w > r.h ? ' wide' : '') + '" src="' + esc(r.pic) + '" width="' + r.w + '" height="' + r.h + '" alt="' + esc(r.card) + '">' : ''; }
export function money(v) { return fmt.money(v); }
export function dots(list, now, label) { return '<div class="dots" role="img" aria-label="' + esc(label) + '">' + list.map(function (x, i) { return '<i class="' + (i === now ? 'now' : x ? 'on' : '') + '"></i>'; }).join('') + '</div>'; }

export function knobHTML(v) {
  return '<div class="amount" data-g aria-live="polite">' + money(v) + '</div><div class="knob"><button type="button" class="round" data-by="0" aria-label="Lower">\u2212</button><input type="range" min="0" max="1000" value="' + Math.round(toSlide(v) * 1000) + '" aria-label="Your guess" aria-valuetext="' + money(v) + '"><button type="button" class="round" data-by="1" aria-label="Higher">+</button></div>';
}
export function wireKnob(el, v, on) {
  const g = el.querySelector('[data-g]'), s = el.querySelector('input[type=range]');
  const put = function () { g.textContent = money(v); g.dataset.n = g.textContent.length; s.setAttribute('aria-valuetext', money(v)); if (on) on(v); }; put();
  s.addEventListener('input', function () { v = clamp(toPrice(s.value / 1000)); put(); });
  el.querySelectorAll('[data-by]').forEach(function (b) { b.addEventListener('click', function () { const up = b.dataset.by === '1'; v = clamp(v + (up ? 1 : -1) * stepAt(v, up)); s.value = Math.round(toSlide(v) * 1000); put(); }); });
  return function () { return v; };
}
export function revealHTML(r, x, mood) {
  const o = x.pass ? null : off(x.g, r.p), t = money(r.p);
  return '<div class="sold"><div class="row between"><b class="lead">It sold for</b>' + tv(mood, 64) + '</div><div class="price" data-n="' + t.length + '">' + t + '</div><span class="basis">' + basis(r) + (r.now ? '. By ' + fmt.date(r.now.d + 'T12:00') + ' it was ' + money(r.now.p) + '.' : '') + '</span></div>' +
    (x.pass ? '<div class="tiles one"><div><span>You passed on this one</span></div></div>' : '<div class="tiles"><div><span>You said</span><b>' + money(x.g) + '</b></div><div><span>' + o.label + '</span><b>' + o.pct + '</b></div><div class="pts"><span>Points</span><b>' + x.s + '</b></div></div>');
}
export function listHTML(rounds, got) { return '<div class="list">' + rounds.map(function (r) { const x = got[r.id]; return '<div class="li">' + (r.pic ? photo(r, 'thumb') : '<i class="thumb none"></i>') + '<span>' + esc(r.card) + '<small>' + (!x ? 'Not played' : (x.p ? money(x.p) : money(r.p)) + (x.pass ? ', you passed' : ', you said ' + money(x.g))) + '</small></span><b>' + (x && !x.pass ? x.s : '\u2013') + '</b></div>'; }).join('') + '</div>'; }
export function share(text, say) { const go = location.hostname === 'thecomptv.com' ? text + '\n' + location.origin + location.pathname : text; if (navigator.share) navigator.share({ text: go }).catch(function () {}); else navigator.clipboard.writeText(go).then(function () { say('Copied. Paste it anywhere.'); }).catch(function () { say(go); }); }
export function toast(t) { t = saveProblem(1500) || t; const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3000); }
export const FOOT = '<footer class="foot">Prices are dated eBay sold prices, not a value guide. Not affiliated with eBay, Topps, Panini, YouTube or any league.</footer>';
