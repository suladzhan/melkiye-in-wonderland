"""Seated outfits, hands and footwear. Each garment keeps its own sewn edge."""
from portraits import head,subjects
from sculpt import *

shirts=['285eac','be82ca','dc7d82','282334','fff1e7','fff2eb','ff9392']
cream='fff1d9'
gold='efb454'
rose='de7f83'
wine='802737'
ink='262332'

def petal(m,x,y,z,r,c,flat=False):
    for a in circle(5):
        if flat:m.oval(c,(x+r*sin(a),y+r*cos(a),z),(.66*r,.68*r,.28*r),10,6)
        else:m.oval(c,(x+r*sin(a),y,z+r*cos(a)),(.632*r,.41*r,.831*r),10,6,a)
    m.oval(gold,(x,y+(0 if flat else .45*r),z+(.46*r if flat else 0)),(.59*r,)*3,10,6)

def upper(t,i):
    m=Surface(t,'Body'+str(i),'fabric')
    m.weight=lambda v:clamp((v[2]+.036)/.186)
    shirt=shirts[i]
    wide=[1,.904,1,1,.978,.914,.964][i]
    def soften(p,a,f):
        x,y,z=p
        fold=.005*sin(10*a+2*f)*sin(pi*f)**2
        return (x*wide+fold*sin(a),y+fold*cos(a),z)
    m.loft([(-.058,.183,.142,0),(.012,.222,.179,0),(.065,.229,.182,0),
            (.127,.219,.172,0),(.25,.224,.169,0),(.413,.249,.161,0),
            (.471,.239,.144,0),(.499,.195,.124,0),(.531,.124,.11,0),(.537,.104,.102,0)],
            lambda j,k:tone(shirt,.82+.18*min(j/9,1)+.03*cos(k*1.678)),48,3,soften)
    skin=subjects[i][8]
    m.loft([(.47,.094,.084,0),(.535,.098,.091,.005),(.61,.103,.101,.019),(.7,.122,.12,.016)],tone(skin,.81))
    m.ring(tone(shirt,.75),(0,0,.529),(.123,.111),.011)
    if i==0:
        m.ring('214b8f',(0,0,.067),(.226,.181),.008)
        for k in range(6):
            path=[]
            for j in range(33):
                x=(j/32-.5)*.361
                z=.194+.023*k+(.012+.006*k)*sin(x*25+k*.33)
                y=.18*sqrt(1-(x/.227)**2)+.005
                path.append((x,y,z))
            m.sweep(['97d3df',cream,'fff9e9','113774','79b4e2',cream][k],path,.009,n=7,steps=1,axis=(0,0,1))
    elif i==1:
        for x,z,c in [(-.083,.31,'fcbdc9'),(0,.392,'ffe0c0'),(.082,.247,'d64e84')]:
            m.sweep('43867a',[(0,.182,.144),(x,.179,.196),(x,.176,z)],.007,n=7)
            petal(m,x,.184,z,.022,c)
    elif i==2:
        m.ring('bd6069',(0,0,.122),(.218,.175),.012)
        # A pair of scalloped Peter Pan collar leaves.
        for s in sides:
            m.sweep('f19b97',[(s*.035,.114,.52,.039,.014),(s*.084,.154,.479,.083,.018),
                              (s*.111,.16,.439,.078,.016),(s*.113,.159,.394,.047,.012),
                              (s*.109,.154,.383,.012,.006)],axis=(1,0,0),n=22)
    elif i==3:
        m.oval('372938',(0,-.142,.426),(.292,.119,.151),32,18)
        m.ring(wine,(0,-.033,.507),(.164,.132),.059)
        for s in sides:
            for j in range(6):
                u=j/6;v=(j+1)/6
                def at(t):return (s*(.171-.137*t),.118+.088*t,.533-.268*t)
                m.sweep(wine if j%2==0 else 'd79336',[(*at(u),.047,.031),(*at(v),.047,.031)],steps=1,n=14)
            m.sweep('493442',[(s*.228,.051,.468),(s*.146,.158,.35),(0,.194,.212)],.016)
        tail=joint(t,'Scarf',(.17,-.206,.488))
        band=Surface(tail,'Woven','fabric')
        for j in range(8):
            def at(k):return (.017*k,-.086*k,.023*sin(k*1.2),.077,.015)
            band.sweep(wine if j%2==0 else 'e7a542',[at(j),at(j+.5),at(j+1)],n=14)
        for j in range(9):band.sweep(wine,[(.06+.018*j,-.687,0),(.079+.018*j,-.763,-.043)],.006,n=6)
        band.finish_mesh()
    elif i==6:
        # A short romper with a cream collar and a daisy on the back.
        m.ring(cream,(0,0,.49),(.19,.135),.031)
        for s in sides:
            m.oval(cream,(s*.084,.139,.458),(.084,.027,.057),tilt=-s*.41)
        petal(m,0,-.169,.276,.057,cream)
        m.ring('e9667c',(0,0,.088),(.215,.18),.013)
    else:
        if i==5:
            m.loft([(-.053,.203,.154,0),(.09,.22,.197,0),(.22,.217,.193,0),(.415,.234,.174,0),(.499,.189,.141,0),(.518,.126,.112,0)],'292033')
            for s in sides:m.sweep(ink,[(0,.203,.224),(s*.133,.157,.415),(s*.125,.127,.51)],.014)
        for s in sides:
            m.sweep('fffbef',[(s*.058,.112,.53,.038,.016),(s*.1,.147,.482,.065,.016),(s*.087,.172,.403,.008,.003)],n=14)
        for j in range(4):m.oval('ccab87',(0,.199 if i==5 else .178,.114+j*.088),(.012,.01,.012))
        m.sweep('322b35',[(.196,.1,.48,.053,.014),(.12,.176,.37,.054,.017),(0,.211,.234,.055,.015),(-.135,.162,.083,.054,.015),(-.18,.145,.021,.052,.016)],n=14)
    body=m.finish_mesh()
    if i==6:body.scale.z=.858

