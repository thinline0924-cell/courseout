# 店の棚に使う絵を1枚ずつにまとめる: python3 tools/shelf.py (箱絵 photo/art-k*.webp と袋の写真 tools/p/p.*.webp から)
import glob, re
from PIL import Image
W, H, D, K = 196, 46, 122, 1612 / 288
n = sorted((int(re.search(r'art-k(\d+)', f)[1]), f) for f in glob.glob('photo/art-k*.webp'))
o = Image.new('RGB', (9 * 240, 6 * 208), '#888')
for i, f in n:
    a = Image.open(f).convert('RGB'); k = a.width / (W + 2 * H); x, y = i % 9 * 240, i // 9 * 208
    o.paste(a.crop([round(v * k) for v in (H, H, H + W, H + D)]).resize((240, 150), Image.LANCZOS), (x, y))
    o.paste(a.crop([round(v * k) for v in (H, H + D, H + W, H + D + H)]).resize((240, 58), Image.LANCZOS), (x, y + 150))
o.save('photo/shelf-kits.webp', quality=80)
L = sorted(glob.glob('tools/p/p.*.webp'), key=lambda f: [int(t) if t.isdigit() else t for t in re.split(r'[.]', f)]); by = {}
for f in L: by.setdefault(f.split('.')[1], []).append(f)
pick, order = [], ['motor', 'tire', 'fr', 'rr', 'rim', 'damp', 'gear', 'stay', 'comp', 'fb', 'stab', 'resin', 'axle', 'shaft', 'chassis', 'flap', 'euro', 'fin']
for r in range(12):
    for k in order:
        if len(pick) < 84 and r < len(by.get(k, [])): pick.append((order.index(k), r, by[k][r]))
pick.sort(); o = Image.new('RGB', (14 * 124, 6 * 224), '#888')
for i, (_, _, f) in enumerate(pick): o.paste(Image.open(f).convert('RGB').crop((22, 36, 206, 344)).resize((124, 208), Image.LANCZOS), (i % 14 * 124, i // 14 * 224))
o.save('photo/shelf-bags.webp', quality=78); print(len(n), len(pick), sorted(by))
