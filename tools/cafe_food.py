"""Food, dishes and trays for the café mode.

Every ingredient is a mesh of its own, because the game puts dishes together
layer by layer. Units are metres, the food is larger than life so that small
children can hit it with a finger. A dish stands on z=0 and spans about .34.
"""
from props_kit import *

def leafy(m,c,center,r,n=22,wave=.018,z=.012,seed=0,flat=(1,1)):
    """A frilled leaf or a slice with a wavy rim."""
    g=Random(seed);ph=g.random()*6
    def pt(j,k):
        q=j/4;a=TAU*k/n;w=r*q*(1+.08*sin(3*a+ph))
        return (center[0]+cos(a)*w*flat[0],center[1]+sin(a)*w*flat[1],center[2]+z*(1-q*q)+wave*q*q*sin(a*7+ph))
    m.grid(5,n,pt,lambda j,k:tone(c,1.12-.09*j+.05*(k%2)))
    m.grid(5,n,lambda j,k:(lambda p:(p[0],p[1],p[2]-.004))(pt(j,k)),lambda j,k:tone(c,.6),flip=True)

def disc(m,c,center,r,h,n=20,rim=None,flat=(1,1),dome=0,seed=None,rough=.0):
    g=Random(seed or 1);f=[1+rough*(g.random()*2-1) for _ in range(n)]
    x,y,z=center
    rows=[(0,.93),(h*.25,1),(h*.75,1),(h,.93),(h+dome*.75,.6),(h+dome,.02)]
    def pt(j,k):
        q,w=rows[j];a=TAU*k/n;w*=r*(1+(f[k]-1)*min(1,w*1.3))
        return (x+sin(a)*w*flat[0],y+cos(a)*w*flat[1],z+q)
    m.grid(len(rows),n,pt,lambda j,k:(rim if rim and j<4 else tone(c,[.7,.85,.98,1.02,1.05,1.08][j])),cap=True)

def bits(m,colors,spots,size,seed=0):
    g=Random(seed)
    for i,(x,y,z) in enumerate(spots):
        c=colors[i%len(colors)]
        chunk(m,vary(c,.1),(x,y,z),size,min(size)*.3,turn=g.random()*3,pitch=g.uniform(-.5,.5),roll=g.uniform(-.4,.4))

def ring_spots(n,r,z=0,start=0,jitter=0,seed=3):
    g=Random(seed)
    return [(cos(TAU*k/n+start)*r*(1+jitter*g.uniform(-1,1)),sin(TAU*k/n+start)*r*(1+jitter*g.uniform(-1,1)),z) for k in range(n)]
def scatter(n,r,z=0,seed=5):
    """Even cloud of points inside a circle."""
    return [(cos(2.39996*k+seed)*r*sqrt((k+.5)/n),sin(2.39996*k+seed)*r*sqrt((k+.5)/n),z) for k in range(n)]

# ---------------------------------------------------------------- crockery
def plate(m,c='f7f4ee',rim='c9d6e4',r=.2):
    n=40
    rows=[(0,.1),(.004,.115),(.02,.17),(.034,r),(.04,r*.99),(.035,r*.965),(.018,.132),(.014,.01)]
    m.grid(len(rows),n,lambda j,k:(sin(TAU*k/n)*rows[j][1],cos(TAU*k/n)*rows[j][1],rows[j][0]),
        lambda j,k:tone(c,.72) if j<2 else color(rim) if j in (3,4,5) else tone(c,.98 if j<7 else 1),cap=True)
def board(m,c='b9824f',w=.4,d=.31):
    rounded(m,c,(0,0,.019),(w,d,.038),.05,4)
    for k in range(5):m.sweep(tone(c,.8),[(-w*.42,-d*.36+k*d*.18,.0385),(0,-d*.35+k*d*.18+.006*sin(k*3),.0388),(w*.42,-d*.36+k*d*.18,.0385)],.0022,n=4,steps=2)
def bowl(m,c='f4f1ea',rim='b8343a',inside=None,r=.175,h=.115,pattern=None):
    n=36
    rows=[(0,.075),(.012,.08),(.016,.095),(h*.5,r*.86),(h*.93,r),(h,r*1.005),(h+.004,r*.98),(h*.93,r*.955),(h*.4,r*.8),(.024,.02)]
    def col(j,k):
        if j in (4,5,6):return color(rim)
        if j>6:return tone(inside or c,.9)
        if pattern and j==3 and k%6<3:return color(pattern)
        return tone(c,.75+.07*j)
    m.grid(len(rows),n,lambda j,k:(sin(TAU*k/n)*rows[j][1],cos(TAU*k/n)*rows[j][1],rows[j][0]),col,cap=True)
def soup(m,c,z,r=.158,n=30):
    m.grid(3,n,lambda j,k:(sin(TAU*k/n)*r*(1-j*.5+.0001),cos(TAU*k/n)*r*(1-j*.5+.0001),z+.002*j),lambda j,k:tone(c,.86+.1*j+.05*sin(k*1.3)),cap=True)

