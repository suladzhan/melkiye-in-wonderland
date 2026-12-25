// The whole puzzle without graphics. The board is 8 × 8, x to the right, y down.
// Occupancy is mirrored in two 32-bit masks, so the dealer can search whole hands.
export const N=8, HOLD=3, CLEAR_BONUS=300, COLORS=7

const parse=art=>art.split('/').map(row=>[...row].map(c=>c==='#'))
const turn=g=>g[0].map((_,x)=>g.map(row=>row[x]).reverse())
const flip=g=>g.map(row=>[...row].reverse())
const text=g=>g.map(row=>row.map(c=>c?'#':'.').join('')).join('/')

// name, picture, weight. Every distinct rotation and reflection becomes a shape.
const FAMILIES=[
  ['dot','#',1.1],
  ['line2','##',2],['line3','###',3.2],['line4','####',3.2],['line5','#####',2.6],
  ['square2','##/##',3.6],['square3','###/###/###',2.5],['brick','###/###',4],
  ['corner3','##/#.',2.6],['corner5','###/#../#..',3.4],
  ['ell','#./#./##',4.4],['tee','###/.#.',3],['zig','##./.##',2.6],
  ['diagonal2','#./.#',1.3],['diagonal3','#../.#./..#',1.1]
]
export const SHAPES=[]
for(const [family,art,weight] of FAMILIES){
  const found=new Map()
  for(let g=parse(art),i=0;i<4;i++,g=turn(g))for(const v of [g,flip(g)])found.set(text(v),v)
  for(const g of found.values()){
    const cells=[]
    g.forEach((row,y)=>row.forEach((c,x)=>{if(c)cells.push([x,y])}))
    const shape={id:SHAPES.length,family,w:g[0].length,h:g.length,cells,size:cells.length,weight:weight/found.size,spots:[]}
    for(let y=0;y+shape.h<=N;y++)for(let x=0;x+shape.w<=N;x++){
      const mask=[0,0]
      for(const [cx,cy] of cells)mask[(y+cy)>>2]|=1<<(((y+cy)&3)*8+x+cx)
      shape.spots.push([x,y,mask[0],mask[1]])
    }
    SHAPES.push(shape)
  }
}

/** Finished rows and columns of a mask, as two lists. */
export function finished(a,b){
  const rows=[],cols=[]
  let all=255
  for(let y=0;y<N;y++){
    const row=((y<4?a:b)>>>((y&3)*8))&255
    if(row===255)rows.push(y)
    all&=row
  }
  for(let x=0;x<N;x++)if(all>>x&1)cols.push(x)
  return {rows,cols}
}
const out=[0,0]
function sweep(a,b){
  let ra=0,rb=0,all=255
  for(let s=0;s<32;s+=8){
    const p=(a>>>s)&255,q=(b>>>s)&255
    if(p===255)ra|=255<<s
    if(q===255)rb|=255<<s
    all&=p&q
  }
  const c=all|all<<8|all<<16|all<<24
  out[0]=a&~(ra|c);out[1]=b&~(rb|c)
}
export function maskOf(board){
  let a=0,b=0
  for(let i=0;i<64;i++)if(board[i]){if(i<32)a|=1<<i;else b|=1<<(i-32)}
  return [a,b]
}
const fitsMask=(shape,a,b)=>shape.spots.some(s=>!(s[2]&a)&&!(s[3]&b))

/** Can these shapes all be placed, in some order, with lines clearing in between? */
export function solvable(a,b,shapes,budget={left:60000}){
  if(!shapes.length)return true
  for(let i=0;i<shapes.length;i++){
    if(shapes.findIndex(s=>s===shapes[i])<i)continue
    const rest=shapes.filter((_,k)=>k!==i)
    for(const [,,p,q] of shapes[i].spots){
      if(p&a||q&b)continue
      if(!rest.length)return true
      if(--budget.left<0)return false
      sweep(a|p,b|q)
      if(solvable(out[0],out[1],rest,budget))return true
    }
  }
  return false
}
/** The most lines one shape can finish on this board. */
export function reach(shape,a,b){
  let best=0
  for(const [,,p,q] of shape.spots){
    if(p&a||q&b)continue
    const {rows,cols}=finished(a|p,b|q)
    best=Math.max(best,rows.length+cols.length)
  }
  return best
}
function pick(list,weight,random){
  const w=list.map(weight)
  let r=random()*w.reduce((x,y)=>x+y,0)
  for(let i=0;i<list.length;i++)if((r-=w[i])<0)return list[i]
  return list.at(-1)
}

/**
 * Three shapes that can certainly be placed. Early on the dealer often adds a
 * shape that finishes a line at once. Its help fades as the score grows.
 */
