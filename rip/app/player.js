// The YouTube player. Their player, untouched: their controls stay on, nothing sits on top of it, and pressing play on it
// always works (the page never makes anyone answer to keep watching). We only pause it just before a price shows.
let api = null;
function load() {
  if (api) return api;
  api = new Promise(function (ok, no) {
    if (window.YT && window.YT.Player) { ok(window.YT); return; }
    const t = setTimeout(function () { api = null; no(new Error('slow')); }, 15000);
    window.onYouTubeIframeAPIReady = function () { clearTimeout(t); ok(window.YT); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = function () { clearTimeout(t); s.remove(); api = null; no(new Error('offline')); };
    document.head.appendChild(s);
  });
  return api;
}
// opts: { id, start, stop() -> seconds or null, onStop(), onState('play'|'pause'|'end'|'buffer'), onTime(sec), onFail(why) }
export function mount(el, opts) {
  let p = null, dead = false, timer = 0, seen = -1, seenAt = 0, state = -1, held = false;
  // YouTube reports the time a few times a second. In between, count on from the last report.
  function now() {
    if (!p || !p.getCurrentTime) return 0;
    const t = p.getCurrentTime() || 0, k = performance.now(); if (t !== seen) { seen = t; seenAt = k; }
    return state === 1 ? t + Math.min(.6, (k - seenAt) / 1000 * (p.getPlaybackRate ? p.getPlaybackRate() : 1)) : t;
  }
  function tick() {
    if (dead || state !== 1) return; const t = now(), s = opts.stop();
    if (s != null && t >= s.stop && t < s.at + .4) {
      held = true; p.pauseVideo(); if (t > s.at - .1) p.seekTo(s.stop, true);
      opts.onStop(s, t); return;
    }
    opts.onTime(t);
  }
  load().then(function (YT) {
    if (dead) return; const d = document.createElement('div'); el.textContent = ''; el.appendChild(d);
    p = new YT.Player(d, {
      host: 'https://www.youtube-nocookie.com', videoId: opts.id, width: '100%', height: '100%',
      playerVars: { playsinline: 1, rel: 0, start: Math.floor(opts.start || 0), origin: location.origin },
      events: {
        onReady: function () { if (!dead && opts.onReady) opts.onReady(); },
        onStateChange: function (e) {
          state = e.data; clearInterval(timer);
          if (state === 1) { held = false; seen = -1; timer = setInterval(tick, 40); }
          opts.onState({ 0: 'end', 1: 'play', 2: 'pause', 3: 'buffer' }[state] || 'idle', now());
        },
        onError: function (e) { opts.onFail(e.data); }
      }
    });
  }).catch(function (e) { if (!dead) opts.onFail(e.message); });
  return {
    now: now, play: function () { if (p && p.playVideo) p.playVideo(); }, pause: function () { if (p && p.pauseVideo) p.pauseVideo(); },
    seek: function (t) { if (p && p.seekTo) p.seekTo(Math.max(0, t), true); }, playing: function () { return state === 1; }, held: function () { return held; },
    stop: function () { dead = true; clearInterval(timer); try { if (p && p.destroy) p.destroy(); } catch (e) {} p = null; }
  };
}