# ------------------------------------------------------- common ingredients
def tomato_slice(m,at,r=.055,tilt=0):
    x,y,z=at
    disc(m,'e23b2e',(x,y,z),r,.013,16,'c92a22')
    for k in range(5):
        a=TAU*k/5+x*9
        disc(m,'f7a07a',(x+cos(a)*r*.52,y+sin(a)*r*.52,z+.0125),r*.24,.002,8)
def lettuce(m,z=0,r=.17,seed=0):
    for k in range(4):
        a=TAU*k/4+.4+seed
        leafy(m,['6fbf3a','8ed14f','5fae34','a0d85f'][k],(cos(a)*r*.36,sin(a)*r*.36,z+.006+.002*k),r*.7,18,.014,.012,seed+k)
def cheese_slice(m,z=0,s=.24):
    h=s/2
    pts=9
    def pt(j,k):
        x,y=-h+s*j/(pts-1),-h+s*k/(pts-1);d=max(0,sqrt(x*x+y*y)-.125)
        return (x,y,z+.012-d*.55)
    m.grid(pts,pts,pt,lambda j,k:tone('ffc52e',1.05-.02*abs(j-4)),loop=False)
    m.grid(pts,pts,lambda j,k:(lambda p:(p[0],p[1],p[2]-.009))(pt(j,k)),lambda j,k:tone('ffc52e',.75),loop=False,flip=True)
def egg_half(m,at,r=.05,turn=0):
    x,y,z=at
    m.oval('fffaf0',(x,y,z),(r*.86,r*1.18,r*.62),16,10)
    disc(m,'ffb52b',(x,y-r*.06,z+r*.5),r*.52,r*.16,14,dome=r*.12)
def dollop(m,at,r=.055,c='fffdf6'):
    x,y,z=at
    m.loft([(z,r*.9,r*.9,y,x),(z+r*.35,r,r,y,x),(z+r*.7,r*.7,r*.7,y,x),(z+r*1.05,r*.34,r*.34,y+r*.05,x),(z+r*1.4,r*.05,r*.05,y+r*.22,x)],lambda j,k:tone(c,.9+.012*j),16,2)
def herb(m,spots,c='4fa53a',size=(.022,.006,.004)):bits(m,[c,tone(c,1.25),tone(c,.8)],spots,size)
def basil_leaf(m,at,turn,s=.05):
    x,y,z=at
    def pt(j,k):
        u=j/6;w=s*.42*sin(pi*u)**.7*(1 if k else -1)
        a,b_=(u-.5)*s*1.6,w
        return (x+a*cos(turn)-b_*sin(turn),y+a*sin(turn)+b_*cos(turn),z+.012*sin(pi*u)-.004*abs(k*2-1)*0)
    def full(j,k):
        p=[pt(j,0),None,pt(j,1)]
        mid=tuple((p[0][i]+p[2][i])/2 for i in range(3))
        return p[k] if k!=1 else (mid[0],mid[1],mid[2]-.004)
    m.grid(7,3,full,lambda j,k:tone('3f9d3c',1.1 if k==1 else .92),loop=False)
    m.grid(7,3,lambda j,k:(lambda p:(p[0],p[1],p[2]-.003))(full(j,k)),lambda j,k:tone('3f9d3c',.6),loop=False,flip=True)
def strands(m,c,z,r,n=34,thick=.0085,seed=4,h=.035):
    """A nest of noodles."""
    g=Random(seed)
    for k in range(n):
        q=(k+.5)/n;a0=k*2.4;rr=r*(1-.72*q);zz=z+h*q
        span=1.5+g.random()*1.1
        path=[(cos(a0+span*t/5)*rr*(1+.07*sin(k+t*2)),sin(a0+span*t/5)*rr*(1+.07*cos(k*2+t*2)),zz+.006*sin(k*3+t*2.1)) for t in range(6)]
        m.sweep(tone(c,.86+.26*g.random()),path,thick,n=6,steps=2,axis=(0,0,1))
def glass(m,c,h=.17,r=.05,top=.062,fill=.82,liquid='ffd23e'):
    """A filled glass. The drink is opaque, a pale rim suggests the glass."""
    n=20
    m.loft([(0,r*.92,r*.92,0),(.012,r,r,0),(.02,r,r,0)],'dff1fb',n,1)
    top_=h*fill
    m.loft([(.02,r*.99,r*.99,0),(top_*.5,(r+(top-r)*.45),(r+(top-r)*.45),0),(top_,r+(top-r)*fill,r+(top-r)*fill,0)],lambda j,k:tone(liquid,.86+.05*j),n,2)
    def rim(j,k):
        z,w=[(top_,r+(top-r)*fill),(h,top),(h+.004,top*.97),(h-.004,top*.93),(top_+.002,(r+(top-r)*fill)*.92)][j];a=TAU*k/n
        return (sin(a)*w,cos(a)*w,z)
    m.grid(5,n,rim,lambda j,k:'e9f7ff' if j else tone('dff1fb',.95))
def citrus(m,at,r=.045,c='ffd23e',flesh='fff0a0',stand=True):
    """A wheel of lemon or orange stuck on the rim."""
    x,y,z=at;n=18
    def wheel(j,k,s):
        a=TAU*k/n;w=[r,r,r*.84,r*.8,.001][j];d=[-.006*s,.006*s,.0065*s,.0065*s,.0065*s][j]
        return (x+cos(a)*w,y+d,z+sin(a)*w)
    for s in (1,-1):m.grid(5,n,lambda j,k:wheel(j,k,s),lambda j,k:color(c) if j<2 else color('fffbe8') if j==2 else tone(flesh,1 if k%3 else .82),flip=s<0)

