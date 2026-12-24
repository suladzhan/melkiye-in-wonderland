import {horizon} from './horizon.js'
const turn={value:0}
// Displace distant vertices of both scenery and road in view space. The first
// eight metres from the camera (including every active collision) stay straight.
function curveShader(shader){
  shader.uniforms.turn=turn
  shader.vertexShader='uniform float turn;\n'+shader.vertexShader.replace(
    '#include <project_vertex>',
    `#include <project_vertex>
     float ahead=clamp(-mvPosition.z-8.,0.,130.);
     mvPosition.x+=turn*ahead*ahead/(1.+ahead*.014);
     gl_Position=projectionMatrix*mvPosition;`
  )
}
export function followRoad(node){
  node.traverse(o=>{
    if(!o.isMesh)return
    for(const mat of Array.isArray(o.material)?o.material:[o.material]){
      mat.onBeforeCompile=curveShader
    }
  })
}

export function landscape(scene,theme,hero){
  const sky=horizon(scene,theme,hero)
  sky.userData.frame=(camera,meters,still)=>{
    turn.value=still?0:Math.sin(meters*.019)*.0037+Math.sin(meters*.038+.7)*.001
    sky.userData.update(camera,meters,turn.value)
  }
  return sky
}
