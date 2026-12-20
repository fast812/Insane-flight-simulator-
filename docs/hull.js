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
  add(0,0,.4,.72,.72,3.35)
  add(0,.82,-.1,.42,.32,.88)
  add(0,.27,3.36,.38,.31,1.24)
  add(0,.46,3.88,1.91,.06,.45)
  for(const side of kind===4?[-1,1]:[0])add(side*.8,1.17,4,.09,.69,.45)
  if(kind>2){
    add(0,0,-3.25,.41,.36,1.23)
    for(const side of [-1,1]){
      add(side*2.9,0,1.35,2.68,.09,kind===4?.97:.62,-side*.42)
      add(side*.6,0,2,.32,.31,1.64)
    }
  }else{
    add(0,.85,0,5.64,.08,.72)
    if(kind===1)add(0,-.36,0,5,.06,.57)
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