export function deal(state){
  const {random}=state,[a,b]=maskOf(state.board)
  let filled=0
  for(const c of state.board)if(c)filled++
  const crowd=filled/64
  const help=Math.max(.34,.86-state.score/9000)
  // Bulky shapes become rarer on a crowded board, but never disappear.
  const weight=s=>s.weight*Math.exp(-(s.size-3.4)*crowd*1.35)*(s.size<3?.45+crowd:1)
  const useful=SHAPES.map(s=>[s,reach(s,a,b)]).filter(([,n])=>n>0)
  let shapes
  for(let tries=0;tries<24&&!shapes;tries++){
    const hand=[]
    if(useful.length&&random()<help)hand.push(pick(useful,([s,n])=>weight(s)*n*n,random)[0])
    while(hand.length<HOLD){
      const s=pick(SHAPES,weight,random)
      if(hand.filter(h=>h.family===s.family).length<2)hand.push(s)
    }
    if(solvable(a,b,hand))shapes=hand
  }
  if(!shapes){
    // Build the hand along one real line of play. Every row keeps a free cell, so this always ends.
    shapes=[]
    let p=a,q=b
    while(shapes.length<HOLD){
      const s=pick(SHAPES.filter(s=>fitsMask(s,p,q)),weight,random)
      const spots=s.spots.filter(t=>!(t[2]&p)&&!(t[3]&q))
      const [,,x,y]=spots[Math.floor(random()*spots.length)]
      sweep(p|x,q|y);[p,q]=out
      shapes.push(s)
    }
  }
  for(let i=shapes.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));[shapes[i],shapes[j]]=[shapes[j],shapes[i]]
  }
  let last=0
  state.hand=shapes.map(shape=>{
    let color
    do color=1+Math.floor(random()*COLORS);while(color===last)
    last=color
    return {shape,color}
  })
}

export function newGame(random=Math.random){
  const state={board:new Uint8Array(64),hand:[],score:0,combo:0,quiet:0,moves:0,lines:0,best:0,over:false,random}
  deal(state)
  return state
}
export function canPlace(state,shape,x,y){
  if(x<0||y<0||x+shape.w>N||y+shape.h>N)return false
  return shape.cells.every(([cx,cy])=>!state.board[(y+cy)*N+x+cx])
}
export const fits=(state,shape)=>fitsMask(shape,...maskOf(state.board))
/** What would clear if the shape landed here. */
export function preview(state,shape,x,y){
  const [a,b]=maskOf(state.board),spot=shape.spots.find(s=>s[0]===x&&s[1]===y)
  return finished(a|spot[2],b|spot[3])
}
export const lineScore=n=>10*n*(n+1)/2

export function place(state,slot,x,y){
  const piece=state.hand[slot]
  if(state.over||!piece||!canPlace(state,piece.shape,x,y))return null
  const {shape,color}=piece,cells=shape.cells.map(([cx,cy])=>(y+cy)*N+x+cx)
  for(const i of cells)state.board[i]=color
  state.hand[slot]=null
  state.moves++
  const {rows,cols}=finished(...maskOf(state.board)),count=rows.length+cols.length
  const cleared=[]
  for(let i=0;i<64;i++)if(rows.includes(i>>3)||cols.includes(i&7))cleared.push([i,state.board[i]])
  for(const [i] of cleared)state.board[i]=0
  if(count){state.combo++;state.quiet=0;state.lines+=count}
  else if(++state.quiet>=HOLD){state.combo=0}
  const wiped=count>0&&state.board.every(c=>!c)
  const gained=shape.size+lineScore(count)*Math.max(1,state.combo)+(wiped?CLEAR_BONUS:0)
  state.score+=gained
  state.best=Math.max(state.best,state.combo)
  const fresh=state.hand.every(p=>!p)
  if(fresh)deal(state)
  state.over=!state.hand.some(p=>p&&fits(state,p.shape))
  return {cells,color,rows,cols,count,cleared,gained,combo:state.combo,wiped,fresh,over:state.over}
}

export function pack(state){
  const {board,hand,score,combo,quiet,moves,lines,best}=state
  return JSON.stringify({v:1,board:[...board].join(''),hand:hand.map(p=>p&&[p.shape.id,p.color]),score,combo,quiet,moves,lines,best})
}
/** Restores a saved round. Anything damaged or already finished gives null. */
export function unpack(json,random=Math.random){
  try{
    const s=JSON.parse(json),whole=['score','combo','quiet','moves','lines','best']
    if(s?.v!==1||!/^[0-7]{64}$/.test(s.board)||s.hand?.length!==HOLD||!whole.every(k=>Number.isSafeInteger(s[k])&&s[k]>=0))return null
    const hand=s.hand.map(p=>{
      if(p===null)return null
      if(!SHAPES[p[0]]||!(p[1]>=1&&p[1]<=COLORS))throw Error('shape')
      return {shape:SHAPES[p[0]],color:p[1]}
    })
    const state={board:Uint8Array.from(s.board,Number),hand,over:false,random}
    for(const k of whole)state[k]=s[k]
    const {rows,cols}=finished(...maskOf(state.board))
    if(rows.length||cols.length||!hand.some(p=>p&&fits(state,p.shape)))return null
    return state
  }catch{return null}
}
