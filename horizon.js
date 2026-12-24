import * as T from 'three'

// A fixed far ridge with parallax in front of it. The actual buildings and
// cloud banks are meshes, so portrait and wide views share the same skyline.
export function horizon(scene,theme,hero){
  const night=theme==='hogwarts', mint=hero==='anisa'
  const [zenith,haze,cloud]={
    hogwarts:[0x120e42,0x917dd2,0x9997eb],
    dubai:[0x1785e7,0xffcc92,0xffecd1],
    istanbul:[0x1561bc,0xffdda9,0xfff3df],
    candy:mint?[0x45cdee,0xffefbd,0xfffaf6]:[0x9465ef,0xffbddb,0xffddfa]
  }[theme]
  scene.fog=new T.Fog(haze,28,112)
  const uniforms={topColor:{value:new T.Color(zenith)},mist:{value:scene.fog.color},night:{value:night?1:0},
    aspect:{value:1},pan:{value:0}}
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:`varying vec2 v;
    uniform vec3 topColor,mist;
    uniform float aspect,night,pan;
    void main(){
      vec2 p=vec2((v.x-.5)*aspect+pan,v.y);
      float d=length(p-vec2(-min(.26,aspect*.28),.828));
      vec3 c=mix(mist,topColor,smoothstep(.58,1.,p.y));
      if(night>.5){
        c=mix(c,vec3(.032,.04,.17),1.-smoothstep(.04,.57,p.y));
        vec2 q=p*62.;
        float s=fract(sin(dot(floor(q),vec2(7.13,78.2)))*1479.);
        c+=step(.91,s)*(1.-smoothstep(.0,.09,length(fract(q)-.5)))*smoothstep(.61,.8,p.y);
      }
      vec3 light=mix(vec3(1.,.68,.29),vec3(.62,.82,1.),night);
      c+=light*(.54*exp(-d*12.)+1.-smoothstep(.054,.056,d));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }))
  sky.frustumCulled=false
  sky.renderOrder=-100
  scene.add(sky)
  const root=new T.Group()
  scene.add(root)
  const shapes={box:new T.BoxGeometry(),cone:new T.CylinderGeometry(.02,.5,1,12),
    dome:new T.SphereGeometry(.5,16,9),pillar:new T.CylinderGeometry(.5,.5,1,16)}
  const parts={}
  function add(shape,x,y,z,w,h,d,c,angle=0){
    const node=new T.Object3D()
    node.position.set(x,y,z)
    node.scale.set(w,h,d)
    node.rotation.z=angle
    node.updateMatrix()
    ;(parts[shape]??=[]).push([node.matrix,c])
  }
  const gold=0xffc758
  function tower(x,z,y,w,h,c,roof){
    add('pillar',x,y+h/2,z,w,h,w,c)
    for(const f of [.1,.72,.97])add('pillar',x,y+h*f,z,w*1.13,.35,w*1.13,roof)
    add('cone',x,y+h+w*.82,z,w*1.29,w*1.74,w*1.29,roof)
    add('dome',x,y+h+w*1.7,z,.48,.55,.48,gold)
    for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)
      add('box',x+i*w*.26,y+h*(.32+j*.21),z+w*(i?.43:.5),w*.093,h*.105,.25,night?0xffca4a:0x68577b)
  }
  for(let i=-14;i<=14;i++){
    const x=i*5.7+Math.sin(i*34)*1.51,z=-87+Math.abs(i)*1.94+Math.sin(i*2.4)*6
    const f=.5+.5*Math.cos(i*13.83),h=6+f*12
    if(Math.abs(i)<2||i===-4||i===7)continue
    if(theme==='dubai'){
      const c=[0x397ab0,0x37b7c5,0xa17361][(i+15)%3]
      for(let j=0;j<3;j++){
        const w=4.6-j*.86,base=j*h*.38
        add('box',x+j*.29,base+h*.2,z,w,h*.4,4,c)
        for(let k=1;k<=5;k++)add('box',x+j*.29,base+h*.078*k,z,w+.14,.12,4.1,0xe0faff)
      }
      if(i%3===0)add('cone',x+.6,h*1.3,z,.55,h*.43,.55,gold)
    }else if(theme==='istanbul'){
      const height=4+f*6
      add('box',x,height/2,z,5,height,6,i%2?0xfcb584:0xffebc4)
      for(let j=0;j<3;j++)for(let k=-1;k<=1;k++)
        add('box',x+k*1.4,height*(j+.57)/3,z+3,.81,height*.17,.18,0x2c6989)
      if(i%3===0){
        add('dome',x,height,z,5,5,5,0x30899c)
        for(const s of [-1,1])tower(x+s*2.6,z,0,1.15,height+4,0xffdfac,0x327191)
      }else add('box',x,height,z,5.4,.78,6.4,0xc0583d)
    }else{
      const y=night?-9:0
      if(i%3!==1)tower(x,z,y,2.5+2*f,h+3,night?0x685b9e:0xffd09c,night?0x30217c:mint?0x58ccd1:0xef4897)
      if(!night)add('dome',x,1,z+5,12,8+f*6,12,mint?0x90edce:0xff8ab1)
      else add('cone',x,y-7,z,12,23,12,0x514a88)
    }
  }
  for(let j=0;j<9;j++){
    const a=j*2.4
    for(let k=-3;k<=3;k++)
      add('dome',Math.sin(a)*51+k*2.7,18+j%5*3+1.2*Math.cos(k),-65+Math.cos(a)*13,8,4+2*Math.cos(k*.75),6,cloud)
  }
  const meshes=[]
  for(const [kind,list] of Object.entries(parts)){
    const mesh=new T.InstancedMesh(shapes[kind],new T.MeshStandardMaterial({roughness:.86}),list.length)
    list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))})
    root.add(mesh)
    meshes.push(mesh)
  }
  let bank
  if(night){
    bank=new T.InstancedMesh(shapes.dome,new T.MeshStandardMaterial({color:0x887ecc}),180)
    const piece=new T.Object3D()
    for(let k=0;k<180;k++){
      piece.position.set(32*Math.sin((k%60)*2.4),-16+3*Math.sin((k%60)*13),-117+k*.8)
      piece.scale.set(14,6+Math.sin(k%60)*3,12)
      piece.updateMatrix()
      bank.setMatrixAt(k,piece.matrix)
    }
    root.add(bank)
    meshes.push(bank)
  }
  sky.userData.update=(camera,meters,swing)=>{
    uniforms.aspect.value=camera.aspect
    uniforms.pan.value=swing*3-camera.position.x*.003
    root.position.x=-swing*78-camera.position.x*.36
    if(bank)bank.position.z=meters%48
  }
  sky.userData.release=()=>{
    root.removeFromParent()
    for(const mesh of meshes)mesh.dispose()
  }
  return sky
}
