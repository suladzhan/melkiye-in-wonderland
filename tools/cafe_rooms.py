"""Interiors of the five cafés. Units are metres, the cook looks towards +Y.

Worktop  y -1.8..-0.42, top at .86     Counter  y .85..1.4, top at .98
Guests   y 1.8                          Back wall y 5.2, side walls x +-4.4 with a doorway
Surfaces: main is lit and shaded, glow shines by itself (lamps, sky behind the windows).
"""
from props_kit import *

W,BACK,FRONT,TOP=4.4,5.2,-2.4,3.9
DOOR=(1.45,2.75,2.15)

# ------------------------------------------------------------------ helpers
def sheet(m,origin,u,v,nu,nv,col,hole=None,flip=False):
    """Flat grid of separate quads: crisp tiles, and enough points for baked shade."""
    o,u,v=Vector(origin),Vector(u),Vector(v)
    for a in range(nu):
        for b_ in range(nv):
            if hole and hole((a+.5)/nu,(b_+.5)/nv):continue
            s=len(m.verts);c=color(col(a,b_))
            for x,y in ((a,b_),(a+1,b_),(a+1,b_+1),(a,b_+1)):
                m.verts.append(tuple(o+u*(x/nu)+v*(y/nv)));m.colors.append(c)
            f=(s,s+1,s+2,s+3);m.faces.append(f[::-1] if flip else f)
def floor(m,col,step=.4):
    nx,ny=round(2*W/step),round((BACK-FRONT)/step)
    sheet(m,(-W,FRONT,0),(2*W,0,0),(0,BACK-FRONT,0),nx,ny,col)
def back(m,col,windows=(),step=.2,y=BACK):
    nx,nz=round(2*W/step),round(TOP/step)
    def hole(a,b_):
        x,z=-W+2*W*a,TOP*b_
        return any(x0<x<x1 and z0<z<z1 for x0,x1,z0,z1 in windows)
    sheet(m,(-W,y,0),(2*W,0,0),(0,0,TOP),nx,nz,col,hole)
def flank(m,col,step=.2):
    ny,nz=round((BACK-FRONT)/step),round(TOP/step)
    def hole(a,b_):y=FRONT+(BACK-FRONT)*a;return DOOR[0]<y<DOOR[1] and TOP*b_<DOOR[2]
    for s in sides:sheet(m,(s*W,FRONT,0),(0,BACK-FRONT,0),(0,0,TOP),ny,nz,col,hole,flip=s<0)
def arch(m,c,depth=.18):
    """Door posts in both side walls."""
    for s in sides:
        for y in (DOOR[0],DOOR[1]):chunk(m,c,(s*W,y,DOOR[2]/2),(depth,.1,DOOR[2]),.02)
        chunk(m,c,(s*W,(DOOR[0]+DOOR[1])/2,DOOR[2]+.05),(depth,DOOR[1]-DOOR[0]+.24,.14),.025)
def outdoors(g,sky,low,ground):
    """Bright street behind the two doorways."""
    for s in sides:
        sheet(g,(s*(W+1.9),-.6,0),(0,8,0),(0,0,3.4),1,6,lambda a,b_:mix(low,sky,b_/5),flip=s<0)
        sheet(g,(s*W,-.6,-.004),(s*1.9,0,0),(0,8,0),2,2,lambda a,b_:ground,flip=s<0)
def view(g,x0,x1,z0,z1,sky,low,y=BACK+1.2):
    e=1.15;sheet(g,(x0-e,y,z0-e),(x1-x0+2*e,0,0),(0,0,z1-z0+2*e),4,10,lambda a,b_:mix(low,sky,b_/9))
def hill(g,c,pts,y,z0=0):
    """Silhouette from a list of (x,z)."""
    for (xa,za),(xb,zb) in zip(pts,pts[1:]):
        s=len(g.verts);g.verts+=[(xa,y,z0),(xb,y,z0),(xb,y,zb),(xa,y,za)];g.colors+=[tone(c,.86)]*2+[color(c)]*2;g.faces.append((s,s+1,s+2,s+3))
def frame_(m,c,x0,x1,z0,z1,bars=1,cross=1,t=.07,y=BACK):
    for x in (x0,x1):chunk(m,c,(x,y-.03,(z0+z1)/2),(t,.12,z1-z0+t),.012)
    for z in (z0,z1):chunk(m,c,((x0+x1)/2,y-.03,z),(x1-x0+t,.12,t),.012)
    for k in range(bars):chunk(m,c,(x0+(x1-x0)*(k+1)/(bars+1),y-.01,(z0+z1)/2),(t*.5,.06,z1-z0),.008)
    for k in range(cross):chunk(m,c,((x0+x1)/2,y-.01,z0+(z1-z0)*(k+1)/(cross+1)),(x1-x0,.06,t*.5),.008)
def counter(m,top,body,trim,panel,z=.98):
    """Guests on one side, shelves for the cook on the other."""
    chunk(m,body,(0,1.12,z/2-.03),(2*W,.46,z-.06),.01);chunk(m,top,(0,1.125,z-.03),(2*W,.6,.06),.018)
    n=8;w=2*W/n
    for k in range(n):
        x=-W+w*(k+.5);chunk(m,panel(k),(x,.885,.47),(w-.1,.03,.68),.02);chunk(m,trim,(x,.865,.62),(.16,.02,.025),.008)
    chunk(m,trim,(0,.88,.045),(2*W,.04,.09),.01)
def worktop(m,top,body,edge,z=.86):
    chunk(m,body,(0,-1.12,z/2-.03),(6.9,1.3,z-.06),.01)
    n=12
    for k in range(n):chunk(m,vary(top,.03),(-3.45+6.9*(k+.5)/n,-1.12,z-.03),(6.9/n-.004,1.42,.06),.004)
    chunk(m,edge,(0,-1.85,z-.035),(6.9,.05,.08),.012);chunk(m,edge,(0,-.4,z-.03),(6.9,.04,.07),.01)
def table(m,x,y,top,leg,r=.5,h=.74,cloth=None):
    if cloth:
        n=32
        def pt(j,k):
            a=TAU*k/n;w=[.001,r*.98,r,r*1.04,r*1.07][j];zz=[h+.02,h+.02,h+.012,h-.14,h-.3][j]
            w*=1+(.05*sin(a*8) if j>2 else 0);return (x+sin(a)*w,y+cos(a)*w,zz)
        m.grid(5,n,pt,cloth,flip=True)
    else:m.loft([(h-.04,r*.97,r*.97,y,x),(h-.03,r,r,y,x),(h,r,r,y,x),(h+.006,r*.97,r*.97,y,x)],lambda j,k:tone(top,.8+.09*j),30,1)
    m.loft([(0,.22,.22,y,x),(.03,.22,.22,y,x),(.06,.05,.05,y,x),(h-.04,.05,.05,y,x)],leg,16,1)
