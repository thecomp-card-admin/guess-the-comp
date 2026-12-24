"""Rip a box: data/box.json from Topps' own odds sheet.   python3 tools/build_box.py
tools/odds/*.txt holds every row of the sheet's hobby column, word for word ("NAME|packs per card"), read from the PDF's own text.
SHA is the hash of those lines, taken from the PDF in a browser: if a row is changed or lost, this stops.
Our own cards and prices come from data/episodes.json, so a price is never typed here. Run it after build_data.py."""
import hashlib, json, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent
SHEET = R / 'tools/odds/2026-27-topps-flagship-basketball-hobby.txt'; SHA = '913ab2296ce8818f3f42537aeef5fbb07b0f702c1c6e697e922e3fb9ece4ca21'
raw = SHEET.read_bytes(); assert hashlib.sha256(raw).hexdigest() == SHA, 'the odds rows are not the ones on the sheet'
rows = [(n, int(o)) for n, o in (l.split('|') for l in raw.decode().splitlines())]; assert len(rows) == 276
VER = [('RAINBOW FOILBOARD', 'Rainbow Foil'), *[(c + ' RAINBOW', c.capitalize() + ' Rainbow') for c in 'AQUA YELLOW PURPLE BLUE GREEN GOLD ORANGE BLACK RED'.split()], ('FOILFRACTOR', 'FoilFractor'), ('PLATINUM', 'Platinum'), *[(c, c.capitalize()) for c in 'PINK GREEN GOLD ORANGE BLACK RED WOOD VICTORY'.split()]]
AUTO = {'GAME SCRIPT': 'Game Script auto', 'CONTEMPORARY MARKS': 'Contemporary Marks auto', 'LEVEL UP SIGNATURES': 'Level Up auto', 'NEW APPLICANTS AUTOGRAPHS': 'New Applicants auto', 'SIGNED': '#Signed auto', 'FLAGSHIP REAL ONE AUTOGRAPH': 'Flagship Real One auto', '1981 82 TOPPS BASKETBALL AUTOGRAPHS': '1981-82 auto', 'FLAGSHIP REAL ONE ROOKIE AUTOGRAPH': 'Flagship Real One rookie auto', '1981 82 TOPPS BASKETBALL ROOKIE AUTOGRAPHS': '1981-82 rookie auto', 'ROOKIE PATHWAY SIGNATURES': 'Rookie Pathway auto', 'ROOKIE PHOTO SHOOT AUTOGRAPHS': 'Rookie Photo Shoot auto', 'ROOKIE PHOTO SHOOT DUAL AUTOGRAPH': 'Rookie Photo Shoot dual auto'}
RELIC = {'OWN THE GAME': 'Own the Game relic', 'FRANCHISE FABRICS': 'Franchise Fabrics relic', 'IMPACT RELICS': 'Impact relic', 'RISE TO THE OCCASION RELICS': 'Rise to the Occasion relic', 'ROOKIE ROUNDBALL REMNANTS': 'Rookie Roundball Remnants relic', 'WOVEN RELICS': 'Woven relic', 'FLAGSHIP REAL ONE RELIC': 'Flagship Real One relic', 'FLAGSHIP REAL ONE ROOKIE RELIC': 'Flagship Real One rookie relic'}
INS = {'STARS OF NBA': 'Stars of the NBA', '1981 82 TOPPS BASKETBALL': '1981-82 insert', 'CLASS OF 26': 'Class of 26', 'FROM THE VAULT': 'From the Vault', 'QUEST FOR THE CROWN': 'Quest for the Crown', 'THE DAILY DRIBBLE ROOKIE': 'The Daily Dribble, rookie', 'LEVITATION ROOKIE': 'Levitation, rookie'}
for n in ('THE DAILY DRIBBLE', 'LEVITATION', 'NEW SCHOOL', 'DRIVERS', 'POSTER FACTORY', 'NO LIMIT', 'ROOKIE CODE', 'GENERATION NOW', 'COMIC COURT', 'ALL KINGS', 'HARDWOOD STARS', 'BOUNCE'): INS[n] = n.title()
def split(n):   # (kind, set name, version)
    if n.startswith('BASE CARDS '): return 'foil', re.sub(r'\b(i+)$', lambda m: m.group(1).upper(), n[11:].capitalize()), ''
    if n.startswith('BASE '): return 'foil', 'Base card', dict(VER)[n[5:]]
    for kind, S in (('auto', AUTO), ('relic', RELIC), ('insert', INS)):
        if n in S: return kind, S[n], ''
        for v, t in VER:
            if n.endswith(' ' + v) and n[:-len(v) - 1] in S: return kind, S[n[:-len(v) - 1]], t
    raise SystemExit('no name for ' + n)
