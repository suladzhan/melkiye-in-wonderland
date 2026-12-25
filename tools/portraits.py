"""Individual head studies. All relief and colour are built in 3D, with no photo decals."""
from sculpt import *

# Half breadth, eye-to-chin height, eye spacing, eye radius, mouth radius,
# smile rise, nose projection, lower cheek fullness, complexion and hair.
subjects=[
    (.214,.249,.398,.207,.361,.064,.178, .025,'f6b993','87512f'),
    (.204,.236,.412,.212,.385,.096,.156, .012,'f3ad87','653d2a'),
    (.211,.224,.382,.228,.346,.028,.163, .077,'f4ad89','43221d'),
    (.209,.266,.418,.213,.365,.060,.19, -.017,'e8ac85','46291c'),
    (.200,.274,.389,.20, .342,.014,.195,-.052,'e5a37d','61371e'),
    (.198,.234,.413,.206,.346,.045,.164, .042,'f5b894','895531'),
    (.252,.244,.444,.226,.292,.031,.141, .114,'f6b794','93613d'), # Amina
    (.203,.275,.404,.211,.382,.082,.181,-.042,'f2b893','45261c')  # Fatima
]
# Each horizontal cross-section extends from the jaw through the back of the skull.
outline=[
    (-1,.027,.06,.506),(-.966,.255,.302,.37),(-.88,.477,.557,.169),
    (-.725,.685,.713,.058),(-.55,.844,.818,-.008),(-.312,.957,.926,-.061),
    (-.104,.986,1.012,-.104),(.12,1,1.056,-.124),(.355,1.006,1.066,-.148),
    (.604,.977,1.043,-.16),(.824,.864,.938,-.177),(1.04,.644,.726,-.177),
    (1.171,.39,.443,-.167),(1.231,.143,.168,-.16),(1.24,.018,.021,-.16)
]
sections=list(spline(outline,6))

def profile(z):
    lo,hi=0,len(sections)-1
    while lo+1<hi:
        mid=(lo+hi)//2
        if sections[mid][0]<=z:lo=mid
        else:hi=mid
    a,b=sections[lo],sections[hi]
    t=clamp((z-a[0])/(b[0]-a[0]))
    return [a[k]+t*(b[k]-a[k]) for k in (1,2,3)]

