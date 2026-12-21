import {canyon,cliffX} from './docs/canyon.js'
import {patterns as formations} from './docs/volley.js?v=14'
import assert from 'node:assert/strict'
import {Flight} from './docs/flight.js'

const dt=1/120,input=[0,0,0,.5,false,0]
function start(kind=0){
  const p=new Flight(4,kind)
  p.weather=0;p.toggle()
  p.obstacle=()=>assert.fail('No gates in Missile mode')
  assert.equal(p.rows.size,0)
  return p
}
function fly(p,seconds){
  for(let n=0;n<Math.round(seconds/dt)&&!p.done;n++)p.step(dt,input)
}
for(let mode=0;mode<4;mode++)assert.equal(new Flight(mode).volley,null)
assert.ok(new Flight(3).rows.size>0)
for(let kind=0;kind<5;kind++){
  const p=start(kind)
  fly(p,2-dt);assert.equal(p.volley.live.length,0)
  fly(p,dt);assert.equal(p.volley.live.length,6)
  const m=p.volley.live[0],initial=m.y
  assert.ok(initial>p.y)
  fly(p,.5);assert.ok(m.y<initial)
  p.x=17
  for(let j=0;j<96;j++){
    p.x=canyon(p.y)[0]+17
    p.step(dt,input)
  }
  assert.ok(m.locked);assert.ok(m.lane>0)
  const lane=m.lane
  fly(p,.12);assert.equal(m.lane,lane)
  const hit=start(kind)
  hit.volley.live=[{y:hit.y+1,lane:0,z:hit.z+1.4,speed:120,locked:true}]
  fly(hit,dt);assert.ok(hit.done.includes('미사일'));assert.equal(hit.score,0)
}
for(let pat=0;pat<formations.length;pat++)for(let second=pat+1;second<formations.length;second++)
for(const [time,count] of [[2,6],[20,8],[40,10],[60,12],[100,12]]){
  const p=start()
  p.volley.bag=[pat,second];p.t=time;fly(p,dt)
  const v=p.volley
  assert.equal(v.live.length,count)
  assert.ok(v.next-p.t<=3.6)
  const shots=v.live.slice()
  assert.deepEqual(new Set(shots.map(m=>m.type)),new Set([pat,second]))
  assert.equal(shots.filter(m=>m.group===1).length,count/2)
  assert.ok(Math.max(...shots.map(m=>m.lane))-Math.min(...shots.map(m=>m.lane))>1.5)
  assert.ok(new Set(shots.map(m=>m.x+','+m.z)).size===count)
  for(let n=0;n<240&&!shots.every(m=>m.locked);n++)p.step(dt,input)
  assert.ok(shots.every(m=>m.locked))
  assert.equal(p.done,'')
  for(const a of shots)for(const b of shots){
    if(a!==b)assert.ok(Math.abs(a.lane-b.lane)>=.125||Math.abs(a.z-b.z)>=4)
  }
  const lanes=shots.map(m=>[m.lane,m.z])
  p.z+=40
  for(let n=0;n<240&&v.live.length;n++)p.step(dt,input)
  assert.deepEqual(shots.map(m=>[m.lane,m.z]),lanes)
  assert.equal(p.done,'')
  assert.equal(v.evaded,count);assert.equal(p.score,count*1000);assert.equal(p.charge,10)
}
const sim=start()
sim.charge=100;sim.ignite()
const patterns=new Set()
for(let n=0;n<120*120;n++){
  const v=sim.volley
  if(v.wave>0&&v.wave<=4)for(const shot of v.live)patterns.add(shot.type)
  if(v.live.length&&v.live.every(m=>m.locked))sim.z=v.live[0].z>60?30:95
  sim.x=canyon(sim.y)[0]
  sim.step(dt,input)
  for(const m of v.live){
    assert.ok(m.x>cliffX(m.y,m.z,-1)&&m.x<cliffX(m.y,m.z,1))
  }
  assert.equal(sim.done,'')
}
assert.equal(patterns.size,formations.length)
assert.ok(sim.volley.evaded>320)
assert.equal(sim.rows.size,0)
assert.equal(sim.charge,100)
sim.simulationDelta(10);sim.focusNow()
assert.equal(sim.focus,2)
assert.ok(Math.abs(sim.simulationDelta(.1)-.035)<1e-8)
console.log('Eight attack patterns and two-minute flight passed',sim.volley.wave,sim.volley.evaded)

// Exercise normal flight controls, including at the fastest late-game pace.
for(const time of [2,90])for(let kind=0;kind<5;kind++){
  const p=new Flight(4,kind)
  p.t=time;p.weather=0;p.volley.bag=[0,2]
  for(let n=0;n<400&&!p.done&&!p.volley.evaded;n++){
    const pull=p.volley.live[0]?.locked?1:0
    p.step(dt,[0,pull,0,.5,false,0])
  }
  assert.equal(p.done,'');assert.ok(p.volley.evaded>=6)
}
console.log('Normal flight pitch-input dodges passed')

// Isolate terrain from volleys: altitude alone cannot avoid the first turn.
for(const z of [20,58,130]){
  const p=start()
  p.volley.next=Infinity;p.z=z
  fly(p,10)
  assert.ok(p.done.includes('벽 충돌'))
}
const limit=x=>Math.max(-1,Math.min(x,1))
for(let k=0;k<5;k++){
  const p=new Flight(4,k)
  p.volley.next=Infinity;p.weather=0
  let left=false,right=false
  for(let i=0;i<120*100;i++){
    const a=Math.max(95,p.v*2.3)
    const turn=Math.atan2(canyon(p.y+a)[0]-p.x,a)*180/Math.PI-p.h
    const roll=limit((limit(turn*2.5/49)*49-p.bank)*.035)
    p.step(dt,[roll,limit((58-p.z)*.027-p.vs*.065),limit(turn*.08),limit(.41+(46-p.v)*.09),false,0])
    assert.equal(p.done,'')
    left||=p.x< -90;right||=p.x>90
  }
  assert.ok(left&&right)
}
console.log('Canyon turns and wall checks passed')

import {canyonMesh} from './docs/canyon-mesh.js'
for(let base=-1360;base<7000;base+=340){
  const g=canyonMesh(base).geometry
  const p=g.attributes.position
  for(let i=0;i<p.count;i+=3){
    const avg=f=>(p[f](i)+p[f](i+1)+p[f](i+2))/3
    const x=avg('getX'),z=avg('getY'),y=-avg('getZ')
    if(z>9&&z<157){
      const diff=Math.min(...[-1,1].map(k=>Math.abs(cliffX(y,z,k)-x)))
      assert.ok(diff<.001,JSON.stringify({diff,x,z,y}))
    }
  }
  g.dispose()
}
console.log('Mesh and wall collision surfaces match')
