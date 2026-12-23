import * as THREE from 'three'

// Combine opaque, solid-colored parts in their parent's local coordinates.
// Leave transparent, emissive and textured surfaces with their own shaders.
export function batchSolids(root,deep=false){
  root.updateWorldMatrix(true,true)
  const parts=[]
  const inspect=o=>{
    const m=o.material
    if(o!==root&&o.isMesh&&!o.children.length&&m?.isMeshStandardMaterial&&!m.transparent&&!m.map&&!m.vertexColors&&!m.emissive.getHex()&&o.geometry.attributes.normal)parts.push(o)
  }
  if(deep)root.traverse(inspect)
  else root.children.forEach(inspect)
  if(parts.length<2)return
  const inverse=root.matrixWorld.clone().invert()
  const pos=[],nor=[],rgb=[],idx=[]
  const v=new THREE.Vector3()
  for(const part of parts){
    const g=part.geometry, offset=pos.length/3
    const matrix=new THREE.Matrix4().multiplyMatrices(inverse,part.matrixWorld)
    const normal=new THREE.Matrix3().getNormalMatrix(matrix)
    for(let j=0;j<g.attributes.position.count;j++){
      v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(matrix)
      pos.push(v.x,v.y,v.z)
      v.fromBufferAttribute(g.attributes.normal,j).applyMatrix3(normal).normalize()
      nor.push(v.x,v.y,v.z)
      const c=part.material.color
      rgb.push(c.r,c.g,c.b)
    }
    if(g.index)for(const j of g.index.array)idx.push(offset+j)
    else for(let j=0;j<g.attributes.position.count;j++)idx.push(offset+j)
    part.removeFromParent()
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3))
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3))
  geo.setIndex(idx)
  root.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.64})))
}

export function pickupBatch(scene,template){
  const batches=[]
  const matrix=new THREE.Matrix4()
  template.updateMatrixWorld(true)
  template.traverse(o=>{
    if(!o.isMesh)return
    const group=new THREE.InstancedMesh(o.geometry,o.material,64)
    group.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    group.frustumCulled=false
    group.count=0
    scene.add(group)
    batches.push([group,o.matrixWorld.clone()])
  })
  return {
    sync(items){
      for(const item of items)item.mesh.updateMatrix()
      for(const [group,local] of batches){
        group.count=items.length
        for(let i=0;i<items.length;i++)group.setMatrixAt(i,matrix.multiplyMatrices(items[i].mesh.matrix,local))
        group.instanceMatrix.needsUpdate=true
      }
    },
    dispose(){
      for(const [group] of batches){group.removeFromParent();group.dispose()}
    }
  }
}