# ----------------------------------------------------------------- America
def bun(m):
    m.loft([(0,.135,.135,0),(.012,.152,.152,0),(.04,.155,.155,0),(.056,.146,.146,0)],lambda j,k:tone('e0983f',.82+.05*j) if j<6 else 'f6d9a0',30,2)
    m.loft([(.0555,.143,.143,0),(.061,.135,.135,0)],'f8deb0',30,1)
def crown(m):
    m.loft([(0,.146,.146,0),(.014,.157,.157,0),(.05,.146,.146,0),(.085,.105,.105,0),(.104,.05,.05,0),(.108,.002,.002,0)],lambda j,k:tone('dd8f36',.9+.02*j),30,3)
    for k,(x,y,_) in enumerate(scatter(26,.115)):
        r=sqrt(x*x+y*y);m.oval('fff1cf',(x,y,.106-3.1*r*r*(1+r*3)),(.0085,.006,.0045),6,4)
def patty(m,c='7a4326'):
    def pt(j,k):
        a=TAU*k/28;q=[(0,.13),(.008,.15),(.03,.153),(.043,.14),(.046,.08),(.046,.002)][j]
        w=q[1]*(1+.022*sin(k*2.7)+.015*sin(k*5.1))
        return (sin(a)*w,cos(a)*w,q[0]+.003*sin(k*3.3+j))
    m.grid(6,28,pt,lambda j,k:tone(c,.8+.08*j+.12*sin(k*2.1+j*4)),cap=True)
def roll(m):
    for s,h in ((-1,.075),(1,.075)):
        m.sweep('e2a04a',[(-.165,s*.052,.034,.02,.022),(-.13,s*.056,.038,.042,.036),(0,s*.058,.04,.046,.038),(.13,s*.056,.038,.042,.036),(.165,s*.052,.034,.02,.022)],n=14,steps=3,axis=(0,1,0))
        m.sweep('f8deb0',[(-.14,s*.026,.052,.012),(0,s*.026,.056,.018),(.14,s*.026,.052,.012)],n=8,steps=2)
    chunk(m,'eec37c',(0,0,.014),(.28,.09,.026),.01)
def sausage(m,c='c2532f',z=.066,l=.17):
    m.sweep(c,[(-l,0,z,.012),(-l*.94,0,z,.028),(-l*.5,.003,z+.003,.032),(l*.5,-.003,z+.003,.032),(l*.94,0,z,.028),(l,0,z,.012)],n=14,steps=3,axis=(0,1,0))
    for k in range(5):m.sweep(tone(c,.55),[(-l*.68+k*l*.34-.012,-.016,z+.03),(-l*.68+k*l*.34+.012,.016,z+.03)],.0045,n=5,steps=1)
def ketchup(m,z=.1):m.sweep('d6251f',[(-.145+k*.0295,(.016 if k%2 else -.016),z+.004) for k in range(11)],.0095,n=8,steps=3,axis=(0,0,1))
def fry_sticks(m,c,n=30,r=.12,z=.02,stand=False,seed=2):
    g=Random(seed)
    for k in range(n):
        x,y,_=scatter(n,r)[k];l=.13+.05*g.random()
        if stand:chunk(m,vary(c,.09),(x*.55,y*.42,z+g.random()*.035),(.02,.02,l),.003,turn=g.random(),pitch=g.uniform(-.2,.2)+y*1.5,roll=x*2.6)
        else:chunk(m,vary(c,.09),(x*.75,y*.75,z+.018*(k%4)),(l,.019,.019),.003,turn=g.random()*3.1,pitch=0,roll=g.uniform(-.15,.15))
def fries_box(m):
    fry_sticks(m,'f6c544',34,.12,.15,True)
    def pt(j,k):
        a=TAU*k/28;z=[0,.0,.06,.12,.12,.02][j];w=[.05,.066,.082,.1,.092,.06][j]
        lift=.035*max(0,cos(a))*(1 if j in (3,4) else 0)
        return (sin(a)*w*1.1,cos(a)*w*.72,z+lift)
    m.grid(6,28,pt,lambda j,k:('ffd84a' if k%7<2 and j in (1,2,3) else tone('d9302c',.9+.05*j)),cap=True)
def lemonade(m):
    glass(m,'',.19,.052,.066,.84,'ffe36a')
    for k,(x,y) in enumerate(((.02,.012),(-.024,-.004))):chunk(m,'f4fbff',(x,y,.158),(.034,.034,.03),.007,turn=k*.8,roll=.3)
    citrus(m,(.052,-.008,.19),.042)
    m.sweep('ef4a5b',[(-.012,.012,.1),(-.03,.02,.25),(-.052,.025,.275)],.0072,n=8,steps=2)
