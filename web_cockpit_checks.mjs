import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cockpit,readings} from './docs/cockpit.js'
import {Flight,clamp} from './docs/flight.js'

// Exercise the real Three.js hierarchy without requiring a GPU in CI.
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{
  get:(target,k)=>target[k]??(()=>{})
})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
globalThis.innerWidth=1280
globalThis.innerHeight=720
const renderer={autoClear:true,clearDepth(){},render(){assert.equal(this.autoClear,false)}}
const cabin=cockpit()
for(let kind=0;kind<5;kind++){
  const p=new Flight(0,kind)
  Object.assign(p,{v:100,z:1000,vs:-10,h:-1})
  const s=readings(p)
  assert.equal(s.heading,359)
  assert.equal(Math.round(s.ft),3281)
  assert.equal(Math.round(s.kt),194)
  assert.equal(s.fpm,-1968.5)
  assert.ok(s.speedMax>s.kt)
  cabin.render(renderer,p,[.1,-.1],kind===2)
  assert.ok(renderer.autoClear)
}
const p=new Flight()
const pad={id:'HOTAS One',index:0,axes:[0,0,0,1],buttons:[]}
const source=readFileSync('docs/app.js','utf8')
const poll=new Function('navigator','localStorage','dialog','deviceKey','clamp','p',
  'let stick=null,layout=null,synced=false,previous=[],keyboard=false,paused=false;'+
  source.slice(source.indexOf('function poll()'),source.indexOf('function hud()'))+';return poll')(
    {getGamepads:()=>[pad]},{getItem:()=>'[[0,0,1],[1,0,1],[2,0,1],[3,0,1]]'},()=>false,()=>'',clamp,p)
function advance(axes){
  pad.axes=axes
  const [r,e,y,brake,tr]=poll()
  for(let i=0;i<120;i++)p.step(1/120,[r,e,y,p.throttle,brake,tr])
  cabin.render(renderer,p,[0,0],false)
}
advance([0,0,0,1])
assert.equal(p.throttle,0)
const idle=cabin.throttle.rotation.x
advance([0,0,0,0])
advance([1,1,1,1])
assert.ok(cabin.stick.rotation.x>0 && cabin.stick.rotation.z<0 && cabin.grip.rotation.y<0)
assert.ok(cabin.throttle.rotation.x<idle)
assert.equal(readings(p).throttle,100)
advance([-1,-1,-1,0])
assert.ok(cabin.stick.rotation.x<0 && cabin.stick.rotation.z>0 && cabin.grip.rotation.y>0)
assert.equal(cabin.throttle.rotation.x,idle)
advance([0,0,0,0])
assert.ok(Math.abs(cabin.stick.rotation.z)<.001 && Math.abs(cabin.stick.rotation.x)<.001)
console.log('Cockpit instruments, controls and HOTAS sync OK')
