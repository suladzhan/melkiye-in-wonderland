"""Hand-built rides, sized to the seated poses in tailoring.py."""
from tailoring import *

def table(p):
    m=Surface(p,'Rosewood','enamel')
    m.loft([(.479,.871,.671,0),(.565,.929,.712,0),(.613,.971,.754,0),(.642,.981,.761,0),(.664,.956,.749,0)],
        'f57890',96,3,lambda pt,a,f:(pt[0],pt[1],pt[2]+.043*cos(12*a)*(1-f)**2))
    # Radial loops let the baked contact shadows reach the middle of the top.
    m.faces.pop()
    def top(j,k):
        f=(32-j)/32
        return (.956*f*sin(TAU*k/96),.749*f*cos(TAU*k/96),.664)
    def lacquer(j,k):
        x,y,z=top(j,k)
        shade=.22*exp(-((x-.106)/.48)**2-(y/.316)**2)
        shade+=.36*exp(-((x+.62)/.18)**2-(y/.14)**2)
        return tone('ff95a6',1-shade)
    m.grid(33,96,top,lacquer)
    m.ring('ffa58e',(0,0,.643),(.971,.753),.019,96)
    m.ring('fbc26c',(0,0,.665),(.913,.702),.009,96)
    m.sweep('ffc578',[(.884*sin(a),.686*cos(a),.502+.039*cos(12*a)) for a in circle(120)],.014,n=7,steps=1,closed=True)
    for s in sides:
        for k in sides:
            m.sweep('ea7482',[(s*x,k*y,z,r) for x,y,z,r in [
                (.504,.36,.562,.107),(.564,.392,.471,.1),(.591,.406,.389,.072),(.576,.411,.254,.053),
                (.634,.44,.167,.044),(.711,.445,.161,.038),(.735,.446,.213,.031),(.694,.448,.232,.012)]],n=18,steps=5)
            m.sweep('ffc371',[(s*.628,k*.447,.465),(s*.642,k*.448,.389),(s*.612,k*.452,.254),(s*.637,k*.479,.167),(s*.699,k*.478,.16)],.01)
        for x in [-.55,0,.55]:
            petal(m,x,s*.721*sqrt(1-(x/.933)**2),.579,.036,'ffddbc')
        for x in [-.32,.32]:
            m.sweep('ffd18c',[(x+.17*cos(a),s*.726*sqrt(1-((x+.17*cos(a))/.937)**2),.571+.033*sin(a*2)) for a in circle(32)],.008,steps=1,closed=True)
    m.finish_mesh()
    # A small plush passenger beside the rider.
    toy=joint(p,'Bunny',(-.62,.018,.665))
    f=Surface(toy,'Plush','fabric')
    f.oval('ffb2b2',(0,0,.15),(.144,.122,.174),24,16)
    f.oval('ffc4bc',(0,0,.357),(.169,.134,.149),24,16)
    for s in sides:
        f.oval('ffa8b1',(s*.166,0,.376),(.062,.06,.167),tilt=-s*.633)
        f.oval('f6828e',(s*.166,.044,.376),(.042,.029,.144),tilt=-s*.633)
        f.oval('ffc4bc',(s*.113,.081,.056),(.081,.089,.061))
        f.oval('ffb2b2',(s*.14,.043,.168),(.053,.051,.096),tilt=-s*.347)
        f.oval('572e33',(s*.061,.122,.37),(.019,.017,.024))
        f.oval(cream,(s*.061+.004,.138,.379),(.006,)*3)
        f.oval('fff0da',(s*.022,.121,.321),(.039,.03,.031))
        f.oval('db3867',(s*.04,.122,.238),(.055,.024,.037),tilt=s*.51)
    f.oval('ef627e',(0,.15,.34),(.022,.013,.015))
    f.oval('ff7590',(0,.145,.24),(.027,)*3)
    f.finish_mesh()
    family(p,1,.789,.106,-.122)

def vanilla(p):
    m=Surface(p,'Waffle','fabric')
    # Build along local Z and turn the entire dessert nose-first along +Y.
    m.loft([(-.426,.037,.037,0),(-.388,.059,.059,0),(.679,.353,.353,0),(.734,.382,.382,0),(.79,.405,.405,0)],'d88439',56,steps=1)
    for a in circle(15):
        for s in sides:
            m.sweep('efaa5a',[(r*sin(a+s*2.45*f),r*cos(a+s*2.45*f),-.39+1.103*f,.004+.007*f) for f in [k/24 for k in range(25)] for r in [.057+f*.307]],n=7,steps=1)
    m.ring('f2ae5f',(0,0,.756),(.399,.399),.049,64)
    # A continuous scalloped spiral rather than overlapping coils.
    def twist(j,k):
        f=j/72;a=TAU*k/72
        r=.427*(1-f**1.81)**.82*(1+.069*cos(5*a-19*f))+.002
        return (r*sin(a)-.061*f**6,r*cos(a)-.085*f**5,.776+.88*f)
    m.grid(73,72,twist,lambda j,k:mix('ffdaba','fff6e2',.62+.37*cos(TAU*5*k/72-19*j/72)),cap=True)
    dessert=m.finish_mesh()
    dessert.rotation_euler.x=-pi/2
    dessert.location=(0,-.667,.617)
    family(p,2,.982,y=.006)

