import {wingStation} from './wing.js'
import {Vector3,Euler,Quaternion} from './three.module.min.js'

// Same local coordinates as the aircraft mesh: +Y up, +Z aft.
// Inset solid surfaces slightly so grazing a light or painted tip is forgiving.
export function hull(kind,scale){
  const parts=[]
  function add(x,y,z,w,h,d,yaw=0){
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const local=[new Vector3(x*scale,y,z),new Vector3(w*c*scale,0,-w*s),
      new Vector3(0,h,0),new Vector3(d*s*scale,0,d*c)]
    parts.push({local,world:local.map(v=>v.clone())})
  }
  add(0,0,.4,.67,.61,kind>2?3.25:2.9)
  add(0,.8,kind>2?-1.5:0,.44,.3,kind>2?1.04:.91)
  add(0,.27,3.36,.28,.26,.99)
  for(const side of [-1,1])add(side*1.03,.48,kind>2?3.89:3.74,.97,.06,kind>2?.58:.46,kind>2?-side*.27:0)
  for(const side of kind===4?[-1,1]:[0])add(side*.93,1.17,3.91,.08,.69,.41)
  if(kind>2){
    add(0,0,-3.25,.36,.33,1.11)
    for(const side of [-1,1])add(side*.6,0,1.39,.36,.35,2.22)
  }
  // Slanted boxes follow the dihedral and sweep. Inset the leading edge
  // where the chord narrows, leaving the painted tip outside the hitbox.
  for(const lower of kind===1?[false,true]:[false]){
    const end=lower?4.97:kind===1?5.46:5.64
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const lo=.4+(end-.4)*i/3,hi=lo+(end-.4)/3
      const a=wingStation(kind,lo,lower),b=wingStation(kind,hi,lower)
      const za=a.z+(a.back-a.front)/2,zb=b.z+(b.back-b.front)/2
      add(side*(lo+hi)/2,(a.y+b.y)/2,(za+zb)/2,(hi-lo)/2,b.thick*.75,(b.back+b.front)*.47)
      const axis=parts.at(-1).local[1]
      axis.y=side*(b.y-a.y)/2;axis.z=side*(zb-za)/2
    }
  }
  const rotation=new Quaternion(),angles=new Euler(0,0,0,'YXZ')
  return {parts,pose(pitch,heading,bank){
    rotation.setFromEuler(angles.set(pitch,-heading,-bank,'YXZ'))
    for(const {local,world} of parts)
      for(let i=0;i<4;i++)world[i].copy(local[i]).applyQuaternion(rotation)
  }}
}

const axis=new Vector3(),delta=new Vector3()
const right=new Vector3(),up=new Vector3(),aft=new Vector3(0,0,1)
// Separating axes for two boxes. The scaled swept wings can be skewed,
// so their face normals come from cross products of their edges.
export function clearance(parts,x,y,z,w,h,d,angle){
  const c=Math.cos(angle),s=Math.sin(angle)
  right.set(c,-s,0);up.set(s,c,0)
  let closest=Infinity
  for(const {world} of parts){
    const [center,a,b,f]=world
    delta.set(x,y,z).add(center)
    let gap=-Infinity
    function test(n){
      const length=n.length()
      if(length<1e-9)return
      const radius=Math.abs(n.dot(a))+Math.abs(n.dot(b))+Math.abs(n.dot(f))
        +w*Math.abs(n.dot(right))+h*Math.abs(n.dot(up))+d*Math.abs(n.z)
      gap=Math.max(gap,(Math.abs(n.dot(delta))-radius)/length)
    }
    test(right);test(up);test(aft)
    test(axis.crossVectors(a,b));test(axis.crossVectors(b,f));test(axis.crossVectors(f,a))
    for(const edge of [a,b,f]){
      test(axis.crossVectors(edge,right));test(axis.crossVectors(edge,up));test(axis.crossVectors(edge,aft))
    }
    closest=Math.min(closest,gap)
    if(closest<=0)break
  }
  return closest
}