def donut(m,glaze='ff86b5',dough='dda257'):
    def torus(c,r,w,z,lo,hi,n=30,k_=10,drip=0):
        def pt(j,k):
            a=TAU*k/n;t=lo+(hi-lo)*j/k_
            d=drip*(.5+.5*sin(k*2.6)) if j in (0,k_) else 0
            return (sin(a)*(r+cos(t)*w),cos(a)*(r+cos(t)*w),z+sin(t)*w*.82-d)
        m.grid(k_+1,n,pt,c)
    torus(dough,.082,.052,.044,-pi,pi)
    torus(lambda j,k:tone(glaze,.92+.02*j),.082,.0555,.0455,.12,pi-.12,drip=.013)
    g=Random(8)
    for k in range(34):
        a=k*2.4;t=.5+2.1*g.random();r=.082+cos(t)*.057;z=.0455+sin(t)*.047
        chunk(m,['fff35c','6fe3ff','ffffff','a6f06a','ff5a6c'][k%5],(sin(a)*r,cos(a)*r,z),(.018,.0065,.0065),.002,turn=g.random()*3)

# ------------------------------------------------------------------- Italy
def pizza_dough(m,c='f3dcb0'):
    n=40
    rows=[(0,.14),(.004,.166),(.022,.178),(.034,.168),(.034,.156),(.016,.142),(.014,.001)]
    m.grid(7,n,lambda j,k:(sin(TAU*k/n)*rows[j][1]*(1+.012*sin(k*1.9)),cos(TAU*k/n)*rows[j][1]*(1+.012*sin(k*1.9)),rows[j][0]+(.004*sin(k*2.3) if 1<j<5 else 0)),
        lambda j,k:tone(c,[.6,.78,.95,1.04,1,.94,.96][j]),cap=True)
def pizza_sauce(m):disc(m,'cf3a22',(0,0,.012),.142,.007,34,seed=3,rough=.05)
def pizza_cheese(m):
    disc(m,'ffd976',(0,0,.018),.132,.007,32,seed=9,rough=.1)
    for k,(x,y,_) in enumerate(scatter(15,.112)):disc(m,['fff0b8','ffe59a','ffd261'][k%3],(x,y,.0225),.026+.007*(k%3),.004,10,dome=.003,seed=k+2,rough=.16)
def pizza_salami(m):
    for k,(x,y,_) in enumerate([(0,.0,0)]+ring_spots(6,.088,0,.3)):
        disc(m,'c1392f',(x,y,.027),.034,.007,14,'9c2a25')
        for q in range(4):disc(m,'f0a693',(x+cos(q*2.4+k)*.016,y+sin(q*2.4+k)*.016,.0335),.005,.0015,6)
def pizza_mushroom(m):
    for k,(x,y,_) in enumerate(ring_spots(7,.075,0,.1,.25)):
        a=k*1.3;put=frame((x,y,.028),a)
        def pt(j,h,z):
            u=pi*h/10;return put((cos(u)*[.036,.029,.0][j],sin(u)*[.03,.022,.004][j],z))
        m.grid(3,11,lambda j,h:pt(j,h,.008),lambda j,h:tone('e9d9bf',.72 if j==0 else 1.02),loop=False,flip=True)
        m.grid(2,11,lambda j,h:pt(0,h,.008*(1-j)),'b89a78',loop=False,flip=True)
        chunk(m,'f2e6d0',put((0,-.013,.004)),(.017,.032,.009),.003,turn=a)
def basil(m,z=.034,r=.07,n=5,s=.055):
    for k,(x,y,_) in enumerate(ring_spots(n,r,0,.7,.2)):basil_leaf(m,(x,y,z),k*1.7,s)
def calzone(m,c):
    """Folded pizza with a crimped edge."""
    def pt(j,k):
        a=pi*k/24;q=j/8;w=.17*(1-q)+.0
        return (cos(a)*(.172-.13*q),sin(a)*(.172-.17*q)-.07,.012+.062*sin(pi*min(1,q*1.05))**.7)
    m.grid(9,25,pt,lambda j,k:tone(c,.88+.03*j+.05*sin(k*2)),loop=False)
    m.grid(2,25,lambda j,k:(cos(pi*k/24)*(.172-.17*j),sin(pi*k/24)*.172*(1-j)-.07,.012*(1-j)),lambda j,k:tone(c,.6),loop=False,flip=True)
    m.oval(tone(c,.9),(0,-.03,.022),(.14,.075,.034),20,8)
    for k in range(17):
        a=pi*(k+.5)/17
        m.oval(tone(c,1.06 if k%2 else .9),(cos(a)*.166,sin(a)*.166-.07,.02),(.019,.019,.015),8,6)
    m.sweep(tone(c,.95),[(-.172,-.072,.016,.014),(0,-.076,.03,.024),(.172,-.072,.016,.014)],n=8,steps=4)
    for x in (-.055,0,.055):m.sweep(tone(c,.55),[(x-.015,-.005,.075),(x+.015,.035,.067)],.0045,n=5,steps=1)
def pasta_nest(m):strands(m,'f4cf72',.022,.115,36,.0088)
def pasta_sauce(m):
    m.loft([(.045,.085,.085,0),(.058,.08,.08,0),(.072,.05,.05,0),(.077,.002,.002,0)],lambda j,k:tone('d23c22',.92+.05*sin(k*2+j)),22,2)
    for k,(x,y,_) in enumerate(scatter(7,.05)):m.oval(['e8553a','b92f1c'][k%2],(x,y,.07-abs(x)*.12),(.014,.013,.009),8,5)
