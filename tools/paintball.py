"""Blender 5.2 • covers and surroundings of the five paintball fields.
Run one set at a time, so that all of them can be built side by side:
  blender -b --factory-startup --python tools/paintball.py -- forest
Solid sizes match PROPS in paintball/maps.js. +Z in the game is -Y here.
Surfaces named *_tint stay light and take their colour from the game.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from props_kit import *

WOOD,BARK,CUT='b07a45','7d5233','e0b276'

# ------------------------------------------------------------ shared shapes
def boards(m,c,x0,x1,y,z0,z1,n,depth=.05,gap=.012,flat=False):
    """Planks side by side along x. flat lays them as a floor between y and y+depth."""
    w=(x1-x0)/n
    for k in range(n):
        chunk(m,vary(c),(x0+w*(k+.5),y,(z0+z1)/2),(w-gap,depth,z1-z0),.012)

def crate(m,s,c=WOOD,edge='8a5b32'):
    h=s/2
    chunk(m,tone(c,.62),(0,0,h),(s*.9,s*.9,s*.92),.01)
    for side in range(4):
        a=side*pi/2;put=lambda x,y:(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a))
        for k in range(5):
            x,y=put((k-2)*s*.166,-s*.462)
            chunk(m,vary(c,.1),(x,y,h),(s*.158,.05,s*.8),.01,turn=a)
        x,y=put(0,-s*.49)
        chunk(m,vary(edge),(x,y,h),(s*.13,.045,s*1.02),.01,turn=a,roll=.75)
        for z in (.075*s,s-.075*s):
            x,y=put(0,-s*.485);chunk(m,vary(edge),(x,y,z),(s*.985,.06,s*.15),.014,turn=a)
        x,y=put(-s*.45,-s*.45);chunk(m,vary(edge),(x,y,h),(s*.12,s*.12,s),.014,turn=a)
    for k in range(5):chunk(m,vary(c,.1),((k-2)*s*.166,0,s-.03),(s*.16,s*.86,.05),.01)

def barrel(m,r,h,c,band='4a4f5c',ribs=False):
    if ribs:
        m.loft([(0,r*.93,r*.93,0),(.03,r,r,0),(h*.32,r,r,0),(h*.335,r*1.03,r*1.03,0),(h*.35,r,r,0),(h*.65,r,r,0),(h*.665,r*1.03,r*1.03,0),(h*.68,r,r,0),(h-.03,r,r,0),(h,r*.94,r*.94,0)],c,20,1)
        m.loft([(h,r*.9,r*.9,0),(h-.035,r*.88,r*.88,0)],tone(c,.7),20,1)
        return
    m.loft([(0,r*.8,r*.8,0),(h*.5,r,r,0),(h,r*.8,r*.8,0)],lambda j,k:tone(c,.86+.2*((k*7)%5)/5),20,4)
    for z in (.12,.33,.67,.88):
        q=r*(1-.2*(2*z-1)**2)+.008
        m.loft([(h*z-.028,q,q,0),(h*z+.028,q,q,0)],band,20,1)
    m.loft([(h+.002,r*.7,r*.7,0),(h-.03,r*.68,r*.68,0)],tone(c,.75),20,1)

def deck(m,w,h,d,rw,rd,floor,wall,post,style):
    """Raised platform with a ramp towards -Y. Walls and rails follow the solid shapes."""
    boards(m,floor,-w/2,w/2,0,h-.09,h,int(w/.36),d)
    chunk(m,tone(wall,.5),(0,0,(h-.09)/2),(w-.24,d-.24,h-.1),.01)
    if style=='log':
        n=int((h-.08)/.27)
        for k in range(n):
            z=.14+k*(h-.2)/n
            for y in (-d/2+.12,d/2-.12):log(m,(-w/2-.12,y,z),(w/2+.12,y,z),.135,vary(wall),CUT,8)
            for x in (-w/2+.12,w/2-.12):log(m,(x,-d/2-.12,z),(x,d/2+.12,z),.135,vary(wall),CUT,8)
    elif style=='stone':
        for y,t,l in ((-d/2+.14,0,w),(d/2-.14,0,w),(0,pi/2,d)):
            for sx in ((-w/2+.14,w/2-.14) if t else (0,)):
                courses(m,l,h-.09,.3,wall,(sx,y,0),t)
    elif style=='steel':
        for x in (-w/2+.05,w/2-.05):
            for k in range(int(d/.3)):chunk(m,vary(wall,.03),(x,-d/2+.15+k*.3,(h-.1)/2),(.08+.05*(k%2),.29,h-.1),.02)
        for y in (-d/2+.05,d/2-.05):
            for k in range(int(w/.3)):chunk(m,vary(wall,.03),(-w/2+.15+k*.3,y,(h-.1)/2),(.29,.08+.05*(k%2),h-.1),.02)
    else:
        for y,l in ((-d/2+.2,w),(d/2-.2,w)):rounded(m,wall,(0,y,h*.44),(l+.2,.7,h*.88),.22,3)
        for x in (-w/2+.2,w/2-.2):rounded(m,wall,(x,0,h*.44),(.7,d+.1,h*.88),.22,3)
    # Rails: three closed sides and the two shoulders beside the ramp.
    side=(w-rw)/2
    for (x,y,l,t) in ((0,d/2-.1,w,0),(-w/2+.1,0,d,pi/2),(w/2-.1,0,d,pi/2),(-(rw+side)/2,-d/2+.1,side,0),((rw+side)/2,-d/2+.1,side,0)):
        c,s=cos(t),sin(t)
        if style=='snow':
            rounded(m,tone(wall,1.06),(x,y,h+.44),(l+.12,.34,.92),.15,3,turn=t);continue
        if style=='stone':
            courses(m,l,.9,.24,wall,(x,y,h),t);continue
        for z in (.18,.45,.72):chunk(m,vary(floor if style=='log' else post),(x,y,h+z),(l,.07 if style=='log' else .05,.2 if style=='log' else .12),.018,turn=t)
        chunk(m,vary(post),(x,y,h+.88),(l+.06,.17,.07),.02,turn=t)
        for k in (-.5,.5):chunk(m,vary(post),(x+k*(l-.12)*c,y+k*(l-.12)*s,h+.44),(.15,.15,.9),.025,turn=t)
    # Ramp.
    a=atan2(h,rd);n=int(rd/.34);long=sqrt(h*h+rd*rd)
    for k in range(n):
        f=(k+.5)/n;y=-d/2-rd*(1-f);z=h*f
        chunk(m,vary(floor,.09),(0,y,z-.055),(rw,long/n-.012,.1),.018,pitch=a)
        if k%2:chunk(m,vary(post),(0,y,z+.012),(rw*.86,.05,.035),.01,pitch=a)
    for x in (-rw/2+.07,rw/2-.07):
        for k in range(8):
            f=(k+.5)/8;chunk(m,tone(wall if style!='steel' else post,.9),(x,-d/2-rd*(1-f),(h*f-.1)/2),(.12,rd/8+.01,max(.04,h*f-.1)),.01)

def courses(m,w,h,d,c,at=(0,0,0),turn=0,row=.36,brick=.62,crenel=0,ragged=0,moss=None):
    """Wall of slightly uneven stones, laid in shifted rows."""
    n=max(1,round((h-crenel)/row));rh=(h-crenel)/n
    ct,st=cos(turn),sin(turn)
    def stone_(x,z,l,hh,shade=1):
        col=tone(vary(c,.1),shade)
        if moss and rnd.random()<.16:col=mix(col,moss,.5)
        q=rnd.uniform(-.012,.012)
        chunk(m,col,(at[0]+x*ct-q*st,at[1]+x*st+q*ct,at[2]+z),(l-.012,d+rnd.uniform(-.02,.03),hh-.01),.028,turn=turn)
    for j in range(n):
        x=-w/2;first=True
        while x<w/2-.02:
            l=brick*rnd.uniform(.8,1.2)
            if first and j%2:l*=.55
            first=False
            if w/2-x-l<.2:l=w/2-x
            if not(ragged and j>=n-ragged and rnd.random()<.42):stone_(x+l/2,rh*(j+.5),l,rh)
            x+=l
    if crenel:
        k=max(2,round(w/1.0));u=w/(2*k-1)
        for q in range(k):stone_(-w/2+u*(2*q+.5),h-crenel/2,u,crenel,1.04)

def flag(m,at,h,c,pole='d8dde6',wide=.9):
    x,y,z=at
    m.sweep(pole,[(x,y,z),(x,y,z+h)],.035,n=8,steps=1)
    m.oval('ffd34d',(x,y,z+h),(.07,.07,.07),8,6)
    def pt(j,k):
        u=k/8;return (x+.04+u*wide,y+.09*sin(u*7)*u,z+h-.08-(.52*j/3)*(1-.25*u)-.13*u)
    for flip in (False,True):m.grid(4,9,pt,lambda j,k:tone(c,.84+.16*sin(k*1.1)),loop=False,flip=flip)

# ------------------------------------------------------------------ forest
def forest():
    def pine(m):fir(m,9.6,2.15,'3f8f4b',low=.3)
    def oak(m):
        m.sweep('7a5534',[(0,0,0,.6),(.02,0,.4,.44),(.04,.03,1.6,.35),(0,0,3.6,.3)],n=12,steps=3)
        for k in range(5):
            a=k*TAU/5+.3;m.sweep('73502f',[(cos(a)*.2,sin(a)*.2,.35,.2),(cos(a)*.52,sin(a)*.52,.1,.13),(cos(a)*.8,sin(a)*.8,0,.05)],n=7,steps=2)
            a+=.6;m.sweep('73502f',[(0,0,2.7+.15*k,.17),(cos(a)*.9,sin(a)*.9,3.7+.1*k,.11)],n=7,steps=1)
        crown(m,(0,0,4.9),1.95,'5da347',4)
    def stump(m):
        m.loft([(0,.66,.62,0),(.12,.55,.54,0),(.5,.5,.5,0),(.7,.52,.51,0),(.72,.5,.49,0)],lambda j,k:tone(BARK,.8+.25*(k%2)),18,2)
        for r,c in ((.47,CUT),(.34,tone(CUT,.86)),(.31,CUT),(.18,tone(CUT,.86)),(.15,CUT)):m.loft([(.705,r,r,0),(.735-.02*r,r*.99,r*.99,0)],c,18,1)
        for k in range(5):
            a=k*1.27;m.sweep(BARK,[(cos(a)*.4,sin(a)*.4,.22,.14),(cos(a)*.72,sin(a)*.72,.05,.08),(cos(a)*.95,sin(a)*.95,0,.03)],n=7,steps=2)
        for x,y,r in ((.62,.2,.1),(.7,.02,.07)):
            m.sweep('f5ead6',[(x,y,0,.03),(x,y,.12+r*.4,.025)],n=7,steps=1)
            m.loft([(.1+r*.3,r,r,y,x),(.14+r*.7,r*.8,r*.8,y,x),(.14+r*1.1,.01,.01,y,x)],'e2483d',12,2)
    def logs(m):
        r=.232
        for j,row in enumerate((3,2,1)):
            for k in range(row):
                y=(k-(row-1)/2)*.45;z=r+j*.4;o=rnd.uniform(-.06,.06)
                log(m,(-1.56+o,y,z),(1.56+o,y,z),r,vary('8a5a36',.14))
        for x in (-1.15,1.15):
            for y in (-.6,.6):log(m,(x,y*1.12,0),(x,y*.95,1.0),.07,'6b4528',CUT,7)
        for x in (-.7,.75):m.ring('d9c49a',(x,0,.66),(.62,.66),.03,24,'x')
    def palisade(m):
        for k in range(11):
            x=-1.82+k*.364;h=2.02+rnd.uniform(-.09,.09);r=.182
            c=vary('96683f',.13)
            m.sweep(c,[(x,0,0,r*1.05),(x,0,h*.5,r),(x,0,h,r*.96)],n=9,steps=1)
            m.sweep(CUT,[(x,0,h-.01,r*.95),(x,0,h+.27,.02)],n=9,steps=1)
        for z in (.55,1.55):
            for y in (-.2,.2):log(m,(-2,y,z),(2,y,z),.065,'7a5231',CUT,7)
            for k in range(0,11,2):m.ring('dcc79d',(-1.82+k*.364,0,z),(.2,.27),.022,12)
    def planks(m):
        for x in (-1.25,0,1.25):log(m,(x,.06,0),(x,.06,1.18),.085,'7a5231',CUT,8)
        for k in range(4):chunk(m,vary('b98350',.12),(rnd.uniform(-.05,.05),-.05,.2+k*.27),(2.8,.07,.235),.018,roll=rnd.uniform(-.025,.025))
        chunk(m,vary('a06f42'),(.62,-.11,.6),(1.5,.05,.17),.014,roll=.62)
        for x in (-1.25,1.25):
            m.sweep('8a5f3a',[(x,.08,.75,.05),(x,.24,0,.05)],n=6,steps=1)
        for x in (-1.25,0,1.25):
            for k in range(4):m.oval('5a5f6b',(x,-.09,.2+k*.27),(.022,.012,.022),6,4)
    def tent(m,t):
        w,h,d=1.5,2.1,1.7
        def side(s):
            def pt(j,k):
                u=j/8;y=-d+2*d*k/12;sag=.07*sin(pi*u)*sin(pi*k/12)
                return (s*(w*(1-u)+.02-sag),y,h*u-sag*.5+(.03 if j==8 else 0))
            t.grid(9,13,pt,lambda j,k:tone('ffffff' if (k//2)%2==0 else 'ffe9b8',.78+.24*j/8),loop=False,flip=s>0)
        side(1);side(-1)
        for y,s in ((-d+.06,-1),(d-.06,1)):
            def pt(j,k):
                u=j/6;x=(k/6-.5)*2
                return (x*w*(1-u)*.985,y+.05*s*abs(x)*(1-u),h*u*.985)
            t.grid(7,7,pt,lambda j,k:tone('ffffff',.62+.05*j),loop=False,flip=s<0)
            if s<0:
                m.sweep('4b3a33',[(0,y-.03,.02,.34,.02),(0,y-.03,.8,.19,.02),(0,y-.03,1.45,.02,.02)],n=12,steps=2)
        log(m,(0,-d-.12,h+.02),(0,d+.12,h+.02),.05,'8a5f3a',CUT,7)
        for s in sides:
            for y in (-d,d):
                m.sweep('e9dfc8',[(s*.85,y,.95,.014),(s*2.0,y*1.12,.02,.014)],n=5,steps=1)
                log(m,(s*2.0,y*1.12,0),(s*2.06,y*1.13,.16),.03,'7a5231',CUT,6)
        chunk(m,'d64b40',(1.05,-d-.4,.16),(.5,.36,.32),.05);chunk(m,'f3f5f7',(1.05,-d-.4,.35),(.52,.38,.07),.03)
    def rock(m):
        stone(m,'9aa19c',(0,0,0),(.96,.92,1.3),3,14,9);stone(m,'8c948f',(.62,-.42,0),(.42,.4,.5),8,10,6);stone(m,'7fa55c',(-.1,.05,.95),(.55,.5,.36),6,12,6)
    def boulder(m):
        stone(m,'959c98',(0,0,0),(1.78,1.7,2.5),12,18,12);stone(m,'868e8b',(1.25,-.75,0),(.75,.7,.95),7,12,7);stone(m,'a2a9a4',(-1.2,.85,0),(.8,.7,1.15),9,12,7)
        stone(m,'77a154',(-.1,.1,1.95),(1.05,1,.6),5,14,6)
    def fort(m):
        deck(m,4.4,1.6,4.2,1.9,3.8,'bd8a55','8f623b','7a5231','log')
        for x in (-2.05,2.05):log(m,(x,1.95,1.6),(x,1.95,4.1),.11,'7a5231',CUT,8)
        flag(m,(-2.05,1.95,4.1),1.5,'ff7a2c')
    def box(m):crate(m,1.2)
    def tires(m):
        for k in range(4):
            z=.145+k*.285;x,y=rnd.uniform(-.03,.03),rnd.uniform(-.03,.03)
            m.ring(vary('3c4049',.12),(x,y,z),(.455,.455),.142,24)
            m.ring(['f04f3e','f5f7fa','f04f3e','f5f7fa'][k],(x,y,z),(.575,.575),.03,24)
    prop('pine',pine);prop('oak',oak);prop('stump',stump);prop('logs',logs);prop('palisade',palisade);prop('planks',planks)
    prop('tent',tent,('main','tint'));prop('rock',rock);prop('boulder',boulder);prop('fort',fort,samples=14);prop('crate',box);prop('tires',tires)
    def around(m):
        hills(m,'6f9f63','a9c7b2',56,46,3,12,8)
        # Cabin of the camp and an arch with a banner behind each base.
        for s in sides:
            for x in range(9):log(m,(s*(44+.0),-13.2+0,.25+x*.36),(s*44,-6.6,.25+x*.36),.19,vary(BARK),CUT,8)
            chunk(m,'b4553c',(s*45.6,-9.9,4.1),(5.2,8.2,.25),.05,roll=s*.45);chunk(m,'5f3d27',(s*46.5,-9.9,1.7),(4,6,3.4),.05)
            chunk(m,'ffe8a3',(s*44.35,-8.6,1.7),(.5,.9,.9),.03);chunk(m,'5a3a24',(s*44.3,-11,1.1),(.5,1.2,2.2),.03)
        for x in (-5.5,5.5):log(m,(x,-24.6,0),(x,-24.6,4.6),.2,BARK,CUT,9)
        chunk(m,'d99a4e',(0,-24.6,4.1),(12,.2,1.3),.06)
        for k in range(9):m.sweep(['ff7a2c','ffd34d','49c46a','3f8bff'][k%4],[(-4.8+k*1.2,-24.4,4.2,.33,.05),(-4.8+k*1.2,-24.35,4.2,.33,.02)],n=14,steps=1)
    prop('around',around,ao=False)

def hills(m,near,far,rx,ry,low,high,count=10,cap=None,seed=2):
    g=Random(seed)
    for ring in range(2):
        for k in range(count*2):
            a=TAU*(k+.5*ring+g.uniform(-.2,.2))/(count*2);q=1.05+.55*ring
            r=g.uniform(9,15)*(1+.5*ring);h=g.uniform(low,high)*(.55+.8*ring)
            c=mix(near,far,ring*.8+g.random()*.15)
            x,y=cos(a)*rx*q*1.12,sin(a)*ry*q*1.2
            def pt(j,i,x=x,y=y,r=r,h=h,s=g.random()*9):
                u=j/5;b_=TAU*i/14;w=r*(1-u**1.25)*(1+.12*sin(i*2.1+s))
                return (x+cos(b_)*w,y+sin(b_)*w,h*u-.3)
            m.grid(6,14,pt,lambda j,i,c=c:mix(tone(c,.86+.05*j),cap,clamp((j-2.4)/1.4)) if cap else tone(c,.86+.05*j),cap=True)

# ------------------------------------------------------------------- arena
def arena():
    def seams(m,r,zs,c='ffffff'):
        for z,q in zs:m.ring(c,(0,0,z),(q,q),.028,28)
    def pegs(m,r,n=4):
        for k in range(n):
            a=TAU*(k+.5)/n;m.sweep('e9edf5',[(cos(a)*r,sin(a)*r,.32,.013),(cos(a)*(r+.42),sin(a)*(r+.42),.01,.013)],n=5,steps=1)
            m.oval('2f3a55',(cos(a)*(r+.42),sin(a)*(r+.42),.02),(.05,.05,.04),6,4)
    def round_(m,t,r,h,bands):
        e=min(.2,r*.3)
        rows=[(0,r-e,r-e,0),(.06,r-.05,r-.05,0),(e,r,r,0),(h-e,r,r,0),(h-.06,r-.06,r-.06,0),(h,r-e,r-e,0)]
        t.loft(rows,lambda j,k:tone('ffffff',.74+.02*j),24,3)
        for z in bands:m.loft([(z-.17,r+.004,r+.004,0),(z-.15,r+.012,r+.012,0),(z+.15,r+.012,r+.012,0),(z+.17,r+.004,r+.004,0)],'ffffff',24,1)
        seams(m,r,[(e*.7,r-.01),(h-e*.7,r-.01)],'2b3654');pegs(m,r)
    def can(m,t):round_(m,t,.75,1.95,(1.0,))
    def pillar(m,t):round_(m,t,.62,2.7,(.8,1.9))
    def cake(m,t):round_(m,t,1.35,1.1,(.55,))
    def dorito(m,t):
        def pt(j,k):
            u=j/9;a=TAU*k/24;r=(1.12*(1-u)+.17*u)+.09*sin(pi*u)
            return (sin(a)*r,cos(a)*r,.02+1.9*u)
        t.grid(10,24,pt,lambda j,k:tone('ffffff',.72+.034*j),cap=True)
        t.oval('ffffff',(0,0,1.86),(.2,.2,.12),14,8)
        for z,r in ((.5,.96),(1.18,.6)):m.loft([(z-.12,r+.055+.07,r+.125,0),(z+.12,r+.0,r+.0,0)],'ffffff',24,1)
        seams(m,1,[(.05,1.12)],'2b3654');pegs(m,1.0)
    def temple(m,t):
        def pt(j,k):
            u=j/8;w=1.45*(1-u)+.77*u;d=.62;q,i=divmod(k,6);a=pi/2*(q+i/5);r=.16
            x=(w-r)*(1 if q in (0,3) else -1)+cos(a)*r;y=(d-r)*(1 if q in (0,1) else -1)+sin(a)*r
            if j in (0,8):x*=.95;y*=.86
            return (x,y,.0+2.0*u)
        t.grid(9,24,pt,lambda j,k:tone('ffffff',.72+.036*j),cap=True)
        for s in sides:chunk(m,'ffffff',(0,s*.625,1),(.5,.03,1.5),.012);chunk(m,'ffd34d',(0,s*.645,1.15),(.3,.02,.3),.008,roll=pi/4)
        for z,w in ((.12,1.42),(1.84,.83)):m.sweep('2b3654',[(-w,-.61,z),(w,-.61,z),(w,.61,z),(-w,.61,z)],.02,n=6,steps=1,closed=True)
    def long_(m,t,w,h,d,parts,stripes=True):
        l=w/parts
        for k in range(parts):rounded(t,tone('ffffff',.98 if k%2 else .9),(-w/2+l*(k+.5),0,h/2),(l+.03,d,h),min(.3,d*.32),4)
        for k in range(1,parts):m.sweep('2b3654',[(-w/2+l*k,-d*.47,.1),(-w/2+l*k,-d*.47,h*.9),(-w/2+l*k,d*.47,h*.9),(-w/2+l*k,d*.47,.1)],.018,n=5,steps=1,axis=(1,0,0))
        if stripes:
            for s in sides:
                for k in range(parts):chunk(m,'ffffff',(-w/2+l*(k+.5),s*(d/2+.002),h*.55),(l*.5,.03,h*.26),.012)
    def snake(m,t):long_(m,t,3.4,.95,.9,4)
    def brick(m,t):long_(m,t,2.8,1.5,1,2)
    def wing(m,t):long_(m,t,5,2.1,1.1,4)
    def cross(m,t):
        for a in (pi/4,-pi/4):
            for k in range(4):
                x=(k-1.5)*1.2;rounded(t,tone('ffffff',.98 if k%2 else .9),(x*cos(a),x*sin(a),.625),(1.22,.95,1.25),.28,4,turn=a)
            for s in (-2.41,2.41):chunk(m,'ffffff',(s*cos(a)*.995,s*sin(a)*.995,.64),(.03,.5,.5),.012,turn=a)
    for n,f in dict(can=can,pillar=pillar,cake=cake,dorito=dorito,temple=temple,snake=snake,brick=brick,wing=wing,cross=cross).items():prop(n,f,('main','tint'),power=.5)
    def around(m):
        # Stands along both long sides with a colourful public, an arch and light masts.
        g=Random(4)
        for s in sides:
            for j in range(5):
                y=s*(26.5+j*1.35);z=.45+j*.72
                chunk(m,'c9d3e4',(0,y,z/2),(56,1.35,z),.04);chunk(m,'5f7bd8' if j%2 else '4d69c9',(0,y+s*.35,z+.17),(55.4,.45,.34),.03)
                for k in range(34):
                    if g.random()<.42:continue
                    x=-26.6+k*1.6+g.uniform(-.25,.25);c=g.choice(['ff6b5e','ffd34d','49c46a','3f8bff','b06cf0','ff9d42','f4f7ff'])
                    m.loft([(z+.3,.2,.17,y+s*.2,x),(z+.75,.23,.17,y+s*.2,x),(z+.92,.1,.09,y+s*.2,x)],c,7,1)
                    m.oval(g.choice(['f1c29b','d99a70','8f5a3c','e8b08d']),(x,y+s*.2,z+1.07),(.16,.165,.18),8,6);m.oval(g.choice(['3a2a22','6b4428','1c1a20','d8a04c']),(x,y+s*.24,z+1.14),(.172,.165,.155),8,5)
            for x in (-30.5,30.5):
                for q in range(4):
                    a=q*pi/2+pi/4;m.sweep('8b98b4',[(x+cos(a)*.7,s*27+sin(a)*.7,0,.07),(x+cos(a)*.35,s*27+sin(a)*.35,13,.05)],n=6,steps=1)
                for z in range(1,13):chunk(m,'8b98b4',(x,s*27,z),(1.1-.045*z,1.1-.045*z,.05),.01,turn=.4*z)
                chunk(m,'35415f',(x,s*26.7,13.6),(3.4,.4,1.9),.08)
                for k in range(8):m.oval('fff6cf',(x-1.2+.8*(k%4),s*26.45,13.2+.85*(k//4)),(.3,.12,.3),10,6)
            # Inflatable arch behind each base.
            path=[(s*37.5,-6,0,.75),(s*37.5,-6,3.6,.75),(s*37.5,-4.4,5.6,.75),(s*37.5,0,6.3,.75),(s*37.5,4.4,5.6,.75),(s*37.5,6,3.6,.75),(s*37.5,6,0,.75)]
            m.sweep('3f8bff' if s<0 else 'ff8a2b',path,n=14,steps=5)
            for k in range(6):flag(m,(s*39.5,-19+k*7.6,0),4.2,['ff6b5e','ffd34d','49c46a','3f8bff','b06cf0','ff9d42'][k])
    prop('around',around,ao=False)

# ------------------------------------------------------------------ castle
def castle():
    S,MOSS='b9b3a6','8aa564'
    def wall(m):courses(m,4,2.5,.8,S,crenel=.42,moss=MOSS);chunk(m,tone(S,.8),(0,0,.09),(4.1,.94,.18),.04)
    def lowwall(m):courses(m,3,1.1,.7,S,ragged=1,moss=MOSS);chunk(m,tone(S,.8),(0,0,.08),(3.1,.82,.16),.04);stone(m,S,(1.7,-.35,0),(.28,.24,.24),4,9,5)
    def gate(m):
        for x in (-2.1,2.1):
            courses(m,1.1,3.4,1.1,S,(x,0,0),brick=.6,moss=MOSS);chunk(m,tone(S,1.08),(x,0,3.46),(1.3,1.3,.16),.05)
            m.sweep('6b4a2c',[(x,-.62,2.1),(x,-.78,2.45)],.05,n=7,steps=1);m.oval('ffb52e',(x,-.8,2.62),(.12,.12,.2),10,7);m.oval('fff0a0',(x,-.8,2.58),(.07,.07,.12),8,6)
        for k in range(9):
            x=(k-4)*.35;z=2.98+.34*cos((k-4)/4*1.2)
            chunk(m,vary(S,.1),(x,0,z),(.34,.96,.72),.03,roll=-(k-4)*.1)
        chunk(m,'3f78d8',(0,-.53,2.75),(1.1,.05,1.0),.02);chunk(m,'ffd34d',(0,-.57,2.8),(.4,.03,.4),.01,roll=pi/4)
    def tower(m):
        r=1.9
        for j in range(11):
            n=16
            for k in range(n):
                a=TAU*(k+.5*(j%2))/n
                chunk(m,vary(S,.1) if rnd.random()>.12 else mix(S,MOSS,.5),(sin(a)*(r-.17),cos(a)*(r-.17),.21+j*.42),(.735,.36,.41),.03,turn=-a)
        m.loft([(0,r-.2,r-.2,0),(4.6,r-.2,r-.2,0)],tone(S,.5),16,1)
        m.loft([(4.55,r+.02,r+.02,0),(4.72,r+.24,r+.24,0),(4.98,r+.24,r+.24,0)],tone(S,1.05),20,1)
        for k in range(10):
            a=TAU*k/10;chunk(m,vary(S),(sin(a)*(r+.08),cos(a)*(r+.08),5.2),(.55,.3,.5),.04,turn=-a)
        m.loft([(5.3,r+.1,r+.1,0),(5.45,r+.05,r+.05,0),(6.6,.95,.95,0),(8.1,.02,.02,0)],lambda j,k:tone('4a78c9',.8+.2*(k%2)),20,3)
        flag(m,(0,0,8),1.3,'ff6a3c',wide=.8)
        for a in (0,pi/2,pi,-pi/2):
            chunk(m,'3b3a40',(sin(a)*(r-.02),cos(a)*(r-.02),2.7),(.28,.12,.9),.05,turn=-a);chunk(m,tone(S,1.12),(sin(a)*r,cos(a)*r,2.2),(.5,.2,.12),.03,turn=-a)
    def rampart(m):deck(m,5.2,1.6,3.2,2,3.8,'b9834e',S,'7a5231','stone')
    def hay(m):
        rounded(m,'e8bf5c',(0,0,.62),(1.5,1.25,1.25),.12,3,tint=lambda j,k:tone('e8bf5c',.78+.03*j+.1*((k*5+j*3)%4)/4))
        for x in (-.42,.42):m.ring('b5483a',(x,0,.625),(.635,.635),.022,20,'x')
        for k in range(26):
            a=rnd.random()*TAU;x,z=rnd.uniform(-.7,.7),rnd.uniform(.1,1.2);s=rnd.choice(sides);m.sweep(vary('f3d584'),[(x,s*.6,z),(x+rnd.uniform(-.16,.16),s*(.68+rnd.random()*.05),z+rnd.uniform(-.14,.1))],.01,n=4,steps=1)
    def haystack(m):
        def pt(j,k):
            u=j/8;a=TAU*k/20;r=1.2*(1-u**1.7)*(1+.05*sin(k*3+j*2))+.12*(1-u);return (sin(a)*r,cos(a)*r,1.6*u)
        m.grid(9,20,pt,lambda j,k:tone('e6bb57',.72+.035*j+.12*((k*7+j*5)%5)/5),cap=True)
        m.sweep('8a5f3a',[(.5,-.35,.5,.03),(1.0,-.95,2.0,.03)],n=6,steps=1);
        for k in (-1,0,1):m.sweep('8b95a5',[(.5+k*.07,-.35-k*.03,.5,.014),(.42+k*.08,-.24-k*.04,.12,.01)],n=5,steps=1)
    def wheel(m,x,y,r,c='7a5231'):
        m.ring(c,(x,y,r),(r-.05,r-.05),.055,20,'y')
        for k in range(8):
            a=TAU*k/8;m.sweep(CUT,[(x,y,r),(x+cos(a)*(r-.06),y,r+sin(a)*(r-.06))],.028,n=5,steps=1)
        m.oval('5a5f6b',(x,y,r),(.09,.1,.09),10,6)
    def cart(m):
        boards(m,'b9834e',-1.2,1.2,0,.55,.63,8,1.1)
        for y in (-.56,.56):
            for z in (.74,.94):chunk(m,vary('b9834e'),(0,y,z),(2.46,.06,.17),.015)
            for x in (-.62,.62):wheel(m,x,y*1.17,.42)
        for x in (-1.2,1.2):chunk(m,vary('9a6a3e'),(x,0,.85),(.06,1.16,.4),.015)
        stone(m,'e8bf5c',(0,0,.62),(1.1,.5,.62),3,14,7,.2)
        for y in (-.36,.36):m.sweep('8a5f3a',[(1.2,y,.6,.04),(1.75,y*.9,.12,.035)],n=6,steps=1)
    def well(m):
        for j in range(3):
            for k in range(12):
                a=TAU*(k+.5*(j%2))/12;chunk(m,vary(S,.12),(sin(a)*.9,cos(a)*.9,.17+j*.33),(.5,.28,.32),.035,turn=-a)
        m.loft([(.2,.76,.76,0),(.62,.76,.76,0)],'3f8fc4',20,1)
        for x in (-.9,.9):log(m,(x,0,.9),(x,0,2.35),.07,'7a5231',CUT,8)
        log(m,(-1.0,0,1.95),(1.0,0,1.95),.055,'8a5f3a',CUT,8)
        for s in sides:chunk(m,'c25a42',(0,s*.42,2.5),(2.3,1.02,.09),.02,pitch=-s*.55)
        m.sweep('e6dcc2',[(0,0,1.93),(0,0,1.25)],.018,n=5,steps=1);m.loft([(1.0,.14,.14,0),(1.26,.18,.18,0)],'9a6a3e',12,1)
    def fountain(m):
        m.loft([(0,1.95,1.95,0),(.12,1.95,1.95,0),(.2,1.8,1.8,0),(.6,1.82,1.82,0),(.66,1.95,1.95,0),(.75,1.95,1.95,0),(.75,1.62,1.62,0),(.5,1.6,1.6,0)],lambda j,k:tone('cfc9bd',.9+.1*(k%2)),28,1)
        m.loft([(.56,1.62,1.62,0),(.6,1.4,1.4,0),(.62,.2,.2,0)],lambda j,k:mix('4db4e6','d8f4ff',.35*(j%2)),28,1)
        m.loft([(.5,.4,.4,0),(1.2,.26,.26,0),(1.5,.3,.3,0),(1.62,.95,.95,0),(1.74,.98,.98,0),(1.74,.86,.86,0),(1.66,.7,.7,0)],'d8d2c6',20,2)
        m.loft([(1.69,.84,.84,0),(1.72,.3,.3,0)],'6cc6ef',20,1)
        m.loft([(1.7,.16,.16,0),(2.1,.12,.12,0),(2.2,.36,.36,0),(2.26,.34,.34,0)],'d8d2c6',16,2)
        for k in range(8):
            a=TAU*k/8;m.sweep('bfe9fb',[(cos(a)*.9,sin(a)*.9,1.7,.035),(cos(a)*1.12,sin(a)*1.12,1.45,.04),(cos(a)*1.2,sin(a)*1.2,.62,.05)],n=6,steps=2)
        m.sweep('dff5ff',[(0,0,2.2,.09),(0,0,2.65,.05),(0,0,2.8,.01)],n=8,steps=2)
    def catapult(m):
        for y in (-.66,.66):
            log(m,(-1.5,y,.42),(1.5,y,.42),.12,'8a5f3a',CUT,9)
            for x in (-1.0,1.0):wheel(m,x,y*1.27,.42,'6b4528')
            log(m,(-.55,y,.45),(0,y,1.4),.075,'9a6a3e',CUT,8);log(m,(.55,y,.45),(0,y,1.4),.075,'9a6a3e',CUT,8)
        for x in (-1.2,0,1.2):log(m,(x,-.7,.42),(x,.7,.42),.09,'7a5231',CUT,8)
        log(m,(0,-.76,1.36),(0,.76,1.36),.08,'7a5231',CUT,8)
        log(m,(.95,0,.55),(-1.2,0,1.42),.075,'a8743f',CUT,8)
        m.loft([(1.36,.1,.1,0,-1.3),(1.42,.26,.26,0,-1.3),(1.56,.3,.3,0,-1.3)],'9a6a3e',14,1);m.oval('ff7a3c',(-1.3,0,1.6),(.2,.2,.2),14,9)
    for n,f in dict(wall=wall,lowwall=lowwall,gate=gate,tower=tower,rampart=rampart,hay=hay,haystack=haystack,cart=cart,well=well,fountain=fountain,catapult=catapult).items():prop(n,f,samples=14)
    prop('barrel',lambda m:barrel(m,.42,1.02,'a8733f'));prop('crate',lambda m:crate(m,1.2,'b98350'))
    def around(m):
        hills(m,'86ab70','b4cdbb',64,54,4,13,8,seed=5)
        def big(x,y,l,t,h=6):
            courses(m,l,h,1.4,S,(x,y,0),t,row=.95,brick=2.1,crenel=.9)
        for s in sides:
            big(0,s*25.6,66,0);big(s*37.6,0,46,pi/2)
            for t in sides:
                x,y=s*36.6,t*25;m.loft([(0,3.3,3.3,y,x),(8.4,3.1,3.1,y,x),(8.8,3.7,3.7,y,x),(9.8,3.7,3.7,y,x)],lambda j,k:tone(S,.86+.12*((k+j)%2)),20,3)
                m.loft([(9.7,3.9,3.9,y,x),(12,2,2,y,x),(15,.03,.03,y,x)],lambda j,k:tone('4a78c9' if s<0 else 'd9763b',.82+.18*(k%2)),20,2)
                flag(m,(x,y,14.8),2.4,'ffd34d',wide=1.7)
        # The keep watches over the field.
        chunk(m,tone(S,.96),(0,37,8),(20,11,16),.15,rows=3)
        for x in (-10,10):
            m.loft([(0,3.6,3.6,33,x),(19,3.4,3.4,33,x),(19.6,4,4,33,x),(20.8,4,4,33,x)],lambda j,k:tone(S,.86+.12*((k+j)%2)),18,3);m.loft([(20.7,4.2,4.2,33,x),(27,.04,.04,33,x)],lambda j,k:tone('4a78c9',.82+.18*(k%2)),18,3);flag(m,(x,33,26.6),2.6,'ff6a3c',wide=1.9)
        for x in range(-7,8,2):chunk(m,S,(x,31.6,16.6),(1.1,.7,1.3),.08)
        for x in (-5,0,5):
            for z in (9,13):chunk(m,'3b4a66',(x,31.4,z),(1.3,.3,2.2),.1);chunk(m,'ffe8a3',(x,31.3,z),(.9,.2,1.8),.1)
    prop('around',around,ao=False)

# -------------------------------------------------------------------- port
def port():
    def container(m,t):
        w,h,d=6,2.6,2.44
        chunk(t,'ffffff',(0,0,h/2),(w-.12,d-.14,h-.1),.01)
        n=26
        for k in range(n):
            x=-w/2+.2+(w-.4)*(k+.5)/n
            if k%2==0:
                for s in sides:chunk(t,'ffffff',(x,s*(d/2-.055),h/2),((w-.4)/n*.98,.08,h-.34),.028)
        for k in range(9):chunk(t,tone('ffffff',.95),(-w/2+.4+k*.65,0,h-.04),(.36,d-.3,.06),.02)
        for s in sides:
            for y in (-d/2+.08,d/2-.08):chunk(t,tone('ffffff',.86),(s*(w/2-.08),y,h/2),(.16,.16,h),.02)
            for z in (.08,h-.08):
                chunk(t,tone('ffffff',.86),(0,s*(d/2-.07),z),(w,.14,.16),.02);chunk(t,tone('ffffff',.86),(s*(w/2-.07),0,z),(.14,d,.16),.02)
            for z in (.09,h-.09):
                for y in (-d/2+.09,d/2-.09):chunk(m,'5d6678',(s*(w/2-.07),y,z),(.2,.2,.19),.02)
        for y in (-.58,.58):chunk(t,tone('ffffff',.93),(w/2-.02,y,h/2),(.07,1.06,h-.36),.02)
        for y in (-.85,-.32,.32,.85):
            m.sweep('dfe5ee',[(w/2+.04,y,.2),(w/2+.04,y,h-.2)],.026,n=6,steps=1);chunk(m,'5d6678',(w/2+.06,y,1.1),(.05,.14,.09),.01)
        chunk(m,'f7f9fc',(-1.4,-d/2-.012,1.75),(1.5,.03,.62),.01);chunk(m,'f7f9fc',(-1.4,d/2+.012,1.75),(1.5,.03,.62),.01)
    def pallets(m):
        for k in range(6):
            z=.07+k*.14
            for y in (-.42,0,.42):chunk(m,vary('9a6b3f'),(0,y,z-.03),(1.24,.1,.07),.01)
            for q in range(6):chunk(m,vary('c8965c',.12),(-.55+q*.22,0,z+.03),(.17,1.08,.03),.008)
    def barrier(m):
        for k in range(6):
            c='e8493c' if k%2==0 else 'f5f7fa';x=-1.35+.225+k*.45
            def pt(j,i,x=x):
                w=[.3,.3,.17,.12,.11][j];z=[0,.16,.42,.95,1.05][j]
                return (x+(-.226 if i in (0,1) else .226),(-w if i in (0,3) else w),z)
            m.grid(5,4,pt,c,flip=True,cap=True)
        for x in (-.7,.7):chunk(m,'39404f',(x,0,.05),(.3,.66,.1),.02)
    def forklift(m):
        Y='ffb92e'
        chunk(m,Y,(-.35,0,.62),(1.5,1.12,.62),.1);chunk(m,tone(Y,.92),(-.92,0,.95),(.42,1.12,.55),.1);chunk(m,'39404f',(-.3,0,.98),(.5,.62,.16),.04);chunk(m,'39404f',(-.55,0,1.25),(.13,.62,.5),.04)
        for x in (-1.0,.42):
            for y in (-.54,.54):log(m,(x*.92,y*.9,.9),(x*.8,y*.9,1.86),.032,'39404f','39404f',6)
        chunk(m,'39404f',(-.28,0,1.87),(1.35,1.08,.06),.02)
        for x,r in ((-.95,.27),(.28,.32)):
            for y in (-.55,.55):
                m.sweep('2a2e38',[(x,y-.11,r),(x,y+.11,r)],r,n=18,steps=1,axis=(1,0,0));m.sweep('dfe5ee',[(x,y-.125,r),(x,y+.125,r)],r*.48,n=12,steps=1)
        for y in (-.33,.33):
            chunk(m,'39404f',(.66,y,.98),(.12,.12,1.9),.02);chunk(m,'8b95a5',(1.02,y,.08),(.68,.14,.06),.015)
        for z in (.35,1.0,1.7):chunk(m,'5d6678',(.72,0,z),(.08,.86,.12),.02)
        m.ring('39404f',(.13,0,1.28),(.16,.16),.024,16,'x');m.oval('ff7a3c',(-.4,0,1.96),(.09,.09,.08),10,6)
    def reel(m):
        r=.85
        for y in (-.49,.49):
            m.sweep('b98350',[(0,y-.05,r),(0,y+.05,r)],r,n=26,steps=1,axis=(1,0,0))
            for k in range(6):
                a=TAU*k/6;s=1 if y>0 else -1
                chunk(m,vary('9a6b3f'),(cos(a)*.42,y+s*.06,r+sin(a)*.42),(.7,.04,.12),.01,roll=-a)
            m.oval('5d6678',(0,y*1.13,r),(.13,.05,.13),12,6)
        for k in range(7):m.ring(['2f6fd0','3c7fe2'][k%2],(0,-.39+k*.13,r),(.58,.58),.07,26,'y')
    def dock(m):deck(m,6,1.4,3.2,2,3.4,'8f9bb0','6e7b93','ffb92e','steel')
    def bollard(m):
        m.loft([(0,.36,.36,0),(.07,.36,.36,0),(.12,.2,.2,0),(.52,.18,.18,0),(.6,.3,.3,0),(.74,.3,.3,0),(.8,.16,.16,0)],lambda j,k:'ffb92e' if 5<j<12 else '39404f',18,3)
    prop('container',container,('main','tint'));prop('crate',lambda m:crate(m,1.4,'c08c55','96683f'));prop('barrel',lambda m,t:barrel(t,.42,1.05,'ffffff',ribs=True),('main','tint'))
    for n,f in dict(pallets=pallets,barrier=barrier,forklift=forklift,reel=reel,dock=dock,bollard=bollard).items():prop(n,f)
    def around(m):
        g=Random(9)
        # Quay edge, a cargo ship at the pier, cranes and stacks of containers.
        chunk(m,'9aa5b5',(0,25,-1.4),(96,5,2.9),.1);
        for x in range(-44,45,4):chunk(m,'39404f',(x,27.55,-.7),(.8,.3,1.4),.08)
        def hull(j,k):
            u=k/24;x=-34+68*u;z=[-2.2,.5,3.4,5.2][j];w=[4.2,5.2,5.8,5.8][j]*min(1,(1-u)*5.5+.06)**.55*min(1,u*9+.6)
            return (x+(j*1.0*max(0,u-.8)*5),34.5-w,z)
        def hull2(j,k):
            p=hull(j,k);return (p[0],69-p[1],p[2])
        cc=lambda j,k:['c8433b','c8433b','2f4a7d','f5f7fa'][j]
        m.grid(4,25,hull,cc,loop=False,flip=True);m.grid(4,25,hull2,cc,loop=False)
        chunk(m,'8b98b4',(-1,34.5,4.9),(62,10.4,.4),.05)
        for k in range(7):
            for j in range(3):
                for q in range(2):
                    if g.random()<.86-.2*j:chunk(m,g.choice(['e8493c','2f7bd8','ffb92e','3da866','f08a3c','8b6cd9']),(-14+k*6.4,32.1+q*4.8,6.4+j*2.6),(6.1,2.4,2.55),.06)
        chunk(m,'f5f7fa',(-26,34.5,9.5),(8,9,9),.2);chunk(m,'2b3b58',(-21.95,34.5,12),(.2,8,1.2),.05);chunk(m,'2b3b58',(-26,29.95,12),(6.4,.2,1.2),.05);m.loft([(13,1.5,1.5,34.5,-27),(17,1.3,1.3,34.5,-27)],lambda j,k:'e8493c' if j<3 else '2f4a7d',16,3)
        for x in (-22,20):
            for a in (-5,5):
                for y in (24.5,38.5) if False else (23.6,27.2):m.sweep('e8653c',[(x+a,y,0,.42),(x+a*.8,y,15,.36)],n=6,steps=1,axis=(1,0,0))
            chunk(m,'e8653c',(x,25.4,15.2),(10,4.6,.9),.1)
            for s in (-1.6,1.6):chunk(m,'e8653c',(x+s,32,16.1),(.5,34,.9),.08)
            for k in range(8):chunk(m,'d3552f',(x,17+k*4.2,16.1),(3.4,.25,.5),.04)
            m.sweep('d3552f',[(x,25.4,15.4,.3),(x,25.4,22,.25)],n=6,steps=1);m.sweep('b8c2d2',[(x,25.4,22),(x,48,16.6)],.09,n=5,steps=1);m.sweep('b8c2d2',[(x,25.4,22),(x,16,16.6)],.09,n=5,steps=1)
            chunk(m,'f5f7fa',(x,30,14.7),(2,2.6,1.8),.1)
        for s in sides:
            for k in range(7):
                for j in range(g.choice([1,2,2,3])):chunk(m,g.choice(['e8493c','2f7bd8','ffb92e','3da866','f08a3c','8b6cd9']),(s*(39.5+(k%2)*.4),-18.5+k*6.2,1.3+j*2.6),(2.4,6,2.55),.06)
        for k in range(5):
            x=-32+k*16;chunk(m,vary('c9d3e4',.05),(x,-31,4.5),(15,9,9),.1);chunk(m,['2f7bd8','e8493c','3da866','ffb92e','8b6cd9'][k],(x,-31,9.3),(15.4,9.4,.8),.1);chunk(m,'5d6678',(x,-26.4,2.4),(6,.2,4.8),.05)
            for q in range(7):chunk(m,'7b8699',(x,-26.28,.5+q*.62),(5.8,.1,.12),.02)
            chunk(m,'35415f',(x,-26.35,6.6),(9,.2,1.2),.05)
    prop('around',around,ao=False)

# -------------------------------------------------------------------- snow
def snow():
    ICE,SNOW='bfe2f5','f6fbff'
    def cap(m,x0,x1,y,z,d,h=.16):
        """A soft drift along the top of a wall."""
        n=max(2,int((x1-x0)/.55))
        for k in range(n):m.oval(SNOW,(x0+(x1-x0)*(k+.5)/n,y+rnd.uniform(-.04,.04),z),((x1-x0)/n*.72,d*.56,h*rnd.uniform(.8,1.2)),10,6)
    def icewall(m):
        courses(m,4,2.1,.84,ICE,row=.42,brick=.8);cap(m,-2,2,0,2.08,.9,.13)
        for k in range(5):m.oval(SNOW,(-1.8+k*.9,-.42,.02),(.55,.3,.2),10,6);m.oval(SNOW,(-1.6+k*.8,.42,.02),(.5,.3,.18),10,6)
    def lowice(m):
        courses(m,3,1.0,.8,ICE,row=.5,brick=.75);cap(m,-1.5,1.5,0,.98,.86,.13)
        for k in range(4):m.oval(SNOW,(-1.3+k*.85,-.4,.02),(.5,.28,.18),10,6)
    def igloo(m):
        R=2.25
        for j in range(6):
            a0=j/6*pi/2;a1=(j+1)/6*pi/2;n=max(4,round(16*cos((a0+a1)/2)))
            for k in range(n):
                b0,b1=TAU*(k+.5*(j%2)+.02)/n,TAU*(k+.5*(j%2)+.98)/n
                c=vary(mix(ICE,SNOW,.45),.05)
                def pt(q,i,a0=a0,a1=a1,b0=b0,b1=b1):
                    u,v=q/3,i/4;e=R-(.0 if 0<q<3 and 0<i<4 else .075)
                    a=a0+.012+(a1-a0-.024)*u;b_=b0+(b1-b0)*v
                    return (sin(b_)*cos(a)*e,cos(b_)*cos(a)*e,sin(a)*e*.978)
                m.grid(4,5,pt,c,loop=False,flip=True)
        def core(j,k):
            a=j/7*pi/2*.99;b_=TAU*k/20;return (sin(b_)*cos(a)*2.14,cos(b_)*cos(a)*2.14,sin(a)*2.1)
        m.grid(8,20,core,tone(ICE,.7),flip=True)
        def tunnel(r,y0,y1,c):
            for k in range(7):
                a0,a1=pi*k/7+.02,pi*(k+1)/7-.02
                am=(a0+a1)/2;chunk(m,vary(c,.05),(cos(am)*r*.92,(y0+y1)/2,sin(am)*r*1.72+.02),(r*.52,y1-y0,.2),.03,roll=-(am-pi/2))
        tunnel(.75,-2.95,-2.32,mix(ICE,SNOW,.5));tunnel(.75,-2.3,-1.7,mix(ICE,SNOW,.4))
        chunk(m,'3d5f86',(0,-2.05,.55),(1.05,.4,1.1),.12)
        for k in range(14):a=TAU*k/14;m.oval(SNOW,(sin(a)*2.2,cos(a)*2.2,0),(.5,.5,.2),9,5)
    def snowman(m):
        for z,r in ((.42,.6),(1.08,.44),(1.6,.3)):stone(m,SNOW,(0,0,z) if z>.5 else (0,0,.42),(r,r,r*.94),int(z*9),16,10,.03)
        for s in sides:
            m.oval('2a2e38',(s*.11,-.27,1.68),(.036,.03,.042),8,6);m.sweep('6b4528',[(s*.38,0,1.18,.028),(s*.72,-.06,1.42,.02),(s*.86,-.08,1.62,.012)],n=6,steps=2)
        m.sweep('ff8a2b',[(0,-.27,1.6,.05),(0,-.6,1.57,.006)],n=9,steps=1)
        for z in (.98,1.16):m.oval('2a2e38',(0,-.42,z),(.035,.03,.035),8,6)
        m.ring('e2483d',(0,0,1.36),(.3,.3),.075,20);m.sweep('e2483d',[(.2,-.27,1.34,.08,.03),(.26,-.42,1.02,.09,.03)],n=8,steps=2)
        m.loft([(1.82,.34,.34,0),(1.86,.34,.34,0),(1.87,.21,.21,0),(2.18,.2,.2,0),(2.2,.12,.12,0)],lambda j,k:'e2483d' if 6<=j<=9 else '2f3a55',18,3)
    def cabin(m):
        w,d,h=5,4,2.75
        n=9
        for k in range(n):
            z=.17+k*.31
            for y in (-d/2+.16,d/2-.16):log(m,(-w/2-.08,y,z),(w/2+.08,y,z),.168,vary('8a5a36',.13),CUT,8)
            for x in (-w/2+.16,w/2-.16):log(m,(x,-d/2-.08,z),(x,d/2+.08,z),.168,vary('8a5a36',.13),CUT,8)
        chunk(m,'5a3a24',(0,0,1.4),(w-.4,d-.4,2.6),.02)
        a=.62
        for s in sides:
            chunk(m,'6b4528',(0,s*1.18,3.62),(w+.7,3.05,.14),.03,pitch=-s*a)
            def pt(j,k,s=s):
                u=j/6;x=(k/14-.5)*(w+.85);y=s*(.02+2.55*u);bump=.05*sin(k*1.9+j)+.03*sin(k*3.1)
                return (x,y,4.62-1.82*u+.2*(1-abs(2*u-1)**6)+bump*(0<j<6))
            m.grid(7,15,pt,SNOW,loop=False,flip=s<0)
        for x in (-w/2+.1,w/2-.1):
            m.sweep('7a4f2f',[(x,-1.9,2.75,.05),(x,0,4.35,.05),(x,1.9,2.75,.05)],n=6,steps=1)
            def tri(j,k,x=x):
                u=j/4;return (x*.99,(k/4-.5)*3.7*(1-u),2.75+1.6*u)
            for f in (0,1):m.grid(5,5,tri,'8a5a36',loop=False,flip=bool(f))
        for s in sides:
            chunk(m,'5a3a24',(s*1.35,-d/2-.02,1.5),(1.12,.16,1.02),.03);chunk(m,'ffe39a',(s*1.35,-d/2-.05,1.5),(.92,.16,.82),.02);chunk(m,'5a3a24',(s*1.35,-d/2-.09,1.5),(.07,.12,.86),.01);chunk(m,'5a3a24',(s*1.35,-d/2-.09,1.5),(.94,.12,.07),.01);cap(m,s*1.35-.6,s*1.35+.6,-d/2-.12,.96,.3,.1)
        chunk(m,'b5483a',(0,-d/2-.02,1.05),(1.0,.18,2.1),.04);m.oval('ffd34d',(.34,-d/2-.14,1.02),(.05,.05,.05),8,6)
        chunk(m,'a8543f',(1.5,.9,4.3),(.62,.62,1.9),.04);cap(m,1.15,1.85,.9,5.25,.7,.14)
        for k in range(10):
            for s in sides:m.oval(SNOW,(-2.4+k*.54,s*2.0,.02),(.5,.36,.24),9,5)
    def hill(m):
        w,h,d,rw,rd=4.8,1.5,4.2,2.2,3.6
        deck(m,w,h,d,rw,rd,tone(SNOW,.96),SNOW,ICE,'snow')
        for k in range(16):
            a=TAU*k/16;m.oval(SNOW,(cos(a)*w*.53,sin(a)*d*.53,.02),(.75,.75,.34),10,6)
        for x in (-2.2,2.2):flag(m,(x,1.9,h+.7),2.0,'3f8bff' if x<0 else 'ff8a2b')
    def snowpine(m):fir(m,8.4,2.0,'3f8468',snow=SNOW,low=.3)
    def sled(m):
        for y in (-.4,.4):
            m.sweep('c0392f',[(-1.1,y,.12,.045),(.7,y,.08,.045),(1.05,y,.2,.045),(1.16,y,.5,.04),(1.0,y,.66,.035)],n=8,steps=4)
            for x in (-.8,0,.6):m.sweep('c0392f',[(x,y,.1),(x,y*.94,.4)],.035,n=6,steps=1)
        for k in range(5):chunk(m,vary('d89b58'),(-.12,-.36+k*.18,.43),(1.95,.165,.05),.015)
        for x,y,z,s,c,r in ((-.55,-.05,.64,.42,'3f8bff','ffd34d'),(.05,.12,.62,.36,'49c46a','ffffff'),(.52,-.1,.58,.3,'ff6b5e','ffffff')):
            chunk(m,c,(x,y,z),(s*1.15,s*1.25,s),.03);chunk(m,r,(x,y,z),(s*1.17,.08,s*1.02),.01);chunk(m,r,(x,y,z),(.08,s*1.27,s*1.02),.01)
    def balls(m):
        for r,n,z in ((.68,8,.24),(.28,3,.24),(.42,5,.6),(.0,1,.6),(.2,3,.86)):
            for k in range(n):
                a=TAU*k/n+z;stone(m,SNOW,(cos(a)*r,sin(a)*r,z),(.25,.25,.245),k+int(z*9),10,7,.05)
    def crystal(m):
        for x,y,h,r,lx,ly in ((0,0,2.4,.42,.02,.03),(.32,.12,1.5,.27,.22,.06),(-.3,.16,1.7,.27,-.24,.1),(.05,-.34,1.25,.24,.04,-.24),(-.2,-.26,.8,.18,-.24,-.24)):
            def pt(j,k,x=x,y=y,h=h,r=r,lx=lx,ly=ly):
                u=[0,.72,1][j];q=[1,.92,.04][j];a=TAU*k/6;return (x+lx*u+sin(a)*r*q,y+ly*u+cos(a)*r*q,h*u)
            for k in range(6):
                def face(j,i,k=k,pt=pt):return pt(j,k+i)
                m.grid(3,2,face,lambda j,i,k=k:tone(mix('57b7ee','d6f3ff',j/2),.86+.14*(k%3)/2),loop=False)
        for k in range(8):a=TAU*k/8;m.oval(SNOW,(cos(a)*.5,sin(a)*.5,0),(.28,.28,.16),9,5)
    def woodpile(m):
        for j,row in enumerate((5,4,4)):
            for k in range(row):log(m,(-1.26,(k-(row-1)/2)*.21*1.05+rnd.uniform(-.01,.01),.12+j*.21),(1.26,(k-(row-1)/2)*.21*1.05,.12+j*.21),.108,vary('8a5a36',.15),CUT,7)
        for j,row in enumerate((4,3)):
            for k in range(row):log(m,(-1.26,(k-(row-1)/2)*.22,.74+j*.2),(1.26,(k-(row-1)/2)*.22,.74+j*.2),.105,vary('8a5a36',.15),CUT,7)
        cap(m,-1.28,1.28,0,1.05,.78,.15)
    def snowrock(m):stone(m,'94a3b4',(0,0,0),(1.1,1.05,1.3),5,14,9);stone(m,SNOW,(-.02,.04,.78),(.86,.8,.62),7,14,7,.1);stone(m,'8796a8',(.75,-.5,0),(.45,.4,.5),3,10,6)
    for n,f in dict(icewall=icewall,lowice=lowice,igloo=igloo,snowman=snowman,cabin=cabin,hill=hill,snowpine=snowpine,sled=sled,balls=balls,crystal=crystal,woodpile=woodpile,snowrock=snowrock).items():prop(n,f,samples=14,power=.45)
    def around(m):
        hills(m,'9fb9d3','c9d9ea',62,52,9,24,9,SNOW,7)
        # Ice towers mark the corners of the fortress.
        for s in sides:
            for t in sides:
                x,y=s*37,t*25.4
                m.loft([(0,2.6,2.6,y,x),(6.4,2.3,2.3,y,x),(6.8,2.8,2.8,y,x),(7.8,2.8,2.8,y,x)],lambda j,k:tone(ICE,.88+.12*((k+j)%2)),18,3);m.loft([(7.7,2.6,2.6,y,x),(8.6,1.8,1.8,y,x),(9,.1,.1,y,x)],SNOW,18,3);flag(m,(x,y,8.8),2.6,'3f8bff' if s<0 else 'ff8a2b',wide=1.8)
            courses(m,44,3.2,1.1,ICE,(s*37.4,0,0),pi/2,row=.8,brick=2,crenel=.7)
            courses(m,68,2.4,1.0,ICE,(0,s*25.8,0),0,row=.8,brick=2,crenel=.7)
    prop('around',around,ao=False)

if __name__=='__main__':
    name=sys.argv[sys.argv.index('--')+1]
    globals()[name]()
    export(name)
