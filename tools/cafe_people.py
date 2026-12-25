"""Blender 5.2 • people of the café: the young cook, four kinds of guests and twelve faces.
Bodies and faces are independent files, so both can be built at once:
  blender -b --factory-startup --python tools/cafe_people.py -- bodies
  blender -b --factory-startup --python tools/cafe_people.py -- faces
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from boxers import *
from props_kit import chunk

def join(objs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.object.join();o=bpy.context.view_layer.objects.active;o.name=name;o.data.name=name;return o
def levels(g):return lambda t:g.hip+(g.neck-g.hip)*t
def hands(m,g,q=1):
    """Open hands with separate fingers."""
    for t,s in [('L',-1),('R',1)]:
        w=g.j['Hand'+t];d=(g.j['Tip'+t]-w).normalized();side=V((d.z,0,-d.x))*s;palm=w+d*.05*q
        m.sweep('ffffff',[(*(w-d*.03),.031*q),(*palm,.026*q,.043*q),(*(w+d*.085*q),.022*q,.042*q)],n=14,axis=tuple(side))
        for j in range(4):
            o=V((0,(j-1.5)*.0205*q,0));m.sweep('ffffff',[(*(w+d*.08*q+o),.0128*q),(*(w+d*.12*q+o*1.12-side*.004),.0124*q),(*(w+d*(.148-.006*abs(j-1.4))*q+o*1.18-side*.014),.0095*q)],n=8)
        m.sweep('ffffff',[(*(w+d*.025*q+V((0,.028*q,0))),.016*q),(*(w+d*.058*q+V((0,.06*q,0))),.0145*q),(*(w+d*.09*q+V((0,.07*q,0))),.011*q)],n=8)
def neck(m,g):m.sweep('ffffff',[(0,-.016,g.neck-.07,.083*g.neckw),(0,-.008,g.neck+.02,.074*g.neckw),(0,.002,g.head+.05,.072*g.neckw)],n=16)
def shoes(m,g,c,sole):
    for t in 'LR':
        x=g.j['Foot'+t].x
        m.sweep(c,[(x,-.062,.058,.042),(x,-.02,.066,.052),(x,.07,.05,.053,.043),(x,.15,.041,.049,.034),(x,.19,.036,.03,.022)],n=12,steps=1)
        m.sweep(sole,[(x,-.07,.014,.044,.014),(x,.06,.014,.056,.014),(x,.18,.014,.038,.014)],n=8,steps=1)
kid=dict(hip=.735,spine=.835,chest=.965,neck=1.215,head=1.285,shoulder=(.192,1.142),upper=.238,fore=.214,
    thigh=(.095,.715),knee=.4,ankle=.09,wide=.9,deep=.93,arm=.88,leg=.9,cut=0,neckw=.92)
grown=dict(hip=.81,spine=.915,chest=1.05,neck=1.315,head=1.385,shoulder=(.212,1.238),upper=.262,fore=.232,
    thigh=(.102,.79),knee=.43,ankle=.09,wide=.95,deep=.98,arm=.92,leg=.92,cut=0,neckw=.92)

# -------------------------------------------------------------- the young cook
def chef():
    g=Build('Chef',**kid);rig=armature(g);z=levels(g)
    m=Surface(None,'x');trunk(m,g);arms(m,g);legs(m,g);whole=place(fuse(m,.0115,3,5200),rig,'ChefWhole','ffffff')
    m=Surface(None,'x');neck(m,g);hands(m,g,.98)
    for t in 'LR':
        c,w=g.j['Forearm'+t],g.j['Hand'+t];m.sweep('ffffff',[(*along(c,w,.6),.042),(*along(c,w,.9),.035),(*along(c,w,1.06),.032)],n=14)
    skin=place(fuse(m,.0075,2,4200),rig,'ChefSkin',lambda p,n:mix('ffffff','e08a72',.1))
    # White double-breasted jacket.
    m=Surface(None,'x');trunk(m,g,.018,False,True,0);arms(m,g,.019)
    def cloth(p,n):
        c=.95+.03*sin(p.z*60+p.x*34)+.02*sin(p.x*80)
        if p.y>.03 and abs(p.x-.05)<.004 and p.z>z(.1):c=.8
        return tone('fdfcf8',c)
    jacket=place(fuse(m,.0115,4,3800),rig,'ChefJacket',cloth,'fabric')
    m=Surface(None,'x');m.loft([(g.hip-.12,.12,.1,0),(g.hip-.04,.168,.138,-.004),(g.hip+.05,.17,.142,0)],'ffffff',24,3);legs(m,g,.022,False)
    for s in sides:m.oval('ffffff',(s*.08,-.07,g.hip-.03),(.095,.09,.1),12,8)
    pants=place(fuse(m,.012,4,1700),rig,'ChefPants',lambda p,n:tone('39425a',.95+.09*sin(p.z*55+p.x*40)),'fabric')
    # Apron with a bib, neckerchief and cuffs take the colour of the kitchen.
    m=Surface(rig,'ChefApron','fabric')
    rows=[(g.hip-.24,.205,.172,1.45),(g.hip-.1,.203,.17,1.5),(z(.02),.2,.163,1.55),(z(.2),.19,.156,1.5),(z(.3),.193,.156,.95),(z(.5),.208,.163,.8),(z(.7),.214,.162,.74),(z(.76),.212,.16,.73)]
    def bib(j,k):
        h,rx,ry,wide=rows[j];a=(k/20*2-1)*wide;fold=.004*sin(a*9)*(1 if j<3 else 0)
        return (sin(a)*(rx+.012+fold),cos(a)*(ry+.012+fold),h)
    m.grid(len(rows),21,bib,lambda j,k:tone('ffffff',.86 if k in (0,20) or j in (0,7) else 1),loop=False)
    m.loft([(z(.17),.187,.153,0),(z(.19),.193,.159,0),(z(.24),.193,.159,0),(z(.26),.187,.153,0)],tone('ffffff',.8),28,1,cap=False)
    for s in sides:m.sweep(tone('ffffff',.86),[(s*.125,.152,z(.75),.014,.006),(s*.115,.12,z(.9),.014,.006),(s*.075,.04,z(1.05),.014,.006),(s*.055,-.06,z(1.05),.014,.006)],n=6,steps=3)
    m.oval(tone('ffffff',.9),(0,-.168,z(.215)),(.026,.02,.026),9,6)
    for s in sides:
        m.sweep(tone('ffffff',.95),[(0,-.17,z(.215),.012),(s*.05,-.186,z(.27),.03,.012),(s*.095,-.18,z(.22),.022,.01),(s*.03,-.178,z(.2),.01)],n=8,steps=3,axis=(0,1,0));m.sweep(tone('ffffff',.9),[(0,-.172,z(.2),.012,.006),(s*.03,-.185,z(.08),.022,.006),(s*.045,-.19,z(-.02),.024,.006)],n=6,steps=2,axis=(0,1,0))
    chunk(m,tone('ffffff',.9),(0,.186,g.hip-.08),(.17,.012,.09),.004)
    m.ring('ffffff',(0,-.006,g.neck-.018),(.098,.094),.024,22)
    m.oval(tone('ffffff',.92),(0,.1,g.neck-.045),(.026,.02,.024),10,7)
    for s in sides:m.sweep(tone('ffffff',.95),[(0,.1,g.neck-.05,.014,.008),(s*.03,.128,g.neck-.085,.026,.008),(s*.045,.142,g.neck-.125,.006,.004)],n=8,steps=2,axis=(0,1,0))
    for t in 'LR':
        c,w=g.j['Forearm'+t],g.j['Hand'+t];m.sweep('ffffff',[(*along(c,w,.8),.052),(*along(c,w,.83),.056),(*along(c,w,.95),.054),(*along(c,w,.97),.048)],n=14,steps=1)
    apron=m.finish_mesh()
    m=Surface(rig,'ChefDetails','satin');shoes(m,g,'f3f6fb','ff6b5e');details=m.finish_mesh()
    bind(rig,whole,[skin,jacket,pants,apron,details]);bpy.data.objects.remove(whole);join([jacket,pants],'ChefCloth')
    # Tall hat in head space: +Y is the face, zero is the centre of the head.
    hat=joint(None,'Toque',(2,0,0));m=Surface(hat,'ToqueTint','fabric')
    m.loft([(.098,.2,.196,-.012),(.1,.207,.203,-.012),(.128,.207,.203,-.014),(.13,.2,.196,-.014)],'ffffff',30,1,cap=False);m.finish_mesh()
    m=Surface(hat,'ToqueWhite','fabric')
    def puff(j,k):
        q=j/12;a=TAU*k/48;h=[.125,.16,.2,.235,.262,.3,.34,.375,.4,.415,.42,.418,.416][j];r=[.202,.2,.198,.2,.225,.252,.262,.252,.222,.17,.11,.05,.001][j]
        r*=1+(.035*cos(a*12)*clamp((j-3)/2)*clamp((11-j)/3));lean=.05*clamp((j-3)/6)
        return (sin(a)*r+lean*.6,cos(a)*r*.985-.014-lean*.5,h+.012*sin(a*3+1)*clamp((j-4)/3))
    m.grid(13,48,puff,lambda j,k:tone('ffffff',.9+.1*cos(TAU*k/4) if 2<j<11 else .96),cap=False);m.finish_mesh()

# --------------------------------------------------------------------- guests
def guest(name,x,build,kind):
    g=Build(name,**build);rig=armature(g);z=levels(g)
    m=Surface(None,'x');trunk(m,g);arms(m,g);legs(m,g);whole=place(fuse(m,.013,3,3600),rig,name+'Whole','ffffff')
    long=kind in ('man','woman');q=.96 if not long else 1.04 if kind=='man' else .94
    m=Surface(None,'x');neck(m,g);hands(m,g,q);arms(m,g,0,not long,True)
    skin=place(fuse(m,.0085,2,2600),rig,name+'Skin',lambda p,n:mix('ffffff','e08a72',.1))
    m=Surface(None,'x');trunk(m,g,.017,False,True,0)
    if long:arms(m,g,.018)
    else:
        for t in 'LR':
            a,c=g.j['UpperArm'+t],g.j['Forearm'+t];m.sweep('ffffff',[(*along(a,c,-.08),.072),(*along(a,c,.3),.082),(*along(a,c,.62),.078)],n=16)
    def cloth(p,n):
        f=.95+.03*sin(p.z*60+p.x*34)
        if kind=='man' and p.y>0 and abs(p.x)<.006:f*=.75
        return tone('ffffff',f)
    top=[place(fuse(m,.0125,4,2300 if long else 1900),rig,name+'Top',cloth,'fabric')]
    m=Surface(rig,name+'Trim','fabric')
    n_=g.neck-.03
    if kind=='man':
        for s in sides:m.sweep('ffffff',[(s*.012,.104,n_-.02,.012),(s*.07,.075,n_+.012,.022,.012),(s*.095,-.01,n_+.03,.024,.012),(0,-.098,n_+.034,.024,.012)],n=8,steps=2)
        for k in range(4):m.oval('ffffff',(.0,.158-.004*k,z(.75-.16*k)),(.009,.006,.009),7,5)
    elif kind=='woman':
        m.ring('ffffff',(0,-.004,n_-.004),(.098,.092),.016,20)
        m.loft([(z(.12),.17,.146,.004),(z(.15),.176,.152,.004),(z(.22),.174,.15,.004),(z(.25),.168,.144,.004)],tone('ffffff',.62),26,1,cap=False)
        for k in range(9):a=(k-4)*.19;m.oval('fff3cf',(sin(a)*.12,.075+cos(a)*.055,z(.86)-.035*cos(a*1.3)),(.013,.012,.013),7,5)
    elif kind=='girl':
        for s in sides:m.oval('ffffff',(s*.055,.085,n_-.014),(.052,.03,.022),12,7,s*.5)
        m.ring('ffffff',(0,-.012,n_),(.092,.082),.015,20)
        m.loft([(z(.04),.176,.144,0),(z(.07),.182,.15,0),(z(.13),.18,.148,0),(z(.16),.172,.14,0)],'ffffff',26,1,cap=False)
    else:
        m.ring('ffffff',(0,-.008,n_-.002),(.092,.085),.014,20)
        m.loft([(z(.52),.208,.15,.004),(z(.53),.213,.155,.004),(z(.62),.215,.156,.004),(z(.63),.21,.151,.004)],'ffffff',30,1,cap=False)
    top.append(m.finish_mesh())
    m=Surface(rig,name+'Bottom','fabric')
    if kind in ('girl','woman'):
        low=g.knee+(.06 if kind=='girl' else -.16);w=1.0 if kind=='girl' else .86
        def skirt(j,k):
            t=j/7;a=TAU*k/40;r=(.175+.13*t**.8*w)*(1+.045*sin(a*9)*t);return (sin(a)*r,cos(a)*r*.86,z(.09)-(z(.09)-low)*t)
        m.grid(8,40,skirt,lambda j,k:tone('ffffff',.98+.07*sin(TAU*k/40*9)),flip=True);bottom=[m.finish_mesh()]
    else:
        q_=Surface(None,'x');q_.loft([(g.hip-.12,.12,.1,0),(g.hip-.04,.168,.138,-.004),(g.hip+.06,.166,.138,0)],'ffffff',24,3);legs(q_,g,.022,False,kind=='man')
        bottom=[place(fuse(q_,.013,4,1500),rig,name+'Bottom',lambda p,n:tone('ffffff',.92+.07*sin(p.z*55+p.x*40)),'fabric')]
    m=Surface(rig,name+'Shoes','satin');shoes(m,g,'4a4f60','f3f6fb')
    if kind!='man':
        for t in 'LR':
            c,w=g.j['Shin'+t],g.j['Foot'+t];m.sweep('f3e2d6',[(*along(c,w,-.3),.056),(*along(c,w,.4),.052),(*along(c,w,1.05),.036)],n=12,steps=2)
    if kind in ('boy','man'):
        m.loft([(z(.045),.176,.146,0),(z(.055),.189,.158,0),(z(.135),.187,.156,0),(z(.145),.174,.144,0)],'6b4a35' if kind=='man' else 'f3f6fb',28,1,cap=False);chunk(m,'f2c84a',(0,.158,z(.095)),(.05,.02,.04),.006)
    bottom_=m.finish_mesh()
    bind(rig,whole,[skin,*top,*bottom,bottom_]);bpy.data.objects.remove(whole)
    rig.location.x=x

# ---------------------------------------------------------------------- faces
def barber(base,i,p,half):
    """Hair styles, hats and glasses on top of the simple cuts of the boxing club."""
    plain=type('P',(),dict(p.__dict__))
    plain.style={'bob':'slick','tails':'slick','pony':'slick','cap':'buzz','flat':'buzz','scarf':'bald','wave':'long'}.get(p.style,p.style)
    if p.style!='scarf':cut(base,i,plain,half)
    m=Surface(base,'Wear'+str(i),'hair' if p.style in ('bob','tails','pony','wave') else 'fabric')
    lock=lambda path,k,n=7:m.sweep(tone(p.hair,.95+.22*sin(k*5)),path,n=n,steps=3)
    if p.style in ('bob','wave'):
        deep=-.62 if p.style=='bob' else -1.12
        for k in range(23):
            a=.98+(TAU-1.96)*k/22;sx,cy=sin(a),cos(a);w=.13
            lock([(sx*1.03,cy*1.0-.1,.62,.05),(sx*1.13,cy*1.06-.12,.15,w),(sx*1.14,cy*1.08-.12,-.3,w),(sx*(1.04 if p.style=='bob' else 1.1),cy*1.0-.1,deep,.05)],k)
        for k in range(9):
            x=-.62+.155*k;lock([(x*.7,.42,1.13,.07),(x*1.0,.86,.86,.085),(x*1.12,.95-.12*x*x,.5+.05*cos(k*2),.02)],k)
    if p.style=='tails':
        for s in sides:
            m.ring(p.band_,(s*1.08,-.2,.34),(.1,.13),.055,14)
            for k in range(6):
                a=k*1.05;lock([(s*1.0,-.2,.36,.09),(s*(1.34+.06*cos(a)),-.2+.08*sin(a),.2,.13),(s*(1.42+.08*cos(a)),-.18+.1*sin(a),-.4,.13),(s*1.3,-.14,-.95,.01)],k)
    if p.style=='pony':
        m.ring(p.band_,(0,-1.02,.86),(.15,.13),.06,16)
        for k in range(7):
            a=k*.9;lock([(0,-.98,.9,.12),(.1*cos(a),-1.42,.86+.08*sin(a),.15),(.12*cos(a),-1.66,.2,.16),(.08*cos(a)+.05,-1.42,-.6,.02)],k)
    if p.style in ('cap','flat'):
        c=p.hat;low=.5
        def dome(j,k):
            t=j/9;a=TAU*k/40;r=cos(t*pi/2)**(.55 if p.style=='cap' else .4);h=(.86 if p.style=='cap' else .8)*sin(t*pi/2)
            return (sin(a)*1.13*r,cos(a)*1.2*r-.1+(.1*t if p.style=='flat' else 0),low+h+.1*max(0,-cos(a))*(-1)*(1-t))
        m.grid(10,40,dome,lambda j,k:tone(c,.86 if j==0 else 1.12 if k%8==0 and p.style=='cap' else 1))
        def visor(j,k):
            t=[0,1,1,0][j];h=[.02,0,-.05,-.04][j];a=(k/16*2-1)*1.05;reach=.52 if p.style=='cap' else .26
            return (sin(a)*(1.12+.02*t),cos(a)*1.18-.1+reach*t*cos(a)**.7,low+.05+h-.16*t)
        m.grid(4,17,visor,lambda j,k:tone(c,.9 if j<2 else .6),loop=False,flip=True)
        if p.style=='cap':m.oval(tone(c,.8),(0,-.1,low+.87),(.07,.07,.04),9,6);blob_=m.oval('ffffff',(0,1.03,low+.36),(.2,.05,.17),14,8)
    if p.style=='scarf':
        c=p.hat
        def hood(j,k):
            t=j/14;a=TAU*k/44;f0=.86-.3*max(0,cos(a))**1.5;f=f0+(pi-f0)*t;e=1+.05*sin(min(1,t*5)*pi/2)+.012*sin(a*7+t*9)*t
            return (sin(f)*sin(a)*1.13*e,cos(f)*1.13*e-.1,sin(f)*cos(a)*(1.2 if cos(a)>0 else 1.12)*e+.1)
        m.grid(15,44,hood,lambda j,k:tone(c,.84 if j==0 else 1+.06*sin(k*1.1+j*.7)))
        def drape(j,k):
            t=j/8;a=TAU*k/40;r=.86-.18*sin(t*pi)+.42*t*t
            return (sin(a)*r*1.05,cos(a)*r*.92-.12,-.72-.72*t+.04*sin(a*5)*t)
        m.grid(9,40,drape,lambda j,k:tone(c,.82+.06*sin(k*1.4)+.12*j/8),flip=True)
        m.sweep(tone(c,1.12),[(-.62,.5,-.95,.1),(.05,.78,-1.02,.12),(.62,.5,-.86,.1),(.86,-.1,-.7,.05)],n=9,steps=3)
    if getattr(p,'glasses',None):
        for s in sides:
            m.sweep(p.glasses,[(s*(p.spacing+.235*sin(a)),1.03-.1*(p.spacing+.235*sin(a))**2,.012+.215*cos(a)) for a in circle(18)],.026,n=6,steps=1,closed=True)
            m.sweep(p.glasses,[(s*(p.spacing+.23),.95,.05,.024),(s*.94,.55,.06,.024),(s*1.06,-.02,.03,.024)],n=6,steps=2)
        m.sweep(p.glasses,[(-.17,1.05,.05,.024),(0,1.09,.08,.024),(.17,1.05,.05,.024)],n=6,steps=2)
    if m.verts:m.finish_mesh()

calm=dict(fine=(38,52),mood=dict(Happy=(-.1,.075,.05),Sad=(-.34,-.05,0),Cross=(.3,-.045,0)),barber=barber,
    jaw=.0,chin=.05,brow=.02,angry=-.05,thick=.8,smile=.022,open=.095,eye=.2,nose=.15,wing=.07,full=.03,cheek=.075,mouth=.29,lip='c9675c')
child=dict(w=.212,h=.226,open=.115,eye=.215,nose=.12,wing=.05,full=.07,chin=.03,brow=.0,cheek=.09,thick=.65,mouth=.26,spacing=.42)
lady=dict(w=.196,h=.225,open=.11,eye=.21,nose=.13,wing=.055,brow=.0,thick=.5,mouth=.27,lip='d1505a',full=.03,chin=.04)
faces=[
    dict(child,skin='f3c09d',hair='8a5a32',style='short',iris='4d7d9c',ear=1.2),
    dict(child,skin='f0b893',hair='5b3a25',style='tails',iris='567a44',band_='ff5f8f'),
    dict(skin='e5a883',hair='3a2a24',style='short',iris='5a3a26',glasses='2b3040',jaw=.05),
    dict(lady,skin='eab38f',hair='4a2c1e',style='bob',iris='5a3a26'),
    dict(skin='eab596',hair='d5d8de',style='flat',hat='6f7f6a',beard=.95,tache=.95,iris='5b7f9b',thick=1.3,jaw=.05),
    dict(lady,skin='efbf9f',hair='c9ccd4',style='bun',iris='5b86a8',glasses='a5482f',full=.06,lip='c9675c'),
    dict(lady,skin='d99a70',hair='1e1719',style='wave',iris='3c2418'),
    dict(skin='a86c49',hair='17121a',style='curly',iris='2e1c14',tache=1.3,lip='9a5148',jaw=.06),
    dict(child,skin='f6c7a8',hair='c8602c',style='pony',iris='4f8f6a',band_='3fa8e0'),
    dict(child,skin='c98a62',hair='17131a',style='cap',hat='2f7fe0',iris='3c2418'),
    dict(lady,skin='e3ab85',hair='2a1b18',style='scarf',hat='3f9f9a',iris='4a2f20'),
    dict(skin='7c4a33',hair='17131a',style='afro',iris='2a1a14',lip='8a4a44',wing=.1,w=.198)
]

if __name__=='__main__':
    part=sys.argv[sys.argv.index('--')+1]
    if part=='bodies':
        chef()
        guest('Boy',4,kid,'boy');guest('Girl',6,dict(kid,wide=.85,arm=.8),'girl')
        guest('Man',8,grown,'man');guest('Lady',10,dict(grown,wide=.86,deep=.9,arm=.78,shoulder=(.19,1.236),neckw=.82),'woman')
    else:
        for i,o in enumerate(faces):rival(i,dict(calm,**o))
        for o in list(bpy.context.scene.objects):
            # Guests stand behind the counter, so their hair can be light.
            count=sum(len(f.vertices)-2 for f in o.data.polygons) if o.type=='MESH' else 0
            limit=2600 if o.name.startswith('Hair') else 1500 if o.name.startswith('Wear') else 0
            if limit and count>limit:
                d=o.modifiers.new('Reduce','DECIMATE');d.ratio=limit/count;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier='Reduce')
    bpy.context.view_layer.update();shade_contacts()
    name='chef' if part=='bodies' else 'faces'
    print('TRIS',name,{o.name:sum(len(f.vertices)-2 for f in o.data.polygons) for o in bpy.context.scene.objects if o.type=='MESH'})
    (out/'cafe').mkdir(exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/('cafe/'+name+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(out/('cafe/'+name+'.glb')),export_vertex_color='ACTIVE',export_skins=True,export_animations=False,
        export_morph=part!='bodies',export_morph_normal=False,export_def_bones=False)
