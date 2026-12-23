import * as THREE from 'three'

// The voxel-remeshed body is one shell. Bind to the pivots exported from
// Blender, feathering the weights across hips and shoulders in rest space.
export function bindBody(root){
  root.updateMatrixWorld(true)
  const meshes=[]
  root.traverse(o=>{if(o.isMesh&&/^Body\d$/.test(o.name))meshes.push(o)})
  for(const src of meshes){
    const id=src.name.at(-1)
    const torso=root.getObjectByName('Torso'+id)
    const left=root.getObjectByName('Arm'+id+'L')
    const right=root.getObjectByName('Arm'+id+'R')
    const joints=[src.parent,torso,left,right]
    const g=src.geometry
    if(!g.attributes.skinWeight){
      const weights=[],indices=[]
      const v=new THREE.Vector3()
      const toBody=torso.matrixWorld.clone().invert().multiply(src.matrixWorld)
      const smooth=THREE.MathUtils.smoothstep
      for(let j=0;j<g.attributes.position.count;j++){
        v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(toBody)
        const bend=smooth(v.y,-.047,.16)
        const arm=bend*smooth(Math.abs(v.x),.15,.27)*smooth(left.position.y-v.y-.7*v.z,.015,.22)
        indices.push(0,1,2,3)
        weights.push(1-bend,bend-arm,v.x<0?arm:0,v.x>=0?arm:0)
      }
      g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4))
      g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4))
    }
    const body=new THREE.SkinnedMesh(g,src.material)
    body.name=src.name
    body.position.copy(src.position)
    body.rotation.copy(src.rotation)
    body.scale.copy(src.scale)
    src.parent.add(body)
    src.removeFromParent()
    body.bind(new THREE.Skeleton(joints))
    body.frustumCulled=false
  }
  return root
}
export function releaseBody(root){
  root.traverse(o=>o.skeleton?.dispose())
}
