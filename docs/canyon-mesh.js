import * as T from './three.module.min.js'
import {cliffVertex,strata,stride} from './canyon.js'

const stone=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
const palette=[0x763f37,0xa95537,0xc27347,0xa65738,0xcd7546,0xecab6e,0xba6342,0xd9925d,0xf5bc7b]
export function canyonMesh(base){
  const xyz=[],rgb=[]
  function triangle(a,b,c,color,side){
    for(const v of side<0?[a,b,c]:[a,c,b]){
      xyz.push(...v);rgb.push(color.r,color.g,color.b)
    }
  }
  for(const side of [-1,1]){
    for(let y=base;y<base+340;y+=stride){
      for(let j=0;j<strata.length-1;j++){
        const a=cliffVertex(y,side,j),b=cliffVertex(y+stride,side,j)
        const c=cliffVertex(y+stride,side,j+1),d=cliffVertex(y,side,j+1)
        const color=new T.Color(palette[j]).multiplyScalar(.91+.13*Math.sin(.06*y+j))
        triangle(a,b,c,color,side)
        triangle(a,c,d,color.multiplyScalar(.96),side)
        if(!j){
          const edge=v=>[v[0]-side*1.6,8.08,v[2]]
          const foam=new T.Color(0x7bc8c7)
          triangle(a,b,edge(b),foam,side);triangle(a,edge(b),edge(a),foam,side)
        }
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.computeVertexNormals()
  const mesh=new T.Mesh(geometry,stone)
  mesh.userData.section=true
  return mesh
}