def arm(t,i,s):
    skin=subjects[i][8]; shirt=shirts[i]
    tag=str(i)+('L' if s<0 else 'R')
    shoulder=Vector((s*(.21 if i in [1,5,6] else .227),.004,.372 if i==6 else .439))
    pivot=joint(t,'Arm'+tag,shoulder)
    m=Surface(pivot,'Sleeve'+tag,'fabric')
    # Positions in the torso frame. Forearm has a separate weighted elbow pivot.
    elbow,wrist=[
        ((.321,.151,.244),(.119,.437,.234)),
        ((.264,.175,.231),(.102,.353,.098)),
        ((.318,.173,.193),(.162,.374,-.012)),
        ((.322,.194,.253),(.138,.442,.311)),
        ((.306,.207,.267),(.169,.474,.382)),
        ((.271,.136,.202),(.216,.353,.098)),
        ((.362,.296,.192),(.348,.663,.273))
    ][i]
    def local(p):return Vector((p[0]*s,p[1],p[2]))-shoulder
    e,r=local(elbow),local(wrist)
    joint(pivot,'Elbow'+tag,e)
    direction=r.normalized()
    m.weight=lambda v:clamp(.5+(Vector(v)-e).dot(direction)/.185)
    a=Vector((0,0,0))
    def along(t):
        if t<1:return a.lerp(e,t)
        return e.lerp(r,t-1)
    short=i in [0,1,4]
    wide=[.098,.091,.106,.124,.095,.086,.101][i]
    def sleeve(rows,c):
        m.sweep(c,[(*along(f),rad*wide) for f,rad in rows],n=14 if i==6 else 22,steps=3 if i==6 else 4)
    shoulder_rows=[(-.293,.14),(-.248,.56),(-.127,.886),(.075,1),(.416,.957),(.675,.976)]
    if i==6:
        sleeve(shoulder_rows+[(.77,1.09),(.848,1),(.873,.746)],shirt)
        sleeve([(.823,.93),(.87,.919),(.894,.815)],cream)
        sleeve([(.77,.74),(1,.758),(1.28,.77),(1.92,.523),(2,.477)],skin)
        # Palms face inwards, with the fingers curled around Muhammad's waist.
        def palm(x,y,z):return (r.x+s*x,r.y+y,r.z+z)
        m.oval(skin,palm(.009,.037,.002),(.042,.084,.063),14,10)
        for k in range(4):
            z=(k-1.5)*.028
            reach=.154-.009*abs(k-2)
            m.sweep(skin,[(*palm(.017,.067,z),.017),(*palm(.012,.11,z),.016),
                          (*palm(-.008,reach,z),.014),(*palm(-.021,reach+.007,z),.004)],n=7)
        m.sweep(skin,[(*palm(.015,.015,.031),.023),(*palm(.02,.05,.067),.021),
                      (*palm(.003,.086,.074),.009)],n=8)
        m.finish_mesh()
        return
    elif short:
        sleeve(shoulder_rows+[(.77,1.038),(.806,1.007),(.809,.856)],shirt)
        sleeve([(.725,.994),(.751,1.046),(.791,1.05)],tone(shirt,.84))
        sleeve([(.589,.673),(.824,.752),(1,.733),(1.25,.717),(1.65,.602),(2,.498)],skin)
    else:
        sleeve(shoulder_rows+[(.871,.91),(1,.927),(1.19,.95),(1.536,.888),(1.764,.896),(1.85,.767),(1.957,.643)],shirt)
        sleeve([(1.832,.724),(1.873,.788),(1.96,.708),(1.986,.612)],tone(shirt,.86))
    # Palm narrows at the wrist, with separately curled fingertips.
    grip=i in (3,4)
    m.sweep(skin,[(*(r-(r-e).normalized()*.042),.042,.035),(*r,.048,.038),
             (*(r+Vector((-.015*s,.054,0))),.064,.041),
             (*(r+Vector((-.02*s,.093,-.01))),.054,.028)],n=18)
    for k in range(4):
        x=(k-1.5)*.026-.018
        d=.05-.009*abs(k-1)
        def digit(dx,y,z,radius):return (r.x+s*(x+dx),r.y+y,r.z+z,radius)
        m.sweep(skin,[digit(0,.066,.002,.016),digit(0,.097,-.008,.015),
                  digit(.002,.106 if grip else .10+d*.6,-.033,.013),
                  digit(.003,.077 if grip else .104+d*.74,-.056,.01),
                  digit(.003,.068 if grip else .104+d*.78,-.058,.003)],n=9)
    m.sweep(skin,[(r.x-s*x,r.y+y,r.z+z,rad) for x,y,z,rad in [(.028,.007,0,.022),(.064,.036,.006,.022),(.079,.069,-.009,.016),(.078,.081,-.019,.005)]],n=10)
    m.finish_mesh()

