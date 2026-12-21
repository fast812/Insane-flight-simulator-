import assert from 'node:assert/strict'
import {Flight} from './docs/flight.js'

const dt=1/120
const input=[0,0,0,.5,false,0]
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
  fly(p,3-dt);assert.equal(p.volley.live.length,0)
  fly(p,dt);assert.equal(p.volley.live.length,1)
  const m=p.volley.live[0],initial=m.y
  assert.ok(initial>p.y)
  fly(p,.5);assert.ok(m.y<initial)
  fly(p,3);assert.ok(p.done);assert.equal(p.score,0)
  const q=start(kind)
  fly(q,3)
  const shot=q.volley.live[0],lane=shot.x
  q.x+=17;fly(q,3)
  assert.equal(shot.x,lane);assert.equal(q.done,'')
  assert.equal(q.score,1000);assert.equal(q.charge,10)
  assert.equal(q.volley.live.length,0)
}
for(const [time,count] of [[3,1],[25,2],[60,3]]){
  const p=start()
  p.t=time;fly(p,dt)
  assert.equal(p.volley.live.length,count)
  p.z+=4;fly(p,3)
  assert.equal(p.done,'')
  assert.equal(p.score,count*1000+500)
  assert.equal(p.charge,30)
}
const sim=start()
sim.charge=100;sim.ignite()
for(let n=0;n<120*120;n++){
  if(sim.volley.live.length)sim.x=sim.volley.live[0].x>0?-30:30
  sim.step(dt,input)
  assert.equal(sim.done,'')
}
assert.ok(sim.volley.evaded>40)
assert.equal(sim.rows.size,0)
assert.equal(sim.charge,100)
sim.simulationDelta(10);sim.focusNow()
assert.equal(sim.focus,2)
assert.ok(Math.abs(sim.simulationDelta(.1)-.035)<1e-8)
console.log('Head-on volleys and two-minute gate-free flight passed')
