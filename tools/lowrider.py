"""Open-top turquoise lowrider, with independent suspension and steering pivots."""
from tailoring import family
from sculpt import *

aqua='139d9d'
deep='0b646a'
metal='d8e3ec'
ivory='fff1cc'
black='25232c'
gold='efa953'

def block(m,c,x,y,z,w,d,h,r=.018):
    r=min(r,w*.91,d*.91,h*.91)
    sections=[(-h,r),(-h+.293*r,.293*r),(-h+r,0),(h-r,0),(h-.293*r,.293*r),(h,r)]
    def point(j,k):
        height,inset=sections[j]
        a=TAU*k/36
        def edge(v):return (1 if v>0 else -1)*abs(v)**.22
        return (x+(w-inset)*edge(sin(a)),y+(d-inset)*edge(cos(a)),z+height)
    m.grid(6,36,point,c,cap=True)

def wheel(p,s,k):
    step=joint(p,'Steer'+str(s)+str(k) if k>0 else 'Axle'+str(s),(s*.794,k*1.038,.293))
    hub=joint(step,'Wheel'+str(2*(s>0)+(k>0)))
    m=Surface(hub,'WireWheel','chrome')
    def rim(c,x,r,t):
        m.ring(c,(x*s,0,0),(r,r),t,56,axis='x')
    m.oval(black,(0,0,0),(.124,.278,.278),32,24)
    rim('1f1d25',0,.215,.078)
    rim('fff5db',.078,.216,.036)
    rim(metal,.095,.176,.018)
    rim('736463',.099,.151,.01)
    for a in circle(21):
        for n in sides:
            m.sweep(metal,[(s*.123,.046*sin(a),.046*cos(a)),(s*.117,.166*sin(a+.36*n),.166*cos(a+.36*n))],.0047,n=5,steps=1)
    m.oval(gold,(s*.122,0,0),(.033,.069,.069))
    rim(metal,.148,.052,.009)
    m.finish_mesh()

def lowrider(p):
    body=joint(p,'Chassis',(0,0,.402))
    m=Surface(body,'Coachwork','enamel')
    chrome=Surface(body,'Brightwork','chrome')
    # Cross sections in chassis space. The wheel wells are actual cut-outs.
    for s in sides:
        for k in sides:wheel(p,s,k)
        def arch(y):
            q=abs(abs(y)-1.038)
            return -.109+sqrt(max(0,.361**2-q*q)) if q<.361 else -.119
        def rail(j,k):
            y=(j/192-.5)*3.314
            lo=arch(y)
            hi=.365+.034*cos(y*3)
            x=.902-.049*abs(y/1.662)**8
            ring=[(.721,lo),(.859,lo),(.888,lo+.02),(x,lo+.029),(x,hi-.058),
                  (x-.011,hi-.016),(x-.051,hi),(.767,hi),(.722,hi-.038)]
            u,z=ring[k]
            return (s*u,y,z)
        m.grid(193,9,rail,lambda j,k:deep if k<3 else aqua,flip=s<0,cap=True)
        for k in sides:
            chrome.sweep(metal,[(s*.902,k*1.038+.359*cos(a),-.103+.359*sin(a)) for a in [pi*j/40 for j in range(41)]],.011,n=9,steps=1)
        for z,c in [(.297,metal),(.269,gold)]:
            chrome.sweep(c,[(s*(.902-.049*abs(y/1.662)**8),y,z) for y in [-1.61,-1.44,-1,0,1,1.44,1.61]],.008)
        block(chrome,metal,s*.893,0,-.062,.015,.637,.019)
        block(chrome,metal,s*.906,-.318,.189,.014,.119,.024)
        for d in [-.464,.486]:
            m.sweep(deep,[(s*.893,d,-.048),(s*.904,d,.067),(s*.904,d,.31),(s*.877,d,.359)],.004,n=6)
        chrome.sweep(metal,[(s*.817,.416,.355),(s*.961,.412,.449)],.016)
        chrome.oval(metal,(s*.96,.412,.461),(.072,.044,.072))
        chrome.oval('738f9a',(s*.96,.381,.461),(.062,.021,.062))
        for d in sides:
            m.sweep(gold,[(s*.912,.08,.055),(s*.912,.026*d+.08,.151),(s*.912,.181*d+.08,.197),(s*.912,.391*d+.08,.205)],.007)
        # Piped seats and individual vertical leather channels.
        block(m,'c98765',s*.341,-.454,.346,.34,.097,.303,.077)
        for j in range(-3,4):
            block(m,ivory,s*.341+j*.087,-.409,.358,.048,.079,.296,.041)
        block(m,'ebbf91',s*.341,-.069,.086,.332,.379,.064,.061)
    block(m,black,0,.009,-.082,.762,.906,.049)
    for k in sides:
        block(m,aqua,0,1.129*k,.113,.844,.529,.233,.066)
        block(m,aqua,0,1.107*k,.343,.732,.52,.027)
        block(chrome,metal,0,k*1.664,-.031,.883,.069,.082,.038)
        block(m,black,0,k*1.727,-.026,.769,.009,.014)
        for s in sides:
            block(chrome,metal,s*.494,k*1.724,-.032,.043,.048,.11)
            block(m,'ff952b',s*.678,k*1.732,-.027,.077,.014,.032)
            block(chrome,metal,s*.643,k*1.648,.166,.201,.036,.108)
            for j in [-1,1]:
                block(m,'fff1c6' if k==1 else 'e82336',s*.643+.09*j,k*1.684,.167,.079,.016,.079)
                block(m,'fffcec' if k==1 else 'ff5152',s*.643+.09*j,k*1.701,.167,.058,.006,.053)
            chrome.sweep(metal,[(s*.393,.652*k,.374),(s*.296,1.196*k,.374),(s*.262,1.603*k,.373)],.008)
        block(m,black,0,k*1.658,.166,.434,.022,.107)
    for j in range(-11,12):block(chrome,metal,.037*j,1.686,.164,.005,.008,.096)
    for j in range(-2,3):block(chrome,metal,0,1.691,.167+j*.043,.42,.009,.005)
    block(chrome,ivory,0,-1.701,.153,.18,.018,.073)
    chrome.sweep(metal,[(.721,-1.135,.353),(.721,-1.155,.958)],.007)
    chrome.oval(gold,(.721,-1.155,.958),(.016,)*3)
    glass=Surface(body,'Windshield','glass')
    def wind(x,f):return (x*(.748-.053*f),.608-.136*f+.045*(1-x*x),.359+.248*f)
    glass.grid(2,25,lambda j,k:wind(k/12-1,j),'77cedc',loop=False)
    glass.finish_mesh()
    for f in [0,1]:chrome.sweep(metal,[wind(x,f) for x in [-1,-.5,0,.5,1]],.018,axis=(0,0,1))
    for x in [-1,0,1]:chrome.sweep(metal,[wind(x,0),wind(x,1)],.015)
    block(m,deep,0,.525,.284,.748,.104,.063)
    helm=joint(body,'Helm',(.326,.319,.437))
    steering=Surface(helm,'Steering','enamel')
    steering.ring(ivory,(0,0,0),(.158,.158),.023,axis='y')
    for a in circle(3):
        steering.sweep(metal,[(0,0,0),(.158*sin(a),0,.158*cos(a))],.016)
    steering.oval(gold,(0,0,0),(.044,.037,.044))
    steering.finish_mesh()
    m.finish_mesh()
    chrome.finish_mesh()
    family(body,4,.181,.326,-.142,.858)
    family(body,5,.167,-.326,-.142,.782)
