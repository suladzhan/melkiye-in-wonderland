import assert from 'node:assert/strict'
import * as R from '../blocks/rules.js'

const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const by=(family,art)=>R.SHAPES.find(s=>s.family===family&&(!art||s.cells.map(c=>c.join()).join(' ')===art))
const fill=(state,rows)=>rows.forEach((row,y)=>[...row].forEach((c,x)=>{state.board[y*8+x]=c==='.'?0:1}))
const hold=(state,...shapes)=>{state.hand=shapes.map(shape=>shape&&({shape,color:2}))}

// Every rotation exists once, stays connected to its box and knows all its places.
assert.equal(R.SHAPES.length,41)
const count=f=>R.SHAPES.filter(s=>s.family===f).length
assert.deepEqual(['dot','line5','square3','brick','corner3','corner5','ell','tee','zig','diagonal2','diagonal3'].map(count),[1,2,1,2,4,4,8,4,4,2,2])
for(const s of R.SHAPES){
  assert.equal(s.spots.length,(9-s.w)*(9-s.h))
  assert.equal(s.size,s.cells.length)
}

// Placement, bounds and overlap.
let g=R.newGame(rng(1))
const line4=by('line4','0,0 1,0 2,0 3,0'),dot=by('dot')
hold(g,line4,line4,dot)
assert.equal(R.canPlace(g,line4,5,0),false)
assert.equal(R.place(g,0,-1,0),null)
let r=R.place(g,0,0,0)
assert.deepEqual([r.gained,r.count,g.score],[4,0,4])
assert.equal(R.place(g,1,2,0),null)
assert.equal(R.place(g,0,0,4),null,'an empty slot cannot be used')
// The second half finishes the row: 4 cells + 10 for a line. The board is clean: +300.
r=R.place(g,1,4,0)
assert.deepEqual([r.rows,r.cols,r.gained,r.combo,r.wiped],[[0],[],4+10+300,1,true])
assert.ok(g.board.every(c=>!c))

// A row and a column cross. The shared cell counts once, both lines score.
g=R.newGame(rng(2))
fill(g,['.#######','#.......','#.......','#.......','#.......','#.......','#.......','#.......'])
hold(g,dot,line4,line4)
r=R.place(g,0,0,0)
assert.deepEqual([r.rows,r.cols,r.count,r.cleared.length,r.gained],[[0],[0],2,15,1+30+300])

// A combo grows with every clearing move and survives two quiet moves, not three.
g=R.newGame(rng(3))
const scene=()=>fill(g,['#######.','#######.','........','........','........','........','........','#.......'])
scene();hold(g,dot,dot,dot)
assert.equal(R.place(g,0,7,0).gained,11)
assert.equal(R.place(g,1,7,1).gained,1+10*2)
R.place(g,2,3,4);assert.equal(g.combo,2)
hold(g,dot,dot,dot)
R.place(g,0,4,4);assert.equal(g.combo,2)
R.place(g,1,5,5);assert.equal(g.combo,0,'three quiet moves end the combo')
assert.deepEqual([1,2,3,4,5,6].map(R.lineScore),[10,30,60,100,150,210])

// The round ends only when no remaining shape fits anywhere.
g=R.newGame(rng(4))
const check=Array.from({length:8},(_,y)=>Array.from({length:8},(_,x)=>(x+y)%2?'#':'.').join(''))
fill(g,check)
hold(g,dot,by('square3'),line4)
r=R.place(g,0,0,0)
assert.equal(r.over,true)
assert.equal(R.place(g,1,0,0),null)
assert.equal(R.unpack(R.pack(g)),null,'a finished round is not resumed')

// Saving restores the same round. Damaged data is refused.
g=R.newGame(rng(5));hold(g,line4,dot,dot);R.place(g,0,2,2)
const copy=R.unpack(R.pack(g))
assert.equal(R.pack(copy),R.pack(g))
for(const bad of [null,'','{}','{"v":1}',R.pack(g).replace('"score":4','"score":-4'),R.pack(g).replace(/\[\d+,\d\]/,'[99,1]')])assert.equal(R.unpack(bad),null)

// The dealer never gives a hand that cannot be placed. Play thousands of hands with careless and careful bots.
const holes=s=>{let n=0;for(let i=0;i<64;i++)if(!s[i]){const x=i&7,y=i>>3;if((x===0||s[i-1])&&(x===7||s[i+1])&&(y===0||s[i-8])&&(y===7||s[i+8]))n++}return n}
function play(seed,careful,limit){
  const random=rng(seed),g=R.newGame(random)
  let hands=0,slowest=0
  const seen=new Set()
  while(!g.over&&g.moves<limit){
    if(g.hand.every(Boolean)){
      hands++
      g.hand.forEach(p=>seen.add(p.shape.id))
      assert.ok(R.solvable(...R.maskOf(g.board),g.hand.map(p=>p.shape),{left:5e6}),'unsolvable hand, seed '+seed)
    }
    let best,high=-Infinity
    g.hand.forEach((p,slot)=>p&&p.shape.spots.forEach(([x,y])=>{
      if(!R.canPlace(g,p.shape,x,y))return
      let v=random()
      if(careful){
        const {rows,cols}=R.preview(g,p.shape,x,y),b=g.board.slice()
        p.shape.cells.forEach(([cx,cy])=>{b[(y+cy)*8+x+cx]=1})
        for(let i=0;i<64;i++)if(rows.includes(i>>3)||cols.includes(i&7))b[i]=0
        let edges=0,full=0
        for(let i=0;i<64;i++){full+=b[i]?1:0;if((i&7)<7&&!b[i]!==!b[i+1])edges++;if(i<56&&!b[i]!==!b[i+8])edges++}
        v=-edges-full*.9-holes(b)*6+random()*.01
      }
      if(v>high){high=v;best=[slot,x,y]}
    }))
    const t=performance.now()
    assert.ok(R.place(g,...best))
    slowest=Math.max(slowest,performance.now()-t)
  }
  return {score:g.score,moves:g.moves,hands,slowest,seen,over:g.over}
}
const median=list=>list.sort((a,b)=>a-b)[list.length>>1]
const wild=Array.from({length:300},(_,i)=>play(i+1,false,4000))
const wise=Array.from({length:40},(_,i)=>play(i+900,true,600))
assert.ok(wild.every(r=>r.over),'random play must lose')
const kinds=new Set([...wild,...wise].flatMap(r=>[...r.seen]))
assert.equal(kinds.size,41,'every shape is dealt')
const report={hands:[...wild,...wise].reduce((n,r)=>n+r.hands,0),randomMoves:median(wild.map(r=>r.moves)),randomScore:median(wild.map(r=>r.score)),
  carefulMoves:median(wise.map(r=>r.moves)),carefulScore:median(wise.map(r=>r.score)),carefulAlive:wise.filter(r=>!r.over).length+'/40',slowestMoveMs:Math.round(Math.max(...[...wild,...wise].map(r=>r.slowest)))}
assert.ok(report.carefulMoves>report.randomMoves*3)
console.log('Blocks: 41 shapes, lines, combo, bonus, saving and dealer passed',report)
