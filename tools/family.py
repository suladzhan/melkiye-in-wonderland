"""Reference-fitted portraits and outfits for the three supplied views."""
from forms import *
from math import exp
skin='eeb38b'
ink='201723'
rose='dc7a80'
wine='771f2d'
wheat='dda144'
cream='fff2db'

# Source rectangles use pixels from the supplied forward-facing photographs.
portraits={
  0:('МУХАММАД.PNG',1024,1536,632,261,110,128,619,301),
  2:('АНИСА.jpg',960,1280,528,334,78,101,529,379),
  3:('ОСМАН.PNG',1024,1536,421,406,109,139,441,455)
}
def surface(parent,name,verts,faces,c,uv=None,i=None):
    mesh=b.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    ob=b.data.objects.new(name,mesh)
    b.context.scene.collection.objects.link(ob)
    ob.parent=parent
    for poly in mesh.polygons:poly.use_smooth=True
    m=mat(c)
    if uv:
        # Only pack the UV footprint into the GLB, not the entire family photo.
        _,w,h,*_=portraits[i]
        x0=int(min(u for u,v in uv)*w)-3
        y0=int(min(v for u,v in uv)*h)-3
        tw=int(max(u for u,v in uv)*w)-x0+4
        th=int(max(v for u,v in uv)*h)-y0+4
        layer=mesh.uv_layers.new(name='UVMap')
        for loop in mesh.loops:
            u,v=uv[loop.vertex_index]
            layer.data[loop.index].uv=((u*w-x0)/tw,(v*h-y0)/th)
        m=m.copy()
        m.name=name
        source=b.data.images.load(str(out.parent/portraits[i][0]),check_existing=True)
        assert tuple(source.size)==(w,h)
        import numpy as np
        data=np.empty(w*h*4,dtype=np.float32)
        source.pixels.foreach_get(data)
        tile=b.data.images.new('UV_'+name,tw,th,alpha=False)
        tile.pixels.foreach_set(data.reshape(h,w,4)[y0:y0+th,x0:x0+tw,:].copy().ravel())
        tile.update()
        tile.pack()
        node=m.node_tree.nodes.new('ShaderNodeTexImage')
        node.image=tile
        shader=m.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value=.92
        m.node_tree.links.new(node.outputs['Color'],shader.inputs['Base Color'])
        b.data.images.remove(source)
    mesh.materials.append(m)
    return ob

def face(parent,i):
    _,w,h,cx,cy,rx,ry,nx,ny=portraits[i]
    half={0:.252,2:.226,3:.215}[i]
    height=half*ry/rx
    hair={0:'74492e',2:'45251e',3:'42291d'}[i]
    verts=[];faces=[];uv=[]
    for row in range(33):
        phi=pi*(row/32-.5)*.997
        y=sin(phi)
        for col in range(33):
            a=pi*(col/32-.5)
            x=cos(phi)*sin(a)*(1+.065*y)
            u=cx-rx*x
            v=cy-ry*y
            # The bridge, nose and cheeks project in front of the cranium.
            def bump(x0,y0,sx,sy):
                return exp(-(((u-x0)/sx)**2+((v-y0)/sy)**2))
            relief=.05*bump(nx,ny,rx*.178,ry*.103)+.025*bump(nx,ny-ry*.156,rx*.11,ry*.208)
            relief+=.019*sum(bump(nx+s*rx*.46,ny+ry*.04,rx*.25,ry*.19) for s in [-1,1])
            verts.append((x*half,.93*half*cos(phi)*cos(a)+relief,height*y))
            uv.append((u/w,1-v/h))
            if row and col:
                k=row*33+col
                faces.append((k-34,k-1,k,k-33))
    surface(parent,'Portrait'+str(i),verts,faces,skin,uv,i)
    shape(parent,skin,(0,-.022,-.009),(half*.966,half*.80,height*.935))
    shape(parent,hair,(0,-.083,.048),(half*1.047,half*.899,height*.905))
    # Swept hair follows the back of the skull, with distinct parting and tips.
    for j in range(29):
        a=(j/28-.5)*pi*1.12
        points=[]
        for q in range(8):
            angle=1.48-(1.92 if i==3 else 2.06)*q/7
            r=cos(angle)
            t=a+.042*sin(q+i+j)
            points.append((half*1.04*sin(t)*r,-.079-half*.89*cos(t)*r,.048+height*.912*sin(angle)))
        ribbon(parent,[hair,'855637' if i==0 else '563326',hair][j%3],points,.009 if i!=3 else .012)
    for s in [-1,1]:
        shape(parent,skin,(s*half*.98,.01,-.062),(.035,.032,.061))
        if i==2:
            for j in range(9):
                off=(j-4)*.008
                ribbon(parent,'572e21' if j%2 else hair,[(s*.15,0,.181),(s*.258,-.015,.227+off),(s*(.361+off),-.05,.186),(s*(.383+off),-.083,.029),(s*(.335+off),-.124,-.075+off),(s*(.394+off),-.186,-.118)],.026-j*.0014)
            for k in [-1,1]:
                shape(parent,'fa949d',(s*.222+k*.036,.012,.218+k*.018),(.044,.033,.035))
            shape(parent,'ffdace',(s*.222,.04,.218),(.023,.023,.026))
        if i==0:
            shape(parent,hair,(s*.226,-.023,.034),(.049,.115,.161))
    if i==3:
        for j in range(23):
            a=j*2.4
            r=.15*(j/23)**.5
            shape(parent,hair,(r*cos(a),r*sin(a)-.056,.292-r*.32),(.03,.03,.052),'cone',(.19,pi+.19*cos(a),0))