def head(t,i):
    w,h,spacing,ew,mouth,smile,nose,full,skin,hair=subjects[i]
    base=joint(t,'Head'+str(i),(0,.029,[.814,.805,.793,.824,.838,.823,.717,.84][i]))
    base.scale=(w,w,h)
    face=Surface(base,'Sculpt'+str(i))
    def gauss(u,v):return exp(-u*u-v*v)
    def half(z):
        a,d,y=profile(z)
        jaw=[.033,.008,.055,.024,.085,-.009,.062,.012][i]
        return a+full*gauss((z+.565)/.32,0)+jaw*gauss((z+.8)/.13,0),d,y
    def relief(x,z):
        x=abs(x)
        cheek=gauss((x-.55)/.29,(z+.29)/.21)
        lid=gauss((x-spacing)/.255,(z-.018)/.146)
        bridge=gauss(x/.122,(z+.112)/.279)
        tip=gauss(x/.168,(z+.278)/.109)
        wing=gauss((x-.145)/.080,(z+.298)/.074)
        brow=gauss((x-.395)/.334,(z-.159)/.106)
        lip=gauss(x/.329,(z+.566)/.163)
        chin=gauss(x/.329,(z+.811)/.143)
        dimple=gauss((x-mouth)/.060,(z+.582-smile)/.068)
        return (.054*cheek-.051*lid+.095*bridge+nose*tip+.085*wing+.029*brow+
                .06*lip+.06*chin-.026*dimple-.016*gauss(x/.036,(z+.43)/.069))
    def depth(x,z):
        r,d,y=half(z)
        f=sqrt(max(0,1-(x/r)**2))
        return y+d*f**.82+relief(x,z)*clamp(3*f)
    def pt(x,z,lift=0):return (x,depth(x,z)+lift,z)
    # More edge loops around the eyes and lips than at the back.
    points=[];paints=[]
    rows,cols=(69,96) if i==6 else (93,128)
    angles=[pi*u*(.56+.44*u*u) for u in (2*k/cols-1 for k in range(cols))]
    for row in range(rows):
        z=-1+2.24*row/(rows-1)
        r,d,y=half(z)
        for a in angles:
            x,f=sin(a)*r,cos(a)
            dep=depth(x,z) if f>0 else y+d*f
            points.append((x,dep,z))
            blush=(.48 if i in (1,2,5,6) else .27)*gauss((abs(x)-.604)/.283,(z+.322)/.192)
            shadow=.44*gauss((abs(x)-spacing)/.277,(z-.038)/.117)
            blush+=.29*gauss(x/.21,(z+.28)/.114)
            c=mix(skin,'ef776e',blush*max(0,f))
            c=mix(c,'a35140',shadow*max(0,f))
            dark=.27*gauss((abs(x)-.119)/.132,(z+.348)/.044)
            dark+=.17*gauss((abs(x)-mouth)/.057,(z+.573-smile)/.061)
            c=tone(c,(1-dark)*(1-.20*clamp((-z-.7)*3)-.18*clamp(-f)))
            paints.append(c)
    face.grid(rows,cols,lambda j,k:points[j*cols+k],lambda j,k:paints[j*cols+k],cap=True)
    for s in sides:
        face.oval(tone(skin,.93),(s*.975,-.022,-.204),(.155,.116,.249),22,16,s*.168)
        face.oval(mix(skin,'c45a48',.57),(s*1.016,.073,-.206),(.078,.032,.149),16,12,s*.168)
        face.sweep(skin,[(s*x,y,z,r) for x,y,z,r in [(1.01,.101,-.294,.012),(1.061,.096,-.179,.019),(1.031,.095,-.119,.018),(.998,.097,-.134,.009)]],n=8)
        if i==1:face.oval('ffd88e',(s*1.012,.086,-.381),(.033,.03,.04))
        # Sculpted nostril along the underside of the ala.
        face.sweep('994b39',[(*pt(s*x,z,.006),r) for x,z,r in [(.065,-.34,.004),(.104,-.332,.012),(.149,-.324,.011),(.168,-.332,.002)]],n=8)
        # The brow tapers down to fine hairs at the outer corner.
        brow=[(.144,.181,.009),(.249,.204,.03),(.444,.238,.036),(.591,.224,.026),(.707,.176,.002)]
        if i in (0,3,4):brow=[(x,z*.72+.032,r*1.09) for x,z,r in brow]
        if i==2:brow=[(x,z*.827+.018,r*.71) for x,z,r in brow]
        if i==6:brow=[(x,z+.028,r*.6) for x,z,r in brow]
        if i==3:brow=[(x,z+.077*(x-.2)+.016*s,r*.89) for x,z,r in brow]
        for l in range(4):
            face.sweep(mix(hair,skin,(.193 if i in (1,2,6) else .116)+.04*l),
                [(*pt(s*x,z+(l-1.5)*r*.38,.01),r*.29) for x,z,r in brow],n=6)
        eye(base,i,s,pt,spacing,ew,skin,hair)

    def seam(u):
        return [-.56,-.571,-.56,-.556,-.536,-.55,-.549,-.554][i]+smile*u*u+.004*cos(u*6)+[.02,.014,0,.028,-.005,.009,0,.009][i]*u
    def lips(j,k):
        u=k/48-1
        f=(1-u*u)**.7
        x=u*mouth
        z=seam(u)
        gap=(.061 if i==0 else .012)*f
        upper=f*(.051-.014*gauss(u/.14,0))
        z+=[-gap-.061*f,-gap-.035*f,-gap,0,gap,gap+upper*.6,gap+upper][j]
        return pt(x,z,.007+[0,.032,.019,.015,.018,.024,0][j]*f)
    face.grid(7,97,lips,lambda j,k:mix(['e09580','cc766b','9e4344','5b242a','a94849','c36c62','e58d7c'][j],skin,0 if j==3 else .15),loop=False)
    if i==0:
        def smile_line(j,k):
            u=(k/24-1)*.74
            lower=-.01+.009*cos(k*pi/4)**6
            z=seam(u)+(lower+.064*j/5)*(1-u*u)**.68
            return pt(u*mouth,z,.028+.005*sin(j*pi/5))
        face.grid(6,49,smile_line,lambda j,k:tone('ffecd8',.94-.16*cos(k*pi/8)**14),loop=False)
    else:
        face.sweep('943e39',[(*pt(u*mouth,seam(u),.027),.003+.004*(1-u*u))
                             for u in [j/16-1 for j in range(33)]],n=6,steps=1,axis=(0,0,1))
    face.finish_mesh()
    hairdo(base,i,hair)
    return base

