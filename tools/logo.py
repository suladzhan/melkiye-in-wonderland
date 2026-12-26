from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from math import cos,pi,sin
from pathlib import Path
font=TTFont('node_modules/@fontsource/nunito/files/nunito-cyrillic-900-normal.woff')
glyphs=font.getGlyphSet()
def line(text,y,width,tall=1):
    chars=[glyphs[font.getBestCmap().get(ord(c),'space')] for c in text]
    scale=width/sum(g.width for g in chars)
    x=(800-width)/2
    paths=''
    for i,g in enumerate(chars):
        pen=SVGPathPen(glyphs)
        g.draw(pen)
        paths+=f'<path transform="translate({x:.2f} {y+abs(i-(len(chars)-1)/2)**2*1.55}) rotate({(i-(len(chars)-1)/2)*2}) scale({scale} {-scale*tall})" d="{pen.getCommands()}"/>'
        x+=scale*g.width
    return paths
def logo(box,a,b,c,ribbon,sparks,back='',under=13):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="{box}">
<defs>
<linearGradient id="honey" x2="0" y2="1"><stop stop-color="#fff882"/><stop offset=".58" stop-color="#ffcc27"/><stop offset="1" stop-color="#ff941b"/></linearGradient>
<g id="a">{a}</g>
<g id="b">{b}</g>
<g id="c">{c}</g>
<path id="spark" d="M0 -42 Q6 -6 34 0 Q5 5 0 42 Q-5 6 -34 0 Q-6 -5 0 -42" fill="#ffde35" stroke="white" stroke-width="6"/>
</defs>{back}
<g stroke-linejoin="round">
<g id="base" stroke="#243567" stroke-width="245" fill="#243567"><use xlink:href="#a"/><use xlink:href="#b"/></g>
<use xlink:href="#base" y="{under}"/>
<use xlink:href="#a" stroke="#2b84ca" stroke-width="72" y="7"/><use xlink:href="#a" fill="white"/>
<use xlink:href="#b" stroke="#c45019" stroke-width="72" y="8"/><use xlink:href="#b" fill="url(#honey)"/>
<path d="{ribbon}" fill="#ee4355" stroke="#243567" stroke-width="12"/>
<use xlink:href="#c" fill="white"/>
{''.join(f'<use xlink:href="#spark" x="{x}" y="{y}"/>' for x,y in sparks)}
</g></svg>'''
Path('assets/logo.svg').write_text(logo('0 0 800 480',line('МЕЛКИЕ',171,718),line('ЧУДЕС',411,614),line('В МИРЕ',263,288),
    'M166 215 Q400 172 634 215 L612 292 Q400 256 188 292Z',((89,256),(711,251))))
# Icons for phones: the same logo with taller rows, because an icon is square.
# The maskable one keeps every letter inside the circle that Android may cut out.
rays=''.join(f'<path d="M400 400 L{400+900*cos(a):.0f} {400+900*sin(a):.0f} L{400+900*cos(a+.13):.0f} {400+900*sin(a+.13):.0f}Z"/>' for a in [k*pi/12 for k in range(24)])
sky=lambda x,y,w:f'''<radialGradient id="sky" cx=".5" cy=".42" r=".75"><stop stop-color="#8fe0ff"/><stop offset=".55" stop-color="#38a9f4"/><stop offset="1" stop-color="#1767cf"/></radialGradient><rect x="{x}" y="{y}" width="{w}" height="{w}" fill="url(#sky)"/><g fill="white" opacity=".13">{rays}</g>'''
rows=(line('МЕЛКИЕ',272,704,1.42),line('ЧУДЕС',654,676,1.42),line('В МИРЕ',414,372,1.25))
ribbon='M116 330 Q400 280 684 330 L656 450 Q400 408 144 450Z'
for name,x,w in (('icon',-22,844),('icon-maskable',-150,1100)):
    Path(f'assets/{name}.svg').write_text(logo(f'{x} {x} {w} {w}',*rows,ribbon,((62,392),(738,388)),sky(x,x,w),16))
# A browser tab is only 32 dots wide, so it gets the first letter.
Path('assets/icon-tab.svg').write_text(logo('0 0 800 800',line('М',640,690),'','','',(),sky(0,0,800),24))