def dress(p):
    verts=[];faces=[]
    for j in range(9):
        f=j/8
        for k in range(96):
            a=k*pi/48
            # Drape over both knees and taper in front around the cone.
            r=.209+f*.271+.006*f*cos(16*a)
            x=sin(a)*(r+.065*f)
            y=cos(a)*r*.85-.08+.14*f*sin(a)**2
            verts.append((x,y,1.198-.359*f+.006*f*sin(16*a)))
            if j:
                u=(j-1)*96+k;v=(j-1)*96+(k+1)%96
                faces.append((u,v,v+96,u+96))
    surface(p,'Pleats',verts,faces,rose)
    ribbon(p,'ffa6a0',verts[-96:]+[verts[-96]],.014)
    shape(p,'c95c6b',(0,-.08,1.16),(.208,.174,.022))

def jacket(parent,i,shirt):
    # Collar, shoulders, waist and rolled lower edge have independent sections.
    verts=[];faces=[]
    profile=[(-.043,.203,.166),(.04,.25,.187),(.087,.258,.186),(.111,.249,.174),
             (.175,.231,.17),(.263,.245,.187),(.423,.248,.174),(.488,.253,.148),
             (.515,.224,.135),(.54,.144,.114),(.556,.129,.107)]
    if i==2:
        profile=[(-.045,.196,.155),(.085,.219,.174),(.243,.227,.175),
                 (.431,.244,.169),(.498,.213,.145),(.54,.141,.119),(.556,.13,.111)]
    for j,(z,w,d) in enumerate(profile):
        for k in range(48):
            a=k*pi/24
            f=1 if i==2 else 1+.031*sin(9*a+j*.43)*sin(j*pi/10)
            verts.append((sin(a)*w*f,cos(a)*d*f,z))
            if j:
                u=(j-1)*48+k
                v=(j-1)*48+(k+1)%48
                faces.append((u,u+48,v+48,v))
    faces.append(tuple(range(48)))
    faces.append(tuple(range(len(verts)-48,len(verts)))[::-1])
    surface(parent,'Fabric',verts,faces,shirt)
    ribbon(parent,['18396c','','ffa7aa','331e2e'][i],verts[-48:]+[verts[-48]],.015)
    if i==0:
        ribbon(parent,'1b4384',verts[48:96]+[verts[48]],.011)
        # Back seams delineate sleeves when viewed from the chase camera.
        for s in (-1,1):
            ribbon(parent,'224989',[(s*.185,-.092,.517),(s*.2,-.111,.422),(s*.187,-.123,.309)],.008)

