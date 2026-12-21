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
  fly(p,dt);assert.equal(p.volley.live.length,3)
  const m=p.volley.live[0],initial=m.y
  assert.ok(initial>p.y)
  fly(p,.5);assert.ok(m.y<initial)
  p.x=17
  fly(p,.8)
  assert.ok(m.locked);assert.equal(m.x,17)
  fly(p,1.4);assert.ok(p.done);assert.equal(p.score,0)
}
for(let pat=0;pat<5;pat++)for(const [time,count] of [[2,3],[20,4],[40,5],[60,6],[100,6]]){
  const p=start()
  p.volley.bag=[pat];p.t=time;fly(p,dt)
  const v=p.volley
  assert.equal(v.live.length,count)
  assert.ok(v.next-p.t<=3.6)
  const shots=v.live.slice()
  assert.ok(new Set(shots.map(m=>m.x+','+m.z)).size===count)
  for(let n=0;n<240&&!shots.every(m=>m.locked);n++)p.step(dt,input)
  assert.ok(shots.every(m=>m.locked))
  assert.equal(p.done,'')
  const lanes=shots.map(m=>[m.x,m.z])
  p.z+=40
  for(let n=0;n<240&&v.live.length;n++)p.step(dt,input)
  assert.deepEqual(shots.map(m=>[m.x,m.z]),lanes)
  assert.equal(p.done,'')
  assert.equal(v.evaded,count);assert.equal(p.score,count*1000);assert.equal(p.charge,10)
}
const sim=start()
sim.charge=100;sim.ignite()
const patterns=new Set()
for(let n=0;n<120*120;n++){
  const v=sim.volley
  if(v.wave>0&&v.wave<=5)patterns.add(v.pattern)
  if(v.live.length&&v.live.every(m=>m.locked))sim.z=v.live[0].z>60?30:95
  sim.step(dt,input)
  assert.equal(sim.done,'')
}
assert.equal(patterns.size,5)
assert.ok(sim.volley.evaded>160)
assert.equal(sim.rows.size,0)
assert.equal(sim.charge,100)
sim.simulationDelta(10);sim.focusNow()
assert.equal(sim.focus,2)
assert.ok(Math.abs(sim.simulationDelta(.1)-.035)<1e-8)
console.log('Five attack patterns and two-minute flight passed',sim.volley.wave,sim.volley.evaded)

// Exercise normal flight controls, including at the fastest late-game pace.
for(const time of [2,90])for(let kind=0;kind<5;kind++){
  const p=new Flight(4,kind)
  p.t=time;p.weather=0;p.volley.bag=[0]
  for(let n=0;n<400&&!p.done&&!p.volley.evaded;n++){
    const pull=p.volley.live[0]?.locked?1:0
    p.step(dt,[0,pull,0,.5,false,0])
  }
  assert.equal(p.done,'');assert.ok(p.volley.evaded>=3)
}
console.log('Normal flight pitch-input dodges passed')
