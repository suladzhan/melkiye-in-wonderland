// Solid geometry of a paintball field. Metres, Y up. Yaw 0 looks along -Z, as in Three.js.
// A shape is a footprint with a top surface. Ramps, tents, cones and domes have a sloping top.
export const STEP_UP=.5, TALL=1.75, BODY=.36
const CELL=4, NAV=1
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))

/** Turns local prop shapes into world shapes. */
export function placeShapes(kind,{x,z,turn=0,scale=1},shapes){
  const c=Math.cos(turn),s=Math.sin(turn)
  return shapes.map(q=>{
    const lx=(q.x||0)*scale,lz=(q.z||0)*scale,o={...q,kind,x:x+lx*c+lz*s,z:z-lx*s+lz*c,c:0,s:0,turn:turn+(q.turn||0)}
    o.c=Math.cos(o.turn);o.s=Math.sin(o.turn)
    for(const k of ['w','d','r','h','h0','h1','y0','y1','top'])if(q[k]!==undefined)o[k]=q[k]*scale
    o.y0=o.y0||0
    if(o.k==='ramp')o.y1=Math.max(o.h0,o.h1)
    if(['gable','cone','dome'].includes(o.k)){o.y1=o.y0+o.h;o.steep=true;o.top=o.top||0}
    if(o.r)o.w=o.d=o.r*2
    o.reach=Math.hypot(o.w,o.d)/2
    return o
  })
}
/** Height of the top surface over a point, or -1 outside the footprint. */
export function topAt(o,x,z){
  const dx=x-o.x,dz=z-o.z,u=dx*o.c-dz*o.s,v=dx*o.s+dz*o.c
  if(o.r){
    const p=Math.hypot(u,v)
    if(p>o.r)return -1
    if(o.k==='cone')return o.y0+o.h*clamp((o.r-p)/(o.r-o.top),0,1)
    if(o.k==='dome')return o.y0+o.h*Math.sqrt(Math.max(0,1-p*p/(o.r*o.r)))
    return o.y1
  }
  if(Math.abs(u)>o.w/2||Math.abs(v)>o.d/2)return -1
  if(o.k==='ramp')return o.h0+(o.h1-o.h0)*(v/o.d+.5)
  if(o.k==='gable')return o.y0+o.h*clamp((o.w/2-Math.abs(u))/(o.w/2-o.top),0,1)
  return o.y1
}
/** First contact of a ray with one shape. Writes the normal into out and returns the distance or -1. */
function hitShape(o,px,py,pz,dx,dy,dz,len,out){
  const rx=px-o.x,rz=pz-o.z
  const a=rx*o.c-rz*o.s,b=rx*o.s+rz*o.c,da=dx*o.c-dz*o.s,db=dx*o.s+dz*o.c
  let t0=0,t1=len,nx=0,ny=0,nz=0
  const slab=(p,d,lo,hi,ax,ay,az)=>{
    if(Math.abs(d)<1e-9)return p>=lo&&p<=hi
    let n=(lo-p)/d,f=(hi-p)/d,sign=-1
    if(n>f){const q=n;n=f;f=q;sign=1}
    if(n>t0){t0=n;nx=ax*sign;ny=ay*sign;nz=az*sign}
    if(f<t1)t1=f
    return t0<=t1
  }
  if(!slab(py,dy,o.y0,o.y1,0,1,0))return -1
  if(o.r){
    const A=da*da+db*db,B=a*da+b*db,C=a*a+b*b-o.r*o.r
    if(A<1e-9){if(C>0)return -1}
    else{
      const D=B*B-A*C
      if(D<0)return -1
      const q=Math.sqrt(D),n=(-B-q)/A,f=(-B+q)/A
      if(n>t0){t0=n;nx=(a+da*n)/o.r;ny=0;nz=(b+db*n)/o.r}
      if(f<t1)t1=f
      if(t0>t1)return -1
    }
  }else if(!slab(a,da,-o.w/2,o.w/2,1,0,0)||!slab(b,db,-o.d/2,o.d/2,0,0,1))return -1
  if(o.k==='ramp'||o.steep){
    // March to the sloping surface, then refine the crossing.
    const under=t=>py+dy*t<=topAt(o,px+dx*t,pz+dz*t)+1e-6
    const e=1e-4
    if(!under(t0+e)){
      const n=Math.max(4,Math.ceil((t1-t0)/.16))
      let lo=t0+e,hit=-1
      for(let i=1;i<=n;i++){
        const t=t0+e+(t1-t0-2*e)*i/n
        if(under(t)){hit=t;break}
        lo=t
      }
      if(hit<0)return -1
      for(let i=0;i<8;i++){const m=(lo+hit)/2;if(under(m))hit=m;else lo=m}
      t0=hit
      const x=px+dx*t0,z=pz+dz*t0,q=.03
      const gx=(Math.max(o.y0,topAt(o,x+q,z))-Math.max(o.y0,topAt(o,x-q,z)))/(2*q),gz=(Math.max(o.y0,topAt(o,x,z+q))-Math.max(o.y0,topAt(o,x,z-q)))/(2*q)
      const l=Math.hypot(gx,1,gz)
      out.nx=-gx/l;out.ny=1/l;out.nz=-gz/l
      return t0
    }
  }
  if(t0<=0&&!nx&&!ny&&!nz)return -1 // The ray starts inside.
  out.nx=nx*o.c+nz*o.s;out.ny=ny;out.nz=-nx*o.s+nz*o.c
  return t0
}