def shavings(m,z=.076,r=.06,n=16):
    g=Random(4)
    for x,y,_ in scatter(n,r):chunk(m,vary('fff0bd',.05),(x,y,z-1.7*(x*x+y*y)),(.034,.011,.004),.0015,turn=g.random()*3,pitch=g.uniform(-.5,.5),roll=g.uniform(-.5,.5))
def juice(m):
    glass(m,'',.18,.05,.064,.86,'ff9a1f');citrus(m,(.05,-.008,.18),.044,'ff8c1a','ffc266')
    m.sweep('3fae5a',[(-.01,.01,.1),(-.028,.018,.235),(-.05,.022,.26)],.0072,n=8,steps=2)
def scoop(m,c,at,r):
    x,y,z=at
    def pt(j,k):
        a=TAU*k/18;t=-pi/2*.35+(pi/2*1.35)*j/7;f=1+(.07*sin(k*3.1) if j<2 else .02*sin(k*2+j*3))
        return (x+cos(t)*sin(a)*r*f,y+cos(t)*cos(a)*r*f,z+sin(t)*r)
    m.grid(8,18,pt,lambda j,k:tone(c,.84+.03*j+.05*sin(k*3+j*2)),cap=True)
def gelato(m):
    m.loft([(0,.045,.045,0),(.008,.05,.05,0),(.02,.018,.018,0),(.045,.016,.016,0),(.06,.05,.05,0),(.095,.082,.082,0),(.1,.082,.082,0)],lambda j,k:tone('a7dcef',.9+.02*j),24,2)
    scoop(m,'ff9dbb',(-.036,-.018,.108),.05);scoop(m,'fff0c9',(.038,-.018,.108),.05);scoop(m,'8fd9a0',(0,.034,.11),.05)
    m.sweep('d99a52',[(.02,.03,.12,.012),(.055,.05,.235,.013)],n=8,steps=1);m.oval('e33a4a',(0,-.004,.166),(.017,.017,.017),10,7)

# ------------------------------------------------------------------ Russia
def blin_flat(m,c='eab565',r=.15):
    disc(m,c,(0,0,0),r,.011,30,tone(c,.8),dome=.002,seed=6,rough=.02)
    for k,(x,y,_) in enumerate(scatter(22,r*.88)):disc(m,tone(c,.74+.08*(k%3)),(x,y,.0115),.012+.006*(k%4),.0012,8,seed=k+3,rough=.2)
def blin_batter(m):disc(m,'fbe7b8',(0,0,0),.145,.009,28,dome=.002)
def blini(m):
    """Three pancakes folded into quarters, like a fan."""
    for q,(turn,lift) in enumerate(((.55,.0),(0,.016),(-.55,.032))):
        put=frame((0,-.045,.018+lift),turn)
        for l in range(3):
            def pt(j,k):
                a=pi*.26+pi*.48*k/12;r=[.002,.09,.175,.182,.175][j]*(1-.02*l)
                return put((cos(a)*r,sin(a)*r-.03,.006*l+.013*(j/4)*(1 if j<4 else 0)+(.0 if j<3 else -.004)))
            m.grid(5,13,pt,lambda j,k:tone(['e9b25e','f0c077','e3a54c'][q],.9+.07*sin(k*2.2+j*3+l)),loop=False,flip=True)
def jam(m):
    m.loft([(.052,.07,.05,.045),(.062,.066,.046,.045),(.069,.03,.022,.045),(.07,.002,.002,.045)],'c41f45',20,2)
    m.sweep('c41f45',[(.03,.0,.058,.014),(.045,-.05,.05,.013),(.05,-.085,.036,.011)],n=8,steps=2)
    for k,(x,y,_) in enumerate(scatter(9,.05)):m.oval(['e0284f','8a1f4d','d12b3a'][k%3],(x,y*.7+.045,.074),(.014,.014,.013),9,6)
def caviar(m):
    for k,(x,y,_) in enumerate(scatter(40,.062)):m.oval(['ff6a24','ff8433','f2541b'][k%3],(x,y*.72+.045,.066+.012*(1-(x*x+y*y)/.0039)),(.0115,.0115,.0115),8,5)
def borsch(m):
    soup(m,'b3202c',.088)
    for k,(x,y,_) in enumerate(scatter(16,.125)):chunk(m,['d8434a','8f1a28','f0a03c','e8d9a8'][k%4],(x,y,.09),(.034,.012,.01),.003,turn=k*1.3)
def pelmeni(m):
    soup(m,'f0d9a4',.07)
    for k,(x,y,_) in enumerate(ring_spots(7,.095,0,.2)+[(0,0,0),(.045,.02,.02),(-.03,.04,.02)]):
        z=.076+(.03 if k>6 else 0);put=frame((x,y,z),k*1.1)
        def pt(j,h):
            a=TAU*h/14;w=[.044,.045,.03,.012,.001][j]
            return put((cos(a)*w,sin(a)*w*.86,[0,.008,.026,.036,.038][j]))
        m.grid(5,14,pt,lambda j,h:tone('fbeed0',.84+.05*j),cap=True)
        m.sweep('f4dfb6',[put((cos(t)*.043,sin(t)*.037,.007)) for t in [q*pi/5 for q in range(6)]],.0075,n=6,steps=2)
