import {addSounds,sound} from '../effects.js'
const NAMES=['pop1','pop2','splat1','splat2','splat3','mark','ouch','out','gone','refill','full','jump','land','duck','drop','beep','start','round-win','round-lose','round-draw','victory']
export function matchAudio(){
  addSounds(Object.fromEntries(NAMES.map(n=>['pb-'+n,'paintball/'+n])))
  let splats=0
  const play=(id,volume,pan=0,rate=1)=>sound('pb-'+id,rate*(.95+Math.random()*.1),volume,pan)
  // Loudness and side depend on where something happens around the listener.
  function space(e,at,yaw){
    const dx=e.x-at.x,dz=e.z-at.z,d=Math.hypot(dx,dz)
    return {near:Math.max(0,1-d/38)**1.6,pan:d<.8?0:Math.max(-.8,Math.min(.8,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/(d+2)))}
  }
  return {
    frame(){splats=0},
    event(e,m,at,yaw){
      const own=e.who===0
      switch(e.type){
        case 'shot':{const s=own?{near:1,pan:.06}:space(e,at,yaw);if(s.near>.02)play('pop'+(1+(Math.random()*2|0)),(own?.34:.3)*s.near,s.pan,m.players[e.who].team?.9:1.06);break}
        case 'splat':{if(splats++>2)break;const s=space(e,at,yaw);if(s.near>.04)play('splat'+(1+(Math.random()*3|0)),.3*s.near,s.pan);break}
        case 'hit':
          if(own)play('ouch',.8);else if(e.by===0&&e.left>0)play('mark',.55)
          break
        case 'out':
          if(own)play('gone',.8);else if(e.by===0)play('out',.8);else play(m.players[e.who].team?'mark':'gone',.28)
          break
        case 'jump':if(own)play('jump',.3);break
        case 'land':if(own)play('land',.4);break
        case 'mend':if(own)play('drop',.5);break
        case 'full':if(own)play('full',.4);break
        case 'refill':if(own)play('refill',.45);break
        case 'count':play('beep',.5,0,1);break
        case 'start':play('start',.55);break
        case 'round':play(e.winner===null?'round-draw':e.winner?'round-lose':'round-win',.75);break
        case 'end':play(m.winner===0?'victory':m.winner?'round-lose':'round-draw',.85)
      }
    },
    duck(){play('duck',.3)}
  }
}
