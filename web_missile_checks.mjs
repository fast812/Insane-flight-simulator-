import assert from 'node:assert/strict'
import {Flight} from './docs/flight.js'

const dt=1/120
function run(p,seconds,dodge=false){
  for(let j=0;j<Math.round(seconds/dt)&&!p.done;j++){
    p.t+=dt
    if(dodge&&p.pursuit.live.some(m=>m.locked))p.x=Math.min(16,p.x+10*dt)
    p.pursuit.step(p,dt,0)
  }
}
for(let mode=0;mode<4;mode++)assert.equal(new Flight(mode).pursuit,null)
for(let kind=0;kind<5;kind++){
  const p=new Flight(4,kind)
  assert.equal(p.total,Infinity)
  p.body.pose(0,0,0)
  run(p,15-dt);assert.equal(p.pursuit.live.length,0)
  run(p,dt);assert.equal(p.pursuit.live.length,1)
  run(p,6);assert.ok(p.done);assert.equal(p.score,0)
  const q=new Flight(4,kind)
  run(q,22,true);assert.equal(q.done,'');assert.equal(q.score,1000)
  assert.equal(q.pursuit.live.length,0)
}
for(const [seconds,count] of [[15,1],[46,2],[91,3]]){
  const p=new Flight(4)
  p.t=seconds;run(p,dt)
  assert.equal(p.pursuit.live.length,count)
  p.charge=100;p.ignite()
  const before=p.pursuit.nearest(p).d
  run(p,3);assert.ok(p.pursuit.nearest(p).d>before)
  p.boost=0;run(p,5)
  assert.equal(p.score,count*1000)
  assert.equal(p.pursuit.live.length,0)
}
const trap=new Flight(4)
trap.rows.set(0,[-960,0,24,0,0])
trap.pursuit.live.push({x:52,y:-991,z:58,age:0,locked:true})
run(trap,.2);assert.equal(trap.score,2000)
assert.equal(trap.pursuit.bursts.length,1)
run(trap,1);assert.equal(trap.pursuit.bursts.length,0);assert.equal(trap.score,2000)

// Fly through a long deterministic corridor with real physics and gate checks.
const sim=new Flight(4)
sim.weather=0;sim.toggle()
let ticks=0
for(let frame=0;frame<120*110;frame++){
  for(const row of sim.rows.values()){row[1]=0;row[3]=0}
  if(frame===15*120){
    assert.ok(sim.charge>=20)
    sim.focusNow()
    sim.charge=100 // isolate combined skills on first wave
  }
  if(frame===16*120)assert.ok(sim.focus>0)
  if(sim.pursuit.live.length&&sim.charge===100)sim.ignite()
  ticks+=sim.simulationDelta(dt)
  while(ticks>=dt){
    sim.step(dt,[0,0,0,.56,false,0])
    ticks-=dt
  }
  assert.equal(sim.done,'')
  if(sim.pursuit.evaded===1)break
}
assert.ok(sim.i>=3);assert.equal(sim.pursuit.evaded,1)
console.log('Missile checks passed')
