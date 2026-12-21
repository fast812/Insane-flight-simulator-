import * as T from './three.module.min.js'
import {boostDuration} from './flight.js?v=15'

// Use simulation time so pausing also freezes the camera and exhaust.
export function intensity(remaining){
  const t=Math.max(0,Math.min(1,(boostDuration-remaining)/.28,remaining/.45))
  return t*t*(3-2*t)
}

// A tapered outer plume and a shorter, incandescent core share both nozzles.
function plume(rings){
  const geometry=new T.CylinderGeometry(1,1,1,12,rings.length-1,true)
  const pos=geometry.attributes.position,rgba=[]
  for(let i=0;i<pos.count;i++){
    const [z,radius,hex,alpha]=rings[Math.round((.5-pos.getY(i))*(rings.length-1))]
    const color=new T.Color(hex)
    pos.setXYZ(i,pos.getX(i)*radius,pos.getZ(i)*radius,z)
    rgba.push(color.r,color.g,color.b,alpha)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
  const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,
    side:T.DoubleSide,depthWrite:false,fog:false})
  material.forceSinglePass=true
  return new T.Mesh(geometry,material)
}

export function exhaust(){
  const pair=new T.Group(),nozzle=new T.Group()
  nozzle.add(plume([[0,.24,0x80edff,.95],[.55,.4,0x288cff,.8],[1.5,.31,0x905aff,.6],
    [2.4,.34,0xff681c,.52],[3.9,.18,0xff922f,.32],[5.4,.01,0xff4010,0]]))
  nozzle.add(plume([[0,.19,0xffffff,1],[.65,.26,0xfffce3,1],[1.6,.19,0xffdf67,.98],
    [2.5,.16,0xff8522,.88],[4,.01,0xff520e,0]]))
  pair.add(nozzle,nozzle.clone())
  pair.children.forEach((n,i)=>n.position.set(i? .6:-.6,0,3.76))
  return pair
}

export function updateEffects(camera,pair,p,portrait){
  const strength=intensity(p.boost)
  const fov=portrait?72+13*strength:56+18*strength
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  pair.visible=p.kind>2&&strength>0
  if(!pair.visible)return
  pair.children.forEach((n,i)=>{
    const pulse=1+.07*Math.sin(p.t*43+i*2)+.05*Math.sin(p.t*71-i)
    const width=Math.sqrt(strength)*pulse
    n.scale.set(width,width,strength*pulse)
  })
}
