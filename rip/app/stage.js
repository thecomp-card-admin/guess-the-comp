// Rip a box in 3D: a foil pack that tears and a card that turns. Plain WebGL, no library, about 10 KB.
// The foil shader and the puffed pack come from our own speed test (22 Dec 2026); the colours are Rip Along's.
// make() gives null when the phone can't do it or asks for less motion. The page then shows its flat drawings.
const VS = 'attribute vec3 p;attribute vec2 u;attribute vec3 n;uniform mat4 M,V;uniform float tx,strip;varying vec2 U;varying vec3 N,E,Q;void main(){vec3 q=p,m=n;Q=p;if(strip>.5){float d=tx-p.x;if(d>0.){float r=.62,a=min(d/r,2.7);q.x=tx-r*sin(a);q.z+=r*(1.-cos(a));q.y+=.13*d;m=vec3(sin(a),0.,cos(a));}}vec4 w=M*vec4(q,1.);N=mat3(M)*m;E=vec3(0.,0.,CAM)-w.xyz;U=u;gl_Position=V*w;}';
const FS = 'precision highp float;uniform sampler2D T;uniform float t,k,strip,tx,pack,A;uniform vec2 R;varying vec2 U;varying vec3 N,E,Q;float tri(float x){return abs(fract(x)-.5)*2.;}vec3 pal(float h){float a=.5+.5*cos(6.283*h),b=.5+.5*cos(6.283*(h+.33));return mix(mix(vec3(.62,.91,.44),vec3(1.,.75,.57),a),vec3(.89,.97,.84),b);}' +
  'void main(){float o=1.;if(pack>.5){float e=1.29+.045*tri(Q.x*8.3);if(strip>.5?Q.y<e:Q.y>e)discard;if(Q.y<-1.67+.05*tri(Q.x*6.)||Q.y>1.67-.05*tri(Q.x*6.))discard;}else if(R.x>0.){vec2 q=abs(Q.xy)-R+.15;o=1.-smoothstep(-.012,.012,length(max(q,0.))-.143);}' +
  'vec3 n=normalize(N),v=normalize(E);if(dot(n,v)<0.)n=-n;float f=dot(n,v);vec3 b=texture2D(T,U).rgb;if(strip>.5&&!gl_FrontFacing)b=vec3(.89,.97,.84);float a=U.x*1.3+U.y*.8+n.x*1.6+n.y*1.2+t*.05;float l=pow(max(0.,sin(a*7.)),5.);vec3 c=b+k*(pal(a*1.2)*.34*l+.55*pow(max(0.,dot(reflect(-v,n),normalize(vec3(.4,.7,.7)))),26.));gl_FragColor=vec4(c*(.62+.38*f),1.)*A*o;}';
