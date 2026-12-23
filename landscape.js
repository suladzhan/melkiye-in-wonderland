import * as THREE from 'three'
import atlasUrl from './assets/horizons.webp?url'

let atlas
const turn={value:0}
const themes={
  dubai:    {row:3,focus:.414,haze:0xffc893},
  candy:    {row:2,focus:.598,haze:0xffdaec},
  hogwarts: {row:1,focus:.56, haze:0xa291ce},
  istanbul: {row:0,focus:.409,haze:0x92d9f5}
}
export async function loadAtlas(){
  atlas=await new THREE.TextureLoader().loadAsync(atlasUrl)
  atlas.colorSpace=THREE.SRGBColorSpace
  atlas.generateMipmaps=false
  atlas.minFilter=THREE.LinearFilter
}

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

export function landscape(scene,theme){
  const setting=themes[theme]
  scene.fog=new THREE.Fog(setting.haze,24,84)
  const uniforms={
    atlas:{value:atlas},row:{value:setting.row},pan:{value:.5},
    width:{value:1},horizon:{value:.32},haze:{value:scene.fog.color}
  }
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`varying vec2 coord;
      uniform float row,pan,width,horizon;
      uniform sampler2D atlas;
      uniform vec3 haze;
      void main(){
        float height=(1.-coord.y)/horizon;
        float v=clamp(.983-height*.85,.016,.984);
        float u=clamp(pan+(coord.x-.5)*width,.001,.999);
        vec3 color=texture2D(atlas,vec2(u,(v+row)*.25)).rgb;
        gl_FragColor=vec4(mix(color,haze,smoothstep(.89,1.03,height)*.81),1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.frustumCulled=false
  sky.renderOrder=-100
  scene.add(sky)
  sky.userData.frame=(camera,meters,still)=>{
    const height=.5-.105/Math.tan(camera.fov*Math.PI/360)
    const width=Math.min(.98,camera.aspect/(height*6.41))
    const swing=still?0:Math.sin(meters*.019)*.0037+Math.sin(meters*.038+.7)*.001
    turn.value=swing
    uniforms.pan.value=THREE.MathUtils.clamp(setting.focus+camera.position.x*.007-swing*5,width*.5,1-width*.5)
    uniforms.horizon.value=height+.018
    uniforms.width.value=width
  }
  return sky
}