E4 = next(e for e in json.load(open(R / 'data/episodes.json', encoding='utf-8'))['episodes'] if e['ep'] == 4); got = {r['id']: r for r in json.load(open(R / 'data/daily.json', encoding='utf-8'))['cards'] + E4['rounds']}
OURS = {'BASE VICTORY': '4-aj-dybantsa-rc-256-victory', 'FRANCHISE FABRICS': '4-allen-graves-rc-franchise-fabrics-ff-ag', 'NEW APPLICANTS AUTOGRAPHS': '4-aj-dybantsa-rc-new-applicants-auto-naa-ad', 'LEVITATION ROOKIE': '4-aday-mara-rc-levitation-sp-lv-17', 'GENERATION NOW': '4-mikel-brown-jr-rc-generation-now-gn-6', 'NO LIMIT': '4-aj-dybantsa-rc-no-limit-nl-1', 'ROOKIE CODE': '4-cameron-boozer-rc-rookie-code-rc-3', 'POSTER FACTORY': '4-ja-morant-poster-factory-pf-9', 'STARS OF NBA': '4-kawhi-leonard-stars-of-the-nba-snba-13'}
WHO = {'4-allen-graves': 'Allen Graves', '4-aj-dybantsa': 'AJ Dybantsa', '4-aday-mara': 'Aday Mara', '4-mikel-brown-jr': 'Mikel Brown Jr.', '4-cameron-boozer': 'Cameron Boozer', '4-ja-morant': 'Ja Morant', '4-kawhi-leonard': 'Kawhi Leonard'}
out = []
for n, o in sorted(rows, key=lambda r: (r[1], r[0])):
    if n == 'BASE': continue
    kind, name, ver = split(n); x = dict(id=n.lower().replace(' ', '-'), n=name + (', ' + ver if ver else ''), o=o, k=kind)
    if ver: x['v'] = ver
    if n in OURS:
        r = got[OURS[n]]; new = r.get('now') or r
        x['our'] = dict(who=next(v for k, v in WHO.items() if r['id'].startswith(k)), pic=r['pic'], w=r['w'], h=r['h'], p=new['p'], n=new['n'], d=new['d'])
    out.append(x)
assert len({x['id'] for x in out}) == 275 and len({x['n'] for x in out}) == 275
hits = sum(20 / x['o'] for x in out if x['k'] in ('auto', 'relic')); assert 1 <= hits < 2, hits
pr = [r.get('now') or r for r in E4['rounds']]; days = sorted(p['d'] for p in pr)
box = dict(v=1, kind='rip-box', id='2026-27-topps-flagship-basketball-hobby', product='2026-27 Topps Flagship Basketball, hobby', paid=E4['paid'], packs=20, cards=12,
    odds=dict(d='2026-11-04', src='Topps odds sheet, hobby column', page='https://topps.com/pages/odds', rows=276), pack=dict(src='Topps, which box is best', page='https://ripped.topps.com/2026-27-topps-flagship-basketball-which-box-is-best/', seen='2026-12-22'),
    chase=dict(n='New Applicants auto', ids=[x['id'] for x in out if x['id'].startswith('new-applicants-autographs')]),
    ours=dict(ep=4, cards=len(pr), worth=round(sum(p['p'] for p in pr), 2), d0=days[0], d1=days[-1]), rows=out)
assert len(box['chase']['ids']) == 8
(R / 'data/box.json').write_text(json.dumps(box, ensure_ascii=False, separators=(',', ':')).replace('{"id"', '\n{"id"') + '\n', encoding='utf-8')
print(len(out), 'rows,', round(hits, 3), 'autos and relics a box, ours', box['ours'])
