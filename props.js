import * as T from 'three'
import {batchSolids} from './rendering.js'

export const designs={
  istanbul:{wide:['works','freight','tires']},
  hogwarts:{low:['comet','owl','saturn'],mid:['bat','cloudburst','airship'],wide:['vortex','obelisk','storm']},
  dubai:{low:['chest','pot','cactus'],mid:['carpet','canopy','arch'],wide:['pyramid','kiosk','obelisk']},
  candy:{low:['donut','cookie','pudding'],mid:['ribbon','rainbow','cherry'],wide:['sundae','ginger','stack']}
}
export function prop(id){
  const g=new T.Group()
  const gold=0xffbc36,cream=0xfff1c9,red=0xdb3954,ink=0x302347,blue=0x3b78d4,pink=0xff729f,mint=0x35caba,brown=0x914826
  function piece(geo,c,x,y,z,w,h,d,r=0){
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:c}))
    mesh.position.set(x,y,z)
    mesh.scale.set(w,h,d)
    mesh.rotation.z=r
    g.add(mesh)
    return mesh
  }
  const ball=(...a)=>piece(new T.SphereGeometry(.5,16,10),...a)
  const box=(...a)=>piece(new T.BoxGeometry(),...a)
  const cone=(...a)=>piece(new T.CylinderGeometry(.02,.5,1,12),...a)
  const ring=(c,x,y,z,w,h,t=.075)=>piece(new T.TorusGeometry(.5,t,8,36),c,x,y,z,w,h,w)
  const both=fn=>{for(const s of [-1,1])fn(s)}
  const eyes=(y,z,w)=>both(s=>{
    ball(cream,s*w,y,z,.193,.21,.086)
    ball(ink,s*w,y,z+.043,.101,.128,.044)
    ball(cream,s*w+.017,y+.027,z+.069,.035,.035,.012)
  })
  switch(id){
    case 'works':
      both(s=>{
        box(ink,.62*s,.547,0,.105,1.078,.162)
        box(ink,.62*s,.074,0,.372,.148,.884)
        ball(gold,.62*s,1.152,0,.232,.242,.232)
        cone(0xff5511,.611*s,.276,.636,.38,.59,.38)
        ring(cream,.611*s,.272,.636,.218,.218).rotation.x=Math.PI/2
      })
      for(const y of [.462,.886]){
        box(red,0,y,0,1.724,.291,.185)
        for(let k=-3;k<=3;k++)box(cream,k*.231,y,.099,.12,.303,.017,-.47)
      }
      break
    case 'freight':
      for(let k=0;k<3;k++){
        const x=[-.414,.414,0][k],y=k===2?1.064:.364
        box(k===2?mint:brown,x,y,0,.791,.688,1.235)
        both(s=>{
          box(gold,x+s*.336,y,.621,.068,.683,.033)
          box(cream,x,y,.642,.835,.067,.042,s*.629)
        })
      }
      break
    case 'tires':
      both(s=>{
        for(let j=0;j<5;j++){
          const tire=ring(j%2?ink:red,s*.428,.15+j*.258,0,.594,.594,.231)
          tire.rotation.x=Math.PI/2
        }
      })
      break
    case 'ramp':{
      const deck=new T.Group()
      box(ink,0,-.072,0,2.01,.141,6.12)
      both(s=>{
        box(gold,s*.939,.012,0,.108,.032,6.12)
        for(let j=0;j<5;j++){
          box(j%2?mint:cream,s*.342,.018,2.22-j*1.13,.823,.039,.24).rotation.y=-s*.53
        }
      })
      deck.add(...g.children.slice())
      deck.rotation.x=Math.atan(.2)
      deck.position.y=.62
      g.add(deck)
      for(let i=1;i<=5;i++)box(blue,0,.1*i,2.85-i,1.87,.2*i,.161)
      batchSolids(g,true)
      return g
    }
    case 'owl':case 'bat':{
      const bat=id==='bat',y=bat?1.91:.56,c=bat?ink:brown
      ball(c,0,y,0,.76,.77,.64)
      ball(bat?0x765084:cream,0,y-.127,.187,.523,.468,.285)
      both(s=>{
        cone(c,s*.227,y+.327,0,.222,.322,.22,-s*.38)
        for(let j=0;j<5;j++)ball(j%2?c:bat?0x673d86:0xbd7544,s*(.399+.098*j),y+.058*j,.02,.238,.423-.025*j,.219,-s*.66)
      })
      eyes(y+.084,.309,.141)
      cone(gold,0,y-.054,.376,.13,.15,.149,Math.PI)
      break
    }
    case 'comet':case 'saturn':
      ball(id==='comet'?red:blue,0,.53,0,.91,.91,.91)
      ring(gold,0,.53,0,1.44,.45).rotation.z=.38
      for(let k=0;k<9;k++)ball(k%2?gold:cream,.33*Math.sin(k*4),.54+.32*Math.cos(k*4),.331,.117,.104,.083)
      break
    case 'cloudburst':case 'storm':
      for(let i=-2;i<=2;i++)ball(i%2?0x62569e:0x453772,i*.301,2.12-.035*i*i,0,.781,.673,.7)
      for(let k=0;k<3;k++)box(gold,k%2?.06:0,(id==='storm'?1.698:1.934)-k*(id==='storm'?.544:.123),.234,.144,id==='storm'?.66:.192,.147,k%2?.43:-.467)
      break
    case 'airship':
      ball(red,0,2.25,0,2.12,.86,.76)
      for(let i=-2;i<=2;i++)ring(cream,i*.302,2.25,0,.783,.883-.044*i*i).rotation.y=Math.PI/2
      box(brown,0,1.724,0,.69,.292,.397)
      for(let i=-2;i<=2;i++)box(gold,i*.119,1.759,.202,.079,.099,.023)
      break
    case 'vortex':
      for(let j=0;j<9;j++)ring(j%2?mint:0x932dfa,0,1.42,-j*.116,1.65-j*.171,2.808-j*.28,.111)
      break
    case 'obelisk':case 'pyramid':
      cone(id==='pyramid'?gold:0x713ec0,0,1.497,0,1.88,3.32,1.78)
      for(let j=0;j<6;j++)ring(j%2?cream:gold,0,.25+j*.466,0,1.81-.269*j,1.81-.269*j).rotation.x=Math.PI/2
      break
    case 'donut':case 'cookie':
      if(id==='cookie')ball(0xd08541,0,.51,0,1,1,.39)
      else ring(pink,0,.51,0,.719,.719,.215)
      for(let i=0;i<16;i++)box([cream,brown,mint,gold][i%4],.35*Math.sin(i*2.4),.51+.35*Math.cos(i*2.4),.154,.101,.05,.056,i)
      break
    case 'pot':case 'pudding':
      ball(id==='pot'?brown:pink,0,.437,0,1,.855,.91)
      ring(gold,0,.771,0,.777,.777).rotation.x=Math.PI/2
      for(let j=0;j<6;j++)ball(j%2?red:gold,.247*Math.sin(j),.859,.245*Math.cos(j),.252,.251,.251)
      break
    case 'cactus':
      for(let j=-1;j<=1;j++){
        ball(mint,j*.295,.466,0,.384,.983-.286*j*j,.47)
        ball(red,j*.295,.923-.157*j*j,0,.2,.19,.2)
      }
      break
    case 'chest':
      box(brown,0,.465,0,1.153,.872,.786)
      for(let i=-1;i<=1;i++)box(gold,i*.429,.466,0,.102,.905,.815)
      box(gold,0,.582,0,1.193,.077,.823)
      box(ink,0,.503,.425,.072,.12,.045)
      break
    case 'rainbow':case 'arch':
      for(let j=0;j<5;j++)piece(new T.TorusGeometry(1,.063,7,32,Math.PI),id==='arch'?(j%2?gold:red):[blue,mint,gold,pink,red][j],0,1.551,0,.705+j*.101,.263+j*.089,.98)
      box(id==='arch'?red:pink,0,1.674,0,1.921,.247,.348)
      break
    case 'cherry':case 'ribbon':
      both(s=>{
        ball(red,s*.353,1.907,0,.732,.709,.682)
        ball(cream,s*.353+.124,2.04,.281,.132,.136,.064)
        if(id==='cherry')box(mint,s*.181,2.38,0,.076,.719,.07,s*.53)
        else cone(pink,s*.635,1.909,0,.823,.715,.657,s*Math.PI/2)
      })
      break
    case 'carpet':case 'canopy':
      box(red,0,1.902,0,2,.21,1)
      for(let i=-5;i<=5;i++){
        box(i%2?cream:gold,i*.18,1.901,.505,.088,.168,.039,.52)
        ball(gold,i*.18,1.708,.457,.08,.288,.083)
      }
      if(id==='canopy')cone(gold,0,2.295,0,2.272,.624,1.47)
      break
    case 'sundae':case 'stack':
      for(let i=0;i<4;i++){
        ball([gold,pink,mint,cream][i],0,.446+i*.471,0,1.729-i*.149,id==='stack'?.646:.981,1.39)
        if(id==='stack')ring(cream,0,.444+i*.471,0,1.608-i*.149,1.32,.044).rotation.x=Math.PI/2
      }
      ball(red,0,2.422,0,.43,.418,.44)
      break
    case 'ginger':case 'kiosk':
      box(brown,0,.968,0,1.513,1.936,1.32)
      both(s=>box(id==='ginger'?pink:red,s*.472,2.19,0,1.29,.253,1.63,-s*.517))
      box(ink,0,.82,.675,1.23,1.296,.083)
      for(let j=-3;j<=3;j++)ball(j%2?cream:gold,j*.217,1.66,.704,.246,.293,.245)
      break
    default:throw Error(id)
  }
  batchSolids(g)
  return g
}
