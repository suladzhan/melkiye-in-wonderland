import {addSounds,sound,ready} from '../effects.js'
const NAMES=['sizzle','splash','oven','ding','burn','place','top','pour','serve','door','order','pay','coins','angry','trash','no','lid','buy','day','evening','over','record','tick','thump']
// Original tunes, one bar per line. Numbers are half tones above the A below middle C,
// a dot is a rest, a dash holds the note. The lower line is the bass.
const TUNES={
  japan:{string:'koto',gain:1.7,beat:.29,tune:`
    5 . 8 10 12 - 10 . | 8 10 5 . 3 - . . | 5 . 8 10 12 . 15 12 | 10 - . . 8 - . . |
    12 . 15 17 15 . 12 10 | 12 - 10 8 5 - . . | 3 5 8 . 10 8 5 3 | 5 - - . . . . .`,
    bass:`-7 . . . 0 . . . | -4 . . . 3 . . . | -7 . . . 0 . . . | -2 . . . -4 . . . | 0 . . . -7 . . . | -4 . . . -7 . . . | -9 . . . -2 . . . | -7 . . . 0 . . .`,drum:'x...o...'},
  italy:{string:'mandolin',beat:.17,tune:`
    7 10 7 5 3 5 | 7 - - 3 - . | 5 8 5 3 2 3 | 5 - - 2 - . | 7 10 7 5 3 5 | 7 12 10 8 7 5 | 3 5 7 5 3 2 | 3 - - 3 - . |
    12 11 12 15 12 8 | 10 - 8 7 - . | 10 9 10 14 10 7 | 8 - 7 5 - . | 12 11 12 15 12 8 | 10 8 7 5 3 7 | 5 3 2 5 3 2 | 3 - - 3 - .`,
    bass:`-9 . . -2 . . | -9 . . -2 . . | -7 . . -2 . . | -2 . . -7 . . | -9 . . -2 . . | -9 . . -2 . . | -2 . . -7 . . | -9 . . -9 . . | -4 . . 0 . . | -9 . . -2 . . | -2 . . 2 . . | -9 . . -2 . . | -4 . . 0 . . | -9 . . -4 . . | -2 . . -7 . . | -9 . . -9 . .`,drum:'x..o..'},
  russia:{string:'balalaika',beat:.2,tune:`
    0 0 3 0 7 - 5 3 | 5 5 2 5 7 - . . | 8 8 7 5 7 7 5 3 | 2 3 5 2 0 - . . | 12 12 10 8 7 - 8 10 | 12 10 8 7 5 - . . | 8 7 5 3 2 5 3 2 | 0 - 0 . 0 - . .`,
    bass:`-12 . -5 . -12 . -5 . | -7 . -2 . -5 . -2 . | -4 . -7 . -12 . -5 . | -5 . -5 . -12 . -5 . | -4 . 3 . -9 . -5 . | -7 . 0 . -7 . -2 . | -4 . -7 . -5 . -5 . | -12 . -5 . -12 . . .`,drum:'x.o.x.o.'},
  turkey:{string:'oud',beat:.23,tune:`
    5 6 9 10 12 - 10 9 | 10 9 6 5 6 - . . | 9 10 12 13 12 10 9 10 | 9 6 5 - . . . . | 12 13 15 13 12 - 10 12 | 13 12 10 9 10 - . . | 9 10 9 6 5 6 9 6 | 5 - - . 5 . . .`,
    bass:`-7 . . -7 . . -2 . | -6 . . -6 . . -2 . | -2 . . -2 . . -7 . | -7 . . -2 . . -7 . | 0 . . 0 . . -2 . | -2 . . -2 . . -7 . | -6 . . -6 . . -2 . | -7 . . -2 . . -7 .`,drum:'x..xo.x.'},
  america:{string:'guitar',beat:.2,tune:`
    3 7 10 12 13 12 10 7 | 3 7 10 12 13 - 12 . | 8 12 15 17 18 17 15 12 | 3 7 10 12 10 7 3 . | 10 14 17 . 8 12 15 . | 3 7 10 12 13 12 10 7 | 15 . 15 13 12 10 7 . | 3 - . 3 . . . .`,
    bass:`-9 . -5 . -2 . 0 . | -9 . -5 . -2 . 0 . | -4 . 0 . 3 . 5 . | -9 . -5 . -2 . 0 . | -2 . 2 . -4 . 0 . | -9 . -5 . -2 . 0 . | -4 . -2 . -9 . -2 . | -9 . -2 . -9 . . .`,drum:'x.o.x.oo'}
}
const read=text=>text.split(/[\s|]+/).filter(Boolean).map(n=>n==='.'||n==='-'?null:+n)
export function cafeAudio(){
  addSounds(Object.fromEntries([...NAMES,...Object.values(TUNES).map(t=>t.string)].map(n=>['cf-'+n,'cafe/'+n])))
  const play=(id,volume,pan=0,rate=1)=>sound('cf-'+id,rate*(.96+Math.random()*.08),volume,pan)
  let song=null,next=0,step=0,clock=0,seen=0
  const side=spot=>[-.5,-.2,.2,.5][spot]||0
  return {
    /** Starts the tune of a kitchen, null stops it. */
    music(id){
      const t=TUNES[id];step=0;next=clock+.6;seen=0
      song=t?{gain:1,...t,a:read(t.tune),b:read(t.bass)}:null
    },
    /** Notes are written .2 s ahead, so a slow frame cannot be heard. */
    frame(dt,level=1){
      clock+=dt
      if(!song||!ready('cf-'+song.string))return
      if(next<clock)next=clock+.02
      while(next<clock+.2){
        const i=step%song.a.length,wait=next-clock,beat=song.drum[i%song.drum.length],rest=Math.floor(step/song.a.length)%4===3
        const a=song.a[i],b=song.b[i%song.b.length]
        // Every fourth time the tune rests and only the bass goes on.
        if(a!==null&&!rest)sound('cf-'+song.string,2**(a/12),.18*song.gain*level,.12,wait)
        if(b!==null)sound('cf-'+song.string,2**(b/12),.15*song.gain*level,-.12,wait)
        if(beat==='x')sound('cf-thump',1,.07*level,0,wait);if(beat==='o')sound('cf-tick',1,.045*level,.2,wait)
        next+=song.beat;step++;seen++
      }
    },
    get notes(){return seen},
    event(e,g){
      switch(e.type){
        case 'raw':play(e.cooker==='pot'?'splash':e.cooker==='oven'?'oven':'sizzle',.42);break
        case 'bake':play('oven',.5);break
        case 'done':play('ding',.4);break
        case 'burn':play('burn',.5);break
        case 'plate':play('place',.42);break
        case 'top':play('top',.42);break
        case 'take':play(e.id===g.k.back[0]?'pour':'top',.4);break
        case 'serve':play('serve',.42,side(e.spot));break
        case 'arrive':play('door',.22);break
        case 'order':play('order',.3);break
        case 'pay':play('pay',.5,side(e.spot));break
        case 'coins':play('coins',.38,side(e.spot));break
        case 'angry':play('angry',.6,side(e.spot));break
        case 'trash':play('trash',.45);break
        case 'no':if(e.why!=='nothing')play('no',.35);break
        case 'buy':play('buy',.6);break
        case 'day':play('day',.45);break
        case 'evening':play('evening',.6);break
        case 'over':play('over',.65)
      }
    },
    play
  }
}
