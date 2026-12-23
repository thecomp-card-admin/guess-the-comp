// Stands in for YouTube's player in tests: real clock, 4 time reports a second, a 150 ms start delay.
window.YT = { Player: function (el, o) {
  let t = o.playerVars.start || 0, st = -1, at = 0, rep = t; const me = this, L = window.__yt = { log: [], o: o, me: me };
  const f = document.createElement('iframe'); f.title = 'fake player'; f.srcdoc = '<body style="margin:0;background:#223;color:#fff;font:16px sans-serif;display:grid;place-items:center;height:100vh">video</body>'; el.replaceWith(f);
  const rate = window.__rate || 1, real = function () { return st === 1 ? t + (performance.now() - at) / 1000 * rate : t; };
  const set = function (s) { if (s === st) return; t = real(); at = performance.now(); st = s; L.log.push([s, +t.toFixed(3)]); o.events.onStateChange({ data: s }); };
  setInterval(function () { rep = real(); if (st === 1 && rep >= (window.__len || 9999)) set(0); }, 250 / rate);
  me.getCurrentTime = function () { return rep; }; me.getPlaybackRate = function () { return rate; };
  me.playVideo = function () { setTimeout(function () { rep = real(); set(1); }, 150); }; me.pauseVideo = function () { set(2); rep = t; L.stops = (L.stops || []).concat(+t.toFixed(3)); };
  me.seekTo = function (x) { t = x; at = performance.now(); rep = x; L.log.push(['seek', x]); }; me.destroy = function () { L.dead = true; st = -1; f.remove(); };
  setTimeout(function () { o.events.onReady(); }, 50);
} };
setTimeout(function () { window.onYouTubeIframeAPIReady(); }, 20);