def raw_pelmeni(m):
    for k,(x,y,_) in enumerate(ring_spots(6,.085,0,.2)+[(0,0,.01)]):m.oval('f6ead0',(x,y,.02),(.04,.034,.024),12,8)
def dill(m,z,r=.09,n=16):herb(m,[(x,y,z+.003*(k%3)) for k,(x,y,_) in enumerate(scatter(n,r,seed=2))],'4aa03a',(.03,.007,.005))
def tea_glass(m):
    glass(m,'',.165,.05,.056,.86,'b5521c')
    m.loft([(.0,.056,.056,0),(.008,.062,.062,0),(.02,.055,.055,0),(.085,.057,.057,0),(.092,.061,.061,0),(.098,.057,.057,0)],lambda j,k:tone('dfe4ea',.8+.22*(k%2)),24,1)
    m.sweep('cfd5de',[(.056,0,.08,.007),(.1,0,.072,.007),(.098,0,.034,.007),(.056,0,.026,.007)],n=8,steps=3,axis=(0,1,0))
    citrus(m,(-.045,-.01,.165),.036)
def vatrushka(m):
    m.loft([(0,.11,.11,0),(.012,.13,.13,0),(.034,.134,.134,0),(.052,.118,.118,0),(.054,.095,.095,0),(.044,.08,.08,0)],lambda j,k:tone('d58a35',.9+.02*j+.03*sin(k)),30,2)
    disc(m,'fff3cf',(0,0,.036),.084,.012,24,dome=.008,seed=4,rough=.03)
    for k,(x,y,_) in enumerate(scatter(7,.055)):m.oval('7a3b2a',(x,y,.054),(.0095,.0075,.006),7,5)

# ------------------------------------------------------------------ Turkey
def lavash(m):
    def pt(j,k):
        a=TAU*k/36;w=[.96,1,1,.96,.6,.01][j];z=[0,.004,.011,.014,.016,.016][j]
        return (cos(a)*.19*w,sin(a)*.135*w,z+.012*abs(sin(a))*(w>.9))
    m.grid(6,36,pt,lambda j,k:tone('f2d49a',.82+.06*j),cap=True,flip=True)
    for k,(x,y,_) in enumerate(scatter(18,.115)):disc(m,tone('d79a4c',1+.1*(k%2)),(x*1.4,y*.95,.0165),.011+.004*(k%3),.0014,8,seed=k+1,rough=.2)
def shaved(m,n=22,r=.085,z=.02,c='9a5a30',seed=2):
    g=Random(seed)
    for k,(x,y,_) in enumerate(scatter(n,r)):
        chunk(m,vary(c,.16),(x*1.35,y*.7,z+.007*(k%4)),(.066,.024,.01),.004,turn=g.uniform(-.9,.9),pitch=g.uniform(-.3,.3),roll=g.uniform(-.3,.3))
def doner_salad(m):
    for k in range(5):leafy(m,['79c743','93d655','67b338'][k%3],(-.1+.05*k,.052-.008*(k%2),.04),.045,14,.012,.012,k)
def doner_tomato(m):
    for k in range(4):tomato_slice(m,(-.09+.06*k,-.046,.046+.004*(k%2)),.036)
def doner_sauce(m):m.sweep('fffaf0',[(-.12+k*.024,(.022 if k%2 else -.018),.068) for k in range(11)],.0085,n=8,steps=3,axis=(0,0,1))
def pide_boat(m,c='f1d8a8'):
    n=40
    def rim(k):
        a=TAU*k/n;w=abs(cos(a))
        return cos(a)*(.19+.018*w**6),sin(a)*.088*(1-.72*w**5)
    def pt(j,k):
        x,y=rim(k);f=[.86,1,1.05,.98,.8,.76,.01][j];z=[0,.004,.026,.04,.034,.018,.016][j]
        return (x*f,y*(f if j!=4 else .78),z)
    m.grid(7,n,pt,lambda j,k:tone(c,[.6,.8,.96,1.05,1,.95,.95][j]),cap=True,flip=True)
def pide_cheese(m):
    disc(m,'ffd873',(0,0,.018),.14,.01,30,flat=(1,.44),seed=5,rough=.06)
    for k in range(9):disc(m,['fff0b8','ffe28e'][k%2],(-.108+.027*k,.018*sin(k*2.2),.0255),.022,.005,10,dome=.003,seed=k+1,rough=.15)
def pide_egg(m):
    disc(m,'fffdf4',(0,0,.028),.054,.007,20,seed=3,rough=.12,flat=(1.15,.85));m.oval('ffab1f',(0,0,.037),(.026,.026,.016),14,8)
def pide_tomato(m):
    for x in (-.1,-.05,.0,.05,.1):tomato_slice(m,(x,.004*sin(x*60),.03),.03 if abs(x)<.09 else .022)