def eye(base,i,s,pt,spacing,ew,skin,hair):
    """Lids, iris and catchlights share the same almond-shaped corneal surface."""
    eye=Surface(base,'Eyes'+str(i)+('L' if s<0 else 'R'))
    eh=[.082,.086,.103,.078,.073,.096,.108,.08][i]
    def bounds(u):
        z=[.006,.023,.002,.013,-.012,.013,.005,.022][i]*u+.006*(1-u*u)
        f=max(0,1-u*u)**.73
        return z-eh*.7*f,z+eh*f
    def cornea(u,z):
        f=max(0,1-u*u-((z-.01)/eh)**2)
        return pt(s*(spacing+ew*u),z,.013+.038*f)
    def iris(j,k):
        u=k/28-1
        lo,hi=bounds(u)
        z=lo+(hi-lo)*j/20
        return u,z
    def pigment(j,k):
        u,z=iris(j,k)
        dx,dy=(u+.054)*ew,(z-.011)*1.18
        r=sqrt(dx*dx+dy*dy)/[.107,.114,.114,.107,.107,.114,.133,.109][i]
        ray=sin(atan2(dy,dx)*25)
        c=mix('25151b',tone('58362c' if i==6 else '854326',1+ray*.153),clamp(.55-dy*5))
        c=mix(c,'201522',clamp((r-.76)*5))
        c=mix(c,'fff5dc',clamp((r-.97)*13))
        c=mix('110e1a',c,clamp((r-.49)*11))
        c=tone(c,.68+.32*sin(pi*(j/20)**.65))
        shine=exp(-((dx-.034*s)/.018)**2-((dy-.044)/.017)**2)
        shine+=.51*exp(-((dx+.045*s)/.01)**2-((dy+.021)/.01)**2)
        return mix(c,'ffffff',shine*1.5)
    eye.grid(21,57,lambda j,k:cornea(*iris(j,k)),pigment,False,s<0)
    for upper in [0,1]:
        points=[]
        for k in range(21):
            u=k/10-1
            z=bounds(u)[upper]
            points.append((*cornea(u,z),(.014 if upper else .006)*(.44+.56*(1-u*u))))
        eye.sweep('341d20' if upper else 'aa594a',points,n=7,steps=1,axis=(0,0,1))
        if upper:
            crease=[(*pt(s*(spacing+ew*u),bounds(u)[1]+.039,.008),.003+.004*(1-u*u)) for u in [k/8-1 for k in range(17)]]
            eye.sweep(mix(skin,'88372b',.58),crease,n=6,steps=1,axis=(0,0,1))
            for j in range(6 if i in (1,2,6,7) else 0):
                u=.49+j*.089
                x,y,z=cornea(u,bounds(u)[1])
                eye.sweep('442021',[(x,y,z,.007),(x+s*.026,y+.023,z+.018,.0005)],steps=1,n=5)
    obj=eye.finish_mesh()
    obj.shape_key_add(name='Basis')
    blink=obj.shape_key_add(name='Blink')
    blink.value=0
    for src,v in zip(eye.verts,blink.data):
        x,y,z=src
        u=(abs(x)-spacing)/ew
        closed=-.025*(1-u*u)+.012*u
        v.co=pt(x,closed+.057*z,.01+.14*(y-pt(x,z)[1]))

