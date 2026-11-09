#!/bin/zsh
# Traces his pencil LOGO MVP. No redrawing. Steps: flat-field the paper, threshold, mask the
# neighbouring drawings on the page (corridor lines, rule, arrow), potrace. Run from project root.
# Sources: img/fb/sketch_mvp_free.png, sketch_mvp_ring.png (crops of 20261104_105915.jpg).
L=01_brand/logo_his; T=${TMPDIR:-/tmp}/lc_trace; mkdir -p $T
for n in free ring; do
  magick img/fb/sketch_mvp_$n.png -alpha remove -background white -colorspace Gray \( +clone -blur 0x45 \) \
    -compose Divide_Dst -composite -normalize -resize 300% -blur 0x1.5 $T/$n-flat.png
done
# free: stroke at 84%; the clover is paler pencil, so it gets 96.5% inside its own box
magick $T/free-flat.png -threshold 84% -negate $T/a.png
magick $T/free-flat.png -threshold 96.5% -negate \( -size 1650x2250 xc:black -fill white -draw "rectangle 160,150 720,590" \) -compose Multiply -composite $T/b.png
magick $T/a.png $T/b.png -compose Lighten -composite \( -size 1650x2250 xc:black -fill white -draw "polygon 160,150 1590,150 1590,1700 1050,1960 700,1960 300,1500 300,690 160,690" \) -compose Multiply -composite -negate $T/free-m.png
# ring: 76%, ellipse mask drops the arrow and the line entering from above
magick $T/ring-flat.png -threshold 76% -negate \( -size 2400x2850 xc:black -fill white -draw "translate 1098,1275 ellipse 0,0 1035,1110 0,360" \) -compose Multiply -composite -negate $T/ring-m.png
for n in free ring; do
  magick $T/$n-m.png $T/$n-m.pbm
  potrace $T/$n-m.pbm -s -t 120 -a 1.0 -O 0.6 --flat -o $L/lc-$n.svg
done
# finish: crop viewBox to the drawing, his black, no metadata; copies for the site
mkdir -p site/img/mark
for n in free ring; do
  read w h x y <<<$(magick $T/$n-m.png -trim -format '%w %h %X %Y' info: | tr -d '+')
  p=30; x=$((x-p)); y=$((y-p)); w=$((w+2*p)); h=$((h+2*p))
  python3 - "$L/lc-$n.svg" $x $y $w $h <<'P'
import re,sys
f,x,y,w,h=sys.argv[1],*sys.argv[2:]
s=open(f).read()
s=s[s.index('<svg'):]
s=re.sub(r'<metadata>.*?</metadata>\s*','',s,flags=re.S)
s=re.sub(r'<svg[^>]*>',f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} {w} {h}" role="img" aria-label="LegalConsult">',s,count=1,flags=re.S)
s=s.replace('fill="#000000"','fill="#0C0805"')
open(f,'w').write(s)
P
  cp $L/lc-$n.svg site/img/mark/lc-$n.svg
done
# favicon: free mark on a square viewBox
read w h x y <<<$(magick $T/free-m.png -trim -format '%w %h %X %Y' info: | tr -d '+')
d=$(( (h>w?h:w)+80 )); fx=$((x+w/2-d/2)); fy=$((y+h/2-d/2))
sed -E "s/viewBox=\"[^\"]*\"/viewBox=\"$fx $fy $d $d\"/" $L/lc-free.svg > site/img/mark/favicon.svg
cp site/img/mark/favicon.svg $L/favicon.svg
