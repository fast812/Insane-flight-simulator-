import assert from 'node:assert/strict'
import {aircraft} from './docs/aircraft.js'
import {Flight} from './docs/flight.js'
import {Vector3,Box3} from './docs/three.module.min.js'
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6)
for(let k=0;k<5;k++){
  const p=new Flight(0,k),m=aircraft(k)
  m.update(p)
  const ext=new Box3().setFromObject(m.root)
  near(ext.min.y,-1.4)
  assert.ok(ext.max.x/p.stats[4]>5.79&&ext.max.x/p.stats[4]<6.05)
  assert.ok(m.legs.every(l=>l.mesh.visible))
  assert.equal(m.hinges.filter(h=>h.type==='flap').length,2)
  assert.equal(m.hinges.filter(h=>h.type==='aileron').length,k===1?4:2)
  assert.equal(m.hinges.filter(h=>h.type==='rudder').length,k===4?2:1)
  m.root.traverse(o=>{
    if(o.isMesh)for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
  })
  p.targetFlap=30
  for(let i=0;i<360;i++){
    p.step(1/120,[1,1,1,0,1,0]);m.update(p)
    if(i===119)near(p.flap,10)
  }
  near(p.flap,30)
  for(const {mesh,axis,type,side} of m.hinges){
    const tail=new Vector3(0,0,1).applyQuaternion(mesh.quaternion)
    near(axis.clone().applyQuaternion(mesh.quaternion).distanceTo(axis),0)
    if(type==='flap'){near(mesh.quaternion.w,Math.cos(Math.PI/12));assert.ok(tail.y<-.4)}
    if(type==='aileron')assert.ok(tail.y*side>.25)
    if(type==='elevator')assert.ok(tail.y>.35)
    if(type==='rudder')assert.ok(tail.x>.3)
  }
  p.r=p.e=p.rudder=p.flap=p.gear=0;m.update(p)
  for(const {mesh} of m.hinges)near(mesh.quaternion.w,1)
  assert.ok(m.legs.every(l=>!l.mesh.visible))
}
console.log('Five models: mesh, hinge, control direction, flap travel and landing gear checks passed')
