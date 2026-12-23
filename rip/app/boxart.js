// Rip a box: our own drawings. The same shapes make the plain page (SVG) and the 3D one (painted on a canvas, then lit).
// No Topps art, no logos and no players: a card is its name, its odds and a shape for what kind of card it is.
import { esc } from './parts.js';
const INK = '#0e0f0c', FOREST = '#163300', LIME = '#9fe870', MINT = '#e2f6d5', PEACH = '#ffc091', LEAF = '#c5edab', FONT = "'Inter Variable', Inter, system-ui, sans-serif";
const EDGE = { Aqua: '#5fd7d0', Yellow: '#ffe66b', Purple: '#a78bfa', Blue: '#60a5fa', Green: '#34a853', Gold: '#ffd11a', Orange: '#ff9a4d', Black: '#0e0f0c', Red: '#ef4444', Pink: '#ff9ecb', Wood: '#b08057', FoilFractor: '#ffd11a', Platinum: '#d5dde0' };
function tag(n, a) { return '<' + n + Object.keys(a).map(function (k) { return ' ' + k + '="' + a[k] + '"'; }).join('') + '/>'; }
function rect(x, y, w, h, f, r) { return tag('rect', { x: x, y: y, width: w, height: h, rx: r || 0, fill: f }); }
function path(d, a) { return tag('path', Object.assign({ d: d, fill: 'none' }, a)); }
function line(d, w, c) { return path(d, { stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); }
function face(x, y, w) { const s = w / 148; return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + line('M38 0 74 32 110 0', 10, LIME) + rect(0, 28, 148, 104, LIME, 30) + line('M52 58V102M96 58V102', 15, FOREST) + '</g>'; }
function wrap(s, n) { const o = ['']; s.split(' ').forEach(function (w) { const l = o[o.length - 1]; if (l && (l + ' ' + w).length > n) o.push(w); else o[o.length - 1] = l ? l + ' ' + w : w; }); return o; }
function pick(s, n) { let h = 7; for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) >>> 0; return h % n; }
const SAY = { auto: ['Auto: a card', 'signed by a player'], relic: ['Relic: a piece of', 'cloth in a card'], insert: ['Insert: a bonus', 'card, not base'], foil: ['A base card in', 'special foil'] };
export function kindName(r) { return { auto: 'An auto', relic: 'A relic', insert: 'An insert', foil: 'A foil' }[r.k]; }
function mark(r) {   // centre 100, 160, about 92 wide
  if (r.k === 'auto') return rect(40, 122, 120, 76, MINT, 12) + line('M56 176C66 140 74 132 76 146S66 178 80 170 96 142 98 152 90 174 102 170 118 150 120 158 116 172 144 158', 5, FOREST) + path('M54 186H146', { stroke: INK, 'stroke-opacity': .3, 'stroke-width': 2 });
  if (r.k === 'relic') return rect(54, 114, 92, 92, PEACH, 14) + path('M62 128H138M62 140H138M62 152H138M62 164H138M62 176H138M62 188H138', { stroke: INK, 'stroke-opacity': .2, 'stroke-width': 2, 'stroke-dasharray': '3 5' }) + tag('rect', { x: 60, y: 120, width: 80, height: 80, rx: 9, fill: 'none', stroke: FOREST, 'stroke-width': 2.5, 'stroke-dasharray': '7 5' });
  if (r.k === 'foil') return face(48, 108, 104);
  const m = pick(r.n.split(',')[0], 3);
  if (m === 0) return tag('circle', { cx: 100, cy: 160, r: 46, fill: PEACH }) + path('M54 160H146M100 114V206M68 127C88 146 88 174 68 193M132 127C112 146 112 174 132 193', { stroke: FOREST, 'stroke-width': 4 });
  if (m === 1) return path('M100 110 113 143 148 146 121 168 130 203 100 184 70 203 79 168 52 146 87 143Z', { fill: PEACH, stroke: PEACH, 'stroke-width': 6, 'stroke-linejoin': 'round' });
  return path('M58 204V166H78V204ZM90 204V142H110V204ZM122 204V116H142V204Z', { fill: PEACH, stroke: PEACH, 'stroke-width': 4, 'stroke-linejoin': 'round' });
}
export function cardArt(r) {
  const c = r.v === 'Rainbow Foil' ? MINT : EDGE[(r.v || '').split(' ')[0]] || '#ffffff'; let b = rect(0, 0, 200, 280, c, 12), q = '';
  if (r.v === 'Victory') { for (let i = 0; i < 25; i++) for (let j = 0; j < 35; j++) if ((i < 2 || i > 22 || j < 2 || j > 32) && (i + j) % 2) q += 'M' + i * 8 + ' ' + j * 8 + 'h8v8h-8z'; b += path(q, { fill: '#8fa39a' }); }
  const m = r.v === 'Victory' ? 16 : 9; b += rect(m, m, 200 - 2 * m, 280 - 2 * m, FOREST, 6);
  let L = wrap(r.n, 11), z = 25; if (L.length > 3 || L.some(function (l) { return l.length > 12; })) { L = wrap(r.n, 15); z = 19; } if (L.length > 4) { L = wrap(r.n, 18); z = 16; }
  const t = L.map(function (l, i) { return { s: l, x: 24, y: 24 + z * .82 + i * z * 1.04, z: z, w: 900, c: LIME }; });
  SAY[r.k].forEach(function (s, i) { t.push({ s: s, x: 24, y: 240 + i * 19, z: 15.5, w: 600, c: MINT }); });
  return { w: 200, h: 280, art: b + mark(r), shine: 'M128 9H168L32 271H9V238Z|M182 9H191V24L62 271H46Z|M191 60V104L104 271H82Z', text: t, alt: r.n + ', a made-up card with no player on it' };
}
export function backArt() { return { w: 200, h: 280, art: rect(0, 0, 200, 280, '#ffffff', 12) + rect(9, 9, 182, 262, FOREST, 6) + face(46, 74, 108), shine: '', text: [{ s: 'RIP ALONG', x: 100, y: 214, z: 24, w: 900, c: LIME, mid: 1 }], alt: 'A card, face down' }; }
export function packArt() {   // the whole pack, strip on top: 232 x 334, the strip is the top 38
  let l = ''; [7, 13, 26, 312, 318, 325].forEach(function (y) { l += 'M0 ' + y + 'H232'; });
  return { w: 232, h: 334, art: rect(0, 0, 232, 334, FOREST) + rect(0, 0, 232, 38, LEAF) + rect(0, 306, 232, 28, LEAF) + path(l, { stroke: FOREST, 'stroke-opacity': .35, 'stroke-width': 1.5 }) + face(42, 88, 148), shine: '', text: [{ s: 'RIP ALONG', x: 116, y: 262, z: 33, w: 900, c: LIME, mid: 1 }, { s: '12 cards, play pack', x: 116, y: 285, z: 14, w: 600, c: MINT, mid: 1 }] };
}
function words(a) { return a.text.map(function (t) { return '<text x="' + t.x + '" y="' + t.y + '" font-family="' + FONT + '" font-size="' + t.z + '" font-weight="' + t.w + '" letter-spacing="' + (t.w > 800 ? -t.z * .035 : 0) + '" fill="' + t.c + '"' + (t.mid ? ' text-anchor="middle"' : '') + '>' + esc(t.s) + '</text>'; }).join(''); }
const SHINE = [[MINT, .22], [PEACH, .5], [LIME, .24]];
export function svgCard(a) { return '<svg viewBox="0 0 200 280" role="img" aria-label="' + esc(a.alt) + '">' + a.art + a.shine.split('|').map(function (d, i) { return d ? path(d, { fill: SHINE[i][0], opacity: SHINE[i][1] }) : ''; }).join('') + words(a) + '</svg>'; }
// Paint one on a canvas for the 3D page. The shapes go through an SVG picture, the words are drawn here so they use the page's own font.
export function paint(a, scale) {
  const c = document.createElement('canvas'), k = scale || 3, x = c.getContext('2d'), i = new Image(); c.width = a.w * k; c.height = a.h * k;
  return i.decode ? (i.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + c.width + '" height="' + c.height + '" viewBox="0 0 ' + a.w + ' ' + a.h + '">' + a.art + '</svg>'), i.decode().then(function () { return document.fonts.load('900 20px "Inter Variable"'); }).then(function () {
    x.drawImage(i, 0, 0, c.width, c.height); x.scale(k, k);
    a.text.forEach(function (t) { x.font = t.w + ' ' + t.z + 'px ' + FONT; if ('letterSpacing' in x) x.letterSpacing = (t.w > 800 ? -t.z * .035 : 0) + 'px'; x.textAlign = t.mid ? 'center' : 'left'; x.fillStyle = t.c; x.fillText(t.s, t.x, t.y); }); return c;
  })) : Promise.reject(new Error('no decode'));
}
// The plain pack. t = 0 to 100, how far the strip is torn.
export function svgPack(t) {
  const X = Math.round(4 + 232 * t / 100), zig = function (a, b, s, p, q) { let d = '', n = 0; for (let x = a; s > 0 ? x < b : x > b; x += s) d += 'L' + x + ' ' + (n++ % 2 ? p : q); return d; };
  const foil = path('M150 56H196L44 350H4V338Z', { fill: MINT, opacity: .2 }) + path('M212 56H224L72 350H60Z', { fill: PEACH, opacity: .42 }) + path('M236 82V126L120 350H98Z', { fill: LIME, opacity: .24 }), rib = { stroke: FOREST, 'stroke-opacity': .35, 'stroke-width': 1.5 };
  return '<svg viewBox="-34 -46 308 424" role="img" aria-label="A foil pack' + (t ? ', partly torn open' : ', sealed') + '">' + (t ? path('M14 60V30H226V60Z', { fill: '#fff' }) + path('M14 36H226M14 42H226', { stroke: INK, 'stroke-opacity': .28, 'stroke-width': 1.5 }) : '') +
    path('M4 58' + (t ? zig(4, X, 6, 53, 58) : '') + 'L' + X + ' 56H236V352H4Z', { fill: FOREST }) + foil + face(46, 108, 148) + words({ text: [{ s: 'RIP ALONG', x: 120, y: 284, z: 33, w: 900, c: LIME, mid: 1 }, { s: '12 cards, play pack', x: 120, y: 306, z: 14, w: 600, c: MINT, mid: 1 }] }) +
    path('M4 334H236V352' + zig(236, 4, -8, 358, 352) + 'L4 358Z', { fill: LEAF }) + path('M4 340H236M4 346H236', rib) + path('M' + X + ' 56V24' + zig(X, 236, 8, 18, 24) + 'L236 24V56Z', { fill: LEAF }) + path('M' + X + ' 31H236M' + X + ' 37H236M' + X + ' 50H236', rib) +
    (t ? '<g transform="rotate(' + Math.min(26, t * .42).toFixed(1) + ' ' + X + ' 54)">' + path('M' + X + ' 56V24' + zig(X, 4, -8, 18, 24) + 'L4 24V52' + zig(4, X, 6, 51, 56) + 'Z', { fill: MINT }) + path('M4 31H' + X + 'M4 37H' + X, rib) + '</g>' : '') +
    tag('circle', { cx: X, cy: 40, r: 15, fill: '#fff', stroke: INK, 'stroke-width': 3 }) + line('M' + (X - 5) + ' 40H' + (X + 6) + 'M' + (X + 2) + ' 35L' + (X + 7) + ' 40 ' + (X + 2) + ' 45', 3, INK) + '</svg>';
}
// The sealed box: the TV's cousin.
export function svgBox() {
  return '<svg viewBox="0 0 300 250" role="img" aria-label="A sealed box with two pause bars for eyes">' + line('M112 8 150 42 188 8', 13, FOREST) + path('M58 44H262L240 78H30Z', { fill: '#2f6b00' }) + path('M262 44 240 78V240L262 204Z', { fill: '#0b1c00' }) + rect(30, 78, 210, 162, FOREST) + rect(56, 100, 158, 84, LIME, 22) + line('M110 124V160M160 124V160', 16, FOREST) + rect(30, 198, 210, 28, PEACH) +
    words({ text: [{ s: '20 PACKS, SEALED', x: 135, y: 218, z: 17, w: 900, c: INK, mid: 1 }] }) + path('M40 78H70L42 134H30V98Z', { fill: MINT, opacity: .22 }) + path('M82 78H94L30 206V182Z', { fill: MINT, opacity: .22 }) + path('M240 150V188L214 240H195Z', { fill: MINT, opacity: .16 }) + '</svg>';
}
// 1,000 squares, one per person: [how many, class] groups in order, then you at `at`.
export function svgField(groups, at, label) {
  let i = 0; const P = 6.36, xy = function (n) { return [Math.floor(n / 20) * P, n % 20 * P]; };
  const d = groups.map(function (g) { let s = ''; for (const e = i + g[0]; i < e; i++) { const c = xy(i); s += 'M' + c[0].toFixed(1) + ' ' + c[1].toFixed(1) + 'h5v5h-5z'; } return '<path class="' + g[1] + '" d="' + s + '"/>'; }).join(''), u = xy(Math.min(999, Math.max(0, at)));
  return '<svg class="field" viewBox="-3 -3 324 132" role="img" aria-label="' + esc(label) + '">' + d + '<rect class="you" x="' + (u[0] - 3).toFixed(1) + '" y="' + (u[1] - 3).toFixed(1) + '" width="11" height="11" rx="2.5"/></svg>';
}