def hairdo(base,i,hair):
    mass=Surface(base,'Hair'+str(i),'hair')
    girls=i in (1,2,6,7)
    rim=[.278,.665,.636,.756,.414,.347,.698,.617][i]
    width=[.139,.062,.064,.098,.098,.119,.043,.086][i]
    crown=1.24+width
    def scalp(a,t,offset=0):
        ca=cos(a)
        start=rim-.072*cos(4*a+i)*max(0,ca)**5
        front=max(0,ca)
        if not girls:start+=(.064*sin(14*a+i)+.041*cos(9*a))*front**3*(.37 if i==3 else 1)
        start-= (rim+.106)*clamp((.68-ca)*1.81)
        start-= (.76 if i==0 else .554)*clamp(-ca*1.63)
        if girls:start+=.09*abs(sin(a*2))*front
        if i==6:start+=.111*sin(3*a)*front**3
        z=start+(crown-start)*t
        f=clamp((z+.58)/.8)
        r,d,y=profile(min(1.24,(z-.15)*1.09/(crown-.15)+.15))
        if z<0:
            r=max(r,.969-.47*z*z)
            d=max(d,1-.57*z*z)
            y=-.125
        if z>1.09:
            f*=sqrt(clamp((crown-z)/.25))
        radius=(width+offset)*(.72+.28*f)
        front=ca**.8 if ca>0 else ca
        return ((r+radius)*sin(a),y+(d+radius)*front,z+offset*t)
    def root(j,k):
        a=TAU*k/96
        return scalp(a,j/30,(-.042 if j==0 else 0)+.008*sin(35*a+j*.38))
    mass.grid(31,96,root,lambda j,k:tone(hair,.52+.36*j/30+.105*cos(TAU*29*k/96+j*.28)))
    mass.oval(hair,(0,-.157,crown-.038),(.245,.259,.064),24)
    locks,steps=(40,1) if i==6 else (84,2)
    for k in range(locks):
        a=TAU*k/locks
        front=max(0,cos(a))
        length=.043+.036*(.5+.5*sin(k*91))
        if girls:length*=.13
        if i==3:length*=.53
        if i==5:length*=1.33
        points=[]
        for j in range(12):
            q=j/11
            t=.98-.98*q
            b=a+(.41+.12*sin(k*47))*(1-q)+.044*sin(q*7+k*13)
            if girls:b=a-.49*sin(2*a)*(1-q)+.106*sin(3*q)*sin(a)
            if i==6:b=a+.87*(1-q)*cos(a)
            x,y,z=scalp(b,t,.009+.019*sin(q*pi))
            if j==11:
                z-=length*(.67+front)
                x*=.958
                y*=.956
            if i==3:z+=.037*(.4+.6*sin(38*k))*t
            r=(.013+.036*sin(pi*q)**.56)*(.75+.22*sin(23*k))
            if i==6:r*=.69
            points.append((x,y,z,r if j<11 else .001))
        shade=.93+.24*sin(39*k)+.114*cos(7*k)
        mass.sweep(tone(hair,shade),points,n=7,steps=steps,axis=(cos(a),-sin(a),0))
        if k%2==0:
            streak=[(x+.025*sin(a),y+.025*cos(a),z,.002+.004*sin(pi*j/10)) for j,(x,y,z,r) in enumerate(points[:11])]
            mass.sweep(tone(hair,shade*1.55),streak,n=5,steps=steps)
    if i==3:
        for k in range(110):
            a=2.39996*k
            x,y,z=scalp(a,.64+.35*(k%17)/16)
            mass.sweep(tone(hair,1+.36*sin(k)),[(x,y,z-.041,.061),(x+.022,y-.041,z+.043,.041),(x+.054,y-.086,z+.087+.032*sin(k),.004)],n=6,steps=2)
    if i==6:
        # Short wisps swept off the forehead and a soft bow above the temple.
        for k in range(5):
            x=(k-2)*.025
            mass.sweep(tone(hair,.86+k*.11),[(x,-.09,1.22,.033),
                (x+.004,.038,1.335,.023),(x+.117,.097,1.437,.012),
                (x+.196,.113,1.482-.017*k,.001)],n=6)
        for s in sides:
            loop=[(-.55+s*x,.165,1.241+s*x*.505,r,d) for x,r,d in
                  [(0,.084,.065),(.186,.166,.105),(.306,.19,.109),(.365,.071,.065)]]
            mass.sweep('f45987',loop,n=16,axis=(-.5,0,1))
            mass.sweep('ffb2b5',[(x,y+.8*d,z+.61*r) for x,y,z,r,d in loop],.014,n=7)
        mass.oval('ffdda9',(-.55,.172,1.241),(.122,.122,.148),tilt=-.5)
    if i in (1,2):
        for s in sides:
            if i==1:
                mass.finish_mesh()
                mass=Surface(joint(base,'Plait'+('L' if s<0 else 'R')),'Braid','hair')
                # Interwoven plaits curl forward over the shoulders.
                for n in range(3):
                    strand=[]
                    for j in range(57):
                        f=j/56
                        angle=TAU*(n/3+2.46*f)
                        x=.733+.122*sin(f*pi)+.085*sin(angle)
                        y=-.411+1.364*(.5-.5*cos(pi*f))+.061*cos(angle*2)
                        strand.append((s*x,y,-.23-f*1.608,.118-f*.053))
                    mass.sweep(tone(hair,.83+n*.24),strand,n=9,steps=1)
                mass.ring('f9b195',(s*.74,.949,-1.832),(.116,.101),.033)
                for k in range(9):
                    q=(k-4)/4
                    mass.sweep(tone(hair,1+.25*sin(k)),[(s*.74,.95,-1.83,.053),(s*(.71+.11*q),1+.032*cos(k),-2.081,.067),(s*(.617+.051*q),1,-2.341+.06*q,.005)],n=8)
            else:
                elastic=joint(base,'Tail'+('L' if s<0 else 'R'),(s*.903,-.169,.828))
                tuft=Surface(elastic,'Pony','hair')
                for k in range(19):
                    q=TAU*k/19
                    tuft.sweep(tone(hair,1+.36*cos(q*5)),[(0,0,0,.062),
                        (s*.319,.168*cos(q),.078+.139*sin(q),.091),
                        (s*(.57+.144*sin(q)),.227*cos(q)-.099,-.223,.098),
                        (s*(.485+.164*sin(q)),.154*cos(q)-.17,-.652,.061),
                        (s*(.541+.139*sin(q)),.12*cos(q)-.2,-.926+.129*cos(q),.029),
                        (s*(.622+.213*sin(q)),.18*cos(q)-.189,-1.057+.177*cos(q*3),.002)],n=7,steps=4)
                tuft.finish_mesh()
                for k in sides:mass.oval('fc9aab',(s*.943+.065*k,-.016,.852+k*.078),(.105,.101,.124),tilt=-.54)
                mass.oval('ffd4bc',(s*.946,.059,.849),(.064,.055,.061))
    mass.finish_mesh()