def chair(m,x,y,turn,seat,wood,h=.45,tall=.95):
    f=frame((x,y,0),turn)
    for a in (-.17,.17):
        for b_ in (-.17,.17):m.sweep(wood,[f((a,b_,0)),f((a*.95,b_*.95,h if b_<0 else h))],.02,n=6,steps=1)
        m.sweep(wood,[f((a,.18,h)),f((a*.95,.22,tall))],.02,n=6,steps=1)
    p=f((0,0,h));chunk(m,seat,p,(.42,.42,.05),.018,turn=turn)
    for z in (h+.24,tall-.05):p=f((0,.205+.02*(z-h),z));chunk(m,wood if z<h+.3 else seat,p,(.36,.03,.1),.012,turn=turn)
def stool(m,x,y,seat,leg,h=.62,r=.19):
    m.loft([(0,.17,.17,y,x),(.025,.17,.17,y,x),(.04,.035,.035,y,x),(h-.08,.035,.035,y,x),(h-.07,r*.96,r*.96,y,x),(h,r,r,y,x),(h+.03,r*.8,r*.8,y,x),(h+.035,.002,.002,y,x)],lambda j,k:color(leg) if j<4 else tone(seat,.8+.06*(j-3)),20,1)
def pot_plant(m,x,y,pot,leaves,h=.8,n=14,size=.16,z=0,r=.16):
    m.loft([(z,r*.75,r*.75,y,x),(z+r*1.6,r,r,y,x),(z+r*1.75,r*1.06,r*1.06,y,x),(z+r*1.75,r*.9,r*.9,y,x),(z+r*1.6,.002,.002,y,x)],lambda j,k:tone(pot,.8+.06*j) if j<3 else '5a3b28',18,1)
    g=Random(int(x*10+y*7))
    for k in range(n):
        a=k*2.4;q=.35+.65*(k/n);b_=z+r*1.6;l=h*(1.05-.5*q)
        tip=(x+cos(a)*size*2.2*q,y+sin(a)*size*2.2*q,b_+l)
        m.sweep(vary(leaves,.15),[(x,y,b_,.012,.006),(x+cos(a)*size*q,y+sin(a)*size*q,b_+l*.65,size*.34,.008),(*tip,size*.36,.007),(tip[0]+cos(a)*size*.5,tip[1]+sin(a)*size*.5,tip[2]-size*.25,.004,.002)],n=6,steps=2,axis=(-sin(a),cos(a),0))
def lamp(m,g,x,y,z,shade,cord='2b2f38',light='fff0c0',r=.2,kind='cone'):
    m.sweep(cord,[(x,y,TOP),(x,y,z+.2)],.008,n=5,steps=1)
    if kind=='cone':m.loft([(z,r,r,y,x),(z+.015,r*1.01,r*1.01,y,x),(z+.16,r*.35,r*.35,y,x),(z+.22,r*.18,r*.18,y,x)],lambda j,k:tone(shade,.85+.06*j),22,2,cap=False);g.oval(light,(x,y,z+.03),(r*.42,r*.42,r*.42),12,8)
    else:
        g.loft([(z-.17,r*.45,r*.45,y,x),(z-.12,r*.82,r*.82,y,x),(z,r,r,y,x),(z+.12,r*.82,r*.82,y,x),(z+.17,r*.45,r*.45,y,x)],lambda j,k:tone(light if kind=='ball' else shade,.86+.16*sin(j*2.4)),22,3)
        for q in (-.18,.18):m.loft([(z+q-.012,r*.48,r*.48,y,x),(z+q+.012,r*.48,r*.48,y,x)],cord,16,1)
def jars(m,x0,x1,y,z,cols,seed=1,r=.06,cap='b9824f'):
    n=int((x1-x0)/(r*2.5))
    g=Random(seed)
    for k in range(n):
        x=x0+(k+.5)*(x1-x0)/n;h=.13+.05*g.random();c=cols[k%len(cols)]
        m.loft([(z,r*.9,r*.9,y,x),(z+.012,r,r,y,x),(z+h*.85,r,r,y,x),(z+h,r*.75,r*.75,y,x)],lambda j,q,c=c:tone(c,.85+.07*j),12,1)
        m.loft([(z+h,r*.8,r*.8,y,x),(z+h+.03,r*.8,r*.8,y,x)],cap,12,1)
def shelf(m,x0,x1,y,z,c):
    chunk(m,c,((x0+x1)/2,y,z-.02),(x1-x0,.26,.04),.01)
    for x in (x0+.12,x1-.12):chunk(m,tone(c,.8),(x,y+.05,z-.1),(.04,.14,.14),.01)
def bunting(m,cols,x0,x1,y,z,n=14,drop=.18):
    pts=[(x0+(x1-x0)*k/n,y,z-drop*sin(pi*k/n)) for k in range(n+1)]
    m.sweep('f2efe6',pts,.006,n=4,steps=1)
    for k in range(n):
        a,c=Vector(pts[k]),Vector(pts[k+1]);s=len(m.verts);t=(a+c)/2+Vector((0,-.004,-.2))
        m.verts+=[tuple(a.lerp(c,.1)),tuple(a.lerp(c,.9)),tuple(t)];m.colors+=[color(cols[k%len(cols)])]*3;m.faces.append((s,s+2,s+1))
def picture(m,x,z,w,h,frame_c,paint_,y=BACK-.03):
    chunk(m,frame_c,(x,y,z),(w,.05,h),.015);paint_(lambda u,v,d=.03:(x+u*w*.42,y-d,z+v*h*.42))
def blob(m,c,at,rx,rz,n=14):
    """Flat painted spot on a wall."""
    s=len(m.verts);x,y,z=at;m.verts+=[(x+cos(TAU*k/n)*rx,y,z+sin(TAU*k/n)*rz) for k in range(n)];m.colors+=[color(c)]*n;m.faces.append(tuple(range(s,s+n)))
def rug(m,x,y,w,d,cols):
    for k,c in enumerate(cols):
        f=1-k*.17
        if f<=.1:break
        chunk(m,c,(x,y,.006+.003*k),(w-(1-f)*d,d*f,.006),.002)

