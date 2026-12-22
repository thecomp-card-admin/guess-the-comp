// Pinch, the lump of clay. A face for every score; stores nothing.
const EYES = {
  open: '<ellipse cx="42" cy="58" rx="6.5" ry="8.5" fill="#0a0a0a"/><ellipse cx="72" cy="58" rx="6.5" ry="8.5" fill="#0a0a0a"/><circle cx="44" cy="55" r="2.4" fill="#fffaf0"/><circle cx="74" cy="55" r="2.4" fill="#fffaf0"/>',
  up: '<ellipse cx="42" cy="56" rx="6.5" ry="8.5" fill="#0a0a0a"/><ellipse cx="72" cy="56" rx="6.5" ry="8.5" fill="#0a0a0a"/><circle cx="45" cy="51" r="2.6" fill="#fffaf0"/><circle cx="75" cy="51" r="2.6" fill="#fffaf0"/>',
  joy: '<path d="M34 60 Q42 48 50 60 M64 60 Q72 48 80 60" fill="none" stroke="#0a0a0a" stroke-width="5" stroke-linecap="round"/>',
  oops: '<path d="M36 52 L48 60 L36 66 M80 52 L68 60 L80 66" fill="none" stroke="#0a0a0a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
};
const GRIN = '<path d="M44 74 C50 88 64 88 70 74 Z" fill="#0a0a0a"/><path d="M50 81 C54 78 60 78 64 81 C61 85 53 85 50 81 Z" fill="#ff6b5a"/>';
const FACES = {
  think: EYES.up + '<path d="M50 78 Q57 75 64 78" fill="none" stroke="#0a0a0a" stroke-width="4.5" stroke-linecap="round"/>',
  cheer: EYES.joy + GRIN, happy: EYES.open + GRIN,
  meh: EYES.open + '<path d="M47 77 Q57 84 67 77" fill="none" stroke="#0a0a0a" stroke-width="4.5" stroke-linecap="round"/>',
  oops: EYES.oops + '<ellipse cx="57" cy="80" rx="7" ry="6" fill="#0a0a0a"/>'
};
export function face(score) { return score == null ? 'think' : score >= 90 ? 'cheer' : score >= 70 ? 'happy' : score >= 40 ? 'meh' : 'oops'; }
export function pinch(m, pop) {
  const arms = m === 'cheer' || m === 'happy' ? '<path d="M18 34 C8 24 6 14 12 8 C18 4 24 14 30 26 Z" fill="#e8b94a"/><path d="M94 34 C104 24 106 14 100 8 C94 4 88 14 82 26 Z" fill="#e8b94a"/>' : '';
  return '<svg class="pinch' + (pop ? ' pop' : '') + '" data-m="' + m + '" viewBox="0 0 112 112" aria-hidden="true">' + arms +
    '<path d="M56 18 C86 16 102 38 100 66 C98 94 80 106 56 106 C30 106 12 94 12 66 C12 38 28 20 56 18 Z" fill="#e8b94a"/><path d="M30 34 C38 26 50 24 58 25 C44 30 34 40 29 52 C24 46 25 40 30 34 Z" fill="#f5d485"/>' +
    FACES[m] + '<circle cx="30" cy="72" r="6" fill="#ffb084"/><circle cx="84" cy="72" r="6" fill="#ffb084"/></svg>';
}
// A made-up card front (never a real player, team or design).
export function cardArt(i) {
  const cap = ['#ff6b5a', '#a4d4c5', '#ffb084', '#ff4d8b', '#e8b94a'][i % 5], shirt = ['#e8b94a', '#ff6b5a', '#b8a4ed', '#a4d4c5', '#ff4d8b'][i % 5];
  return '<div class="art" aria-hidden="true"><div><svg viewBox="0 0 78 86"><circle cx="39" cy="26" r="17" fill="#ffd2b0"/><path d="M6 86 C6 56 22 48 39 48 C56 48 72 56 72 86 Z" fill="' + shirt + '"/><path d="M20 22 C22 6 56 6 58 22 Z" fill="' + cap + '"/></svg></div><i></i></div>';
}
