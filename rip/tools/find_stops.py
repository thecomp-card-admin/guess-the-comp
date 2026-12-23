"""Rip Along: find where each price first shows in a finished episode, so the player can stop just before it.
  python3 find_stops.py <video.mp4> <pulls.json> <card-feed.json> <episode> <out.json>
A card gets a stop only when its dated price (card-feed.json) is read on screen within 2%. A miss is left out, never guessed.
How: tesseract reads "$x.xx" near the time the card is named, then the printed price is followed backwards frame by frame
(it is the same picture on every frame) to the first frame that has it. Stop = that frame minus LEAD."""
import cv2, json, os, re, subprocess, sys
import numpy as np
from concurrent.futures import ProcessPoolExecutor
LEAD, STEP, FADE, TRACK = 0.45, 0.4, 0.2, float(os.environ.get('TRACK', .82))
CROPS = [(.84, 1, .55, 1), (.74, .98, 0, 1), (0, .30, .62, 1)]   # where the episodes print a price
def tsv(img):
    ok, b = cv2.imencode('.png', img)
    o = subprocess.run(['tesseract', '-', '-', '--psm', '11', 'tsv'], input=b.tobytes(), capture_output=True, env={'OMP_THREAD_LIMIT': '1', 'PATH': '/usr/bin:/bin:/usr/local/bin'}).stdout.decode('utf-8', 'replace')
    return [(p[11], *map(int, p[6:10])) for p in (l.split('\t') for l in o.splitlines()[1:]) if len(p) > 11 and p[11].strip()]
def money(w):
    m = re.search(r'\$?(\d{1,4}[.,]\d\d)(?!\d)', w); return float(m.group(1).replace(',', '.')) if m else None
def looks(f):
    """The same frame a few ways: raw, and only the bright letters."""
    g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY); yield g
    yield 255 - cv2.inRange(f, (0, 140, 180), (255, 255, 255))
    yield 255 - cv2.inRange(cv2.cvtColor(f, cv2.COLOR_BGR2HSV), (15, 90, 150), (35, 255, 255))   # yellow letters over a busy card
def read(f, want, name):
    H, W = f.shape[:2]
    for y0, y1, x0, x1 in CROPS:
        c = f[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)]; s = 2
        if s != 1: c = cv2.resize(c, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC)
        for im in looks(c):
            ws = tsv(im); txt = ' '.join(w[0] for w in ws).lower()
            for i, w in enumerate(ws):
                v = money(w[0])
                if v is None or abs(v - want) / want > .02 or (abs(v - want) > .004 and name not in txt): continue   # a near miss counts only with the name next to it
                near = ' '.join(x[0] for x in ws[max(0, i - 3):i]).lower()
                if 'total' in near or '/' in (ws[i + 1][0][:1] if i + 1 < len(ws) else ''): continue   # the running total
                if 'sold' in near or name in txt: return v, (int(x0 * W + w[1] / s), int(y0 * H + w[2] / s), int(w[3] / s), int(w[4] / s))
    return None
def patch(f, b):
    x, y, w, h = b; g = cv2.cvtColor(f[max(0, y - 2):y + h + 2, max(0, x - 2):x + w + 2], cv2.COLOR_BGR2GRAY)
    return (g > 175).astype(np.float32).ravel()
def same(a, b):
    if a.std() < 1e-3 or b.std() < 1e-3 or a.size != b.size: return 0
    return float(np.corrcoef(a, b)[0, 1])
def job(a):
    vid, card, near, want = a; cv2.setNumThreads(1)
    words = [w for w in re.sub(r'[^a-z \-]', ' ', card.lower().split('#')[0]).split() if w not in ('rc', 'jr', 'ii', 'jr.')]; name = words[1] if len(words) > 1 else words[0]
    c = cv2.VideoCapture(vid); fps = c.get(5); dur = c.get(7) / fps; hit = None
    t, end = max(0, near - 6), min(dur - 1, near + int(os.environ.get('REACH', 20)))
    while t < end and not hit:
        c.set(cv2.CAP_PROP_POS_MSEC, t * 1000); ok, f = c.read()
        if ok:
            f = cv2.resize(f, (1280, 720), interpolation=cv2.INTER_AREA); r = read(f, want, name)
            if r: hit = (t, f, *r)
        t += STEP
    if not hit: return dict(card=card, want=want, at=None)
    t, f, shown, box = hit; ref = patch(f, box); w0 = max(0, t - 9); c.set(cv2.CAP_PROP_POS_MSEC, w0 * 1000); seq = []
    while True:
        ok, g = c.read(); ts = c.get(cv2.CAP_PROP_POS_MSEC) / 1000
        if not ok or ts > t + .05: break
        seq.append((ts, same(ref, patch(cv2.resize(g, (1280, 720), interpolation=cv2.INTER_AREA), box))))
    first, gap = t, 0
    for ts, s in reversed(seq):
        if s > TRACK: first, gap = ts, 0
        else:
            gap += 1
            if gap > fps * .5: break
    return dict(card=card, want=want, shown=shown, at=round(first - FADE, 2), read_at=round(t, 2), seq=[round(x[1], 2) for x in seq[::5]])
if __name__ == '__main__':
    vid, pulls, feed, ep, out = sys.argv[1:6]
    comps = [c for c in json.load(open(feed, encoding='utf-8'))['comps'] if str(c.get('ep')) == ep and c.get('median') and c.get('asof') and c.get('n')]
    P = [p for s in json.load(open(pulls, encoding='utf-8'))['sessions'] if s.get('from') == 'video' for p in s['pulls']]
    def when(c):
        for p in P:
            if (p.get('comp') or {}).get('board_id') == c['id'] or p['card'] == c['card']: return p['t_s']
        k = c['card'].split('#')[0][:14]; m = [p['t_s'] for p in P if p['card'].startswith(k)]; return m[0] if m else None
    late = os.environ.get('COMP_AT')   # an episode that prices every card at the end: when that part starts
    J = [(vid, c['card'], when(c) if not late or when(c) is None else float(late) + 6, c['median']) for c in comps]; J = [j for j in J if j[2] is not None]
    old = {r['card']: r for r in (json.load(open(out))['rounds'] if os.path.exists(out) else [])}; R = [r for r in old.values() if r['at'] is not None]; J = [j for j in J if j[1] not in {r['card'] for r in R}]
    with ProcessPoolExecutor(4) as ex: R += list(ex.map(job, J))
    ids = {c['card']: c['id'] for c in comps}
    for r in R: r['id'] = ids[r['card']]; r['stop'] = None if r['at'] is None else round(max(0, r['at'] - LEAD), 2)
    R.sort(key=lambda r: r['stop'] if r['stop'] is not None else 1e9)
    json.dump(dict(episode=ep, video=os.path.basename(vid), rounds=R), open(out, 'w'), indent=1)
    for r in R: print(r['card'][:38], r['want'], r.get('shown'), r['at'], r['stop'], r.get('read_at'))