def skewer(m,c,z=.03,l=.15):
    m.sweep('d9dde4',[(-l-.05,0,z,.005),(l+.05,0,z,.005)],n=6,steps=1);m.oval('c98a4a',(l+.055,0,z),(.02,.011,.011),8,6)
    for k in range(6):
        x=-l+.03+k*.05
        if k%3==2:chunk(m,['e0402e','57a83a'][k//3],(x,0,z),(.03,.056,.052),.01)
        else:rounded(m,vary(c,.1),(x,0,z),(.046,.06,.056),.018,3)
def kebab_plate(m):
    plate(m,'fdf8ee','1f9fb0')
    for k,(x,y,_) in enumerate(scatter(38,.07)):m.oval(['fff7df','ffeab0'][k%2],(x*1.2-.0,y*.7+.075,.03+.01*(1-(x*x+y*y)/.005)),(.013,.0065,.0065),6,4)
    m2=Surface(None,'x');skewer(m2,'8a4a28',.05,.14)
    put=frame((0,-.035,0),.12);s=len(m.verts);m.verts+=[put(p) for p in m2.verts];m.colors+=m2.colors;m.faces+=[tuple(i+s for i in f) for f in m2.faces]
    tomato_slice(m,(-.12,.055,.03),.035);m.sweep('4f9f38',[(.1,.05,.035,.012),(.14,.075,.04,.014),(.165,.115,.05,.004)],n=8,steps=3)
def ayran(m):
    m.loft([(0,.046,.046,0),(.01,.054,.054,0),(.03,.058,.058,0),(.09,.057,.057,0),(.135,.063,.063,0),(.14,.06,.06,0),(.128,.055,.055,0)],lambda j,k:tone('c9763c',.82+.3*((k*5+j*3)%4==0)+.02*j),24,2)
    m.sweep('b8642e',[(.058,0,.115,.008),(.105,0,.105,.008),(.1,0,.045,.008),(.056,0,.035,.008)],n=8,steps=3,axis=(0,1,0))
    for k,(x,y,_) in enumerate(scatter(14,.046)):m.oval('ffffff',(x,y,.134+.006*(k%3)),(.018,.018,.012),8,6)
    basil_leaf(m,(0,0,.156),.6,.04)
def baklava(m):
    for q,(x,y) in enumerate(((0,-.062),(-.068,.0),(.068,.0),(0,.062))):
        for l in range(4):
            def pt(j,k,x=x,y=y,l=l):
                a=TAU*(k%4)/4;w=[1,1][j]*(1-.02*l)
                return (x+cos(a)*.062*w,y+sin(a)*.056*w,.0+.015*l+.0135*j)
            m.grid(2,4,pt,lambda j,k,l=l:tone(['d99a3c','eab258'][l%2],.9+.1*j),cap=True,flip=True)
        for k in range(6):m.oval(['78b83e','5f9a2f'][k%2],(x+.018*cos(k*2.4)*(k/5+.2),y+.018*sin(k*2.4)*(k/5+.2),.062),(.009,.008,.007),6,4)

# ------------------------------------------------------------------- Japan
def rice_pair(m):
    for s in (-1,1):
        rounded(m,'fffdf5',(s*.082,0,.066),(.105,.235,.056),.028,4)
        g=Random(s+3)
        for k in range(26):
            a=k*2.4;m.oval(['ffffff','f2eee2'][k%2],(s*.082+.047*cos(a)*g.uniform(.6,1),.108*sin(a)*g.uniform(.7,1),.052+.03*g.random()),(.008,.013,.007),6,4)
def topping_pair(m,c,stripe,band=None):
    for s in (-1,1):
        def pt(j,k):
            u=k/12*2-1;v=j/6*2-1
            return (s*.082+v*.057,u*.135,.105-.018*abs(v)**2.6-.032*max(0,abs(u)-.72)*3)
        flip=True
        m.grid(7,13,pt,lambda j,k:tone(c,1.03) if (k+j//2)%3 else color(stripe),loop=False,flip=flip)
        m.grid(7,13,lambda j,k:(lambda p:(p[0],p[1],p[2]-.017))(pt(j,k)),lambda j,k:tone(c,.7),loop=False,flip=not flip)
        edge=lambda j,k:(lambda p:(p[0],p[1],p[2]-.017*j))(pt(*ring(k)))
        def ring(k):
            k%=36
            return (0,k) if k<12 else (k-12,12) if k<18 else (6,30-k) if k<30 else (36-k,0)
        m.grid(2,36,edge,lambda j,k:tone(c,.86),flip=s<9)
        if band:chunk(m,band,(s*.082,0,.075),(.119,.045,.069),.008)
def nori_sheet(m):
    chunk(m,'d9bd7c',(0,0,.043),(.34,.27,.008),.003)
    for k in range(12):m.sweep(tone('cfae68',.9+.2*(k%2)),[(-.165,-.122+.0222*k,.0485),(.165,-.122+.0222*k,.0485)],.0075,n=6,steps=1)
    chunk(m,'1f3a2c',(0,0,.0585),(.27,.22,.005),.002)
def roll_rice(m):
    rounded(m,'fffdf5',(0,-.012,.069),(.25,.17,.019),.009,3)
    for k,(x,y,_) in enumerate(scatter(40,.1)):m.oval('ffffff',(x*1.15,y*.72-.012,.078),(.011,.0065,.005),6,4)
def roll_line(m,c):
    for k in range(3):chunk(m,vary(c,.08),(0,-.03+.018*k,.09+.004*(k%2)),(.24,.02,.018),.005)
def maki(m,c):
    for k,(x,y) in enumerate([(-.11,-.055),(0,-.06),(.11,-.055),(-.11,.055),(0,.06),(.11,.055)]):
        z=.038
        m.loft([(z,.047,.047,y,x),(z+.004,.05,.05,y,x),(z+.06,.05,.05,y,x),(z+.063,.047,.047,y,x)],'1c3527',20,1)
        disc(m,'fffdf5',(x,y,z+.0615),.0435,.004,18,seed=k+1,rough=.04)
        chunk(m,c,(x,y,z+.066),(.03,.03,.008),.004,turn=k*.7)
def ramen(m):
    soup(m,'d99a45',.084);strands(m,'fbe08c',.078,.11,30,.0092,7,.03)
    x,y=-.075,.06
    disc(m,'fff6f2',(x,y,.108),.034,.01,16);m.sweep('ff7fa2',[(x+cos(t*.9)*.006*t*.8,y+sin(t*.9)*.006*t*.8,.1195) for t in range(1,7)],.004,n=5,steps=2)
    chunk(m,'1c3527',(.115,.085,.12),(.075,.007,.1),.002,turn=-.7,pitch=.25)
def ramen_egg(m):
    for x,y in ((.035,-.07),(.095,-.02)):egg_half(m,(x,y,.115),.046)
def ramen_onion(m):
    for k,(x,y,_) in enumerate(scatter(15,.055)):
        m.ring(['63b545','8fd35c','4c9c38'][k%3],(x-.03,y-.02,.121+.003*(k%3)),(.0115,.0115),.0045,8,'z')
def shrimp(m,c,at=(0,0,.03),turn=0,batter=False,s=1):
    put=frame(at,turn);pts=[]
    for k in range(9):
        t=k/8;a=-.4+3.0*t;r=.072*s
        pts.append((*put((cos(a)*r,sin(a)*r-.02*s,.004)),(.026-.013*t)*s*(1.35 if batter else 1)))
    m.sweep(c,pts,n=12,steps=2,axis=(0,0,1))
    if batter:
        g=Random(int(turn*10)+3)
        for k in range(26):
            p=pts[k%9];m.oval(vary('f5c35a',.12),(p[0]+g.uniform(-.017,.017)*s,p[1]+g.uniform(-.017,.017)*s,p[2]+g.uniform(0,.02)*s),(.0125*s,.0125*s,.0125*s),6,4)
    else:
        for k in (1,3,5,7):
            p=pts[k];m.oval('ff8f6a',(p[0],p[1],p[2]+p[3]*.6),(.0125*s,.0125*s,.011*s),8,5)
    e=pts[-1]
    for d in (-.5,.5):m.oval('ef4f3a',(e[0]+.018*s*cos(turn+3.6+d),e[1]+.018*s*sin(turn+3.6+d),e[2]),(.02*s,.012*s,.008*s),8,5)
def tempura(m):
    n=30
    rows=[(0,.12),(.012,.135),(.045,.165),(.05,.168),(.046,.155),(.016,.12),(.014,.01)]
    m.grid(7,n,lambda j,k:(sin(TAU*k/n)*rows[j][1],cos(TAU*k/n)*rows[j][1]*.82,rows[j][0]),lambda j,k:tone('c89552',.75+.3*((k+j)%2)),cap=True)
    leafy(m,'fffaf0',(0,0,.018),.14,20,.01,.008,2,(1,.8))
    for x,y,t in ((-.055,-.02,.4),(.055,.0,2.6),(0,.03,1.5)):shrimp(m,'f2b84e',(x,y,.05+.02*(t>1)),t,True,.95)
def green_tea(m):
    m.loft([(0,.042,.042,0),(.01,.046,.046,0),(.05,.057,.057,0),(.115,.06,.06,0),(.12,.057,.057,0),(.104,.053,.053,0)],lambda j,k:tone('3f6f8f',.85+.03*j) if j<8 else 'e9e3d2',24,2)
    soup(m,'a9c44b',.106,.053,20)
    for k in range(5):
        a=TAU*k/5;m.oval('ffd6e2',(sin(a)*.0585,-abs(cos(a))*.0585-.0,.06+.02*sin(k*2)),(.011,.008,.011),8,5)
def mochi(m):
    for (x,y),c in (((-.058,-.03),'ff9dbd'),((.058,-.03),'fffaf2'),((0,.062),'a6d68a')):
        m.loft([(0,.045,.045,y,x),(.01,.056,.056,y,x),(.034,.054,.054,y,x),(.055,.034,.034,y,x),(.061,.002,.002,y,x)],lambda j,k,c=c:tone(c,.9+.012*j),20,2)
        m.oval('d5455f' if c!='ff9dbd' else 'ffffff',(x,y,.061),(.008,.008,.005),7,5)