def lower(p,i):
    m=Surface(p,'Seatwear'+str(i),'fabric')
    skin=subjects[i][8]
    if i==2:
        def drape(pt,a,f):
            x,y,z=pt
            # Saddle the horizontal cone, leaving a curved hem above the waffle.
            lift=.174*exp(-(x/.237)**2)*clamp(-y/.181)*(1-f**3)
            return (x+.005*f*sin(16*a)*sin(a),y+.005*f*sin(16*a)*cos(a),z+.005*f*cos(16*a)+lift)
        m.loft([(-.264,.586,.46,.044),(-.222,.578,.447,.034),(-.061,.443,.326,0),(.043,.315,.252,0),(.119,.215,.173,0)],rose,80,4,drape)
        m.sweep('ffaba4',m.verts[:80],.012,n=8,steps=1,closed=True)
    if i==1:
        m.oval('db6b89',(0,0,-.053),(.219,.184,.083),24,12)
    if i==6:
        m.oval(shirts[i],(0,0,-.012),(.258,.193,.134),24,12)
    if i==3:
        back=Surface(p,'Cloak'+str(i),'fabric')
        back.weight=lambda v:clamp((v[2]+.06)/.39)
        def cloak(j,k):
            f=j/18;a=(k/40-.5)*pi*1.15
            radius=.217+.208*f+.024*f*cos(11*a)
            return (radius*sin(a),-radius*cos(a)-.45*f*f,.402-.719*f+.046*sin(5*a)*f)
        back.grid(19,41,cloak,'241f30',loop=False)
        back.sweep('60404a',[cloak(18,k) for k in range(41)],.012,steps=1)
        back.finish_mesh()
    for s in sides:
        def leg(c,rows):m.sweep(c,[(s*x,y,z,r,d) for x,y,z,r,d in rows],n=16 if i==6 else 20,steps=4,axis=(0,1,0))
        if i==1:
            leg('ef7a98',[(.073,0,-.035,.115,.112),(.267,.067,.031,.126,.109),(.416,.189,.092,.12,.111),(.438,.284,.088,.11,.103),(.326,.34,.013,.095,.094),(.224,.373,-.037,.072,.07)])
            m.oval('eb7391',(s*.208,.388,-.045),(.132,.085,.079),24,12)
            m.oval('fff0d6',(s*.298,.403,-.048),(.07,.088,.081))
            for j in range(3):
                for k in sides:
                    m.sweep(cream,[(s*(.171+.038*j-k*.018),.474,-.064),(s*(.171+.038*j+k*.018),.461,.005)],.006,n=7)
            continue
        if i==6:
            leg(shirts[i],[(.122,0,.003,.169,.131),(.301,.044,-.029,.148,.132),
                (.47,.118,-.078,.128,.116),(.554,.131,-.146,.107,.108)])
            leg(skin,[(.503,.121,-.114,.094,.089),(.603,.139,-.162,.106,.101),
                (.662,.113,-.246,.097,.094),(.677,.062,-.351,.074,.071)])
            m.oval(cream,(s*.68,.067,-.349),(.087,.094,.104))
            m.ring('ffd2bb',(s*.673,.078,-.296),(.083,.089),.016)
            m.oval('f76f89',(s*.682,.104,-.427),(.104,.144,.083))
            m.oval(cream,(s*.682,.105,-.477),(.103,.146,.036))
            continue
        if i>=4:
            leg(ink,[(.129,0,-.023,.113,.11),(.152,.287,-.034,.109,.109),(.179,.379,-.087,.098,.104),(.17,.345,-.341,.078,.083)])
            continue
        x=[.51,0,.476,.307][i]
        if i!=2:
            leg('233657' if i==0 else ink,[(.077,0,-.027,.151,.119),(.219,.059,-.046,.154,.132),(x*.72,.155,-.094,.142,.144),(x*.855,.208,-.152,.121,.122)])
        if i==2:
            leg(skin,[(.389,.112,-.172,.068,.07),(.448,.121,-.235,.082,.077),(.478,.119,-.318,.079,.072),(.505,.083,-.466,.061,.059)])
            x=.506
        else:
            leg(skin if i!=3 else ink,[(x*.784,.172,-.123,.095,.09),(x*.926,.226,-.181,.099,.095),(x,.225,-.264,.091,.084),(x,.161,-.437,.068,.063),(x,.161,-.522,.056,.056)])
        if i==0:
            m.oval(skin,(s*x,.197,-.546),(.075,.125,.061),20)
            for k in range(5):m.oval(skin,(s*(x-.055+.027*k),.303-.008*k,-.56),(.017,.038,.021),12)
        else:
            c='f99898' if i==2 else '472f29'
            m.oval(c,(s*x,.202,-.548),(.087,.145,.078),20)
            m.oval(tone(c,.6),(s*x,.209,-.598),(.088,.148,.032),20)
            if i==2:
                m.oval('ffc5af',(s*x,.156,-.453),(.076,.082,.095))
                m.ring('fff3db',(s*x,.158,-.391),(.076,.08),.014)
                m.sweep(rose,[(s*x+dx,.217,-.477-.023*(dx/.071)**2) for dx in [-.077,0,.077]],.016)
    m.finish_mesh()

def family(p,i,z,x=0,y=-.091,scale=1):
    seat=joint(p,'Seat'+str(i),(x,y,z))
    seat.scale=(scale,)*3
    t=joint(seat,'Torso'+str(i))
    upper(t,i)
    head(t,i)
    for s in sides:arm(t,i,s)
    lower(seat,i)
