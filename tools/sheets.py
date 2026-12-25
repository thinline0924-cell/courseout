# 小さい部品と袋の写真を、種類ごとに1枚へ並べる: python3 tools/sheets.py
# 元の写真は tools/p に置く(ゲームは読まない)。photos.cjs が photo/p に撮った分は、ここで tools/p へ移す。並び順は js/data/photos.js に出る
import glob, os, re, json
from PIL import Image
PART = 'axle bat brake chassis comp damp euro flap gear motor resin rim roller shaft stab stay tire'.split()
os.makedirs('tools/p', exist_ok=True); os.makedirs('photo/s', exist_ok=True); by = {}
for f in glob.glob('photo/p/*.webp'):
    n = os.path.basename(f)
    if n.startswith('p.') or n.split('-')[0] in PART: os.replace(f, 'tools/p/' + n)
num = lambda s: [int(t) if t.isdigit() else t for t in re.split(r'(\d+)', s)]
for f in sorted(glob.glob('tools/p/*.webp'), key=lambda f: num(os.path.basename(f))):
    n = os.path.basename(f)[:-5]; g, k = ('p.' + n.split('.')[1], n.split('.')[2]) if n.startswith('p.') else n.split('-', 1); by.setdefault(g, []).append((k, f))
out = {}
for g, L in sorted(by.items()):
    w, h = Image.open(L[0][1]).size; c = min(6, len(L)); r = -(-len(L) // c); bag = g.startswith('p.')
    o = Image.new('RGB' if bag else 'RGBA', (w * c, h * r), '#888' if bag else (0, 0, 0, 0))
    for i, (k, f) in enumerate(L):
        a = Image.open(f); assert a.size == (w, h), f; o.paste(a.convert(o.mode), (i % c * w, i // c * h))
    o.save(f'photo/s/{g}.webp', quality=90, method=6); out[g] = [w, h, c, r, ' '.join(k for k, _ in L)]
open('js/data/photos.js', 'w').write('// tools/sheets.py が作る。種類: [1枚の幅, 高さ, 横の枚数, 縦の枚数, 並び順]\nexport const SHEETS = ' + json.dumps(out, separators=(',', ':')).replace('],', '],\n') + ';\n')
print(len(out), 'まい', sum(map(len, by.values())), '枚ぶん')