def broom(p):
    m=Surface(p,'Broomstick')
    m.sweep('814421',[(0,-.74,.605,.044),(0,-.2,.661,.064),(0,.336,.76,.045),(0,.776,.875,.039),(0,1.024,.889,.035)],n=20,steps=6)
    for j in range(31):
        a=j*TAU/31
        path=[(.058*cos(a),-.525,.622+.051*sin(a)),(.11*cos(a),-.828,.582+.102*sin(a)),(.168*cos(a),-1.117,.511+.176*sin(a)),(.228*cos(a),-1.412+.077*sin(j*27),.446+.196*sin(a))]
        m.sweep(tone('ca802a',.74+.47*sin(j*15)),[(*pt,r) for pt,r in zip(path,[.019,.043,.048,.009])],n=7)
    for d,r,z in [(-.75,.126,.591),(-.68,.114,.603),(-.57,.087,.617),(.537,.046,.813),(.768,.041,.872),(.967,.039,.89)]:
        m.ring(gold,(0,d,z),(r,r),.012,axis='y')
    m.sweep('502e21',[(-.212,.312,.801),(-.12,.408,.996),(0,.428,1.032),(.12,.408,.996),(.212,.312,.801)],.023,n=12)
    m.finish_mesh()
    family(p,3,.736)

def capybara(p):
    coat=Surface(p,'Capybara','fabric')
    fur='b37845'
    def furshade(j,k):
        return tone(fur,.86+.16*sin(j*2.75+k*14)*cos(j*19+k)+.111*cos(k*.1))
    coat.loft([(.221,.124,.201,-.116),(.278,.335,.59,-.163),(.461,.459,.843,-.18),
               (.685,.469,.859,-.213),(.873,.391,.78,-.225),(.969,.242,.564,-.269),(1.001,.072,.17,-.226)],furshade,64,6)
    coat.oval('693724',(0,-.26,.897),(.397,.62,.113),48,24)
    # Raised cantle behind the smaller passenger.
    rim=[(.27*sin(a),-.537-.231*cos(a),1.004+.046*cos(a)) for a in [(k-12)*.133 for k in range(25)]]
    coat.sweep('86412c',rim,.064,n=14,steps=1,axis=(0,0,1))
    coat.sweep(gold,[(x,y,z+.061) for x,y,z in rim],.009,n=7,steps=1)
    coat.finish_mesh()
    coat=Surface(joint(p,'Snout'),'Muzzle','fabric')
    coat.loft([(.523,.136,.179,.579),(.586,.29,.321,.635),(.779,.376,.393,.624),(.983,.383,.34,.547),(1.124,.305,.269,.496),(1.207,.151,.159,.481),(1.22,.035,.06,.468)],furshade,64,6)
    for s in sides:
        coat.oval('75432f',(s*.237,.451,1.163),(.088,.057,.119),tilt=s*.267)
        coat.oval('492d2c',(s*.239,.487,1.171),(.062,.035,.083),tilt=s*.267)
        coat.oval('805032',(s*.239,.803,.979),(.089,.046,.085))
        coat.oval('281b19',(s*.242,.835,.978),(.058,.042,.052),24,14)
        coat.oval('fff7db',(s*.232,.875,.999),(.012,.008,.011))
        coat.oval('b68761',(s*.113,.908,.737),(.17,.153,.149),28,18)
        coat.oval('734939',(s*.059,1.017,.824),(.107,.057,.072),24,14)
        coat.oval('322123',(s*.083,1.062,.828),(.039,.021,.021),tilt=-s*.418)
        coat.sweep('5d392b',[(0,1.04,.807),(0,1.039,.698),(s*.072,1.038,.67),(s*.145,1.039,.68)],.007)
        for j in range(4):
            coat.sweep('f0c78e',[(s*.133,1.042,.762-.028*j,.003),(s*.248,1.042,.796-.036*j,.002),(s*.373,1.014,.802-.049*j,.0001)],n=5)
        for k in sides:
            paw=joint(p,'Paw'+str(2*(s>0)+(k>0)),(s*.281,k*.422-.105,.444))
            leg=Surface(paw,'Foot')
            leg.loft([(-.429,.091,.114,.031),(-.363,.107,.126,.007),(-.257,.103,.116,-.018),(-.09,.14,.163,0),(.063,.149,.169,0),(.132,.093,.116,0)],lambda j,k:mix('5b3b2d',fur,clamp(j/8)))
            for j in [-1,0,1]:leg.oval('50362b',(j*.058,.133,-.4),(.037,.069,.031))
            leg.finish_mesh()
    coat.finish_mesh()
    family(p,0,.998,y=-.048)
    family(p,6,.993,y=-.529,scale=.65)
