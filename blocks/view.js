import {N} from './rules.js'

// One 2D canvas draws the board, the hand and every effect. Sizes are CSS pixels.
export const PAINT=[null,
  ['#ff8f7d','#f2453d','#b81f2c'],['#ffc56e','#ff8f1f','#c95a0a'],['#fff08a','#ffc81f','#cf8a08'],
  ['#9df08c','#35c257','#148239'],['#9beeff','#22b8ee','#0b76b4'],['#93b4ff','#3b6cf6','#1c3fb8'],['#deacff','#a34ff0','#6a24b2']]
const ease=t=>1-(1-t)**3
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))

function tile(size,[light,base,dark]){
  const c=document.createElement('canvas'),x=c.getContext('2d')
  c.width=c.height=size
  const g=size*.035,s=size-2*g,r=s*.17,e=s*.17
  x.translate(g,g)
  x.beginPath();x.roundRect(0,0,s,s,r);x.clip()
  x.fillStyle=base;x.fillRect(0,0,s,s)
  // Four bevels around a slightly domed face.
  const bevel=(color,...p)=>{x.fillStyle=color;x.beginPath();x.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)x.lineTo(p[i],p[i+1]);x.fill()}
  bevel(light,0,0,s,0,s-e,e,e,e)
  bevel(dark,0,s,s,s,s-e,s-e,e,s-e)
  x.globalAlpha=.55
  bevel(light,0,0,e,e,e,s-e,0,s)
  bevel(dark,s,0,s,s,s-e,s-e,s-e,e)
  x.globalAlpha=1
  const face=x.createLinearGradient(0,e,0,s-e)
  face.addColorStop(0,light);face.addColorStop(.45,base);face.addColorStop(1,base)
  x.fillStyle=face;x.beginPath();x.roundRect(e*.86,e*.86,s-1.72*e,s-1.72*e,r*.55);x.fill()
  x.fillStyle='#ffffff70';x.beginPath();x.roundRect(e*1.25,e*1.2,s*.3,s*.1,s*.05);x.fill()
  return c
}