def coatFur(p):
    verts=[];faces=[];uv=[]
    for j in range(21):
        t=(j/20-.5)*pi
        for k in range(41):
            a=k*pi/20
            width=.499*cos(t)*(1+.1*sin(t))
            verts.append((width*sin(a),-.12+width*1.616*cos(a),.565+.478*sin(t)))
            # Mirror the seamless patch of fur across the centre of the back.
            u=516+abs(k-20)/20*181
            v=1115-sin(t)*77
            uv.append((u/1024,1-v/1536))
            if j and k:
                n=j*41+k
                faces.append((n-42,n-1,n,n-41))
    surface(p,'Fur',verts,faces,'ac7849',uv,0)



def family(p,i,z):
    from skin import weld_body
    before=set(b.context.scene.objects.keys())
    shirt={0:'2557a2',2:rose,3:'211e29'}[i]
    t=joint(p,'Torso'+str(i),(0,-.084,z))
    jacket(t,i,shirt)
    shape(t,skin,(0,.037,.578),(.098,.091,.145))
    h=joint(t,'Head'+str(i),(0,.041,.816))
    face(h,i)
    if i==2:dress(p)
    if i==0:
        # Fitted patch on the front of the T-shirt.
        verts=[];faces=[];uv=[]
        for j in range(9):
            for k in range(15):
                x=(k/14-.5)*.383
                y=.19+.203*j/8
                verts.append((x,.197*max(.01,1-(x/.249)**2)**.5,y))
                uv.append(((725-k/14*182)/1024,1-(619-j/8*116)/1536))
                if j and k:
                    u=j*15+k
                    faces.append((u-16,u-1,u,u-15))
        surface(t,'WavePrint',verts,faces,shirt,uv,i)
    if i==3:
        shape(t,'181522',(0,-.118,.254),(.309,.162,.363))
        shape(t,'302635',(0,-.162,.478),(.337,.184,.205))
        shape(t,wine,(0,-.105,.531),(.259,.185,.127))
        tail=joint(t,'Scarf',(.182,-.285,.477))
        for k in range(7):
            shape(tail,wine if k%2==0 else wheat,(.026*k,-k*.103,0),(.084,.062,.021),'box')
        # Long robe flaring behind the saddle.
        verts=[];faces=[]
        for j in range(12):
            f=j/11
            for k in range(29):
                a=(k/28-.5)*pi*1.18
                radius=.268+.158*f+.023*sin(9*a)*f
                verts.append((radius*sin(a),-.08-radius*cos(a)-.51*f*f,z+.31-.668*f+.056*cos(a*5)*f))
                if j and k:
                    q=j*29+k
                    faces.append((q-30,q-1,q,q-29))
        surface(p,'Cloak',verts,faces,'211e29')
        ribbon(p,'433343',verts[-29:],.014)
        ribbon(p,'5d3724',[(-.215,.34,z+.04),(0,.367,z+.237),(.215,.34,z+.04)],.027)
    for s in [-1,1]:
        if i==3:
            for k in range(6):
                shape(t,wine if k%2==0 else wheat,(s*(.162-.022*k),.112+.014*k,.554-.058*k),(.066,.048,.043),'box',(0,s*.34,0))
        a=joint(t,'Arm'+str(i)+('L' if s<0 else 'R'),(s*.219,.017,.459))
        shape(a,shirt,(s*.042,.05,-.105),(.101,.104,.172),rot=(.44,-s*.2,0))
        if i!=2:shape(a,shirt,(s*.069,.114,-.215),(.104,.105,.047),rot=(.44,-s*.2,0))
        shape(a,skin if i==0 else shirt,(s*.01,.207,-.248),(.073 if i==0 else .099,.165,.088),rot=(-.33,0,s*.23))
        shape(a,skin,(-s*.036,.355,-.302),(.066,.089,.052))
        for k in range(4):
            shape(a,skin,(-s*.036+(k-1.5)*.028,.417,-.331),(.015,.042,.022))
        if i==2:
            shape(p,shirt,(s*.216,.007,z-.127),(.131,.171,.11),rot=(.1,0,0))
            shape(p,skin,(s*.37,.104,z-.292),(.086,.091,.23),rot=(.14,-s*.31,0))
        else:
            hip=.185 if i==3 else .266
            shape(p,'23334d' if i==0 else shirt,(s*hip,.022,z-.106),(.149,.226,.126),rot=(.1,0,0))
            shape(p,skin if i!=3 else ink,(s*(.278 if i==3 else .398),.106,z-.273),(.091,.096,.236),rot=(.14,-s*.13,0))
        if i==2:
            shape(p,'ffbdba',(s*.426,.125,z-.426),(.077,.081,.12))
            shape(p,rose,(s*.426,.157,z-.519),(.085,.139,.065))
            for v in [-1,1]:shape(p,'ffbdba',(s*.426+.025*v,.225,z-.47),(.03,.03,.022))
        elif i==0:
            shape(p,skin,(s*.429,.146,z-.486),(.077,.129,.054))
            for k in range(5):
                shape(p,skin,(s*(.373+k*.027),.25-k*.006,z-.5),(.016,.036,.022))
        else:
            shape(p,'392921',(s*.304,.145,z-.499),(.088,.138,.066),'box')



    weld_body(p,i,before)

