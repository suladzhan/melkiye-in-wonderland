const files = {
  click:'click_002', pickup:'pluck_001', jump:'select_004', slide:'drop_002',
  land:'impactSoft_medium_000', crash:'impactSoft_heavy_000'
}
const buffers = new Map()
let ctx, mixer
export function setEffectVolume(level) {
  if (mixer) mixer.gain.value = level
}
export function enableEffects(level) {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    mixer = ctx.createGain()
    mixer.connect(ctx.destination)
    setEffectVolume(level)
    for(const [id,file] of Object.entries(files)){
      fetch(import.meta.env.BASE_URL+'sfx/'+file+'.wav')
        .then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data))
        .then(buffer=>buffers.set(id,buffer)).catch(()=>{})
    }
  }
  if(ctx.state==='suspended') ctx.resume().catch(()=>{})
}
export function sound(id,rate=1) {
  if(!buffers.has(id)) return
  const src=ctx.createBufferSource()
  src.buffer=buffers.get(id)
  src.playbackRate.value=rate
  const gain=ctx.createGain()
  gain.gain.value = id==='crash'?.85:id==='pickup'?.48:.34
  src.connect(gain).connect(mixer)
  src.start()
}