const FOV = Math.tan(19 * Math.PI / 180);
export function make() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const el = document.createElement('canvas'), g = el.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!g) return null;
  el.setAttribute('aria-hidden', 'true'); const CAM = 6.6;
  function sh(k, s) { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x; }
  const pr = g.createProgram(); try { g.attachShader(pr, sh(g.VERTEX_SHADER, VS.replace('CAM', CAM.toFixed(2)))); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); } catch (e) { return null; } g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null; g.useProgram(pr);
  const loc = {}; ['M', 'V', 'tx', 'strip', 'T', 't', 'k', 'pack', 'R', 'A'].forEach(function (n) { loc[n] = g.getUniformLocation(pr, n); }); const at = ['p', 'u', 'n'].map(function (n) { const i = g.getAttribLocation(pr, n); g.enableVertexAttribArray(i); return i; });
  g.enable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.clearColor(0, 0, 0, 0);
  function sheet(x0, x1, y0, y1, nx, ny, puff, H, flipU) {   // a grid with height puff(a, b); uv over the whole pack or card of height H
    const v = [], ix = [], w = x1 - x0, h = y1 - y0, z = function (i, j) { return puff ? puff(-1 + 2 * i / nx, -1 + 2 * j / ny) : 0; };
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = x0 + w * i / nx, y = y0 + h * j / ny, dx = (z(i + .5, j) - z(i - .5, j)) / (w / nx), dy = (z(i, j + .5) - z(i, j - .5)) / (h / ny), l = Math.hypot(dx, dy, 1), u = i / nx; v.push(x, y, z(i, j), flipU ? 1 - u : u, 1 - (y + H / 2) / H, -dx / l, -dy / l, 1 / l); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const vb = g.createBuffer(), ib = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, vb); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), g.STATIC_DRAW); return { v: vb, i: ib, n: ix.length };
  }
  const puff = function (a, b) { a = Math.max(-1, Math.min(1, a)); b = Math.max(-1, Math.min(1, b)); return .27 * (1 - Math.pow(a, 4)) * (1 - Math.pow(b, 4)) + .012 * Math.sin(a * 9 + b * 7) * (1 - a * a); };
  const G = { body: sheet(-1.16, 1.16, -1.67, 1.36, 36, 48, puff, 3.34), strip: sheet(-1.16, 1.16, 1.28, 1.67, 48, 4, null, 3.34), front: sheet(-1.25, 1.25, -1.75, 1.75, 1, 1, null, 3.5), back: sheet(-1.25, 1.25, -1.75, 1.75, 1, 1, null, 3.5, true) };
  function tex(c) { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, c); [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(function (p) { g.texParameteri(g.TEXTURE_2D, p[0], p[1]); }); return t; }
  const T = {};
  function rot(rx, ry, rz, x, y, z, s) { const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz); s = s || 1; return [s * c * e, s * (a * f + b * d * e), s * (b * f - a * d * e), 0, -s * c * f, s * (a * e - b * d * f), s * (b * e + a * d * f), 0, s * d, -s * b * c, s * a * c, 0, x, y, z, 1]; }
  function draw(o, m, tx, k, x) { x = x || {}; g.bindBuffer(g.ARRAY_BUFFER, o.v); g.vertexAttribPointer(at[0], 3, g.FLOAT, false, 32, 0); g.vertexAttribPointer(at[1], 2, g.FLOAT, false, 32, 12); g.vertexAttribPointer(at[2], 3, g.FLOAT, false, 32, 20); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, o.i); g.bindTexture(g.TEXTURE_2D, tx); g.uniformMatrix4fv(loc.M, false, new Float32Array(m)); g.uniform1f(loc.k, k); g.uniform1f(loc.strip, x.strip || 0); g.uniform1f(loc.pack, x.pack || 0); g.uniform1f(loc.A, x.a == null ? 1 : x.a); g.uniform2f(loc.R, x.pack ? 0 : 1.25, 1.75); g.drawElements(g.TRIANGLES, o.n, g.UNSIGNED_SHORT, 0); }

  const S = { mode: '', tear: 0, end: 0, foil: 1, turn: 0, want: 0, px: 0, py: 0, qx: 0, qy: 0, t0: 0, done: null, dead: false }; let raf = 0, last = 0;
  function size() { const r = el.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d)); if (el.width !== w || el.height !== h) { el.width = w; el.height = h; } g.viewport(0, 0, w, h);
    const need = S.mode === 'pack' ? [2.85, 4.05] : [2.95, 3.86], asp = w / h, d2 = Math.max(need[1] / 2 / FOV, need[0] / 2 / FOV / asp), n = .1, f = 60; g.uniformMatrix4fv(loc.V, false, new Float32Array([1 / FOV / asp, 0, 0, 0, 0, 1 / FOV, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f) - d2 * (f + n) / (n - f), d2])); }
  const ease = function (x) { return x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3); };
  function frame(now) {
    raf = 0; if (S.dead) return; if (!el.isConnected) return; const dt = Math.min(50, now - (last || now)); last = now; size(); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.uniform1f(loc.t, now / 1000); S.px += (S.qx - S.px) * .12; S.py += (S.qy - S.py) * .12;
    if (S.mode === 'pack' && T.pack) {
      const k = S.end ? (now - S.end) / 620 : 0, e = ease(k), ry = Math.sin(now / 1500) * .2 * (1 - S.tear) + S.px * .3, rx = Math.sin(now / 2100) * .06 - S.py * .2, y = -.12; if (S.end) S.tear = Math.min(1, S.tear + dt / 260);
      const tx = -1.2 + 2.6 * S.tear; g.uniform1f(loc.tx, tx);
      if (S.tear > 0) { const c = rot(rx, ry, 0, 0, y - .13 + e * .25, -.02, .86); draw(G.front, c, T.back, .2, { a: k > .75 ? Math.max(0, 1 - (k - .75) * 4) : 1 }); }
      draw(G.body, rot(rx, ry, 0, 0, y - e * 6.4, 0), T.pack, 1, { pack: 1 }); if (k < 1) draw(G.strip, rot(rx, ry - e, -e * .9, e * 3.4, y + e * 1.2, e), T.pack, .8, { pack: 1, strip: 1 });
      if (k >= 1 && S.done) { const f = S.done; S.done = null; f(); return; }
    }
    if (S.mode === 'card' && T.card) { S.turn += (S.want - S.turn) * Math.min(1, dt / 95); const inn = ease((now - S.t0) / 260), ry = Math.PI * (1 - S.turn) + Math.sin(now / 1300) * .13 + S.px * .55, rx = Math.sin(now / 1900) * .05 - S.py * .4, m = rot(rx, ry, 0, 0, (1 - inn) * -1.2, S.turn > .03 && S.turn < .97 ? Math.sin(S.turn * Math.PI) * .25 : 0, .96);
      const c = Math.cos(ry) * Math.cos(rx); if (c > 0) draw(G.front, m, T.card, S.foil, { a: inn }); else draw(G.back, m, T.back, .7, { a: inn });
      if (S.done && Math.abs(S.want - S.turn) < .04) { const f = S.done; S.done = null; f(); } }
    raf = requestAnimationFrame(frame);
  }
  function go() { if (!raf && !S.dead) { last = 0; raf = requestAnimationFrame(frame); } }
  el.addEventListener('webglcontextlost', function (e) { e.preventDefault(); S.dead = true; if (api.onlost) api.onlost(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') go(); });
  const api = {
    el: el, onlost: null,
    ready: function (pack, back) { T.pack = tex(pack); T.back = tex(back); },
    ok: function () { return !S.dead && !g.isContextLost(); },
    pack: function (host) { S.mode = 'pack'; S.tear = 0; S.end = 0; S.done = null; S.qx = S.qy = 0; host.appendChild(el); go(); },
    tear: function (x) { if (!S.end) S.tear = Math.max(0, Math.min(1, x)); go(); },
    finish: function (cb) { if (S.end) return; S.done = cb; S.end = performance.now(); go(); },
    card: function (host, c, foil, down) { if (T.card) g.deleteTexture(T.card); T.card = tex(c); S.mode = 'card'; S.foil = foil; S.turn = S.want = 0; S.done = null; S.t0 = performance.now(); if (!down) setTimeout(function () { if (S.mode === 'card') S.want = 1; }, 170); host.appendChild(el); go(); },
    turn: function (cb) { S.want = 1; S.done = cb; go(); },
    lean: function (x, y) { S.qx = x; S.qy = y; }, state: S, frame: function () { const i = new Uint8Array(4); g.readPixels(el.width >> 1, el.height >> 1, 1, 1, g.RGBA, g.UNSIGNED_BYTE, i); return i; }
  };
  return api;
}
