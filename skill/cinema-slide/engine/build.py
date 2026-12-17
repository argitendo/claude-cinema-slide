import argparse, base64, html, pathlib
R = pathlib.Path(__file__).parent          # engine/
ROOT = pathlib.Path.cwd()
NM = ROOT / 'node_modules'
ap = argparse.ArgumentParser(description='Build a cinema-slide deck into one self-contained HTML file.')
ap.add_argument('scenes', nargs='+', help='scene .js files, in order (shared helpers first)')
ap.add_argument('--title', default='Cinema Slide')
ap.add_argument('--footer', default='')
ap.add_argument('--out', default=str(ROOT / 'dist' / 'index.html'))
args = ap.parse_args()
fonts = [
    ('Newsreader', 400, 'normal', NM / '@fontsource/newsreader/files/newsreader-latin-400-normal.woff2'),
    ('Newsreader', 500, 'normal', NM / '@fontsource/newsreader/files/newsreader-latin-500-normal.woff2'),
    ('Newsreader', 400, 'italic', NM / '@fontsource/newsreader/files/newsreader-latin-400-italic.woff2'),
    ('Inter', 400, 'normal', NM / '@fontsource/inter/files/inter-latin-400-normal.woff2'),
    ('Inter', 500, 'normal', NM / '@fontsource/inter/files/inter-latin-500-normal.woff2'),
    ('Inter', 600, 'normal', NM / '@fontsource/inter/files/inter-latin-600-normal.woff2'),
    ('JetBrains Mono', 400, 'normal', NM / '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'),
    ('JetBrains Mono', 500, 'normal', NM / '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2'),
]
css = ''.join(
    "@font-face{font-family:'%s';font-weight:%d;font-style:%s;font-display:block;src:url(data:font/woff2;base64,%s) format('woff2')}\n"
    % (n, w, s, base64.b64encode(p.read_bytes()).decode()) for n, w, s, p in fonts)
app = (R / 'engine.js').read_text()
for sc in args.scenes:
    app += '\n' + pathlib.Path(sc).read_text()
app += """
Promise.all(['400 40px Newsreader','500 40px Newsreader','400 40px Inter','500 40px Inter','400 20px "JetBrains Mono"']
  .map(f => document.fonts.load(f).catch(() => null))).then(boot, boot);
"""
app = '{\n' + app + '\n}'
three = (NM / 'three/build/three.min.js').read_text()
page = (R / 'template.html').read_text()
page = page.replace('{{TITLE}}', html.escape(args.title)).replace('{{FOOTER}}', html.escape(args.footer)).replace('{{FONTS}}', css).replace('{{THREE}}', three.replace('</script', '<\\/script')).replace('{{APP}}', app)
out = pathlib.Path(args.out); out.parent.mkdir(parents=True, exist_ok=True); out.write_text(page)
print('ok', out, len(page) // 1024, 'KB')
