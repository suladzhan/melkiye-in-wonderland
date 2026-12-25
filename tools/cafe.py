"""Blender 5.2 • five cafés: room, counter, kitchen equipment, food and trays.
One part of one kitchen per run, so all ten can be built side by side:
  blender -b --factory-startup --python tools/cafe.py -- japan food
  blender -b --factory-startup --python tools/cafe.py -- japan room
Seen from the cook's side: -Y is the camera, the guests stand behind the counter at +Y.
Names: Room, v_ vessel, p_ part of a dish, f_ finished look, d_ whole dish, raw_ and hot_ food
in a cooker, c_ cooker, m_ machine or stand, t_ tray with an ingredient.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from cafe_food import *
from cafe_rooms import ROOMS

which,part=sys.argv[sys.argv.index('--')+1:][:2]
if part=='room':
    ROOMS[which]();export(which+'-room','cafe');raise SystemExit

# ------------------------------------------------------------------- trays
TRAY={
    'japan':('2a2126','b32632'),'italy':('b9623a','8d4527'),'russia':('b8322c','e6b23a'),'turkey':('c67a3f','8d4f24'),'america':('c9d1da','8f99a6')
}[which]
def tray(m,w=.5,d=.47,h=.1):
    c,inner=TRAY;r=.045;n=5
    def outline(e,k):
        q,i=divmod(k,n+1);a=pi/2*(q+i/n);rr=max(.004,r-e*.5)
        return ((w/2-e-rr)*(1 if q in (0,3) else -1)+cos(a)*rr,(d/2-e-rr)*(1 if q in (0,1) else -1)+sin(a)*rr)
    rows=[(0,.03),(.01,.014),(h*.82,.004),(h*.86,-.008),(h,-.008),(h+.004,0),(h,.014),(h*.45,.03)]
    m.grid(len(rows),4*(n+1),lambda j,k:(*outline(rows[j][1],k),rows[j][0]),
        lambda j,k:color(inner) if j>5 else tone(inner if which=='russia' and j in (3,4) else c,.78+.06*j),cap=True)
    if which=='russia':
        for x in (-.15,-.05,.05,.15):m.oval('e6b23a',(x,-d/2-.0,.045),(.024,.006,.018),8,5)
    if which=='turkey':
        for x in (-.17,-.085,0,.085,.17):m.oval('e8a565',(x,-d/2-.0,.045),(.022,.006,.022),8,5)
    if which=='america':chunk(m,'eef2f6',(0,-d/2-.004,.05),(.3,.008,.03),.004)
    return h*.5
def pile(m,put,n=9,z=.07,rx=.15,ry=.13,step=.032):
    """Stacks copies of a small thing: put(surface) draws one at the origin."""
    g=Random(n)
    spots=scatter(n,1)
    for k,(x,y,_) in enumerate(spots):
        s=Surface(None,'x');put(s,k);f=frame((x*rx,y*ry,z+step*(1-(x*x+y*y))*1.6+.004*(k%3)),g.random()*6.28,g.uniform(-.12,.12),g.uniform(-.12,.12))
        b_=len(m.verts);m.verts+=[f(p) for p in s.verts];m.colors+=s.colors;m.faces+=[tuple(i+b_ for i in q) for q in s.faces]
def copy(m,fn,at=(0,0,0),turn=0,scale=1,squash=1):
    s=Surface(None,'x');fn(s);f=frame(at,turn);b_=len(m.verts)
    m.verts+=[f((p[0]*scale,p[1]*scale,p[2]*scale*squash)) for p in s.verts];m.colors+=s.colors;m.faces+=[tuple(i+b_ for i in q) for q in s.faces]
def bowl_of(m,c,bumps=None):
    """A bowl of sauce in the tray, with a spoon."""
    bowl(m,'fbf7ee',TRAY[0],None,.19,.15)
    soup(m,c,.128,.17)
    if bumps:bumps(m)
    m.sweep('d6dde6',[(.03,.02,.14,.014),(.1,.08,.19,.009),(.18,.15,.27,.011)],n=8,steps=2)

TRAYS={
    # Japan
    'shrimp':lambda m:pile(m,lambda s,k:shrimp(s,'b9c3c9' if k%2 else 'c9b9b4',(0,0,.012),0,False,1.15),8,.07,.13,.12),
    'nori':lambda m:[chunk(m,tone('1f3a2c',.9+.3*(k%2)),(.004*(k%3),.003*k,.06+.012*k),(.34,.3,.009),.003,turn=.05*sin(k*2)) for k in range(9)],
    'rice':lambda m:(soup(m,'fffdf5',.09,.2),[m.oval(['ffffff','f1ecdd'][k%2],(x,y*.9,.1+.075*(1-(x*x+y*y)/.034)),(.013,.02,.011),6,4) for k,(x,y,_) in enumerate(scatter(110,.18))],m.loft([(.07,.18,.165,0),(.12,.15,.14,0),(.155,.08,.075,0),(.165,.002,.002,0)],'f7f2e6',20,2),m.sweep('a9713d',[(.05,.03,.16,.03,.008),(.12,.1,.2,.012,.008),(.2,.17,.27,.012,.008)],n=8,steps=2)),
    'salmon':lambda m:[[(m.grid(2,9,lambda j,k,q=q,r=r:(-.14+.093*q+.04*(j*2-1),-.16+.32*k/8,.085+.02*r+.012*sin(pi*k/8)),lambda j,k:'ff8a52' if k%2 else 'ffc39d',loop=False,flip=True),chunk(m,'f0713c',(-.14+.093*q,0,.076+.02*r),(.082,.325,.016),.004)) for q in range(4)] for r in range(3)],
    'cucumber':lambda m:[chunk(m,['7fc84f','a4dc74','58a838'][k%3],(-.0+.0*k,-.13+.052*(k%6),.075+.034*(k//6)),(.36,.042,.03),.008) for k in range(16)],
    'egg':(lambda m:[chunk(m,['ffcf3a','ffd95e'][k%2],(-.1+.2*(k%2),-.1+.1*((k//2)%3),.08+.045*(k//6)),(.18,.09,.042),.012) for k in range(10)]) if which=='japan' else (lambda m:pile(m,lambda s,k:s.loft([(0,.02,.02,0),(.02,.05,.05,0),(.05,.054,.054,0),(.09,.036,.036,0),(.108,.004,.004,0)],['f6e2cc','ffffff','eccfb0'][k%3],14,2),8,.05,.14,.12,.02)),
    'onion':lambda m:([m.ring(['63b545','8fd35c','4c9c38'][k%3],(x,y*.88,.09+.04*(1-(x*x+y*y)/.034)+.004*(k%3)),(.016,.016),.007,8) for k,(x,y,_) in enumerate(scatter(46,.18))],[m.sweep(['4c9c38','7cc84e'][k%2],[(-.12+.05*k,.14,.1,.011),(-.1+.045*k,.17,.24,.007)],n=6,steps=1) for k in range(5)]),
    'noodles':lambda m:[copy(m,lambda s:strands(s,'f7e2a0',0,.075,16,.009,k+2,.05),(x,y,.07),k) for k,(x,y) in enumerate(((-.11,-.09),(.11,-.09),(-.11,.1),(.11,.1)))],
    # Italy
    'calzone':lambda m:[copy(m,lambda s:calzone(s,'f0d9ac'),(0,-.07+.12*k,.07+.02*k),.1*k,.98) for k in range(2)],
    'dough':lambda m:[(m.loft([(.06,.06,.06,y,x),(.075,.082,.082,y,x),(.12,.078,.078,y,x),(.15,.04,.04,y,x),(.156,.002,.002,y,x)],'f6e3bd',18,2)) for x,y in ((-.11,-.09),(.11,-.09),(-.11,.1),(.11,.1))],
    'sauce':(lambda m:bowl_of(m,'d23a20',lambda m:[m.oval(['ec5a3a','a82a18'][k%2],(x,y,.131),(.016,.014,.006),8,5) for k,(x,y,_) in enumerate(scatter(16,.13))])) if which=='italy' else (lambda m:bowl_of(m,'fffaf0',lambda m:herb(m,[(x,y,.133) for x,y,_ in scatter(16,.12)]))),
    'cheese':(lambda m:[copy(m,lambda s:cheese_slice(s,0,.27),(0,0,.06+.02*k),.06*sin(k*3),1.05) for k in range(6)]) if which=='america' else (lambda m:([chunk(m,vary('ffe39a',.08),(x*1.1,y,.075+.075*(1-(x*x+y*y)/.03)),(.075,.017,.015),.004,turn=k*1.1,pitch=.2*sin(k),roll=.2*cos(k*2)) for k,(x,y,_) in enumerate(scatter(70,.165))],m.loft([(.05,.17,.15,0),(.1,.13,.12,0),(.13,.05,.05,0),(.135,.002,.002,0)],'f2cf74',18,2))),
    'salami':lambda m:[disc(m,'c1392f',(-.13+.052*k,-.08+.16*r,.075+.01*(k%2)),.075,.014,18,'8f2420') or [disc(m,'f0a693',(-.13+.052*k+cos(q*2.4+k)*.035,-.08+.16*r+sin(q*2.4+k)*.035,.0885+.01*(k%2)),.011,.002,6) for q in range(5)] for r in range(2) for k in range(6)],
    'mushroom':lambda m:pile(m,lambda s,k:(s.loft([(0,.02,.02,0),(.045,.022,.022,0)],'f3e9d6',10,1),s.loft([(.036,.03,.03,0),(.04,.056,.056,0),(.066,.05,.05,0),(.09,.02,.02,0),(.093,.001,.001,0)],lambda j,q:tone('d9bd95',.85+.03*j),14,2)),9,.055,.14,.12,.02),
    'basil':lambda m:[basil_leaf(m,(x,y*.9,.085+.08*(1-(x*x+y*y)/.034)),k*2.1,.105) for k,(x,y,_) in enumerate(scatter(26,.17))],
    'pasta':lambda m:[m.sweep(vary('f5d271',.08),[(-.2,-.13+.0045*k,.075+.03*abs(sin(k*2.7))+.03*(1-abs(k-29)/29),.0065),(.2,-.14+.0048*k,.075+.03*abs(sin(k*3.7))+.03*(1-abs(k-29)/29),.0065)],n=5,steps=1) for k in range(58)]+[chunk(m,'3fae6a',(0,-.005,.125),(.05,.2,.022),.008)],
    # Russia
    'blin':lambda m:bowl_of(m,'fbe7b8'),
    'jam':lambda m:bowl_of(m,'c41f45',lambda m:[m.oval(['e0284f','8a1f4d','d12b3a'][k%3],(x,y,.134),(.022,.022,.018),9,6) for k,(x,y,_) in enumerate(scatter(20,.135))]),
    'cream':lambda m:bowl_of(m,'fffdf6',lambda m:dollop(m,(-.03,-.02,.125),.075)),
    'caviar':lambda m:bowl_of(m,'f2541b',lambda m:[m.oval(['ff6a24','ff8f3f','f2541b'][k%3],(x,y,.13+.018*(1-(x*x+y*y)/.027)),(.017,.017,.016),8,5) for k,(x,y,_) in enumerate(scatter(70,.155))]),
    'dill':lambda m:[(m.sweep('4aa03a',[(x*.4,y*.4-.04,.08,.006),(x*.8,y*.8,.13,.005),(x*1.05,y*1.05+.02,.16,.003)],n=5,steps=2),herb(m,[(x*(.6+.12*q)+.014*cos(q*2.4),y*(.6+.12*q)+.014*sin(q*2.4),.12+.014*q) for q in range(5)],'57b043',(.05,.008,.006))) for k,(x,y,_) in enumerate(scatter(26,.17))],
    'pelmeni':lambda m:pile(m,lambda s,k:(s.loft([(0,.05,.045,0),(.02,.052,.047,0),(.045,.03,.026,0),(.05,.002,.002,0)],'fbeed0',14,2),s.ring('f1dcb4',(0,0,.012),(.052,.046),.008,14)),14,.06,.15,.13,.025),
    # Turkey
    'kebab':lambda m:[copy(m,lambda s:skewer(s,'b5533f',0,.15),(0,-.13+.065*k,.1+.012*(k%2)),.0,1) for k in range(5)],
    'lavash':lambda m:[copy(m,lavash,(0,0,.055+.017*k),.12*sin(k*2),1.12) for k in range(6)],
    'salad':lambda m:[leafy(m,['6fbf3a','8ed14f','5fae34','a0d85f'][k%4],(x*.9,y*.8,.08+.07*(1-(x*x+y*y)/.034)),.09,18,.02,.02,k) for k,(x,y,_) in enumerate(scatter(12,.16))],
    'tomato':lambda m:([tomato_slice(m,(-.13+.087*(k%4),-.115+.115*(k//4)+.0,.075+.012*(k%2)),.06) for k in range(12)]),
    'boat':lambda m:[copy(m,pide_boat,(0,-.11+.11*k,.06+.014*k),0,1) for k in range(3)],
    # America
    'patty':lambda m:[copy(m,lambda s:patty(s,'c9585a'),(x,y,.055+.05*k),k,.72) for k in range(3) for x,y in ((-.115,-.0),(.115,.0))],
    'sausage':lambda m:[sausage_at(m,-.13+.066*k,.09+.03*(k%2)) for k in range(5)],
    'bun':lambda m:[(copy(m,bun,(x,y,.055),0,.66),copy(m,crown,(x,y,.092),k,.66)) for k,(x,y) in enumerate(((-.115,-.1),(.115,-.1),(-.115,.11),(.115,.11)))],
    'roll':lambda m:[copy(m,roll,(0,-.12+.12*k,.06+.01*(k%2)),0,1.02) for k in range(3)],
    'ketchup':lambda m:[(m.loft([(.03,.058,.058,0,x),(.05,.064,.064,0,x),(.2,.064,.064,0,x),(.235,.05,.05,0,x),(.25,.034,.034,0,x),(.262,.034,.034,0,x),(.33,.008,.008,0,x)],lambda j,k,c=c:tone(c,.85+.02*j),18,2),disc(m,'ffffff',(x,-.064,.13),.001,.001,6)) for x,c in ((-.1,'d6251f'),(.1,'d6251f'))],
    'fries':lambda m:fry_sticks(m,'f8e7ae',44,.2,.07)
}
def sausage_at(m,y,z):copy(m,lambda s:sausage(s,'d9705a',0,.19),(0,y,z))

# -------------------------------------------------------------- what cooks
def machine_base(m,c,w,d,h,top=None):
    chunk(m,c,(0,0,h/2),(w,d,h),.02,top=top)

def grill(m,glow):
    machine_base(m,'8d97a5',.41,.52,.13,'5d6573');chunk(m,'2b2f38',(0,.0,.125),(.38,.45,.02),.006)
    for k in range(8):m.sweep('454b57',[(-.18,-.19+.054*k,.143),(.18,-.19+.054*k,.143)],.0085,n=6,steps=1)
    chunk(m,'d83a30',(0,-.262,.065),(.05,.012,.05),.008);chunk(m,'dfe5ec',(0,-.258,.065),(.34,.008,.085),.004)
    glow_bars(glow,.118)
def glow_bars(m,z,c='ff6a1e'):
    for k in range(4):m.sweep(c,[(-.17,-.15+.1*k,z+.016),(.17,-.15+.1*k,z+.016)],.013,n=6,steps=1)
def mangal(m,glow):
    chunk(m,'5a4038',(0,0,.075),(.41,.5,.15),.012,top='332724')
    for y in (-.2,.2):chunk(m,'b06a35',(0,y*1.22,.14),(.41,.03,.035),.008)
    g=Random(4)
    for k in range(26):
        x,y,_=scatter(26,.19)[k];m.oval(vary('37312f',.2),(x*.92,y,.15),(.032,.03,.018),6,4)
    for k in range(16):
        x,y,_=scatter(16,.17,seed=2)[k];glow.oval(['ff6a1e','ffb13d'][k%2],(x*.9,y,.158),(.019,.019,.012),6,4)
def fryer(m,glow):
    machine_base(m,'c4ccd6',.41,.52,.15,'e6ebf0');chunk(m,'7c8593',(0,.0,.148),(.36,.42,.012),.004)
    m.grid(3,24,lambda j,k:(cos(TAU*k/24)*[.165,.16,.0005][j]*1.0,sin(TAU*k/24)*[.185,.18,.0005][j],.157),lambda j,k:'e5a02c' if j else 'c98a22',flip=False)
    for k in range(12):
        x,y,_=scatter(12,.14)[k];m.oval('ffe08a',(x,y,.158),(.011,.011,.006),6,4)
    n=28
    for z,r in ((.172,1),(.195,1.03)):m.ring('8c96a4',(0,0,z),(.158*r,.178*r),.0065,n)
    for k in range(14):
        a=TAU*k/14;m.sweep('8c96a4',[(sin(a)*.158,cos(a)*.178,.16),(sin(a)*.163,cos(a)*.184,.196)],.004,n=5,steps=1)
    m.sweep('2b2f38',[(0,-.18,.196,.012),(0,-.27,.225,.015),(0,-.34,.232,.015)],n=8,steps=2)
def burner(m,glow,h=.07):
    machine_base(m,'dfe4ea' if which!='russia' else 'f3ead8',.41,.52,h,'3a404c')
    m.ring('242832',(0,0,h+.005),(.13,.13),.012,24)
    for k in range(12):
        a=TAU*k/12;glow.oval('4fa8ff',(sin(a)*.178,cos(a)*.178,h+.006),(.012,.012,.011),6,4)
    chunk(m,'d83a30',(0,-.262,h*.55),(.04,.012,.034),.008)
def pot(m,glow):
    burner(m,glow);c={'japan':'3b3f4a','italy':'c8d0d9','russia':'c23a35'}.get(which,'c8d0d9')
    m.loft([(.08,.155,.155,0),(.09,.165,.165,0),(.18,.168,.168,0),(.196,.175,.175,0),(.2,.166,.166,0),(.188,.158,.158,0)],lambda j,k:tone(c,.8+.03*j),32,2,cap=False)
    soup(m,'cfe6ee' if which!='japan' else 'd7e2d0',.178,.16,26)
    for k,(x,y,_) in enumerate(scatter(9,.13)):m.oval('ffffff',(x,y,.18),(.014,.014,.006),7,4)
    for s in sides:m.sweep('2b2f38',[(s*.165,-.045,.165,.011),(s*.205,-.03,.17,.011),(s*.205,.03,.17,.011),(s*.165,.045,.165,.011)],n=7,steps=2)
def pan(m,glow):
    burner(m,glow)
    m.loft([(.08,.15,.15,0),(.088,.165,.165,0),(.112,.185,.185,0),(.118,.183,.183,0),(.1,.165,.165,0),(.096,.002,.002,0)],lambda j,k:tone('30343d',.85+.05*j),34,1)
    m.sweep('8a4b2a',[(0,-.18,.11,.014),(0,-.25,.13,.018),(0,-.35,.14,.017)],n=9,steps=2,axis=(1,0,0))
def oven(m,glow):
    """A small brick oven, open to the cook. The food bakes on the stone in front of the fire."""
    c1,c2=('c4643c','e8b48a') if which=='italy' else ('2f9fb0','e9dcc0')
    chunk(m,'d9c8ae' if which=='italy' else '8a5a38',(0,0,.035),(.41,.52,.07),.012,top='cbb89d')
    n=9
    for k in range(n):
        a=pi*(k+.5)/n;chunk(m,vary(c1 if k%2 else c2,.06),(cos(a)*.17,.1,.07+sin(a)*.2),(.07,.13,.05),.008,roll=-(a-pi/2))
    m.grid(8,13,lambda j,k:(cos(pi*k/12)*(.195-.06*(j/7)**2),.16+.1*j/7,.07+sin(pi*k/12)*(.225-.1*(j/7)**2)),lambda j,k:tone(c1,.9+.12*((j+k)%2)),loop=False)
    m.grid(2,13,lambda j,k:(cos(pi*k/12)*.15*(1-j),.24,.07+sin(pi*k/12)*.175*(1-j)),'3a1d14',loop=False)
    for k in range(5):
        x=-.09+.045*k;glow.sweep(['ff7a1e','ffc24a'][k%2],[(x,.2,.072,.022),(x*.8,.2,.12,.017),(x*.7,.2,.17+.02*(k%2),.002)],n=7,steps=2)
COOKERS={'grill':mangal if which=='turkey' else grill,'fryer':fryer,'pot':pot,'pan':pan,'oven':oven}

# -------------------------------------------------------- machines, stands
def drinks(m,glow):
    """Machine at the back, glasses are placed in front of it by the game."""
    if which=='america' or which=='italy':
        liquid,lid=('ffe36a','ffd23e') if which=='america' else ('ff9a1f','ff8c1a')
        chunk(m,'d9302c' if which=='america' else '3a9a5c',(0,.12,.05),(.5,.26,.1),.03);chunk(m,'c9d1da',(0,-.1,.012),(.5,.24,.024),.01)
        m.loft([(.1,.15,.11,.12),(.12,.155,.115,.12),(.42,.155,.115,.12),(.43,.15,.11,.12)],lambda j,k:tone(liquid,.88+.02*j),28,3)
        m.loft([(.43,.165,.125,.12),(.45,.165,.125,.12),(.47,.08,.07,.12),(.5,.03,.03,.12)],'e9eef4',28,2)
        for k,(x,z) in enumerate(((-.07,.2),(.06,.3),(-.03,.37),(.08,.17))):citrus(m,(x,-.012,z),.045,lid,'fff0a0' if which=='america' else 'ffc266')
        chunk(m,'2b2f38',(0,-.02,.13),(.05,.05,.03),.008);m.sweep('2b2f38',[(0,-.04,.15),(0,-.045,.19)],.01,n=7,steps=1)
        if which=='italy':
            for k,(x,y,z) in enumerate(((-.2,.1,.13),(.2,.1,.13),(-.2,.17,.13),(.2,.17,.13),(-.2,.13,.195),(.2,.13,.195))):m.oval('ff9422',(x,y,z),(.043,.043,.042),12,8)
    elif which=='russia':
        # A samovar with a teapot on top.
        y=.12
        chunk(m,'8a5a35',(0,0,.012),(.52,.5,.024),.01)
        m.loft([(.02,.11,.11,y),(.05,.12,.12,y),(.07,.05,.05,y),(.1,.05,.05,y),(.13,.12,.12,y),(.2,.158,.158,y),(.3,.17,.17,y),(.38,.15,.15,y),(.41,.09,.09,y),(.43,.1,.1,y),(.45,.1,.1,y),(.46,.05,.05,y)],lambda j,k:tone('e8b23c',.78+.02*j+.16*(k%4==0)),32,3)
        for s in sides:m.sweep('7a3b1e',[(s*.16,y,.24,.012),(s*.22,y,.27,.014),(s*.22,y,.35,.014),(s*.155,y,.36,.012)],n=8,steps=3,axis=(0,1,0))
        m.sweep('d49a2c',[(0,y-.15,.17,.02),(0,y-.21,.165,.018),(0,y-.24,.13,.013)],n=9,steps=2);chunk(m,'7a3b1e',(0,y-.205,.2),(.06,.016,.02),.006)
        m.loft([(.46,.05,.05,y),(.48,.085,.085,y),(.54,.09,.09,y),(.58,.05,.05,y),(.59,.03,.03,y),(.615,.012,.012,y)],lambda j,k:tone('f7f2ea',.9+.02*j) if k%6 else color('c8332e'),24,2)
        m.sweep('f7f2ea',[(.08,y,.52,.018),(.13,y,.55,.012),(.15,y,.585,.01)],n=8,steps=2);m.sweep('f7f2ea',[(-.08,y,.56,.009),(-.135,y,.55,.009),(-.125,y,.5,.009),(-.085,y,.495,.009)],n=7,steps=2,axis=(0,1,0))
    elif which=='turkey':
        y=.12
        chunk(m,'8a5a38',(0,0,.012),(.5,.5,.024),.01)
        m.loft([(.02,.12,.12,y),(.04,.135,.135,y),(.2,.15,.15,y),(.34,.13,.13,y),(.42,.075,.075,y),(.47,.07,.07,y),(.5,.09,.09,y),(.51,.085,.085,y)],lambda j,k:tone('c9763c',.76+.018*j+.24*((k*5+j*3)%7==0)),30,3)
        m.loft([(.51,.088,.088,y),(.53,.08,.08,y),(.57,.03,.03,y),(.6,.02,.02,y),(.625,.004,.004,y)],'d98c4e',24,2)
        m.sweep('c9763c',[(-.12,y,.4,.014),(-.21,y,.36,.014),(-.2,y,.22,.014),(-.14,y,.18,.012)],n=8,steps=3,axis=(0,1,0))
        m.sweep('d98c4e',[(0,y-.13,.12,.018),(0,y-.2,.13,.015),(0,y-.22,.1,.012)],n=8,steps=2)
    else:
        # An iron teapot on a little stove.
        y=.12
        chunk(m,'6a4630',(0,0,.012),(.5,.5,.024),.008)
        m.loft([(.024,.12,.12,y),(.05,.13,.13,y),(.1,.11,.11,y),(.11,.12,.12,y)],'8c4a35',24,2)
        for k in range(6):glow.oval(['ff7a1e','ffc24a'][k%2],(cos(k*1.05)*.07,y+sin(k*1.05)*.07,.115),(.022,.022,.02),6,4)
        m.loft([(.12,.1,.1,y),(.14,.15,.15,y),(.22,.172,.172,y),(.29,.14,.14,y),(.31,.08,.08,y),(.32,.082,.082,y),(.33,.05,.05,y),(.345,.018,.018,y),(.37,.022,.022,y),(.378,.006,.006,y)],lambda j,k:tone('2f3b40',.8+.035*j+.22*((k+j*2)%5==0 and 5<j<16)),30,3)
        m.sweep('2f3b40',[(.13,y-.02,.22,.028),(.2,y-.04,.25,.02),(.235,y-.05,.31,.015)],n=10,steps=3)
        m.sweep('4a3a2f',[(-.12,y,.29,.011),(-.115,y,.42,.013),(0,y,.49,.014),(.115,y,.42,.013),(.12,y,.29,.011)],n=8,steps=4,axis=(0,1,0))
def sweets(m):
    """A two-level stand. The game puts the sweets on it."""
    c={'japan':'2a2126','italy':'f4f7fa','russia':'f7f2ea','turkey':'c9763c','america':'f4f7fa'}[which];e={'japan':'c8323c','italy':'58b8c9','russia':'c8332e','turkey':'e8b05e','america':'e0407a'}[which]
    m.loft([(0,.13,.13,0),(.012,.14,.14,0),(.03,.03,.03,0),(.05,.025,.025,0),(.06,.25,.25,0),(.072,.255,.255,0),(.075,.245,.245,0),(.068,.235,.235,0),(.068,.002,.002,0)],lambda j,k:color(e) if j in (10,11,12) else tone(c,.95),36,2)
def spit(m,meat):
    """Doner turns on a vertical spit in front of glowing bars."""
    chunk(m,'c4ccd6',(0,.06,.03),(.44,.4,.06),.015);chunk(m,'aab3bf',(0,.245,.36),(.36,.05,.62),.012)
    chunk(m,'c4ccd6',(0,.1,.69),(.4,.34,.05),.015);disc(m,'9099a6',(0,.03,.06),.13,.012,24)
    chunk(m,'c67a3f',(0,-.17,.03),(.44,.15,.03),.01);m.sweep('d9dde4',[(0,.03,.07),(0,.03,.68)],.009,n=8,steps=1)
    def cone(j,k):
        q=j/15;a=TAU*k/30;w=(.075+.075*q**.8-.05*max(0,q-.9)*8*.6)*(1+.045*sin(k*2.1+j*1.7)+.03*(j%2))
        return (sin(a)*w,cos(a)*w,.1+.5*q)
    meat.grid(16,30,cone,lambda j,k:tone(['8f4f2a','a9653a','7c3f20'][(j*3+k*2)%3],.85+.3*abs(sin(k*1.3+j))),cap=True)
    tomato_slice(meat,(0,0,.6),.05)
def spit_glow(m):
    for k in range(4):m.sweep('ff5a1e',[(-.12+.08*k,.21,.14),(-.12+.08*k,.21,.6)],.014,n=6,steps=1)

# --------------------------------------------------------------- the menu
DISHES={
 'japan':{
  'v_nigiri':board,'p_nigiri_rice':rice_pair,'p_nigiri_salmon':lambda m:topping_pair(m,'ff8250','ffc6a4'),'p_nigiri_egg':lambda m:topping_pair(m,'ffd042','ffdf74','1c3527'),
  'v_roll':board,'p_roll_nori':nori_sheet,'p_roll_rice':roll_rice,'p_roll_salmon':lambda m:roll_line(m,'ff8250'),'p_roll_cucumber':lambda m:roll_line(m,'74c24a'),
  'f_roll_salmon':lambda m:maki(m,'ff8250'),'f_roll_cucumber':lambda m:maki(m,'74c24a'),
  'v_ramen':lambda m:bowl(m,'2d3e66','f4f1ea','f4f1ea',.185,.115,'f4f1ea'),'p_ramen_noodles':ramen,'p_ramen_egg':ramen_egg,'p_ramen_onion':ramen_onion,
  'd_tempura':tempura,'d_tea':green_tea,'d_mochi':mochi,
  'raw_shrimp':lambda m:[shrimp(m,'c3b7b4',(x,y,.02),t,False,1.0) for x,y,t in ((-.06,.03,.3),(.06,-.02,2.4))],'hot_shrimp':lambda m:[shrimp(m,'f2b84e',(x,y,.02),t,True,1.0) for x,y,t in ((-.06,.03,.3),(.06,-.02,2.4))],
  'raw_noodles':lambda m:strands(m,'fbf0c8',0,.11,22,.0095,3,.02),'hot_noodles':lambda m:strands(m,'fbe08c',.004,.12,30,.0095,7,.035)},
 'italy':{
  'v_pizza':lambda m:board(m,'b9824f',.4,.4),'p_pizza_dough':pizza_dough,'p_pizza_sauce':pizza_sauce,'p_pizza_cheese':pizza_cheese,'p_pizza_salami':pizza_salami,'p_pizza_mushroom':pizza_mushroom,'p_pizza_basil':lambda m:basil(m,.036,.05),
  'v_spaghetti':lambda m:plate(m,'fbf7ee','3fae6a',.205),'p_spaghetti_pasta':pasta_nest,'p_spaghetti_sauce':pasta_sauce,'p_spaghetti_cheese':shavings,'p_spaghetti_basil':lambda m:basil(m,.086,.022,3,.055),
  'd_calzone':lambda m:(plate(m,'fbf7ee','d23a20',.205),copy(m,lambda s:calzone(s,'dd9a48'),(0,.0,.022),0,.95)),'d_juice':juice,'d_gelato':gelato,
  'raw_calzone':lambda m:calzone(m,'f0d9ac'),'hot_calzone':lambda m:calzone(m,'dd9a48'),
  'raw_pasta':lambda m:strands(m,'fbe9b4',0,.11,22,.0085,3,.02),'hot_pasta':lambda m:strands(m,'f4cf72',.004,.12,32,.0088,6,.035)},
 'russia':{
  'v_blini':lambda m:plate(m,'fbf7ee','c8332e'),'p_blini_blin':blini,'p_blini_jam':jam,'p_blini_cream':lambda m:dollop(m,(0,.045,.05),.05),'p_blini_caviar':caviar,
  'v_borsch':lambda m:bowl(m,'f7f2ea','c8332e',None,.185,.115,'c8332e'),'p_borsch_soup':borsch,'p_borsch_cream':lambda m:dollop(m,(.01,.01,.08),.056),'p_borsch_dill':lambda m:dill(m,.094,.12,18),
  'v_dumplings':lambda m:bowl(m,'f7f2ea','2f6fb5',None,.185,.115,'2f6fb5'),'p_dumplings_pelmeni':pelmeni,'p_dumplings_cream':lambda m:dollop(m,(.01,.01,.13),.05),'p_dumplings_dill':lambda m:dill(m,.122,.11,18),
  'd_tea':tea_glass,'d_vatrushka':vatrushka,
  'raw_blin':blin_batter,'hot_blin':blin_flat,'raw_pelmeni':raw_pelmeni,'hot_pelmeni':lambda m:[m.oval('fbeac4',(x,y,.028),(.044,.038,.028),12,8) for x,y,_ in ring_spots(6,.088,0,.2)+[(0,0,0)]]},
 'turkey':{
  'v_doner':lambda m:plate(m,'fdf8ee','1f9fb0',.205),'p_doner_lavash':lambda m:copy(m,lavash,(0,0,.018),0,1.02),'p_doner_meat':lambda m:shaved(m,24,.075,.042),'p_doner_salad':doner_salad,'p_doner_tomato':doner_tomato,'p_doner_sauce':doner_sauce,
  'v_pide':lambda m:board(m,'a8703f',.44,.27),'p_pide_boat':lambda m:pide_boat(m),'p_pide_cheese':pide_cheese,'p_pide_egg':pide_egg,'p_pide_tomato':pide_tomato,
  'd_kebab':kebab_plate,'d_ayran':ayran,'d_baklava':baklava,'d_meat':lambda m:(disc(m,'c67a3f',(0,0,0),.075,.012,20),shaved(m,14,.042,.018)),
  'raw_kebab':lambda m:[skewer(m2,'b5533f',.03,.14) if False else copy(m,lambda s:skewer(s,'b5533f',.02,.135),(0,y,0)) for y in (-.05,.05) for m2 in (m,)],'hot_kebab':lambda m:[copy(m,lambda s:skewer(s,'8a4a28',.02,.135),(0,y,0)) for y in (-.05,.05)]},
 'america':{
  'v_burger':lambda m:plate(m,'f7f4ee','4a63d8',.2),'p_burger_bun':bun,'p_burger_patty':patty,'p_burger_cheese':cheese_slice,'p_burger_salad':lambda m:lettuce(m,0,.17),'p_burger_tomato':lambda m:[tomato_slice(m,(x,y,.0),.066) for x,y in ((-.066,-.05),(.066,-.05),(0,.066))],'f_burger':crown,
  'v_hotdog':lambda m:plate(m,'f7f4ee','d9302c',.2),'p_hotdog_roll':roll,'p_hotdog_sausage':sausage,'p_hotdog_ketchup':ketchup,
  'd_fries':fries_box,'d_lemonade':lemonade,'d_donut':donut,
  'raw_patty':lambda m:patty(m,'d0686a'),'hot_patty':patty,'raw_sausage':lambda m:sausage(m,'e08a76',.032,.165),'hot_sausage':lambda m:sausage(m,'c2532f',.032,.165),
  'raw_fries':lambda m:fry_sticks(m,'f8e7ae',26,.13,.01),'hot_fries':lambda m:fry_sticks(m,'f6c03c',26,.13,.01)}
}[which]
EMPTY={'japan':board,'italy':lambda m:board(m,'c08a55',.4,.33),'russia':lambda m:plate(m,'fbf7ee','c8332e'),'turkey':lambda m:plate(m,'fdf8ee','1f9fb0'),'america':lambda m:plate(m,'f7f4ee','c9d6e4')}[which]
MENU={
 'japan':(['tea','mochi'],['fryer','pot'],['shrimp','nori','rice','salmon','cucumber','egg','onion','noodles']),
 'italy':(['juice','gelato'],['oven','pot'],['calzone','dough','sauce','cheese','salami','mushroom','basil','pasta']),
 'russia':(['tea','vatrushka'],['pan','pot'],['blin','jam','caviar','soup','cream','dill','pelmeni']),
 'turkey':(['ayran','baklava'],['grill','oven'],['kebab','lavash','salad','tomato','sauce','boat','cheese','egg']),
 'america':(['lemonade','donut'],['grill','fryer'],['patty','sausage','bun','roll','cheese','salad','tomato','ketchup','fries'])
}[which]

def big_soup(m):
    """Borsch simmers in its own pot on the front row."""
    m.loft([(.0,.19,.19,0),(.015,.21,.21,0),(.15,.215,.215,0),(.17,.225,.225,0),(.176,.212,.212,0),(.16,.2,.2,0)],lambda j,k:tone('c23a35',.8+.03*j) if (k//2)%7 else color('e6b23a'),36,2,cap=False)
    copy(m,borsch,(0,0,.035),0,1.28)
    m.sweep('d6dde6',[(.02,.0,.16,.034),(.05,.04,.17,.014),(.14,.12,.29,.011),(.18,.16,.36,.012)],n=8,steps=2)
def lid(m):
    """Covers what is not on the menu yet."""
    c={'japan':'3a3036','italy':'c8d0d9','russia':'d9a634','turkey':'c9763c','america':'d6dde6'}[which]
    m.loft([(0,.23,.21,0),(.012,.235,.215,0),(.02,.225,.205,0),(.09,.2,.185,0),(.15,.12,.11,0),(.172,.03,.03,0),(.18,.016,.016,0),(.19,.03,.03,0),(.215,.034,.034,0),(.232,.012,.012,0)],lambda j,k:tone(c,.78+.022*j+.1*(k%8==0)),32,2)

small=dict(radius=.12,power=.42,samples=18,ground=False)
shine=dict(parts=('main','glow'),skip=('_glow',))
for name,fn in DISHES.items():prop(name,lambda m,fn=fn:fn(m),**small)
prop('v_empty',lambda m:EMPTY(m),**small)
prop('lid',lid,**small)
prop('t_empty',lambda m:tray(m),radius=.2,power=.6)
for id_ in MENU[2]:
    if id_=='soup':prop('t_soup',big_soup,radius=.2,power=.5)
    elif id_ in ('blin','jam','cream','caviar') or (id_=='sauce'):prop('t_'+id_,TRAYS[id_],radius=.2,power=.5)
    else:prop('t_'+id_,lambda m,f=TRAYS[id_]:(tray(m),f(m)),radius=.2,power=.6)
for id_ in MENU[1]:prop('c_'+id_,COOKERS[id_],**shine,radius=.2,power=.6)
prop('m_'+MENU[0][0],drinks,**shine,radius=.25,power=.6)
prop('m_'+MENU[0][1],sweets,radius=.2,power=.5)
if which=='turkey':prop('m_meat',lambda m,meat,glow:(spit(m,meat),spit_glow(glow)),parts=('main','turn','glow'),skip=('_glow',),radius=.25,power=.55)
export(which+'-food','cafe')
