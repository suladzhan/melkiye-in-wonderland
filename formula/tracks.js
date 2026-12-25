import {CatmullRomCurve3,Vector3} from 'three'

// Survey points in metres (east, north). Start and finish share the long straight.
export const TRACKS=[
  ['Солнечная долина','cloud','park',7,[[0,260],[70,396],[282,419],[493,316],[506,122],[368,26],[319,-139],[192,-237],[32,-193],[0,-91]]],
  ['Песчаный мыс','day','sand',4,[[0,317],[94,420],[232,316],[252,87],[349,16],[561,170],[648,157],[692,16],[648,-73],[283,-217],[81,-173],[0,-98]]],
  ['Огни залива','dawn','city',2,[[0,238],[86,324],[398,332],[473,251],[449,149],[267,141],[186,78],[233,-22],[531,-18],[606,-107],[506,-215],[75,-193],[0,-107]]],
  ['Горный перевал','cloud','ridge',22,[[0,210],[-100,315],[-89,422],[83,539],[236,486],[274,312],[402,192],[363,97],[213,74],[150,-26],[184,-180],[113,-284],[-9,-228],[0,-86]]],
  ['Столичное кольцо','day','city',3,[[0,375],[62,451],[177,435],[254,298],[436,288],[504,112],[461,19],[319,-26],[200,17],[134,-72],[274,-212],[235,-322],[62,-331],[0,-218]]],
  ['Медные скалы','dawn','sand',13,[[0,225],[-114,353],[-55,437],[149,394],[321,477],[459,457],[534,293],[475,174],[309,229],[203,182],[227,61],[426,-103],[391,-223],[182,-237],[22,-165],[0,-74]]],
  ['Лесные дуги','day','park',15,[[0,321],[73,423],[172,373],[254,127],[394,49],[536,129],[542,295],[656,344],[751,240],[673,21],[405,-203],[287,-133],[186,-162],[103,-272],[5,-234],[0,-112]]],
  ['Белый хребет','cloud','ridge',27,[[0,224],[85,328],[73,503],[211,565],[316,429],[419,424],[507,514],[617,447],[586,307],[345,210],[178,220],[130,111],[215,34],[497,-59],[572,-204],[424,-268],[297,-184],[122,-208],[0,-130]]],
  ['Мираж','day','sand',9,[[0,432],[75,512],[172,480],[268,223],[405,256],[458,488],[574,567],[678,427],[623,205],[688,73],[649,-38],[440,-53],[378,53],[270,47],[251,-141],[133,-292],[12,-231],[0,-115]]],
  ['Последний луч','dawn','city',12,[[0,292],[-139,434],[-101,547],[82,581],[304,378],[397,415],[449,534],[627,579],[744,405],[622,256],[376,193],[248,237],[149,143],[214,26],[439,10],[638,-167],[571,-265],[332,-193],[97,-322],[2,-241],[0,-116]]]
].map(([name,sky,terrain,hills,points],id)=>({name,sky,terrain,hills,id,points:[[0,0],...points]}))

export const EDGE=7.2, WALL=11.8
export const clamp=(x,low,high)=>Math.max(low,Math.min(high,x))
const wrap=(x,n)=>(x%n+n)%n
export const grip=v=>16+v*v*.0042

export function circuit(config){
  const path=new CatmullRomCurve3(config.points.map(([x,y])=>new Vector3(x,0,-y)),true)
  path.arcLengthDivisions=4096
  const length=path.getLength(),n=Math.ceil(length/2.5),ds=length/n
  const points=path.getSpacedPoints(n)
  points.pop()
  const at=i=>points[wrap(i,n)]
  // Make height and slope periodic, with a level pit straight.
  for(let i=0;i<n;i++){
    const a=i/n*Math.PI*2
    const fade=clamp((Math.min(i,n-i)*ds-96)/310,0,1)
    points[i].y=config.hills*(.71*Math.sin(a*2+config.id)+.29*Math.sin(a*4))*fade*fade*(3-2*fade)
  }
  points.forEach((p,i)=>{
    const a=at(i-1),b=at(i+1)
    p.fx=(b.x-a.x)/(2*ds); p.fz=(b.z-a.z)/(2*ds)
    p.grade=(b.y-a.y)/(2*ds)
  })
  points.forEach((p,i)=>{
    const a=at(i-3),b=at(i+3)
    p.bend=(a.fx*b.fz-a.fz*b.fx)/(6*ds)
    // Lateral acceleration = v²/r, with grip increasing under downforce.
    p.limit=Math.min(90,Math.sqrt(16/Math.max(.001,Math.abs(p.bend)-.0042)))
  })
  // Work backwards through the braking zones, including those across the line.
  for(let i=2*n-1;i>=0;i--){
    at(i).limit=Math.min(at(i).limit,Math.sqrt(at(i+1).limit**2+2*17*ds))
  }
  function sample(s,offset=0,out={}){
    const t=wrap(s,length)/ds,i=Math.floor(t),u=t-i,a=at(i),b=at(i+1)
    out.fx=a.fx+(b.fx-a.fx)*u; out.fz=a.fz+(b.fz-a.fz)*u
    out.grade=a.grade+(b.grade-a.grade)*u
    out.x=a.x+(b.x-a.x)*u-out.fz*offset
    out.z=a.z+(b.z-a.z)*u+out.fx*offset
    out.y=a.y+(b.y-a.y)*u
    out.bend=a.bend+(b.bend-a.bend)*u
    out.limit=a.limit+(b.limit-a.limit)*u
    return out
  }
  return {config,length,ds,points,sample,at}
}
