"""Rip Along: make the copy that goes on the site.   python3 tools/site_copy.py <site folder>/public/play
Leaves out tests, tools and the README, lets search engines in, and adds the link preview. Everything else is byte for byte the same."""
import pathlib, shutil, sys
R = pathlib.Path(__file__).resolve().parent.parent; out = pathlib.Path(sys.argv[1]); URL = 'https://thecomptv.com/play/'
if out.exists(): sys.exit('%s is already there: move it away first' % out)
shutil.copytree(R, out, ignore=shutil.ignore_patterns('tests', 'tools', 'README.md'))
p = out / 'index.html'; h = p.read_text(encoding='utf-8'); robots = '<meta name="robots" content="noindex">\n'; assert h.count(robots) == 1
t, d = 'Rip Along: call the price before the video does', 'Play along with a real sports card box rip. The video stops before each price and you call it first.'; assert t in h and d in h
p.write_text(h.replace(robots, '<link rel="canonical" href="%s">\n<meta property="og:type" content="website">\n<meta property="og:url" content="%s">\n<meta property="og:title" content="%s">\n<meta property="og:description" content="%s">\n<meta property="og:image" content="https://thecomptv.com/og.png">\n<meta name="twitter:card" content="summary_large_image">\n' % (URL, URL, t, d)), encoding='utf-8', newline='\n')
print('%d files, %d KB' % (sum(1 for f in out.rglob('*') if f.is_file()), sum(f.stat().st_size for f in out.rglob('*') if f.is_file()) // 1024))
