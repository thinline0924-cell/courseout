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
pyftsubset $F/zen-kaku-gothic-new/files/zen-kaku-gothic-new-japanese-900-normal.woff2 --text-file=/tmp/_chars.txt --flavor=woff2 --output-file=fonts/zen.woff2
pyftsubset $F/dela-gothic-one/files/dela-gothic-one-japanese-400-normal.woff2 --text='コースアウト上等ツルヤ模型一二三四五回枚小箱券説明書優勝着並上特' --flavor=woff2 --output-file=fonts/dela.woff2
cp $F/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2 fonts/barlow.woff2
pyftsubset $F/reggae-one/files/reggae-one-japanese-400-normal.woff2 --text-file=/tmp/_chars.txt --flavor=woff2 --output-file=fonts/reggae.woff2
for w in 400 700; do pyftsubset $F/biz-udpgothic/files/biz-udpgothic-japanese-$w-normal.woff2 --text-file=/tmp/_chars.txt --flavor=woff2 --output-file=fonts/biz-$w.woff2; done