export function boardView(canvas){
  const ctx=canvas.getContext('2d')
  let L,tiles=[],ratio=1
  const cells=new Map(),blasts=[],beams=[],parts=[],labels=[]
  let shake=0,flood=null
  const lifts=[0,0,0].map(()=>({in:0,wobble:0}))

  function layout(){
    const w=innerWidth,h=innerHeight
    ratio=Math.min(2.5,devicePixelRatio||1)
    parts.length=labels.length=beams.length=0 // Their coordinates belong to the old size.
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
    const style=getComputedStyle(canvas.parentNode)
    const top=parseFloat(style.getPropertyValue('padding-top'))||0,bottom=parseFloat(style.getPropertyValue('padding-bottom'))||0
    if(h>=w*.98){
      const free=h-top-bottom
      const head=Math.max(112,w*.19),S=Math.min(w-22,(free-head-10)/1.4),x=(w-S)/2
      const extra=Math.max(0,free-head-10-S*1.4)
      const y=top+head+extra*.42
      L={S,x,y,wide:false,hand:[0,1,2].map(i=>({x:x+S*(i+.5)/3,y:y+S*1.21+extra*.12,w:S/3,h:S*.36})),score:{x:w/2,y:y-Math.max(38,S*.082)},size:.55}
    }else{
      const S=Math.min(h-22-top-bottom,w*.5),x=(w-S)/2-(w<900?S*.02:0),y=top+(h-top-bottom-S)/2
      const side=Math.min(S*.36,w-x-S-8)
      L={S,x,y,wide:true,hand:[0,1,2].map(i=>({x:x+S+side*.56,y:y+S*(i+.5)/3,w:side,h:S/3})),score:{x:x/2,y:y+S*.4},size:.44}
    }
    L.pad=L.S*.018;L.cell=(L.S-2*L.pad)/N;L.w=w;L.h=h
    tiles=PAINT.map(p=>p&&tile(Math.ceil(L.cell*ratio),p))
    return L
  }
  const at=(col,row)=>[L.x+L.pad+col*L.cell,L.y+L.pad+row*L.cell]
  function block(color,x,y,size,alpha=1){
    ctx.globalAlpha=alpha
    ctx.drawImage(tiles[color],x,y,size,size)
    ctx.globalAlpha=1
  }
  function shape(piece,x,y,size,alpha){for(const [cx,cy] of piece.shape.cells)block(piece.color,x+cx*size,y+cy*size,size,alpha)}
  function slotOf(piece,i){
    const s=L.hand[i],size=L.cell*L.size*(piece.shape.w>4||piece.shape.h>4?.88:1)
    return {x:s.x-piece.shape.w*size/2,y:s.y-piece.shape.h*size/2,size}
  }

  function spray(x,y,color,amount,power){
    for(let i=0;i<amount&&parts.length<420;i++){
      const a=Math.random()*Math.PI*2,v=(60+Math.random()*250)*power
      parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-90*power,color,t:0,life:.45+Math.random()*.5,
        size:L.cell*(.07+Math.random()*.17),turn:Math.random()*6,spin:(Math.random()-.5)*16,star:Math.random()<.24})
    }
  }
  /** Plays what the rules have just decided. */
  function effect(r,still){
    for(const i of r.cells)if(!r.cleared.some(c=>c[0]===i))cells.set(i,0)
    if(!r.count)return
    const cx=r.cells.reduce((s,i)=>s+(i&7),0)/r.cells.length,cy=r.cells.reduce((s,i)=>s+(i>>3),0)/r.cells.length
    for(const [i,color] of r.cleared)blasts.push({i,color,t:-Math.hypot((i&7)-cx,(i>>3)-cy)*.028,done:false})
    for(const y of r.rows)beams.push({row:y,from:cx,t:0,color:r.color})
    for(const x of r.cols)beams.push({col:x,from:cy,t:0,color:r.color})
    if(!still)shake=Math.min(1,.18+r.count*.17+(r.wiped?.5:0))
    const [x,y]=at(cx+.5,cy+.5)
    label('+'+r.gained,clamp(x,L.x+L.S*.16,L.x+L.S*.84),clamp(y,L.y+L.S*.18,L.y+L.S*.9),.12,'#ffffff')
  }
  function label(text,x,y,size,color='#ffe04a',life=1.15,delay=0){labels.push({text,x,y,size:L.S*size,color,t:-delay,life})}
  function cheer(text,sub){
    label(text,L.x+L.S/2,L.y+L.S*.4,.145,'#ffe04a',1.35,.1)
    if(sub)label(sub,L.x+L.S/2,L.y+L.S*.54,.1,'#8df3ff',1.35,.16)
  }
  function party(){
    for(let i=0;i<9;i++)spray(L.x+L.S*(.06+.11*i),L.y+L.S*.3,1+i%7,14,1.5)
  }
  function finish(){flood={t:0,colors:Array.from({length:64},()=>1+Math.floor(Math.random()*7))}}
  function clear(){
    cells.clear();blasts.length=beams.length=parts.length=labels.length=0
    shake=0;flood=null
    lifts.forEach((l,i)=>Object.assign(l,{in:-.1*i,wobble:0}))
  }
  const deal=()=>lifts.forEach((l,i)=>{l.in=-.07*i-.12})
  const refuse=i=>{lifts[i].wobble=1}
  const busy=()=>cells.size||blasts.length||beams.length||parts.length||labels.length||shake>0||flood&&flood.t<1.5||lifts.some(l=>l.in<1||l.wobble>0)

  function draw(game,drag,dt,still,usable){
    ctx.setTransform(ratio,0,0,ratio,0,0)
    ctx.clearRect(0,0,L.w,L.h)
    if(shake>0){
      shake=Math.max(0,shake-dt*2.6)
      const p=shake*shake*L.cell*.2
      ctx.translate((Math.random()-.5)*p,(Math.random()-.5)*p)
    }
    // Board
    ctx.shadowColor='#0a164a80';ctx.shadowBlur=26;ctx.shadowOffsetY=9
    ctx.fillStyle='#16245c';ctx.beginPath();ctx.roundRect(L.x-L.pad*.6,L.y-L.pad*.6,L.S+L.pad*1.2,L.S+L.pad*1.2,L.S*.035);ctx.fill()
    ctx.shadowColor='transparent';ctx.shadowBlur=ctx.shadowOffsetY=0
    ctx.strokeStyle='#5f86e8';ctx.lineWidth=Math.max(2,L.S*.007);ctx.stroke()
    const gap=L.cell*.035
    for(let i=0;i<64;i++){
      const [x,y]=at(i&7,i>>3)
      ctx.fillStyle=(i+(i>>3))%2?'#22347a':'#263a85'
      ctx.beginPath();ctx.roundRect(x+gap,y+gap,L.cell-2*gap,L.cell-2*gap,L.cell*.12);ctx.fill()
    }
    // Lines that the held piece would finish light up in its colour.
    const lit=new Set()
    if(drag?.lines){
      for(const y of drag.lines.rows)for(let x=0;x<N;x++)lit.add(y*N+x)
      for(const x of drag.lines.cols)for(let y=0;y<N;y++)lit.add(y*N+x)
    }
    const glow=.5+.5*Math.sin(performance.now()/110)
    for(let i=0;i<64;i++){
      const color=game.board[i]
      if(!color)continue
      const [x,y]=at(i&7,i>>3)
      let k=1
      if(cells.has(i)){
        const t=cells.get(i)+dt/.2
        if(t>=1)cells.delete(i);else cells.set(i,t)
        k=still?1:.8+.2*ease(Math.min(1,t))+.1*Math.sin(Math.min(1,t)*Math.PI)
      }
      block(lit.has(i)?drag.piece.color:color,x+L.cell*(1-k)/2,y+L.cell*(1-k)/2,L.cell*k)
      if(lit.has(i)){ctx.fillStyle=`rgba(255,255,255,${.12+.2*(still?.5:glow)})`;ctx.beginPath();ctx.roundRect(x+gap,y+gap,L.cell-2*gap,L.cell-2*gap,L.cell*.14);ctx.fill()}
    }
    if(drag?.cell){
      const [x,y]=at(...drag.cell)
      shape(drag.piece,x,y,L.cell,.5)
      ctx.strokeStyle='#ffffffb0';ctx.lineWidth=Math.max(1.5,L.cell*.045)
      for(const [cx,cy] of drag.piece.shape.cells){ctx.beginPath();ctx.roundRect(x+cx*L.cell+gap,y+cy*L.cell+gap,L.cell-2*gap,L.cell-2*gap,L.cell*.14);ctx.stroke()}
    }
    for(let i=beams.length-1;i>=0;i--){
      const b=beams[i];b.t+=dt/.42
      if(b.t>=1){beams.splice(i,1);continue}
      const k=ease(b.t),fade=1-b.t,[light]=PAINT[b.color]
      const [x,y]=at(b.col??0,b.row??0),thick=L.cell*(.24+.76*fade)
      const from=L.pad+(b.from+.5)*L.cell,lo=from*(1-k)+L.pad*k,hi=from+(L.S-L.pad-from)*k
      ctx.globalAlpha=fade*.85;ctx.fillStyle=light
      if(b.row!==undefined)ctx.fillRect(L.x+lo,y+(L.cell-thick)/2,hi-lo,thick)
      else ctx.fillRect(x+(L.cell-thick)/2,L.y+lo,thick,hi-lo)
      ctx.fillStyle='#fff'
      if(b.row!==undefined)ctx.fillRect(L.x+lo,y+(L.cell-thick*.3)/2,hi-lo,thick*.3)
      else ctx.fillRect(x+(L.cell-thick*.3)/2,L.y+lo,thick*.3,hi-lo)
      ctx.globalAlpha=1
    }
    for(let i=blasts.length-1;i>=0;i--){
      const b=blasts[i];b.t+=dt/.34
      const [x,y]=at(b.i&7,b.i>>3)
      if(b.t<=0){block(b.color,x,y,L.cell);continue}
      if(!b.done){b.done=true;spray(x+L.cell/2,y+L.cell/2,b.color,still?2:7,L.cell/44)}
      if(b.t>=1){blasts.splice(i,1);continue}
      const k=b.t<.25?1+b.t*.7:1.175*(1-ease((b.t-.25)/.75))
      ctx.save()
      ctx.translate(x+L.cell/2,y+L.cell/2);if(!still)ctx.rotate(b.t*b.t*1.1)
      block(b.color,-L.cell*k/2,-L.cell*k/2,L.cell*k)
      ctx.globalAlpha=.8*(1-b.t);ctx.fillStyle='#fff';ctx.beginPath();ctx.roundRect(-L.cell*k/2,-L.cell*k/2,L.cell*k,L.cell*k,L.cell*.16);ctx.fill()
      ctx.restore()
    }
    // A lost round fills up from the bottom.
    if(flood){
      flood.t+=dt
      for(let i=63;i>=0;i--){
        const k=clamp((flood.t-((7-(i>>3))*.085+(i&7)*.012))/.16)
        if(!k||game.board[i])continue
        const [x,y]=at(i&7,i>>3)
        block(flood.colors[i],x+L.cell*(1-k)/2,y+L.cell*(1-k)/2,L.cell*k,.94)
      }
      ctx.fillStyle=`rgba(16,26,74,${.42*clamp((flood.t-.5)/.5)})`
      ctx.beginPath();ctx.roundRect(L.x,L.y,L.S,L.S,L.S*.03);ctx.fill()
    }
    // Hand
    game.hand.forEach((piece,i)=>{
      const l=lifts[i];l.in=Math.min(1,l.in+dt/.28);l.wobble=Math.max(0,l.wobble-dt*2.6)
      if(!piece||drag?.slot===i)return
      const s=slotOf(piece,i),k=still?1:l.in<=0?0:ease(l.in)*(1+.14*Math.sin(Math.PI*l.in))
      if(!k)return
      const mid=L.hand[i],shift=Math.sin(l.wobble*22)*l.wobble*L.cell*.16
      shape(piece,mid.x+(s.x-mid.x)*k+shift,mid.y+(s.y-mid.y)*k,s.size*k,usable[i]?1:.34)
    })
    for(let i=parts.length-1;i>=0;i--){
      const p=parts[i];p.t+=dt
      if(p.t>=p.life){parts.splice(i,1);continue}
      p.vy+=dt*760;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=1-dt*1.3
      const k=1-p.t/p.life,z=p.size*(.35+.65*k)
      ctx.save();ctx.globalAlpha=Math.min(1,k*2.2);ctx.translate(p.x,p.y);ctx.rotate(p.turn+p.spin*p.t)
      ctx.fillStyle=PAINT[p.color][p.star?0:1]
      if(p.star){ctx.beginPath();for(let a=0;a<8;a++){const r=a%2?z*.34:z;ctx.lineTo(Math.cos(a*Math.PI/4)*r,Math.sin(a*Math.PI/4)*r)}ctx.fill()}
      else ctx.fillRect(-z/2,-z/2,z,z)
      ctx.restore()
    }
    if(drag){
      ctx.shadowColor='#0a164a90';ctx.shadowBlur=L.cell*.35;ctx.shadowOffsetY=L.cell*.18*ratio
      shape(drag.piece,drag.left,drag.top,drag.size)
      ctx.shadowColor='transparent';ctx.shadowBlur=ctx.shadowOffsetY=0
    }
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round'
    for(let i=labels.length-1;i>=0;i--){
      const l=labels[i];l.t+=dt
      if(l.t>=l.life){labels.splice(i,1);continue}
      if(l.t<0)continue
      const k=Math.min(1,l.t/.2),pop=still?1:.4+.6*k+.24*Math.sin(k*Math.PI)
      ctx.save();ctx.globalAlpha=Math.min(1,(l.life-l.t)/.3)
      ctx.translate(l.x,l.y-(still?0:L.S*.07*ease(l.t/l.life)));ctx.scale(pop,pop)
      ctx.font=`900 ${l.size}px Nunito, sans-serif`
      const fit=Math.min(1,L.S*.94/ctx.measureText(l.text).width);ctx.scale(fit,fit)
      ctx.lineWidth=l.size*.24;ctx.strokeStyle='#14225e';ctx.strokeText(l.text,0,l.size*.05)
      ctx.fillStyle=l.color;ctx.fillText(l.text,0,0)
      ctx.restore()
    }
  }
  return {layout,draw,effect,cheer,party,finish,clear,deal,refuse,busy,slotOf,at,get L(){return L},get flooded(){return flood&&flood.t>1.5}}
}
