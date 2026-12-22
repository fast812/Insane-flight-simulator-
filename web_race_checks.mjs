import assert from 'node:assert/strict'
import {Flight,clamp,rad} from './docs/flight.js'
import {gates,clock,Race} from './docs/race.js'

const records=new Map()
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)}
assert.equal(clock(61005),'01:01.005')
function trial(interval,miss=-1){
  const race=new Race(0),p={}
  for(const [i,g] of gates.entries()){
    Object.assign(p,{x:g.x+(miss===i?80:0),y:g.y+1,z:g.z,t:4+i*interval})
    race.step(p,.01,p.x,g.y-1,p.z)
    if(p.done)break
  }
  return race
}
for(let i=0;i<gates.length;i++)assert.ok(!trial(5,i).finished)
assert.equal(records.size,0)
assert.equal(trial(8).ms,72000)
assert.equal(trial(9).best,72000)
assert.equal(trial(7).best,63000)
assert.equal(new Race(1).best,null)
assert.equal(new Race(0).ms,0)
assert.equal(new Race(0).best,63000)
records.clear()
// Fly each aircraft using only stick, rudder and throttle inputs.
for(let kind=0;kind<5;kind++){
  const p=new Flight(5,kind)
  const axis=x=>clamp(x,-1,1)
  for(let i=0;i<18000&&!p.done;i++){
    const g=gates[p.race.next],dy=Math.max(40,g.y-p.y)
    const heading=Math.atan2(g.x-p.x,dy)/rad
    const pitch=Math.atan2(g.z-p.z,dy)/rad
    const throttle=clamp((2.2+(46-p.v)*.6)/p.stats[2])
    p.step(1/120,[0,axis((pitch-p.pitch)*.22+pitch/(24*p.stats[3])),axis((heading-p.h)*.4),throttle,false,0])
  }
  assert.ok(p.race.finished,JSON.stringify([kind,p.done,p.x,p.y,p.z,p.v]))
  assert.equal(new Flight(5,kind).race.best,p.race.ms)
  console.log(p.stats[0],clock(p.race.ms))
}
localStorage.setItem=()=>{throw Error('storage unavailable')}
assert.ok(trial(1).unavailable)