export function buildWorld(width,depth,shapes){
  const X=width/2,Z=depth/2
  const cols=Math.ceil(width/CELL)+2,rows=Math.ceil(depth/CELL)+2
  const grid=Array.from({length:cols*rows},()=>[])
  const cx=x=>clamp(Math.floor((x+X)/CELL)+1,0,cols-1),cz=z=>clamp(Math.floor((z+Z)/CELL)+1,0,rows-1)
  shapes.forEach((o,i)=>{
    o.i=i
    for(let r=cz(o.z-o.reach-.5);r<=cz(o.z+o.reach+.5);r++)for(let c=cx(o.x-o.reach-.5);c<=cx(o.x+o.reach+.5);c++)grid[r*cols+c].push(o)
  })
  const near=(x,z)=>grid[cz(z)*cols+cx(x)]
  const seen=new Int32Array(shapes.length);let stamp=0
  const tmp={nx:0,ny:0,nz:0}

  /** Highest surface one can stand on from height y. */
  function ground(x,z,y){
    let best=0
    for(const o of near(x,z)){
      if(o.steep)continue
      const h=topAt(o,x,z)
      if(h>best&&h<=y+STEP_UP)best=h
    }
    return best
  }
  /** Pushes a standing body out of walls. Returns true when it touched something. */
  function push(p,y,radius=BODY){
    let hit=false
    for(let pass=0;pass<2;pass++)for(const o of near(p.x,p.z)){
      if(o.y0>=y+TALL||!o.steep&&o.k!=='ramp'&&o.y1<=y+STEP_UP)continue
      const dx=p.x-o.x,dz=p.z-o.z
      let u=dx*o.c-dz*o.s,v=dx*o.s+dz*o.c
      if(o.r){
        let r=o.r
        const k=y+.35-o.y0
        if(o.k==='cone')r=k>=o.h?0:o.r-(o.r-o.top)*Math.max(0,k)/o.h
        else if(o.k==='dome')r=k>=o.h?0:o.r*Math.sqrt(1-(Math.max(0,k)/o.h)**2)
        const q=Math.hypot(u,v)
        if(!r||q>=r+radius)continue
        const f=q>1e-4?(r+radius)/q:0
        if(f){u*=f;v*=f}else u=r+radius
      }else{
        let w=o.w/2
        if(o.k==='gable'){const k=Math.max(0,y+.35-o.y0);if(k>=o.h)continue;w-=(w-o.top)*k/o.h}
        const d=o.d/2,qx=clamp(u,-w,w),qz=clamp(v,-d,d)
        if(o.k==='ramp'&&o.h0+(o.h1-o.h0)*(qz/o.d+.5)<=y+STEP_UP)continue
        const ex=u-qx,ez=v-qz,q=Math.hypot(ex,ez)
        if(q>=radius)continue
        if(q>1e-5){u=qx+ex/q*radius;v=qz+ez/q*radius}
        else{
          // Fully inside: leave through the nearest side.
          const left=u+w,right=w-u,back=v+d,front=d-v,m=Math.min(left,right,back,front)
          if(m===left)u=-w-radius;else if(m===right)u=w+radius;else if(m===back)v=-d-radius;else v=d+radius
        }
      }
      p.x=o.x+u*o.c+v*o.s;p.z=o.z-u*o.s+v*o.c
      hit=true
    }
    const x=clamp(p.x,-X+radius,X-radius),z=clamp(p.z,-Z+radius,Z-radius)
    if(x!==p.x||z!==p.z){p.x=x;p.z=z;hit=true}
    return hit
  }
  /** Nearest contact of a unit ray. hit = {t,nx,ny,nz,shape}; the ground counts too. */
  function ray(px,py,pz,dx,dy,dz,len,hit={}){
    stamp++
    hit.t=len;hit.shape=null
    if(dy<0&&py>=0){const t=-py/dy;if(t<len){hit.t=t;hit.nx=0;hit.ny=1;hit.nz=0;hit.shape=undefined}}
    let c=Math.floor((px+X)/CELL)+1,r=Math.floor((pz+Z)/CELL)+1
    const sc=dx>0?1:-1,sr=dz>0?1:-1
    const tx=Math.abs(CELL/dx),tz=Math.abs(CELL/dz)
    let nx=dx?(((c-1+(dx>0?1:0))*CELL-X)-px)/dx:Infinity,nz=dz?(((r-1+(dz>0?1:0))*CELL-Z)-pz)/dz:Infinity
    let at=0
    while(at<=hit.t){
      if(c>=0&&r>=0&&c<cols&&r<rows)for(const o of grid[r*cols+c]){
        if(seen[o.i]===stamp)continue
        seen[o.i]=stamp
        const t=hitShape(o,px,py,pz,dx,dy,dz,hit.t,tmp)
        if(t>=0&&t<hit.t){hit.t=t;hit.nx=tmp.nx;hit.ny=tmp.ny;hit.nz=tmp.nz;hit.shape=o}
      }
      if(nx<nz){at=nx;nx+=tx;c+=sc}else{at=nz;nz+=tz;r+=sr}
      if(!Number.isFinite(at))break
    }
    return hit.t<len
  }
  const probe={}
  function clear(ax,ay,az,bx,by,bz){
    const dx=bx-ax,dy=by-ay,dz=bz-az,l=Math.hypot(dx,dy,dz)
    return l<.01||!ray(ax,ay,az,dx/l,dy/l,dz/l,l-.02,probe)
  }

  // ---------------------------------------------------------------- navigation
  const W=Math.floor(width/NAV),D=Math.floor(depth/NAV),size=W*D
  const height=new Float32Array(size),open=new Uint8Array(size)
  const px=i=>-X+(i%W+.5)*NAV,pz=i=>-Z+(Math.floor(i/W)+.5)*NAV
  const cell=(x,z)=>clamp(Math.floor((z+Z)/NAV),0,D-1)*W+clamp(Math.floor((x+X)/NAV),0,W-1)
  const spot={x:0,z:0}
  function free(x,z,y){spot.x=x;spot.z=z;return !push(spot,y,BODY+.02)}
  for(let i=0;i<size;i++){
    const x=px(i),z=pz(i)
    let y=0
    for(const o of near(x,z)){if(!o.steep&&o.y0<TALL)y=Math.max(y,topAt(o,x,z))}
    height[i]=y
    open[i]=free(x,z,y)?1:0
  }
  const STEPS=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.42],[1,-1,1.42],[-1,1,1.42],[-1,-1,1.42]]
  function passable(i,j){
    const up=height[j]-height[i]
    return open[j]&&up<=STEP_UP&&up>=-2.6
  }
  // Links are checked once, halfway between the cells as well.
  const links=new Uint8Array(size)
  for(let i=0;i<size;i++)if(open[i]){
    const c=i%W,r=(i-c)/W
    STEPS.forEach(([dc,dr],k)=>{
      const nc=c+dc,nr=r+dr
      if(nc<0||nr<0||nc>=W||nr>=D)return
      const j=nr*W+nc
      if(!passable(i,j))return
      if(dc&&dr&&!(passable(i,r*W+nc)&&passable(i,nr*W+c)))return
      const x=(px(i)+px(j))/2,z=(pz(i)+pz(j))/2
      if(free(x,z,Math.max(ground(x,z,height[i]),Math.min(height[i],height[j]))))links[i]|=1<<k
    })
  }
  // Only the area connected to the first base in both directions counts as reachable.
  const reach=new Uint8Array(size)
  function flood(from){
    const list=[from];reach[from]=1
    while(list.length){
      const i=list.pop()
      for(let k=0;k<8;k++)if(links[i]&1<<k){
        const j=i+STEPS[k][0]+STEPS[k][1]*W
        if(!reach[j]){reach[j]=1;list.push(j)}
      }
    }
  }
  const cost=new Float32Array(size),from=new Int32Array(size),mark=new Int32Array(size),done=new Int32Array(size)
  let run=0
  const heap=[],key=[]
  function up(n,f){let i=heap.length;heap.push(n);key.push(f);while(i){const p=(i-1)>>1;if(key[p]<=f)break;heap[i]=heap[p];key[i]=key[p];i=p}heap[i]=n;key[i]=f}
  function down(){
    const n=heap[0],l=heap.pop(),f=key.pop()
    if(heap.length){let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&key[c+1]<key[c])c++;if(key[c]>=f)break;heap[i]=heap[c];key[i]=key[c];i=c}heap[i]=l;key[i]=f}
    return n
  }
  function nearest(x,z){
    const i=cell(x,z)
    if(reach[i])return i
    const c=i%W,r=(i-c)/W
    for(let q=1;q<7;q++){
      let best=-1,low=Infinity
      for(let dr=-q;dr<=q;dr++)for(let dc=-q;dc<=q;dc++){
        if(Math.max(Math.abs(dr),Math.abs(dc))!==q||c+dc<0||r+dr<0||c+dc>=W||r+dr>=D)continue
        const j=(r+dr)*W+c+dc,d=(px(j)-x)**2+(pz(j)-z)**2
        if(reach[j]&&d<low){low=d;best=j}
      }
      if(best>=0)return best
    }
    return -1
  }
  function straight(i,j){
    // Walk the line in half-metre steps, watching walls and height.
    const ax=px(i),az=pz(i),bx=px(j),bz=pz(j),n=Math.ceil(Math.hypot(bx-ax,bz-az)/.45)
    let y=height[i]
    for(let k=1;k<=n;k++){
      const x=ax+(bx-ax)*k/n,z=az+(bz-az)*k/n,h=ground(x,z,y)
      if(h<y-.6||!free(x,z,h))return false
      y=h
    }
    return Math.abs(y-height[j])<.3
  }
  /** Waypoints from a to b, or null. extra(cell) may add cost to dangerous places. */
  function path(ax,az,bx,bz,extra){
    const s=nearest(ax,az),e=nearest(bx,bz)
    if(s<0||e<0)return null
    run++;heap.length=key.length=0
    const ec=e%W,er=(e-ec)/W
    const guess=i=>{const c=Math.abs(i%W-ec),r=Math.abs(Math.floor(i/W)-er);return Math.max(c,r)+.42*Math.min(c,r)}
    cost[s]=0;mark[s]=run;from[s]=-1;up(s,guess(s))
    while(heap.length){
      const i=down()
      if(i===e)break
      if(done[i]===run)continue
      done[i]=run
      for(let k=0;k<8;k++)if(links[i]&1<<k){
        const j=i+STEPS[k][0]+STEPS[k][1]*W
        const g=cost[i]+STEPS[k][2]+(extra?extra(j):0)
        if(mark[j]===run&&cost[j]<=g)continue
        mark[j]=run;cost[j]=g;from[j]=i;up(j,g+guess(j))
      }
    }
    if(mark[e]!==run)return null
    const cells=[]
    for(let i=e;i>=0;i=from[i])cells.push(i)
    cells.reverse()
    const out=[]
    for(let a=0;a<cells.length-1;){
      let b=Math.min(cells.length-1,a+14)
      while(b>a+1&&!straight(cells[a],cells[b]))b--
      out.push({x:px(cells[b]),z:pz(cells[b])});a=b
    }
    return out
  }
  // Places right behind something tall enough to hide a player.
  const covers=[]
  function findCovers(){
    for(let i=0;i<size;i++)if(reach[i]){
      const x=px(i),z=pz(i),y=height[i]
      let sides=0
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4
        if(ray(x,y+1,z,Math.sin(a),0,Math.cos(a),1.35,probe))sides|=1<<k
      }
      if(sides&&sides!==255)covers.push({x,z,y,sides})
    }
  }
  return {width,depth,X,Z,shapes,near,ground,push,ray,clear,path,nearest,flood,findCovers,covers,height,reach,links,cell,px,pz,W,D,size,free}
}