# -------------------------------------------------------------------- Japan
def japan(m,g):
    wood,dark,paper='b98a58','4a3026','f7efdc'
    floor(m,lambda a,b_:vary('c2935c',.07) if b_<9 else tone('cdbf84',1+.05*((a//2+b_//4)%2)))
    win=[(-3.0,-1.2,.9,2.5),(1.2,3.0,.9,2.5)]
    back(m,lambda a,b_:tone('efe2c6',.97+.03*(a%2)) if b_>3 else vary('a5764a',.06),win)
    flank(m,lambda a,b_:tone('efe2c6',.95) if b_>3 else vary('a5764a',.06));arch(m,dark)
    outdoors(g,'bfe3f7','fbe6ea','d9cdb4')
    for x0,x1,z0,z1 in win:
        view(g,x0,x1,z0,z1,'8fcdf0','fde3e6');frame_(m,dark,x0,x1,z0,z1,3,2,.08)
    # Fuji on the left, a pagoda on the right, cherry blossom on both.
    y=BACK+1.1
    hill(g,'6f8fc4',[(-4.2,.9),(-3.2,1.35),(-2.5,2.02),(-2.3,2.08),(-2.1,2.02),(-1.3,1.3),(-.4,.9)],y,.2);hill(g,'ffffff',[(-2.82,1.72),(-2.5,2.02),(-2.3,2.08),(-2.1,2.02),(-1.78,1.72)],y-.02,1.7)
    hill(g,'7fb36a',[(-4,1.0),(-2.6,1.12),(-.6,.98)],y-.04,.2);hill(g,'7fb36a',[(.6,1.02),(2.2,1.15),(3.8,1.0)],y-.04,.2)
    for k in range(4):
        z=1.1+.3*k;w=.62-.11*k;hill(g,'b8323a',[(2.1-w,z+.12),(2.1-w*.6,z+.26),(2.1+w*.6,z+.26),(2.1+w,z+.12)],y-.06,z+.1);hill(g,'f6ead2',[(2.1-w*.55,z+.12),(2.1+w*.55,z+.12)],y-.05,z-.06)
    r=Random(3)
    for cx in (-3.1,3.0):
        for k in range(26):g.oval(['ffb7cd','ffd3e0','ff9dbb'][k%3],(cx+r.gauss(0,.33),y-.1,2.2+r.gauss(0,.2)),(.13,.03,.11),8,6)
    # Noren curtain above the middle, scrolls, lanterns.
    chunk(m,dark,(0,BACK-.12,2.5),(2.0,.05,.05),.01)
    for k in range(4):
        x=-.72+.48*k;chunk(m,'2f4f8f' if k%2 else '355a9e',(x,BACK-.13,2.16),(.44,.02,.62),.006);blob(m,'fbf4e6',(x,BACK-.145,2.16),.14,.14);blob(m,['f27d9b','fbf4e6'][0],(x,BACK-.148,2.16),.085,.085,5)
    chunk(m,wood,(0,BACK-.03,1.0),(1.7,.06,1.9),.01)
    for k in range(5):
        for q in range(4):chunk(m,paper,(-.66+.33*k,BACK-.07,.36+.43*q),(.29,.02,.39),.004)
    for x in (-3.7,3.7):
        picture(m,x,1.75,.55,1.2,'8c2f35',lambda P:None);chunk(m,paper,(x,BACK-.06,1.75),(.42,.02,1.05),.004)
        for k in range(5):m.sweep('2a2126',[(x-.1+.02*k,BACK-.08,2.1-.17*k),(x+.1,BACK-.08,2.08-.17*k+.03*sin(k*2))],.014,n=5,steps=1)
        blob(m,'d5333c',(x+.1,BACK-.08,1.35),.05,.05,4)
    for x,yy in ((-2.6,3.4),(0,3.7),(2.6,3.4)):lamp(m,g,x,yy,2.35,'ff5a3c',dark,'ffd9a0',.24,'paper')
    # Low tables with cushions, bamboo in the corners.
    for x in (-2.4,0,2.4):
        chunk(m,'7a4a2e',(x,3.75,.42),(1.25,.72,.06),.02)
        for a in (-.5,.5):
            for b_ in (-.26,.26):chunk(m,'5a3524',(x+a,3.75+b_,.2),(.07,.07,.4),.01)
        for b_ in (-.62,.62):rounded(m,'c8323c' if b_<0 else '2f4f8f',(x,3.75+b_,.09),(.55,.42,.14),.06,3)
        m.loft([(.45,.05,.05,3.75,x),(.52,.075,.075,3.75,x),(.56,.05,.05,3.75,x)],'3f6f8f',14,2)
        m.sweep('6b4a35',[(x,3.75,.55),(x+.05,3.72,.8),(x-.03,3.74,.98)],.012,n=6,steps=2)
        for k in range(7):m.oval(['ffb7cd','ff9dbb'][k%2],(x+.05*sin(k*2.4),3.73+.03*cos(k),.72+.045*k),(.035,.03,.03),7,5)
    for s in sides:
        for k in range(6):
            x,yy=s*(3.95-.13*(k%3)),4.75-.16*(k//2);m.sweep(vary('7faa4e',.12),[(x,yy,0),(x+.02*s,yy,2.7)],.032,n=8,steps=1)
            for q in range(4):m.loft([(.5+.6*q,.04,.04,yy,x),(.53+.6*q,.04,.04,yy,x)],'5f8a38',8,1)
            for q in range(4):a=k+q*1.7;m.sweep(vary('6fae44',.15),[(x,yy,1.5+.35*q,.004),(x+cos(a)*.16,yy+sin(a)*.1,1.62+.35*q,.03,.004),(x+cos(a)*.36,yy+sin(a)*.2,1.5+.35*q,.003)],n=5,steps=2)
    counter(m,'8a5a35','6a4230','c8a05a',lambda k:vary('7c4f38',.06));worktop(m,'c99a63','6a4230','8a5a35')
    # Porcelain and a waving cat for good luck.
    for x in (-3.95,3.95):
        m.loft([(.98,.05,.05,1.25,x),(1.0,.13,.12,1.25,x),(1.14,.14,.12,1.25,x),(1.24,.08,.07,1.25,x)],'fffaf2',20,3);m.oval('fffaf2',(x,1.24,1.33),(.125,.11,.105),16,10)
        for s in sides:
            m.sweep('fffaf2',[(x+s*.075,1.24,1.4,.035),(x+s*.09,1.24,1.47,.004)],n=6,steps=1);m.oval('2a2126',(x+s*.045,1.135,1.34),(.012,.008,.016),7,5)
        m.oval('f27d9b',(x,1.13,1.31),(.012,.01,.009),6,4);m.ring('d5333c',(x,1.24,1.235),(.085,.075),.014,18);m.oval('ffcf3f',(x,1.15,1.215),(.022,.02,.022),8,6)
        m.sweep('fffaf2',[(x+.11,1.2,1.16,.035),(x+.17,1.17,1.3,.033),(x+.16,1.16,1.42,.04)],n=9,steps=3)

# -------------------------------------------------------------------- Italy
def italy(m,g):
    floor(m,lambda a,b_:vary('c9764a' if (a+b_)%2 else 'd98a5a',.05))
    win=[(-3.2,-1.6,1.0,2.4),(1.6,3.2,1.0,2.4)]
    def plaster(a,b_):
        g_=Random(a*31+b_);return tone('f3d9a8',.95+.06*g_.random()) if b_>4 else vary('b8623d',.09)
    back(m,plaster,win);flank(m,plaster);arch(m,'8d5a38')
    outdoors(g,'9fd6f7','fdf0d4','e6d3ae')
    for x0,x1,z0,z1 in win:
        view(g,x0,x1,z0,z1,'6fc0f0','fbe9c4');frame_(m,'3f7f56',x0,x1,z0,z1,1,1,.09)
        for s,x in ((-1,x0-.24),(1,x1+.24)):
            chunk(m,'3f7f56',(x,BACK-.05,(z0+z1)/2),(.38,.05,z1-z0+.04),.01)
            for k in range(9):chunk(m,'4f9668',(x,BACK-.08,z0+.1+k*.15),(.3,.02,.09),.008,pitch=.3)
        chunk(m,'a5603c',((x0+x1)/2,BACK-.14,z0-.1),(1.5,.2,.18),.02)
        for k in range(15):m.oval(['ef4f5f','ffd23e','ff8fb0'][k%3],((x0+x1)/2-.68+.097*k,BACK-.16+.05*sin(k*2),z0+.04+.04*(k%2)),(.055,.05,.05),8,6)
        for k in range(12):m.oval('4f9f45',((x0+x1)/2-.66+.12*k,BACK-.13,z0+.0),(.07,.06,.05),7,5)
    y=BACK+1.1
    for c,o,z in (('9fc27a',0,1.35),('83b061',.7,1.2),('6f9f4f',1.6,1.08)):hill(g,c,[(-4.4+k*.44,z+.12*sin(k*.9+o)) for k in range(21)],y-.02*o,.2)
    for x in (-3.0,-2.75,-1.75,1.8,2.05,3.05):hill(g,'3f7a45',[(x-.07,1.2),(x-.04,1.75),(x,2.02),(x+.04,1.75),(x+.07,1.2)],y-.06,1.15)
    hill(g,'f3d6a4',[(2.3,1.55),(2.75,1.55)],y-.05,1.2);hill(g,'cf6a45',[(2.24,1.55),(2.52,1.72),(2.81,1.55)],y-.055,1.54);hill(g,'f3d6a4',[(-2.45,1.95),(-2.25,1.95)],y-.05,1.2);hill(g,'cf6a45',[(-2.5,1.95),(-2.35,2.12),(-2.2,1.95)],y-.055,1.94)
    # The big pizza oven in the middle of the back wall.
    n=30
    for j in range(7):
        t=j/7*pi*.5;rr=1.05*cos(t)
        for k in range(int(22*cos(t))+3):
            q=int(22*cos(t))+3;a=pi*k/(q-1)
            if j<3 and abs(a-pi/2)<.42:continue
            chunk(m,vary('cc7048' if (k+j)%3 else 'b85c3a',.08),(-cos(a)*rr,BACK-.02-sin(a)*rr*.72,.92+1.02*sin(t)),(.2,.12,.15),.02,turn=a-pi/2)
    m.grid(9,25,lambda j,k:(-cos(pi*k/24)*1.0*cos(j/8*pi/2),BACK-.02-sin(pi*k/24)*.7*cos(j/8*pi/2),.86+1.12*sin(j/8*pi/2)),'9a5a3c',loop=False,flip=True)
    chunk(m,'b98d6c',(0,BACK-.42,.44),(2.3,.95,.88),.03,top='d6b995')
    for k in range(9):chunk(m,vary('a5603c',.1),(-1.0+.25*k,BACK-.9,.3+.3*(k%2)),(.23,.03,.26),.01)
    m.grid(2,15,lambda j,k:(cos(pi*k/14)*.36*(1-j),BACK-.72,.93+sin(pi*k/14)*.5*(1-j)),'2a1510',loop=False)
    for k in range(7):g.sweep(['ff7a1e','ffc24a','ff5a1e'][k%3],[(-.21+.07*k,BACK-.78,.93,.05),(-.18+.06*k,BACK-.79,1.06+.04*(k%2),.035),(-.17+.057*k,BACK-.78,1.2+.05*(k%3),.004)],n=7,steps=2)
    chunk(m,'8d5a38',(0,BACK-.2,2.62),(2.6,.2,.1),.02)
    for k,x in enumerate((-1.1,-.8,-.5,.5,.8,1.1)):
        for q in range(7):m.oval(['f7ecd6','eadbb8'][q%2] if k%2 else ['d8342a','b82a22'][q%2],(x+.035*(q%2*2-1),BACK-.26,2.5-.055*q),(.04,.036,.042),8,6)
    # Round tables under checked cloths.
    for x,yy in ((-2.6,3.5),(2.6,3.5),(-.95,3.15),(.95,3.15)):
        table(m,x,yy,'ffffff','6a4230',.47,.72,lambda j,k:'d63a34' if (k//2+j)%2 else 'fbf6ea')
        for t in ((.6,-.0),(-.6,.0)):chair(m,x+t[0]*1.1,yy,pi/2 if t[0]<0 else -pi/2,'e0b070','8d5a38')
        m.loft([(.74,.05,.05,yy,x),(.77,.065,.065,yy,x),(.84,.05,.05,yy,x),(.86,.055,.055,yy,x)],'fbf6ea',14,2)
        for k in range(9):m.oval(['ffd23e','ffffff','ff8fb0'][k%3],(x+.055*cos(k*2.4)*sqrt(k/6),yy+.055*sin(k*2.4)*sqrt(k/6),.93-.012*(k%4)),(.032,.032,.028),7,5);m.sweep('4f9f45',[(x,yy,.85,.006),(x+.05*cos(k*2.4),yy+.05*sin(k*2.4),.91,.005)],n=4,steps=1)
    for s in sides:
        shelf(m,s*3.95-.35,s*3.95+.35,BACK-.16,1.75,'8d5a38');jars(m,s*3.95-.33,s*3.95+.33,BACK-.16,1.75,['d8342a','f0c24a','5f9f45','e8e0c8'],3)
        shelf(m,s*3.95-.35,s*3.95+.35,BACK-.16,1.25,'8d5a38');jars(m,s*3.95-.33,s*3.95+.33,BACK-.16,1.25,['f5d271','a5603c','d8342a'],5)
        pot_plant(m,s*3.95,3.0,'b9623a','6f9f5a',.9,18,.14,0,.2)
    for x in (-2.6,0,2.6):lamp(m,g,x,3.3,2.4,'3f7f56','2b2f38','ffe9b0',.23)
    bunting(m,['3fae6a','fbf6ea','d8342a'],-4.2,4.2,3.0,2.78,26,.25)
    counter(m,'e9dcc6','b9623a','8d5a38',lambda k:vary('c9764a',.05));worktop(m,'e6d6bd','8d5a38','b9824f')
    for s in sides:pot_plant(m,s*3.95,1.22,'c9704a','4f9f45',.28,16,.07,.98,.09)

# ------------------------------------------------------------------- Russia
def russia(m,g):
    logc='c08a4e'
    floor(m,lambda a,b_:vary('b9824c',.08),.4)
    win=[(-3.1,-1.7,1.05,2.25),(1.7,3.1,1.05,2.25)]
    back(m,lambda a,b_:tone('8a5a34',.9),win)
    for q in range(14):
        z=.14+.28*q
        spans=[(-W,W)] if not .95<z<2.35 else [(-W,-3.1),(-1.7,1.7),(3.1,W)]
        for a,b_ in spans:log(m,(a,BACK-.02,z),(b_,BACK-.02,z),.145,vary(logc,.06),'e8c68e',9)
        for s in sides:
            for a,b_ in ([(FRONT,DOOR[0]),(DOOR[1],BACK)] if z<DOOR[2] else [(FRONT,BACK)]):log(m,(s*W,a,z),(s*W,b_,z),.145,vary(logc,.06),'e8c68e',8)
    arch(m,'c8332e',.34);outdoors(g,'cfe6f7','ffffff','eef4fa')
    for x0,x1,z0,z1 in win:
        view(g,x0,x1,z0,z1,'8fc4ee','eaf3fb');frame_(m,'f7f2ea',x0,x1,z0,z1,1,1,.08,BACK-.12)
        # Carved white and blue window boards.
        x=(x0+x1)/2
        for k in range(9):chunk(m,'2f6fb5' if k%2 else 'f7f2ea',(x-.72+.18*k,BACK-.2,z1+.16+.09*(1-abs(k-4)/4)*1.6),(.16,.05,.18+.16*(1-abs(k-4)/4)),.02)
        for s in sides:
            for k in range(6):m.oval('2f6fb5' if k%2 else 'c8332e',(x+s*.8,BACK-.2,z0+.1+.2*k),(.065,.025,.075),9,6)
        chunk(m,'2f6fb5',(x,BACK-.2,z0-.1),(1.7,.08,.12),.02)
        for s in sides:
            for k in range(5):m.sweep('f7f2ea' if k%2 else 'e8554a',[(x+s*(.66-.09*k),BACK-.17,z1-.02),(x+s*(.66-.05*k),BACK-.18,z1-.5),(x+s*.62,BACK-.17,z1-.8)],.05-.004*k,n=6,steps=2)
    y=BACK+1.05
    hill(g,'ffffff',[(-4.2+.42*k,1.28+.07*sin(k*1.3)) for k in range(21)],y,.2)
    # Onion domes on the right, birches on the left.
    for x,w,h,c in ((2.4,.16,1.78,'e6b23a'),(2.08,.11,1.6,'2f8f5a'),(2.72,.11,1.6,'2f6fb5')):
        hill(g,'fff6ea',[(x-w*.7,h),(x+w*.7,h)],y-.03,1.2);hill(g,c,[(x-w*.5,h),(x-w,h+w*.9),(x-w*.7,h+w*1.6),(x,h+w*2.6),(x+w*.7,h+w*1.6),(x+w,h+w*.9),(x+w*.5,h)],y-.04,h)
    for k,x in enumerate((-2.95,-2.65,-2.3,-1.95)):
        hill(g,'f7f7f2',[(x-.03,2.6),(x+.03,2.6)],y-.03,1.2)
        for q in range(5):hill(g,'3a3a42',[(x-.03,1.37+.25*q),(x+.012,1.375+.25*q)],y-.035,1.34+.25*q)
        for q in range(7):g.oval(['f2c84a','e8a93a'][q%2],(x+.14*cos(q*2.4),y-.05,2.15+.07*q),(.09,.02,.07),7,5)
    # A white stove with painted tiles.
    chunk(m,'f7f1e6',(0,BACK-.45,.75),(2.3,.85,1.5),.05);chunk(m,'f7f1e6',(0,BACK-.32,2.05),(1.5,.6,1.3),.05);chunk(m,'2f6fb5',(0,BACK-.46,1.52),(2.42,.9,.08),.02)
    m.grid(2,15,lambda j,k:(cos(pi*k/14)*.42*(1-j),BACK-.885,.55+sin(pi*k/14)*.55*(1-j)),'241512',loop=False)
    for k in range(7):g.sweep(['ff7a1e','ffc24a','ff5a1e'][k%3],[(-.24+.08*k,BACK-.9,.56,.05),(-.2+.067*k,BACK-.91,.7+.04*(k%2),.036),(-.18+.06*k,BACK-.9,.86+.05*(k%3),.004)],n=7,steps=2)
    for k in range(9):
        a=pi*k/8;chunk(m,'2f6fb5' if k%2 else 'c8332e',(cos(a)*.53,BACK-.89,.55+sin(a)*.67),(.13,.03,.13),.02,roll=-(a-pi/2))
    for x in (-.85,.85):
        for z in (.35,.75,1.15):
            chunk(m,'fffdf8',(x,BACK-.885,z),(.3,.02,.3),.01);blob(m,'2f6fb5',(x,BACK-.898,z),.1,.1,8);blob(m,'fffdf8',(x,BACK-.9,z),.055,.055,8);blob(m,'c8332e',(x,BACK-.902,z),.03,.03,8)
    for k,(x,s) in enumerate(((-.85,.19),(-.56,.15),(-.34,.115),(-.18,.085))):
        # Nesting dolls on the stove shelf.
        z=1.56;yy=BACK-.6;c=['d8342a','2f8f5a','2f6fb5','e6a93a'][k]
        m.loft([(z,s*.42,s*.42,yy,x),(z+s*.3,s*.55,s*.55,yy,x),(z+s*.95,s*.5,s*.5,yy,x),(z+s*1.15,s*.36,s*.36,yy,x),(z+s*1.5,s*.42,s*.42,yy,x),(z+s*1.85,s*.2,s*.2,yy,x),(z+s*1.92,.002,.002,yy,x)],c,18,3)
        m.oval('ffe0c2',(x,yy-s*.27,z+s*1.45),(s*.27,s*.17,s*.27),12,8);m.oval('fff3d0',(x,yy-s*.42,z+s*.62),(s*.28,s*.14,s*.34),12,8)
        for q in (-1,1):m.oval('2a2126',(x+q*s*.1,yy-s*.44,z+s*1.47),(s*.035,s*.02,s*.045),6,4)
        m.oval('d8342a',(x,yy-s*.55,z+s*.62),(s*.12,s*.05,s*.12),9,6)
    m.loft([(1.56,.09,.09,BACK-.6,.6),(1.6,.17,.17,BACK-.6,.6),(1.78,.19,.19,BACK-.6,.6),(1.88,.12,.12,BACK-.6,.6),(1.93,.13,.13,BACK-.6,.6)],lambda j,k:'e6b23a' if (k+j)%5==0 else 'a5282c',22,2)
    for x,yy in ((-2.6,3.55),(0,3.2),(2.6,3.55)):
        chunk(m,'9a6236',(x,yy,.72),(1.35,.66,.07),.02);chunk(m,'fbf6ea',(x,yy,.762),(.5,.67,.012),.004)
        for q in range(5):chunk(m,'d8342a',(x-.2+.1*q,yy-.3,.77),(.05,.05,.004),.001,turn=pi/4)
        for a in (-.55,.55):chunk(m,'8a5630',(x+a,yy,.35),(.09,.5,.7),.015)
        for b_ in (-.55,.55):
            chunk(m,'b9824c',(x,yy+b_,.43),(1.25,.26,.05),.015)
            for a in (-.5,.5):chunk(m,'8a5630',(x+a,yy+b_,.2),(.07,.2,.4),.012)
        m.loft([(.77,.07,.07,yy,x),(.8,.1,.1,yy,x),(.86,.12,.12,yy,x)],'c8332e',16,2,cap=False)
        for k in range(7):m.oval(['e33a3a','f2a53a'][k%2],(x+.06*cos(k*2.4),yy+.06*sin(k*2.4),.86),(.045,.045,.043),9,6)
    rug(m,0,2.35,7.4,.85,['a5282c','e6b23a','2f5f45','f3ead8','a5282c'])
    for s in sides:
        pot_plant(m,s*3.85,4.55,'c8332e','5f9f4a',.8,16,.15,0,.19)
        shelf(m,s*3.85-.35,s*3.85+.35,BACK-.28,1.65,'8a5630');jars(m,s*3.85-.33,s*3.85+.33,BACK-.28,1.65,['c41f45','7fb34a','f2a53a','8a1f4d'],4,.065,'c8332e')
    for x in (-2.6,2.6):lamp(m,g,x,3.5,2.38,'e6b23a','6a4230','ffe3a0',.23)
    counter(m,'b9824c','7a3b26','e6b23a',lambda k:'a5282c' if k%2 else '8f2226');worktop(m,'c99a63','7a3b26','a5282c')
    for k in range(8):
        x=-W+2*W/8*(k+.5)
        for q in range(5):m.oval(['e6b23a','2f8f5a'][q%2],(x-.24+.12*q,.866,.36+.05*sin(q*1.6)),(.045,.012,.045 if q%2 else .06),8,5)
    # Bread and bagels wait on the counter.
    for s in sides:
        m.loft([(.98,.16,.14,1.24,s*3.95),(1.0,.2,.17,1.24,s*3.95),(1.07,.21,.18,1.24,s*3.95),(1.15,.12,.1,1.24,s*3.95),(1.17,.002,.002,1.24,s*3.95)],lambda j,k:tone('b06a2c',.85+.03*j),20,2)
        for k in range(4):m.ring('d9953f',(s*3.62,1.24,1.0+.042*k),(.075,.075),.028,18)

# ------------------------------------------------------------------- Turkey
def turkey(m,g):
    floor(m,lambda a,b_:['e9dcc4','2f8fa0','e9dcc4','d8c4a0'][(a%2)*2+(b_%2)] if (a+b_)%2 else 'efe4cf')
    win=[(-3.2,-1.4,.95,2.45),(1.4,3.2,.95,2.45)]
    def tile(a,b_):
        if b_>6:return tone('f7ead0',.97+.03*(a%2))
        if b_==6:return color('c9763c')
        return color([['1f8fa3','f4f7f5'],['f4f7f5','2f6fb5']][(a//1)%2][b_%2])
    def rounded_hole(a,b_):
        x,z=-W+2*W*a,TOP*b_
        for x0,x1,z0,z1 in win:
            c,r=(x0+x1)/2,(x1-x0)/2
            if x0<x<x1 and z0<z<z1 and (z<z1-r*.62 or ((x-c)/r)**2+((z-z1+r*.62)/(r*.62))**2<1):return True
        return False
    step=.1;sheet(m,(-W,BACK,0),(2*W,0,0),(0,0,TOP),88,39,lambda a,b_:tile(a//2,b_//2),rounded_hole)
    flank(m,tile);arch(m,'c9763c');outdoors(g,'8fd0f5','fff0d0','e8d8b4')
    for x0,x1,z0,z1 in win:
        view(g,x0,x1,z0,z1,'5fb4ec','ffe6b8');c,r=(x0+x1)/2,(x1-x0)/2
        path=[(x0,z0),(x0,z1-r*.62)]+[(c-r*cos(t*pi/14),z1-r*.62+sin(t*pi/14)*r*.62) for t in range(1,14)]+[(x1,z1-r*.62),(x1,z0)]
        m.sweep('c9763c',[(x,BACK-.04,z) for x,z in path],.055,n=8,steps=1,axis=(0,1,0));chunk(m,'c9763c',(c,BACK-.08,z0),(x1-x0+.24,.2,.09),.02)
        chunk(m,'c9763c',(c,BACK-.02,(z0+z1)/2),(.04,.05,z1-z0),.008)
    # The Bosphorus with a bridge on the left, a mosque and gulls on the right.
    y=BACK+1.1;hill(g,'2f86c4',[(-4.4,1.35),(4.4,1.35)],y-.01,.2)
    hill(g,'7fae7a',[(-4.2,1.5),(-3.4,1.62),(-2.6,1.45),(-1.6,1.55),(-.6,1.4)],y,1.3);hill(g,'8fb886',[(.6,1.45),(1.6,1.52),(2.8,1.46),(4,1.55)],y,1.3)
    for x in (-2.85,-1.75):hill(g,'d8443a',[(x-.025,2.15),(x+.025,2.15)],y-.03,1.25)
    hill(g,'d8443a',[(-3.8,1.62),(-.8,1.62)],y-.03,1.58)
    for k in range(17):
        x=-2.85+1.1*k/16;z=1.66+.48*(2*k/16-1)**2;hill(g,'e8776a',[(x-.008,z),(x+.008,z)],y-.035,1.6)
        if k:g.sweep('d8443a',[(px,y-.036,pz),(x,y-.036,z)],.011,n=4,steps=1)
        px,pz=x,z
    for x,w,h in ((2.3,.36,1.62),(1.95,.17,1.55),(2.65,.17,1.55)):hill(g,'f3ead8',[(x-w,h),(x+w,h)],y-.04,1.3);hill(g,'8fb0c4',[(x+w*cos(pi-pi*k/12),h+w*.85*sin(pi*k/12)) for k in range(13)],y-.045,h)
    for x in (1.68,2.92):hill(g,'f3ead8',[(x-.025,2.2),(x+.025,2.2)],y-.04,1.3);hill(g,'6f93a8',[(x-.035,2.2),(x,2.38),(x+.035,2.2)],y-.045,2.2)
    for k,(x,z) in enumerate(((-3.0,2.3),(-2.2,2.4),(1.75,2.42),(2.1,2.3))):
        for s in sides:g.sweep('ffffff',[(x,y-.1,z,.006),(x+s*.07,y-.1,z+.035,.009),(x+s*.13,y-.1,z+.01,.003)],n=4,steps=2)
    # Niche with copper ware, evil eye beads and a carpet on the wall.
    chunk(m,'8a5a38',(0,BACK-.06,1.35),(1.9,.1,2.5),.03);chunk(m,'2a4f6a',(0,BACK-.1,1.35),(1.7,.06,2.3),.02)
    for z in (.75,1.35,1.95):
        chunk(m,'a8703f',(0,BACK-.2,z),(1.7,.26,.05),.012)
        for k in range(5):
            x=-.66+.33*k;h=.18+.08*((k+int(z*3))%3)
            m.loft([(z+.03,.06,.06,BACK-.2,x),(z+.06,.095,.095,BACK-.2,x),(z+h*.75,.075,.075,BACK-.2,x),(z+h,.04,.04,BACK-.2,x),(z+h+.05,.06,.06,BACK-.2,x)],lambda j,q,k=k:tone(['c9763c','1f8fa3','e0a13c'][k%3],.8+.03*j+.12*(q%4==0)),16,2)
    for s in sides:
        x=s*3.8
        for k,(c) in enumerate(('8f2230','e0b04a','1f6f8f','f0e2c4','8f2230')):chunk(m,c,(x,BACK-.03-.012*k,1.6),(.86-.15*k,.02,1.7-.26*k),.004)
        for k in range(4):chunk(m,'e0b04a',(x,BACK-.1,1.15+.3*k),(.13,.01,.13),.002,roll=pi/4)
        for k in range(10):m.sweep('f0e2c4',[(x-.4+.089*k,BACK-.03,.75),(x-.4+.089*k,BACK-.03,.64)],.008,n=4,steps=1)
        for k in range(3):
            xx,z=s*(1.18),2.55-.3*k
            for q,(c,r) in enumerate((('1f4fbf',.095),('ffffff',.06),('6fc4f0',.042),('16181f',.02))):blob(m,c,(xx,BACK-.05-.006*q,z),r,r,18)
    # Mosaic lamps in several colours.
    for k,(x,yy) in enumerate(((-3.1,3.2),(-1.9,3.8),(-.65,3.3),(.65,3.8),(1.9,3.3),(3.1,3.8))):
        c=['ff6a4a','ffc23e','3fc4d8','7fd46a','ff8fc0','6f8fff'][k];z=2.3+.1*(k%2)
        m.sweep('b8642e',[(x,yy,TOP),(x,yy,z+.2)],.008,n=5,steps=1);m.loft([(z+.16,.08,.08,yy,x),(z+.24,.03,.03,yy,x)],'b8642e',12,1)
        g.loft([(z-.17,.03,.03,yy,x),(z-.12,.13,.13,yy,x),(z,.19,.19,yy,x),(z+.12,.13,.13,yy,x),(z+.17,.07,.07,yy,x)],lambda j,q,c=c:color('fff3cf') if (q+j)%4==0 else tone(c,.85+.3*((q*3+j)%3)/2),20,3)
    # Low divans with cushions and brass tables.
    for x in (-2.5,2.5):
        chunk(m,'8f2230',(x,4.35,.24),(2.3,.62,.42),.05,top='b83040')
        for k in range(4):rounded(m,['1f8fa3','e0b04a','f0e2c4','d8443a'][k],(x-.84+.56*k,4.55,.62),(.46,.2,.4),.09,3)
    for x,yy in ((-2.5,3.45),(0,3.35),(2.5,3.45)):
        m.loft([(.56,.42,.42,yy,x),(.575,.45,.45,yy,x),(.6,.45,.45,yy,x),(.59,.42,.42,yy,x)],lambda j,k:tone('e0a13c',.85+.2*(k%3==0)),32,1)
        for k in range(6):
            a=TAU*k/6;chunk(m,'6a3f28',(x+cos(a)*.27,yy+sin(a)*.27,.28),(.05,.05,.56),.01,turn=a)
        for k in range(3):
            a=TAU*k/3+.5;xx,yy2=x+cos(a)*.24,yy+sin(a)*.24
            m.loft([(.6,.045,.045,yy2,xx),(.608,.06,.06,yy2,xx),(.612,.02,.02,yy2,xx),(.64,.026,.026,yy2,xx),(.67,.022,.022,yy2,xx),(.7,.034,.034,yy2,xx)],lambda j,k:'c2451c' if j>4 else 'f4f7f5',12,1)
    for a in (-.75,.75):
        for q in (0,):rounded(m,'1f8fa3' if a<0 else 'd8443a',(a,3.35,.2),(.46,.46,.36),.1,3)
    rug(m,0,2.4,7.4,.8,['8f2230','e0b04a','1f6f8f','f0e2c4','8f2230'])
    for s in sides:pot_plant(m,s*3.95,3.2,'1f8fa3','5f9f4a',1.0,16,.17,0,.2)
    counter(m,'f0e6d4','1f7f93','e0b04a',lambda k:'f4f7f5');worktop(m,'e9dcc4','8a5a38','c9763c')
    for k in range(8):
        x=-W+2*W/8*(k+.5)
        for q in range(8):a=TAU*q/8;m.oval(['1f8fa3','d8443a'][q%2],(x+cos(a)*.15,.866,.42+sin(a)*.15),(.045,.01,.045),8,5)
        m.oval('2f6fb5',(x,.866,.42),(.06,.012,.06),10,6)
    for s in sides:
        m.loft([(.98,.1,.1,1.24,s*3.95),(1.0,.12,.12,1.24,s*3.95),(1.02,.04,.04,1.24,s*3.95),(1.08,.17,.17,1.24,s*3.95),(1.1,.18,.18,1.24,s*3.95)],lambda j,k:tone('c9763c',.8+.04*j),20,2)
        for k in range(12):m.oval(['ff9dbd','ffd36a','a6d68a','fffaf2'][k%4],(s*3.95+.11*cos(k*2.4)*sqrt(k/12),1.24+.11*sin(k*2.4)*sqrt(k/12),1.12+.03*(k%2)),(.035,.035,.03),7,5)

# ------------------------------------------------------------------ America
def america(m,g):
    floor(m,lambda a,b_:'f4f4f2' if (a+b_)%2 else '23262f')
    win=[(-3.5,-.95,1.05,2.3),(.95,3.5,1.05,2.3)]
    def wall(a,b_):
        if b_<4:return tone('d9303a',.95+.05*(a%2))
        if b_==4:return color('eef2f6')
        return tone('bfe6e2',.98)
    back(m,wall,win);flank(m,wall);arch(m,'c9d1da');outdoors(g,'9fdcf7','ffe9c9','d8c8a8')
    for x0,x1,z0,z1 in win:view(g,x0,x1,z0,z1,'58b6f0','ffdcb0');frame_(m,'dfe5ec',x0,x1,z0,z1,2,0,.08)
    # Red rocks, a road and cacti behind the glass.
    y=BACK+1.1
    hill(g,'d9774a',[(-4.4,1.25),(-3.6,1.3),(-3.5,1.85),(-2.9,1.88),(-2.8,1.4),(-2.2,1.35),(-2.1,1.7),(-1.75,1.72),(-1.65,1.3),(-.5,1.25)],y,.2);hill(g,'d9774a',[(.5,1.25),(1.5,1.3),(1.6,1.72),(2.2,1.76),(2.3,1.36),(3.0,1.3),(3.05,1.9),(3.4,1.92),(3.5,1.3),(4.4,1.25)],y,.2)
    hill(g,'eec07f',[(-4.4,1.28),(4.4,1.28)],y-.03,.2)
    for x in (-3.15,-1.35,1.25,2.75):
        hill(g,'3f8f55',[(x-.05,1.7),(x,1.76),(x+.05,1.7)],y-.06,1.2)
        for s in sides:hill(g,'3f8f55',[(x+s*.13-.028,1.55),(x+s*.13+.028,1.55)],y-.06,1.4);hill(g,'3f8f55',[(x-.13 if s<0 else x,1.44),(x if s<0 else x+.13,1.44)],y-.06,1.38)
    # A pink convertible parks outside.
    for x in (2.1,):
        hill(g,'ff7fae',[(x-.55,1.33),(x-.5,1.42),(x-.18,1.44),(x-.1,1.43),(x+.35,1.44),(x+.58,1.4),(x+.6,1.3)],y-.09,1.22)
        for q in (-.35,.38):g.oval('23262f',(x+q,y-.12,1.23),(.09,.02,.09),14,8);g.oval('f4f4f2',(x+q,y-.14,1.23),(.045,.02,.045),12,6)
    # Neon sign in the middle: a burger with a star.
    chunk(m,'23262f',(0,BACK-.05,1.9),(1.55,.08,1.0),.04)
    for c,z,w,h in (('ffb03e',2.05,.42,.16),('7a4326',1.84,.42,.05),('ffb03e',1.72,.4,.06)):g.oval(c,(0,BACK-.12,z),(w,.03,h),24,10)
    g.sweep('7fe06a',[(-.42+.07*k,BACK-.14,1.9+.022*(k%2)) for k in range(13)],.022,n=6,steps=2)
    pts=lambda r0,r1,cx,cz:[(cx+(r0 if k%2==0 else r1)*sin(TAU*k/10),BACK-.13,cz+(r0 if k%2==0 else r1)*cos(TAU*k/10)) for k in range(11)]
    for x in (-.6,.6):g.sweep('5fe3ff',pts(.12,.05,x,2.22),.014,n=5,steps=1);g.sweep('ff5f9f',pts(.09,.04,x,1.6),.012,n=5,steps=1)
    n=40;g.sweep('ff4f8f',[(max(-.72,min(.72,.95*cos(TAU*k/n))),BACK-.11,1.9+max(-.44,min(.44,.62*sin(TAU*k/n)))) for k in range(n+1)],.018,n=6,steps=1)
    chunk(m,'dfe5ec',(0,BACK-.2,.5),(1.7,.36,1.0),.03);chunk(m,'d9303a',(0,BACK-.4,.55),(1.5,.03,.7),.02)
    # A jukebox on the left, a soda machine on the right.
    x=-3.9;yy=4.72
    m.loft([(0,.36,.24,yy,x),(.1,.38,.26,yy,x),(1.1,.38,.26,yy,x),(1.35,.33,.24,yy,x),(1.52,.2,.18,yy,x),(1.56,.02,.02,yy,x)],lambda j,k:tone('b8433a',.85+.02*j),24,2)
    for r,c in ((.33,'ffb03e'),(.27,'5fe3ff'),(.21,'ff5f9f')):g.sweep(c,[(x-r,yy-.25,.3),(x-r,yy-.27,1.0)]+[(x-r*cos(pi*k/8),yy-.27,1.0+r*1.1*sin(pi*k/8)) for k in range(1,8)]+[(x+r,yy-.27,1.0),(x+r,yy-.25,.3)],.02,n=6,steps=1,axis=(0,1,0))
    chunk(m,'fff3cf',(x,yy-.27,.95),(.32,.03,.28),.01);chunk(m,'8f98a6',(x,yy-.27,.5),(.32,.03,.4),.01)
    x=3.9
    chunk(m,'d9303a',(x,yy,.8),(.72,.5,1.6),.05);chunk(g,'fff6e6',(x,yy-.26,1.22),(.58,.03,.55),.02);chunk(m,'23262f',(x,yy-.26,.45),(.3,.03,.2),.02)
    for k in range(3):g.oval(['ff8a3e','7fe06a','5fc8ff'][k],(x-.17+.17*k,yy-.285,1.2),(.055,.01,.15),12,8)
    # Red booths and round stools.
    for x in (-2.35,2.35):
        for s in sides:
            xx=x+s*.86;chunk(m,'d9303a',(xx,3.85,.26),(.5,1.15,.42),.05,top='ef4a52');chunk(m,'d9303a',(xx+s*.27,3.85,.66),(.16,1.15,.86),.06)
            for k in range(5):chunk(m,'f4f4f2',(xx+s*.18,3.4+.225*k,.75),(.03,.03,.55),.01)
        chunk(m,'f7f9fb',(x,3.85,.74),(.86,1.0,.05),.02);chunk(m,'c9d1da',(x,3.85,.74),(.9,1.04,.035),.015);chunk(m,'8f98a6',(x,3.85,.36),(.1,.1,.72),.02)
        for k,c in enumerate(('d6251f','ffc52e')):m.loft([(.77,.035,.035,3.95,x-.06+.12*k),(.9,.035,.035,3.95,x-.06+.12*k),(.97,.008,.008,3.95,x-.06+.12*k)],c,10,1)
    for x in (-.6,.6):table(m,x*1.0,3.4,'f7f9fb','8f98a6',.36,.95);stool(m,x*1.0,2.85,'d9303a','c9d1da')
    for x in (-3.6,-1.2,1.2,3.6):lamp(m,g,x,3.1,2.42,'d9303a','8f98a6','fff0c0',.22)
    bunting(m,['d9303a','f4f4f2','3f5fc8'],-4.2,4.2,2.9,2.82,26,.22)
    counter(m,'f4f7fa','c9d1da','8f98a6',lambda k:'d9303a' if k%2 else 'f4f4f2');worktop(m,'dfe5ec','8f98a6','d9303a')
    for s in sides:
        m.loft([(.98,.13,.13,1.24,s*3.95),(1.0,.14,.14,1.24,s*3.95),(1.02,.05,.05,1.24,s*3.95),(1.06,.05,.05,1.24,s*3.95),(1.07,.2,.2,1.24,s*3.95),(1.085,.2,.2,1.24,s*3.95)],'dfe5ec',24,1)
        for k in range(8):m.loft([(1.09,.045,.045,1.24+.12*sin(k*.785),s*3.95+.12*cos(k*.785)),(1.12,.06,.06,1.24+.12*sin(k*.785),s*3.95+.12*cos(k*.785)),(1.17,.02,.02,1.24+.12*sin(k*.785),s*3.95+.12*cos(k*.785))],['ff9dbd','fff3cf','8a4b2a'][k%3],10,2)

def build(fn):
    from cafe_food import prop
    return lambda:prop('Room',fn,parts=('main','glow'),radius=.8,power=.62,samples=16,ground=False,skip=('_glow',))
ROOMS={f.__name__:build(f) for f in (japan,italy,russia,turkey,america)}
