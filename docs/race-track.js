import * as T from './three.module.min.js'
import {gates} from './race.js'

// Build once and reuse the instanced scenery across attempts.
export function buildTrack(group,box,batch,cone){
  const sea=group(),white=0xf5faff,navy=0x11223c,orange=0xff5721,mint=0x13f7c7
  box(sea,0,7,0,16000,2,16000,0x087fa6)
  for(let i=0;i<640;i++){
    const x=(i*277%1531)-760,y=(i*173%5311)-1500
    box(sea,x,8.04,-y,4+i%22,.05,1,0x65cddd)
  }
  for(let s of [-1,1])for(let i=0;i<22;i++){
    const x=s*(510+155*Math.sin(i*5+s)),z=1350-i*235
    const h=80+60*Math.sin(i*4)
    box(sea,x,7,z,151,3,188,0xffda82)
    box(sea,x,11,z,143,7,180,0x4a9567)
    box(sea,x,10,z,82,h*2,87,0x326c63,cone)
    box(sea,x-s*72,10,z+45,60,h,56,0x318272,cone)
  }
  const markers=gates.map(({x,y,z,w,h,label},i)=>{
    const end=i===gates.length-1,color=end?white:i?orange:mint
    const top=z+h+1.4
    for(const s of [-1,1]){
      const side=x+s*(w+1.6)
      box(sea,side,(top+8)/2,-y,3.2,top-8,3.2,navy)
      box(sea,side,9,-y,10,3,10,color)
      for(let j=0;j<10;j++)
        box(sea,side,z-h+(j+.5)*h/5,-y,3.3,h/5,3.3,j%2?white:orange)
      box(sea,side,top+3,-y,2,7,2,color)
    }
    for(const s of [-1,1]){
      const alt=z+s*(h+1.4)
      box(sea,x,alt,-y,2*w+3,2.8,2,navy)
      if(end){
        for(let j=0;j<40;j++)box(sea,x-w+(j+.5)*w/20,alt+(j%2?.7:-.7),2-y,w/20,1.4,.25,white)
      }else box(sea,x,alt,1.1-y,w*2,1.6,.4,color)
    }
    const canvas=document.createElement('canvas')
    canvas.width=512;canvas.height=128
    const c=canvas.getContext('2d')
    c.fillStyle='#0b1c33';c.fillRect(0,0,512,128)
    c.fillStyle='#fff';c.font='900 92px Arial';c.textAlign='center';c.fillText(label,256,97)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    const sign=new T.Mesh(new T.PlaneGeometry(52,13),new T.MeshBasicMaterial({map}))
    sign.position.set(x,top+7,-y);sea.add(sign)
    // Floating chevrons mark the next required opening.
    const arrows=group(sea)
    for(const s of [-1,1])for(const k of [-1,1]){
      const m=box(arrows,x+s*(w-5),z+k*3,1-y,9,2,1,mint)
      m.rotation.z=s*k*.78
    }
    const prev=gates[i-1]||{x:0,y:-1020,z:58}
    for(let j=1;j<16;j++){
      const f=j/16
      box(sea,prev.x+(x-prev.x)*f,8.18,-prev.y-(y-prev.y)*f,3,.2,12,white).rotation.y=-Math.atan2(x-prev.x,y-prev.y)
    }
    return arrows
  })
  // Keep the individual label textures out of the static batch.
  const signs=sea.children.filter(m=>m.material?.map)
  sea.remove(...signs);batch(sea);sea.add(...signs)
  return {sea,markers}
}
