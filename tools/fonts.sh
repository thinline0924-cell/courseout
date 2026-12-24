#!/bin/sh
# 使っている文字だけのフォントを作る。引数: @fontsource の置き場所(node_modules)
cd "$(dirname "$0")/.."
python3 - > /tmp/_chars.txt <<'P'
import glob
s=set(open('index.html').read())
for f in glob.glob('js/**/*.js',recursive=True): s|=set(open(f).read())
s|={chr(c) for c in range(0x20,0x7f)}|{chr(c) for c in range(0x3041,0x30ff)}
print(''.join(sorted(c for c in s if c>=' ')))
P
F=$1/@fontsource
pyftsubset $F/reggae-one/files/reggae-one-japanese-400-normal.woff2 --text-file=/tmp/_chars.txt --flavor=woff2 --output-file=fonts/reggae.woff2
for w in 400 700; do pyftsubset $F/biz-udpgothic/files/biz-udpgothic-japanese-$w-normal.woff2 --text-file=/tmp/_chars.txt --flavor=woff2 --output-file=fonts/biz-$w.woff2; done