def capybara(p):
    fur='ac7849'
    coatFur(p)
    shape(p,'784732',(0,-.096,.93),(.426,.46,.128))
    shape(p,fur,(0,.439,.804),(.408,.331,.407))
    # Project the reference onto a rounded, forward-extended muzzle.
    verts=[];faces=[];uv=[]
    for j in range(25):
        a=(j/24-.5)*pi*.996
        for k in range(33):
            t=(k/32-.5)*pi
            x=cos(a)*sin(t)
            y=sin(a)
            u=510-184*x
            v=900-166*y
            d=.35*cos(a)*cos(t)+.112*exp(-((v-938)/85)**2-((u-416)/94)**2)
            verts.append((.425*x,.62+d,.834+y*.39))
            uv.append((u/1024,1-v/1536))
            if j and k:
                n=j*33+k
                faces.append((n-34,n-1,n,n-33))
    surface(p,'Capybara',verts,faces,fur,uv,0)
    for s in [-1,1]:
        shape(p,'62402a',(s*.279,.54,1.157),(.079,.059,.104))
        shape(p,'352526',(s*.273,.571,1.169),(.049,.042,.065))
        for k in [-1,1]:
            paw=joint(p,'Paw'+str(2*(s>0)+(k>0)),(s*.29,k*.416-.07,.416))
            shape(paw,fur,(0,0,-.103),(.137,.166,.217))
            shape(paw,'6a4631',(0,.024,-.31),(.114,.136,.111))
            for j in range(3):
                shape(paw,'503425',((j-1)*.061,.108,-.36),(.04,.091,.05))
    family(p,0,1.004)

def vanilla(p):
    shape(p,'d58a43',(0,0,.421),(.422,.422,.39),'cone')
    for j in range(12):
        for s in [-1,1]:
            ribbon(p,'efb869',[(r*cos(j*pi/6+s*t),r*sin(j*pi/6+s*t),.034+.78*t) for t in [k/8 for k in range(9)] for r in [.037+.383*t]],.011)
    shape(p,'e2a051',(0,0,.763),(.466,.466,.107))
    shape(p,cream,(0,.068,.887),(.411,.36,.202))
    # Soft serve coils narrowing to a curved peak.
    points=[]
    for k in range(76):
        f=k/75
        r=.372*(1-f)**.89
        a=2*pi*2.5*f
        points.append((.87*r*cos(a),.107+.195*f+.86*r*sin(a),.868+.361*f+.113*f**7))
    ribbon(p,cream,points,.102)
    for k,pt in enumerate(b.context.scene.objects[-1].data.splines[0].bezier_points):
        pt.radius=1-.98*(k/75)**8
    family(p,2,1.052)

