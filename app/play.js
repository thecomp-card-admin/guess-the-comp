// The round itself, shared by the phone and the Echo.
import * as A from '../app.js';
import { nice, offBy, toPrice, toSlide, total, verdict } from './game.js';
import { fmt } from '../kit/fmt.js';
export function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
export function basis(c) { return fmt.date(c.asof + 'T12:00') + ' · ' + c.n + ' sold · ' + esc(c.source); }

// mode: { wide: true on the Echo, onEnd(round) draws the finished screen }
export function mountPlay(el, id, mode) {
  let shown = -1;
  function steps(r, i) { return '<div class="steps" role="img" aria-label="Card ' + (i + 1) + ' of ' + r.cards.length + '">' + r.cards.map(function (c, k) { return '<i class="' + (k === i ? 'now' : k < i ? 'on' : '') + '"></i>'; }).join('') + '</div>'; }
  function draw() {
    const r = A.round(id); if (!r) return;
    let i = shown >= 0 ? shown : r.cards.findIndex(function (c) { return c.score == null; });
    if (i < 0) { mode.onEnd(r); return; }
    const c = r.cards[i], name = '<div class="card what"><div><b>' + esc(c.card) + '</b><span>' + esc(c.product) + '</span></div></div>';
    if (shown < 0) {
      el.innerHTML = '<div class="play">' + steps(r, i) + name + '<div class="tag" id="g" aria-live="polite">$10.00</div><div class="knob"><button class="btn ghost" type="button" data-by="-1" aria-label="Lower">−</button><input type="range" id="s" min="0" max="1000" value="' + Math.round(toSlide(10) * 1000) + '" aria-label="Your guess"><button class="btn ghost" type="button" data-by="1" aria-label="Higher">+</button></div><div class="foot"><button class="btn" type="button" id="lock">Lock it in</button></div></div>';
      const s = el.querySelector('#s'), g = el.querySelector('#g'); let v = 10;
      const put = function () { g.textContent = fmt.money(v); s.setAttribute('aria-valuetext', fmt.money(v)); }; put();
      s.addEventListener('input', function () { v = toPrice(s.value / 1000); put(); });
      el.querySelectorAll('[data-by]').forEach(function (b) { b.addEventListener('click', function () { const d = Number(b.dataset.by), st = v < 5 || (v === 5 && d < 0) ? 0.25 : v < 20 || (v === 20 && d < 0) ? 0.5 : v < 50 || (v === 50 && d < 0) ? 1 : v < 200 || (v === 200 && d < 0) ? 5 : v < 500 || (v === 500 && d < 0) ? 10 : 25; v = Math.min(1000, Math.max(0.25, nice(v + d * st))); s.value = Math.round(toSlide(v) * 1000); put(); }); });
      el.querySelector('#lock').addEventListener('click', function () { shown = i; A.guess(id, i, v); draw(); });
      return;
    }
    const facts = '<dl class="kv"><dt>You said</dt><dd>' + fmt.money(c.guess) + '</dd><dt>That is</dt><dd>' + offBy(c.guess, c.comp.median) + '</dd><dt>Points</dt><dd>' + c.score + '</dd></dl>';
    const said = '<div style="text-align:center"><div class="muted">It sold for</div><div class="tag">' + fmt.money(c.comp.median) + '</div><h2 style="margin:.4rem 0 0">' + verdict(c.score) + '</h2><p class="small muted" style="margin:.4rem 0 0">' + basis(c.comp) + '</p></div>';
    el.innerHTML = '<div class="play">' + steps(r, i) + (mode.wide ? '<div class="two">' + said + '<div class="card"><p><b>' + esc(c.card) + '</b></p>' + facts + '</div></div>' : '<p style="text-align:center;margin:0"><b>' + esc(c.card) + '</b></p>' + said + '<div class="card">' + facts + '</div>') + '<div class="foot"><button class="btn" type="button" id="next">' + (r.cards.some(function (x) { return x.score == null; }) ? 'Next card' : 'See your score') + '</button></div></div>';
    el.querySelector('#next').addEventListener('click', function () { shown = -1; draw(); });
  }
  draw();
  return draw;
}
export function endList(r) { return r.cards.map(function (c) { return '<div class="r"><span>' + esc(c.card) + '<small>Sold for ' + fmt.money(c.comp.median) + ', you said ' + fmt.money(c.guess) + '</small></span><b>' + c.score + '</b></div>'; }).join(''); }
export { total };
