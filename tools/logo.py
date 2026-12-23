from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from math import sin
from pathlib import Path
font=TTFont('node_modules/@fontsource/nunito/files/nunito-cyrillic-900-normal.woff')
glyphs=font.getGlyphSet()
def line(text,y,width):
    chars=[glyphs[font.getBestCmap().get(ord(c),'space')] for c in text]
    scale=width/sum(g.width for g in chars)
    x=(800-width)/2
    paths=''
    for i,g in enumerate(chars):
        pen=SVGPathPen(glyphs)
        g.draw(pen)
        paths+=f'<path transform="translate({x:.2f} {y+abs(i-(len(chars)-1)/2)**2*1.55}) rotate({(i-(len(chars)-1)/2)*2}) scale({scale} {-scale})" d="{pen.getCommands()}"/>'
        x+=scale*g.width
    return paths
s=f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 800 480">
<defs>
<linearGradient id="honey" x2="0" y2="1"><stop stop-color="#fff882"/><stop offset=".58" stop-color="#ffcc27"/><stop offset="1" stop-color="#ff941b"/></linearGradient>
<g id="a">{line('МЕЛКИЕ',171,718)}</g>
<g id="b">{line('ЧУДЕС',411,614)}</g>
<g id="c">{line('В МИРЕ',263,288)}</g>
<path id="spark" d="M0 -42 Q6 -6 34 0 Q5 5 0 42 Q-5 6 -34 0 Q-6 -5 0 -42" fill="#ffde35" stroke="white" stroke-width="6"/>
</defs>
<g stroke-linejoin="round">
<g id="base" stroke="#243567" stroke-width="245" fill="#243567"><use xlink:href="#a"/><use xlink:href="#b"/></g>
<use xlink:href="#base" y="13"/>
<use xlink:href="#a" stroke="#2b84ca" stroke-width="72" y="7"/><use xlink:href="#a" fill="white"/>
<use xlink:href="#b" stroke="#c45019" stroke-width="72" y="8"/><use xlink:href="#b" fill="url(#honey)"/>
<path d="M166 215 Q400 172 634 215 L612 292 Q400 256 188 292Z" fill="#ee4355" stroke="#243567" stroke-width="12"/>
<use xlink:href="#c" fill="white"/>
<use xlink:href="#spark" x="89" y="256"/><use xlink:href="#spark" x="711" y="251"/>
</g></svg>'''
Path('assets/logo.svg').write_text(s)


