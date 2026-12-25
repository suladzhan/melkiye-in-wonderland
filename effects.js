const files = {
  click:'click_002', pickup:'pluck_001', jump:'select_004', slide:'drop_002',
  land:'impactSoft_medium_000', crash:'impactSoft_heavy_000'
}
const buffers = new Map()
let ctx, mixer
function load(id){
  fetch(import.meta.env.BASE_URL+'sfx/'+files[id]+'.wav')
    .then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data))
    .then(buffer=>buffers.set(id,buffer)).catch(()=>{})
}
/** A game mode registers its own sounds, so other modes never download them. */
export function addSounds(extra){
  for(const [id,file] of Object.entries(extra)){
    if(files[id])continue
    files[id]=file
    if(ctx)load(id)
  }
}
/** Looped ambience. Safe to call before the buffer or the audio context exists. */
export function ambience(id){
  let src,gain,level=0,on=true
  function begin(){
    if(!on||src||!ctx||!buffers.has(id))return
    src=ctx.createBufferSource();gain=ctx.createGain()
    src.buffer=buffers.get(id);src.loop=true
    gain.gain.value=0
    src.connect(gain).connect(mixer);src.start()
  }
  return {
    set(value){
      begin()
      if(gain&&Math.abs(value-level)>.004){level=value;gain.gain.setTargetAtTime(value,ctx.currentTime,.18)}
    },
    stop(){on=false;if(src){const old=src;gain.gain.setTargetAtTime(0,ctx.currentTime,.12);old.stop(ctx.currentTime+.6);src=null}}
  }
}
export function setEffectVolume(level) {
  if (mixer) mixer.gain.value = level
}
// A motor effect driven by engine RPM through the same master volume as impacts.
export function motor(){
  if(!ctx)return
  const gain=ctx.createGain()
  gain.gain.value=0
  gain.connect(mixer)
  const voices=[1,2.01,3.016].map((ratio,i)=>{
    const osc=ctx.createOscillator(),mix=ctx.createGain()
    osc.type=i===0?'sawtooth':'triangle'
    mix.gain.value=[.38,.26,.18][i]
    osc.connect(mix).connect(gain)
    osc.start()
    return {osc,ratio}
  })
  return {
    update(rpm,power){
      for(const {osc,ratio} of voices)osc.frequency.setTargetAtTime(rpm*ratio/60,ctx.currentTime,.048)
      gain.gain.setTargetAtTime(power*.13,ctx.currentTime,.041)
    },
    stop(){
      gain.gain.setTargetAtTime(0,ctx.currentTime,.02)
      for(const {osc} of voices)osc.stop(ctx.currentTime+.15)
    }
  }
}
export function enableEffects(level) {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    mixer = ctx.createGain()
    mixer.connect(ctx.destination)
    setEffectVolume(level)
    for(const id of Object.keys(files))load(id)
  }
  if(ctx.state==='suspended') ctx.resume().catch(()=>{})
}
/** wait: seconds until the start, so that music can be written ahead of time. */
export function sound(id,rate=1,volume,pan=0,wait=0) {
  if(!buffers.has(id)) return
  const src=ctx.createBufferSource()
  src.buffer=buffers.get(id)
  src.playbackRate.value=rate
  const gain=ctx.createGain()
  gain.gain.value = volume??(id==='crash'?.85:id==='pickup'?.48:.34)
  if(pan&&ctx.createStereoPanner){
    const side=ctx.createStereoPanner()
    side.pan.value=pan
    src.connect(gain).connect(side).connect(mixer)
  }else src.connect(gain).connect(mixer)
  src.start(wait?ctx.currentTime+wait:0)
}
/** True when this sound can be heard at once. */
export const ready=id=>buffers.has(id)&&ctx.state==='running'
