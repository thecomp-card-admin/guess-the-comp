// The round itself, shared by the phone and the Echo.
import * as A from '../app.js';
import { monthOf, nice, offBy, toPrice, toSlide, total, verdict } from './game.js';
import { cardArt, face, pinch } from './pinch.js';
import { fmt } from '../kit/fmt.js';
export function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
export function basis(c) { return fmt.date(c.asof + 'T12:00') + ' · ' + c.n + ' sold · ' + esc(c.source); }

// Our photo of the card, or the drawing when there is none (demo cards, rounds from before pictures).
export function art(c, i) { const p = A.pic(c.id); return p ? '<img class="shot' + (p.w > p.h ? ' wide' : '') + '" src="' + esc(p.src) + '" width="' + p.w + '" height="' + p.h + '" alt="' + esc(c.card) + '">' : cardArt(i); }
export function thumb(c) { const p = A.pic(c.id); return p ? '<img class="thumb" src="' + esc(p.src) + '" width="' + p.w + '" height="' + p.h + '" alt="" loading="lazy">' : ''; }

// mode: { wide: true on the Echo, onEnd(round) draws the finished screen }
export function mountPlay(el, id, mode) {
  let shown = -1;
  function steps(r, i) { return '<div class="steps" role="img" aria-label="Card ' + (i + 1) + ' of ' + r.cards.length + '">' + r.cards.map(function (c, k) { return '<i class="' + (k === i ? 'now' : k < i ? 'on' : '') + '"></i>'; }).join('') + '</div>'; }
  function top(r, i) { return mode.wide ? '<div class="top">' + steps(r, i) + '<button class="look-btn" id="lookBtn"></button></div>' : steps(r, i); }
  function wired() { const b = el.querySelector('#lookBtn'); if (b) CompLook.button(b); }
  function draw() {
    const r = A.round(id); if (!r) return;
    let i = shown >= 0 ? shown : r.cards.findIndex(function (c) { return c.score == null; });
    if (i < 0) { mode.onEnd(r); return; }
    const c = r.cards[i], real = !!A.pic(c.id), name = '<div class="card what' + (real ? ' real' : '') + '">' + art(c, i) + '<div><b>' + esc(c.card) + '</b><span>' + esc(c.product) + '</span></div></div>';
    if (shown < 0) {
      el.innerHTML = '<div class="play' + (real ? ' has-shot' : '') + '">' + top(r, i) + name + '<div class="block clay">' + pinch('think') + '<div class="muted">Going rate in ' + monthOf(c.comp.asof).replace(/^(\w{3})\w*/, '$1') + '?</div><div class="tag" id="g" aria-live="polite">$10.00</div></div><div class="knob"><button class="btn ghost" type="button" data-by="-1" aria-label="Lower">−</button><input type="range" id="s" min="0" max="1000" value="' + Math.round(toSlide(10) * 1000) + '" aria-label="Your guess"><button class="btn ghost" type="button" data-by="1" aria-label="Higher">+</button></div><div class="foot"><button class="btn" type="button" id="lock">Lock it in</button></div></div>'; wired();
      const s = el.querySelector('#s'), g = el.querySelector('#g'); let v = 10;
      const put = function () { g.textContent = fmt.money(v); g.dataset.n = g.textContent.length; s.setAttribute('aria-valuetext', fmt.money(v)); }; put();
      s.addEventListener('input', function () { v = toPrice(s.value / 1000); put(); });
      el.querySelectorAll('[data-by]').forEach(function (b) { b.addEventListener('click', function () { const d = Number(b.dataset.by), st = v < 5 || (v === 5 && d < 0) ? 0.25 : v < 20 || (v === 20 && d < 0) ? 0.5 : v < 50 || (v === 50 && d < 0) ? 1 : v < 200 || (v === 200 && d < 0) ? 5 : v < 500 || (v === 500 && d < 0) ? 10 : 25; v = Math.min(1000, Math.max(0.25, nice(v + d * st))); s.value = Math.round(toSlide(v) * 1000); put(); }); });
      el.querySelector('#lock').addEventListener('click', function () { shown = i; A.guess(id, i, v); draw(); });
      return;
    }
    const seen = r.cards.filter(function (x) { return x.score != null; }).length;
    const facts = '<dl class="kv"><dt>You said</dt><dd>' + fmt.money(c.guess) + '</dd><dt>That is</dt><dd>' + offBy(c.guess, c.comp.median) + '</dd><dt>Points</dt><dd>' + c.score + '</dd></dl>';
    const said = '<div class="block pink">' + pinch(face(c.score), true) + '<div>It sold for</div><div class="tag" data-n="' + fmt.money(c.comp.median).length + '">' + fmt.money(c.comp.median) + '</div><h2>' + verdict(c.score) + '</h2><p class="small" style="margin:.4rem 0 0">' + basis(c.comp) + '</p></div>';
    const sum = '<div class="block mint"><span>Round so far</span><b>' + total(r) + ' <small style="font-size:1rem">of ' + seen * 100 + '</small></b></div>';
    el.innerHTML = '<div class="play">' + top(r, i) + (mode.wide ? '<div class="two">' + said + '<div class="stack"><div class="card"><div class="row gap who">' + thumb(c) + '<b>' + esc(c.card) + '</b></div>' + facts + '</div>' + sum + '</div></div>' : '<div class="row gap who">' + thumb(c) + '<b>' + esc(c.card) + '</b></div>' + said + '<div class="card">' + facts + '</div>' + sum) + '<div class="foot"><button class="btn" type="button" id="next">' + (r.cards.some(function (x) { return x.score == null; }) ? 'Next card' : 'See your score') + '</button></div></div>'; wired();
    el.querySelector('#next').addEventListener('click', function () { shown = -1; draw(); });
  }
  draw();
  return draw;
}
export function endList(r) { return r.cards.map(function (c) { return '<div class="r">' + thumb(c) + '<span>' + esc(c.card) + '<small>Sold for ' + fmt.money(c.comp.median) + ', you said ' + fmt.money(c.guess) + '</small></span><b>' + c.score + '</b></div>'; }).join(''); }
export { total };
