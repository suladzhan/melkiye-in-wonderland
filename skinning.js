import * as THREE from 'three'

// Blender stores the seam-to-seam influence on the garment, before Meshopt
// quantisation. The two pivots for each surface belong to this rider instance.
export function bindBody(root){
  root.updateMatrixWorld(true)
  const panels=[]
  root.traverse(node=>{if(node.geometry?.attributes._bend)panels.push(node)})
  for(const src of panels){
    const parent=src.parent
    const bones=src.name.startsWith('Body') ? [parent.parent,parent]
      : src.name.startsWith('Cloak') ? [parent,parent.getObjectByName('Torso'+src.name.at(-1))]
      : [parent,parent.getObjectByName('Elbow'+src.name.slice(6))]
    const geometry=src.geometry
    if(!geometry.attributes.skinWeight){
      const bend=geometry.attributes._bend
      const weights=new Float32Array(4*bend.count)
      const indices=new Uint16Array(4*bend.count)
      for(let i=0;i<bend.count;i++){
        const t=THREE.MathUtils.clamp(bend.getX(i),0,1)
        const w=t*t*(3-2*t)
        weights[4*i]=1-w
        weights[4*i+1]=w
        indices[4*i+1]=1
      }
      geometry.setAttribute('skinWeight',new THREE.BufferAttribute(weights,4))
      geometry.setAttribute('skinIndex',new THREE.BufferAttribute(indices,4))
    }
    const panel=new THREE.SkinnedMesh(geometry,src.material)
    panel.name=src.name
    panel.position.copy(src.position)
    panel.quaternion.copy(src.quaternion)
    panel.scale.copy(src.scale)
    parent.add(panel)
    src.removeFromParent()
    panel.bind(new THREE.Skeleton(bones))
    panel.frustumCulled=false
  }
  return root
}

export function releaseBody(root){
  root.traverse(o=>o.skeleton?.dispose())
}
