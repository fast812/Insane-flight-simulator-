import {cliffX} from './docs/canyon.js'
import assert from 'node:assert/strict'
import {Flight} from './docs/flight.js'

function check(p){
  p.check(p.y,1/120)
  return p.done
}

for(let kind=0;kind<5;kind++){
  for(const [mode,width] of [[1,68],[2,60],[3],[4]]){
    for(const side of [-1,1]){
      const p=new Flight(mode,kind)
      const edge=p.endless?cliffX(p.y,p.z+1.4,side):side*width
      p.x=edge-side*3.9*p.stats[4]
      p.bank=side*65
      assert.equal(check(p),'','banked wing clears wall')
      p.bank=0
      assert.match(check(p),/벽 충돌/,'level wing hits wall')
    }
  }
}

for(const kind of [3,4]){
  // First EXPERT obstacle starts at x=-15 and y=-690.
  const p=new Flight(1,kind)
  p.x=-19
  p.y=-690
  assert.equal(check(p),'','nose clears and swept tip has not arrived yet')
  p.y=-686
  assert.equal(check(p),'장애물 충돌','swept tip reaches barrier')
  const q=new Flight(1,kind)
  q.x=68-5.8*q.stats[4]
  assert.equal(check(q),'','allow grazing painted tip')
  q.x+=.5
  assert.match(check(q),/벽 충돌/)
  const r=new Flight(3,kind)
  r.obstacle=()=>({y:-920,boxes:[[0,-920,62,10,2,.15,Math.PI/4]]})
  r.bank=45
  assert.equal(check(r),'','wing parallel to rotating blade')
  r.bank=-45
  assert.equal(check(r),'장애물 충돌','wing across rotating blade')
}
console.log('All web collision checks passed')
