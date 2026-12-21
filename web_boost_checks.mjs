import assert from 'node:assert/strict'
import {Flight} from './docs/flight.js'
import {readFileSync} from 'node:fs'
const dt=1/120, input=[0,0,0,.6,false,0]
function fly(p,n){
  for(let i=0;i<n;i++)p.step(dt,input)
}
for(let kind=0;kind<5;kind++)for(const acro of [false,true]){
  const make=()=>{
    const p=new Flight(3,kind)
    p.check=()=>{} // isolate acceleration from random obstacles
    p.weather=0
    if(acro)p.toggle()
    return p
  }
  const p=make(),baseline=make()
  p.ignite();assert.equal(p.boost,0)
  fly(p,1);assert.ok(Math.abs(p.charge-(p.y+920))<1e-8)
  p.charge=499;fly(p,1);p.ignite();assert.equal(p.boost,0)
  fly(p,2);assert.equal(p.charge,500)
  fly(baseline,4)
  p.ignite();assert.equal(p.boost,3)
  fly(p,359);assert.ok(p.boost>0);p.ignite()
  fly(p,1);fly(baseline,360)
  assert.equal(p.boost,0);assert.equal(p.charge,0)
  assert.ok(p.v>baseline.v+5);assert.equal(p.done,'')
  fly(p,1);assert.ok(p.charge>0)
}
for(const m of [0,1,2]){
  const p=new Flight(m)
  fly(p,20);assert.equal(p.charge,0)
  p.charge=500;p.ignite();assert.equal(p.boost,0)
}
const src=readFileSync('docs/app.js','utf8')
const pad={id:'HOTAS One',index:0,axes:[0,0,0,0],buttons:Array.from({length:10},()=>({pressed:false}))}
const p=new Flight(3);p.charge=500
const build=new Function('navigator','p','localStorage','deviceKey','dialog',
  'let stick=null,layout=null,previous=[],keyboard=false,synced=false,paused=false,ui=0;'+
  src.slice(src.indexOf('function action('),src.indexOf('for(const [id,key]'))+
  src.slice(src.indexOf('function poll()'),src.indexOf('function hud()'))+';return {poll,action}')
const {poll,action}=build({getGamepads:()=>[pad]},p,{getItem:()=>null},()=>'',()=>false)
poll();pad.buttons[9].pressed=true;poll();assert.equal(p.boost,3)
p.boost=0;p.charge=500;poll();assert.equal(p.boost,0)
action('KeyZ');assert.equal(p.boost,3)
console.log('Boost checks passed')
import {exhaust,updateEffects,intensity} from './docs/boost-fx.js'
import {PerspectiveCamera} from './docs/three.module.min.js'
const flames=exhaust(),cam=new PerspectiveCamera()
for(const mesh of flames.children[0].children){
  mesh.geometry.computeBoundingBox()
  assert.ok(mesh.geometry.boundingBox.max.z>=4)
  assert.equal(mesh.geometry.attributes.color.itemSize,4)
}
for(let kind=0;kind<5;kind++)for(const portrait of [false,true]){
  const sim=new Flight(3,kind)
  for(const boost of [3,2.85,2,1,.2,0]){
    sim.boost=boost
    updateEffects(cam,flames,sim,portrait)
    assert.equal(flames.visible,kind>2&&boost>0&&boost<3)
    assert.equal(cam.fov,portrait?72+13*intensity(boost):56+18*intensity(boost))
  }
}
assert.equal(intensity(2),1)
assert.equal(intensity(0),0)
assert.equal(intensity(3),0)
const values=()=>({setTargetAtTime(v){this.value=v}})
const roar={gain:values()},filter={frequency:values()}
const audioCheck=new Function('audio','p','sources','roar','filter','intensity','boostDuration',
 'let view=0,muted=false;'+src.slice(src.indexOf('function mix('),src.indexOf('function reset('))+';return mix')
const mix=audioCheck({currentTime:0},p,[],roar,filter,intensity,3)
p.boost=2;mix(false);assert.ok(roar.gain.value>0)
mix(true);assert.equal(roar.gain.value,0)
p.boost=0;mix(false);assert.equal(roar.gain.value,0)
console.log('Boost effects checks passed')
