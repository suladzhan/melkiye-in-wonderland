"""Background of the menu without the capybara: python tools/cover.py
Reads the painted original assets/cover.png and writes assets/cover.webp."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import splu

root=Path(__file__).resolve().parents[1]
source=Image.open(root/'assets/cover.png').convert('RGB')
W,H=source.size
picture=np.asarray(source).astype(float)

def area(*shapes):
    m=Image.new('L',(W,H));d=ImageDraw.Draw(m)
    for s in shapes:d.polygon(s,fill=255)
    return np.asarray(m)>0

CAPYBARA=[(1062,140),(1185,148),(1178,170),(1140,190),(1150,232),(1195,228),(1208,272),(1196,308),(1240,292),(1300,300),(1345,276),(1385,258),(1405,282),(1448,322),(1446,352),(1392,350),
  (1345,378),(1312,374),(1350,386),(1392,398),(1390,440),(1374,484),(1334,490),(1334,530),(1332,620),(1332,712),(1258,712),(1238,672),(1224,688),(1172,686),(1140,668),
  (1106,698),(1056,700),(1030,664),(1026,640),(950,632),(902,618),(872,572),(868,430),(826,408),(812,372),(836,340),(850,298),(908,296),(932,266),(982,246),(980,216),(1008,200),(1026,206),(1032,176)]
SPARKLES=[(660,525),(690,505),(744,452),(790,388),(860,386),(880,470),(886,580),(906,622),(990,650),(992,684),(900,680),(806,676),(738,664),(690,622),(662,580)]
# Rocks, grass and bricks next to the hole must not colour the sky.
SOLID=[(1296,176),(1460,176),(1460,284),(1420,302),(1362,286),(1306,276)],[(1338,520),(1352,508),(1398,490),(1460,480),(1460,760),(1180,760),(1240,716),(1330,714),(1396,702),(1424,640),(1378,608),(1346,592),(1337,562)]
hole=area(CAPYBARA,SPARKLES);solid=area(*SOLID)&~hole

def smooth(img,hole,solid):
    """The softest surface that joins the edges of the hole (Laplace equation)."""
    ys,xs=np.nonzero(hole);index=-np.ones(hole.shape,int);index[ys,xs]=np.arange(len(ys))
    rows,cols,vals=[],[],[];diag=np.zeros(len(ys));b=np.zeros((len(ys),3))
    for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)):
        y,x=ys+dy,xs+dx;ok=~solid[y,x];inside=hole[y,x]&ok;edge=~hole[y,x]&ok
        n=np.arange(len(ys));diag+=ok
        rows.append(n[inside]);cols.append(index[y[inside],x[inside]]);vals.append(-np.ones(inside.sum()))
        b[n[edge]]+=img[y[edge],x[edge]]
    n=np.arange(len(ys));rows.append(n);cols.append(n);vals.append(diag)
    solve=splu(coo_matrix((np.concatenate(vals),(np.concatenate(rows),np.concatenate(cols)))).tocsc())
    out=img.copy();out[ys,xs]=np.stack([solve.solve(b[:,c]) for c in range(3)],1)
    return out

# Edges are read from a slightly blurred picture, so single hairs leave no streaks.
# Half the size is plenty for a surface without details.
soft=np.asarray(source.filter(ImageFilter.GaussianBlur(3))).astype(float)
near=np.pad(hole,1,mode='edge');near=near[1:-1,1:-1]|near[2:,1:-1]|near[:-2,1:-1]|near[1:-1,2:]|near[1:-1,:-2]
half=smooth(soft[::2,::2],near[::2,::2],(solid&~near)[::2,::2])
small=Image.fromarray(np.clip(half,0,255).astype(np.uint8)).resize((W,H+1),Image.BICUBIC).crop((0,0,W,H))
filled=np.where(hole[...,None],np.asarray(small),soft)

def cloud(box,size,flip=False,strength=1):
    """Cuts a cloud out of the clean left side. Its transparency is its whiteness."""
    x0,y0,x1,y1=box;c=picture[y0:y1,x0:x1]
    sky=np.linspace(c[0].mean(0),c[-1].min(0),y1-y0)[:,None]
    a=np.clip(((c-sky)[...,0])/(250-sky[...,0]),0,1)**.8*strength
    # Nothing may end with a straight cut.
    v,u=np.mgrid[0:y1-y0,0:x1-x0];rim=np.minimum.reduce([u,x1-x0-1-u,v,y1-y0-1-v])/22
    rgba=np.dstack([c,np.clip(a*np.clip(rim,0,1),0,1)*255]).astype(np.uint8)
    im=Image.fromarray(rgba,'RGBA').resize(size,Image.LANCZOS)
    return im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im

BIG,WIDE,FLAT=(0,2,262,152),(78,618,392,700),(470,630,782,712)
sky=Image.fromarray(np.clip(filled,0,255).astype(np.uint8)).convert('RGBA')
layer=Image.new('RGBA',sky.size)
for box,size,at,flip,strength in ((WIDE,(520,136),(1010,316),False,.8),(FLAT,(560,147),(850,470),True,.85),(WIDE,(420,110),(700,560),True,.8),(FLAT,(480,126),(1000,575),False,.9),(WIDE,(380,99),(760,398),False,.55)):
    piece=Image.new('RGBA',sky.size);piece.paste(cloud(box,size,flip,strength),at);layer=Image.alpha_composite(layer,piece)
new=np.asarray(Image.alpha_composite(sky,layer).convert('RGB')).astype(float)
new+=np.random.default_rng(3).normal(0,1.1,new.shape)

# The new sky fades into the old picture over a few pixels, but never over rocks and bricks.
fade=np.asarray(Image.fromarray((hole*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(4))).astype(float)/255
fade=np.where(solid,0,fade);fade=np.where(hole,1,fade)[...,None]
result=Image.fromarray(np.clip(picture*(1-fade)+new*fade,0,255).astype(np.uint8)).convert('RGBA')
# One big cloud fills the empty place, the others hide the ends of the scarf below the castle and the dust beside the road.
for box,size,at,flip,strength in ((BIG,(372,213),(958,150),False,1),(WIDE,(330,112),(1236,236),True,1.25),(FLAT,(300,92),(1300,262),False,1.1),(FLAT,(330,110),(1110,604),True,.9)):
    piece=Image.new('RGBA',result.size);piece.paste(cloud(box,size,flip,strength),at);result=Image.alpha_composite(result,piece)
result=result.convert('RGB')
result.save(root/'assets/cover.webp',quality=88,method=6)
print('assets/cover.webp',result.size,(root/'assets/cover.webp').stat().st_size//1024,'KB')
