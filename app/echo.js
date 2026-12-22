// Echo version: the same round, big controls, no scrolling.
import * as A from '../app.js';
import { mountPlay } from './play.js';
import { total } from './game.js';
import { face, pinch } from './pinch.js';
import { demoBanner } from '../kit/backup.js';
import { registerSW } from '../kit/pwa.js';
import { mountSyncChip } from '../kit/account-ui.js';
const view = document.getElementById('view'); let cur = '', chip = null;
function play() {
  let r = cur ? A.round(cur) : A.daily();
  if (!r) { view.innerHTML = '<div class="play"><h1>Not enough cards yet</h1><p>Load the comps feed on your phone.</p></div>'; return; }
  cur = r.id;
  mountPlay(view, cur, { wide: true, onEnd: function (x) {
    const s = A.stats();
    view.innerHTML = '<div class="play"><div class="row between"><span>' + (x.kind === 'daily' ? "Today's five" : 'Practice round') + '</span><span class="row gap"><span class="pill" id="syncChip" hidden></span><button class="look-btn" id="lookBtn"></button></span></div><div class="two"><div class="block mint">' + pinch(face(total(x) / x.cards.length), true) + '<div>You scored</div><div class="tag">' + total(x) + '</div><p>out of ' + x.cards.length * 100 + '</p></div><dl class="kv card"><dt>Best round</dt><dd>' + s.best + '</dd><dt>Average</dt><dd>' + s.avg + '</dd><dt>Day streak</dt><dd>' + s.streak + '</dd></dl></div><div class="foot"><button class="btn" id="again">Play another five</button></div></div>';
    CompLook.button(document.getElementById('lookBtn')); if (chip) chip(); document.getElementById('again').addEventListener('click', function () { const n = A.extra(); if (n) { cur = n.id; play(); } });
  } });
}
demoBanner(A.store); registerSW('../sw.js', '../');
A.ready.then(function () { play(); chip = mountSyncChip('#syncChip', A.acct, A.sync, { store: A.store, hasData: A.hasUserData, demo: A.store.demo }); chip(); A.sync.start(); });
