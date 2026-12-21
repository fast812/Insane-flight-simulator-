import assert from 'node:assert/strict'
import {Flight} from './docs/flight.js'
import {canyon,cliffX,strata} from './docs/canyon.js'

const p=new Flight(3)
assert.equal(p.volley,null)
let previous=-920
for(let i=0;i<400;i++){
  p.i=i;p.extend()
  const row=p.rows.get(i)
  assert.ok(Math.abs(row.y-previous-1.15*(240-65*Math.min(1,i/45)))<1e-8)
  previous=row.y
  for(const phase of [-Math.PI/2,Math.PI/2]){
    row.phase=phase
    const {x,boxes}=p.obstacle(i)
    const [left,right]=boxes
    const lo=left[0]+left[3],hi=right[0]-right[3]
    assert.ok(Math.abs((lo+hi)/2-x)<1e-8)
    for(let j=0;j<=8;j++){
      const y=row.y+row.depth*(j/4-1)
      const [cx]=canyon(y)
      assert.ok(lo<=cx-8.99&&hi>=cx+8.99)
      for(const z of strata.slice(0,-1)){
        assert.ok(lo>cliffX(y,z,-1)&&hi<cliffX(y,z,1))
        assert.ok(lo-120<cliffX(y,z,-1)&&hi+120>cliffX(y,z,1))
      }
    }
  }
  assert.ok(p.rows.size<=10)
}
console.log('400 Endless gates: spacing, center clearance and wall coverage passed')

// Isolate lateral steering and scoring by flying static tunnels.
const limit=x=>Math.max(-1,Math.min(x,1))
for(let kind=0;kind<5;kind++){
  const sim=new Flight(3,kind)
  sim.weather=0
  for(let i=0;i<120*80;i++){
    sim.rows.get(sim.i).kind=0
    const a=Math.max(95,sim.v*2.3)
    const turn=Math.atan2(canyon(sim.y+a)[0]-sim.x,a)*180/Math.PI-sim.h
    const roll=limit((limit(turn*2.5/49)*49-sim.bank)*.035)
    sim.step(1/120,[roll,limit((54-sim.z)*.027-sim.vs*.065),limit(turn*.08),limit(.41+(46-sim.v)*.09),false,0])
    assert.equal(sim.done,'')
  }
  assert.ok(sim.i>=10&&sim.charge===100)
}
console.log('Five aircraft passed turning and gate scoring tests')
