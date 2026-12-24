export const STEP=1/120, MAX_SPEED=26, SPACING=20
export const JUMP_DURATION=.76, SLIDE_DURATION=.78
export const lanes=[-2.2,0,2.2]

export function createTrack(seed,car){
  let state=seed>>>0, row=0, safe=1
  function random(){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
  return ()=>{
    // At top speed a pair of long cars leaves 14.54 m between collision zones.
    // A guaranteed escape never requires two lane changes or a jump/slide combo.
    const previous=safe
    const difficulty=Math.min(row/36,1)
    const choices=[0,1,2].filter(i=>Math.abs(i-previous)<=1)
    safe=choices[Math.floor(random()*choices.length)]
    const blocks=[null,null,null]
    if(!car && row<2){
      blocks[1]=row===0?'low':'mid'
      safe=row===0?(random()<.5?0:2):previous
    }else{
      const other=[0,1,2].filter(i=>i!==safe)
      if(random()<.5)other.reverse()
      const count=random()<.1+.46*difficulty?2:1
      for(const lane of other.slice(0,count)){
        blocks[lane]=car||random()<.1+.22*difficulty?'wide':random()<.5?'low':'mid'
      }
    }
    // Ramps are optional. Keep the adjacent escape corridor free.
    let ramp=null
    if(car&&row%4===0){
      if(!row){safe=0;blocks[0]=null;blocks[1]='wide'}
      ramp=blocks.indexOf('wide')
    }
    row++
    return {safe,blocks,ramp,count:random()<.32?5:1}
  }
}

// Distance from the foot of the ramp. The car crosses the traffic row at
// 13 metres and lands before the next decision, independent of speed.
export function rampHeight(m){
  if(m<0||m>=22)return 0
  if(m<6)return .2*m
  const t=(m-6)/16
  return (1-t)*(1.2+7.4*t)
}

export function createSave(getStorage){
  const key='melkiye.v1'
  let data={}
  try{
    const parsed=JSON.parse(getStorage().getItem(key))
    if(parsed?.version===1 && typeof parsed.values==='object' && parsed.values) data={...parsed.values}
  }catch{}
  function getItem(name){
    if(Object.hasOwn(data,name))return data[name]
    try{return getStorage().getItem(name)}catch{return null}
  }
  function setItem(name,value){
    data[name]=String(value)
    try{getStorage().setItem(key,JSON.stringify({version:1,values:data}))}catch{}
  }
  function best(name){
    const value=Number(getItem(name))
    return Number.isSafeInteger(value)&&value>0?value:0
  }
  function finish(name,score){
    const previous=best(name)
    if(score>previous)setItem(name,score)
    return Math.max(previous,score)
  }
  return {getItem,setItem,best,finish}
}
