"""Rip Along: data/episodes.json and data/daily.json from the comps feed, the box score and the stop times.
  python3 tools/build_data.py <card-feed.json> <box-score.json>
Public episodes only (tools/public.json, copied from the site's own video list). This repo is public.
Left out, never guessed: a card with no date, fewer than 2 sales, or whose dated price is more than 2% off the price printed in the video
(unless its stop says "ask": "fixed": then the page says what the video said and asks for the right price).
An episode needs 3 cards to be in the game."""
import datetime, json, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent; TODAY = datetime.date.today().isoformat()
feed, box = (json.load(open(p, encoding='utf-8')) for p in sys.argv[1:3])
pub = {e['ep']: e for e in json.load(open(R / 'tools/public.json'))}
pics = json.load(open(R.parent / 'data/pics.json'))['pics']; C = {c['id']: c for c in feed['comps']}; boxes = {b['ep']: b for b in box['boxes']}
def ok(c, n): return c and c.get('median') and (c.get('n') or 0) >= n and re.match(r'\d{4}-\d\d-\d\d$', c.get('asof') or '') and c.get('source')
def name(c):
    m = re.match(r'(.*?)\s*(#.*|NFLS-\d+.*)$', c); a, b = (m.group(1), m.group(2)) if m else (c, ''); return a.strip(), b.strip()
def day(d, f): return datetime.date.fromisoformat(d).strftime(f)
def price(c): return dict(p=c['median'], n=c['n'], d=c['asof'], src=c['source'])
def pic(i): return dict(pic='cards/' + pathlib.Path(pics[i]['file']).name, w=pics[i]['w'], h=pics[i]['h']) if i in pics else {}
hold = {h['id'] for h in json.load(open(R / 'tools/hold.json'))}   # wrong name or price: out until it is looked up again
# Cards whose name was wrong when the box score was made: take the wrong card's price out of the newest total, put the right one in.
fixes = json.load(open(R / 'tools/renamed.json'))
def newest(c): k = c.get('raw2'); return k['median'] if k and k['asof'] > c['asof'] else c['median']
eps, why = [], []
for ep, e in sorted(pub.items(), key=lambda x: -int(x[0])):
    f = R / f'tools/stops/ep-{ep}.json'; rounds = []
    for r in (json.load(open(f))['rounds'] if f.exists() else []):
        c = C.get(r['id'])
        if r['id'] in hold: why.append((ep, r['id'], 'on hold, see tools/hold.json')); continue
        if not ok(c, 2): why.append((ep, r['id'], 'no dated price with 2 sales')); continue
        if r.get('ask') != 'fixed' and abs(r['shown'] - c['median']) / c['median'] > .02: why.append((ep, r['id'], 'video says %.2f' % r['shown'])); continue
        x = dict(id=r['id'], card=re.sub(r' \(\d+\/\d+\)', '', c['card']), stop=r['stop'], at=r['at'], **price(c), **pic(r['id'])); k = c.get('raw2')
        if ok(k, 2) and k['asof'] > c['asof'] and abs(k['median'] - c['median']) >= .01: x['now'] = dict(p=k['median'], n=k['n'], d=k['asof'])
        if r.get('ask') == 'now':   # the cover image gives the aired price away: ask for the newest one
            assert 'now' in x, 'no newer price for ' + r['id']
            x.update(ask='The video says %s in %s. What was it by %s?' % ('${:,.2f}'.format(c['median']), day(c['asof'], '%b'), day(k['asof'], '%b %-d')), p=k['median'], n=k['n'], d=k['asof']); del x['now']
        if r.get('ask') == 'fixed': x['ask'] = 'The video says %s. What is it really worth?' % '${:,.2f}'.format(r['shown'])   # the video priced it under the wrong name
        rounds.append(x)
    rounds.sort(key=lambda r: r['stop'])
    if len(rounds) < 3: why.append((ep, 'episode', '%d cards' % len(rounds))); continue
    b = boxes[ep]   # public.json may round a total to whole dollars; the public figure is the one that ships
    assert (abs(b['paid'] - e['paid']) < .01 or e['paid'] == round(b['paid'])) and abs(b['worth'] - e['worth']) < .01, 'site and box score disagree on ep ' + ep
    x = dict(ep=int(ep), yt=e['yt'], title=e['title'], product=e['product'], date=e['date'], len=e['len'], paid=e['paid'], worth=b['worth'], rounds=rounds); nw = b.get('at_newest_prices')
    if e.get('told'): x['told'] = True   # the title already says how the box did, so the page does not ask
    if nw: x['now'] = dict(worth=round(nw['worth'] + sum((newest(C[f['now']]) if f['now'] else 0) - f['at'] for f in fixes if f['ep'] == ep and f['was'] not in C), 2), d=max(c['asof'] for c in nw['cards']))
    eps.append(x)
# Daily five. `tier` and `since` are set once, when a card joins, so adding a card or a new price never changes a past day.
old = {c['id']: c for c in (json.load(open(R / 'data/daily.json'))['cards'] if (R / 'data/daily.json').exists() else [])}
start = '2026-12-22'; new = (datetime.date.today() + datetime.timedelta(1)).isoformat(); pool = []
for i in pics:
    c = C.get(i)
    if not c or c.get('ep') not in pub or i in hold: continue
    k = c.get('raw2'); c2 = k if ok(k, 3) and k['asof'] > c['asof'] else c
    if ok(c2, 3): pool.append(dict(id=i, card=re.sub(r' \((\d+\/\d+|insert)\)', '', c['card']), product=c.get('product', ''), **price(c2), **pic(i)))
pool.sort(key=lambda c: (-c['p'], c['id'])); L = len(pool)
for k, c in enumerate(pool):
    o = old.get(c['id']); c['tier'] = o['tier'] if o else 0 if k < L * .25 else 1 if k < L * .6 else 2; c['since'] = o['since'] if o else (new if old else start)
gone = set(old) - {c['id'] for c in pool} - hold; assert not gone, 'cards would leave the daily deck: %s' % gone
(R / 'data/episodes.json').write_text(json.dumps(dict(v=1, kind='rip-episodes', gen=TODAY, episodes=eps), indent=1) + '\n')
(R / 'data/daily.json').write_text(json.dumps(dict(v=1, kind='rip-daily', gen=TODAY, start=start, cards=pool), indent=1) + '\n')
for e in eps: print('ep', e['ep'], len(e['rounds']), 'cards')
print(L, 'daily cards'); [print('left out:', *w) for w in why]
