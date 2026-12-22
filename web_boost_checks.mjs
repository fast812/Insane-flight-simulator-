import {canyon} from './docs/canyon.js'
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
  fly(p,1);assert.equal(p.charge,0)
  p.charge=90;fly(p,1);p.ignite();assert.equal(p.boost,0)
  fly(p,2);assert.equal(p.charge,90);p.charge=100
  fly(baseline,4)
  p.ignite();assert.equal(p.boost,3)
  fly(p,359);assert.ok(p.boost>0);p.ignite()
  fly(p,1);fly(baseline,360)
  assert.equal(p.boost,0);assert.equal(p.charge,0)
  assert.ok(p.v>baseline.v+5);assert.equal(p.done,'')
  fly(p,1);assert.equal(p.charge,0)
}
// Race has one full tank from spawn, with no focus or checkpoint rewards.
import {courses} from './docs/race.js'
for(const course of courses)for(let kind=0;kind<5;kind++){
  const sim=new Flight(5,kind,course),base=new Flight(5,kind,course)
  assert.equal(sim.charge,100)
  sim.ignite()
  fly(sim,120)
  assert.ok(Math.abs(sim.boost-2)<1e-8)
  sim.ignite()
  fly(sim,240);fly(base,360)
  assert.equal(sim.done,'')
  assert.ok(sim.v>base.v+5)
  assert.equal(sim.boost,0)
  assert.equal(sim.charge,0)
  sim.ignite()
  assert.equal(sim.boost,0)
  sim.simulationDelta(12);sim.focusNow()
  assert.equal(sim.focus,0)
  assert.equal(new Flight(5,kind,course).charge,100)
}
for(const m of [0,1,2]){
  const p=new Flight(m)
  fly(p,20);assert.equal(p.charge,0)
  p.charge=100;p.ignite();assert.equal(p.boost,0)
}
const src=readFileSync('docs/app.js','utf8')
const pad={id:'HOTAS One',index:0,axes:[0,0,0,0],buttons:Array.from({length:10},()=>({pressed:false}))}
const p=new Flight(3);p.charge=100
const build=new Function('navigator','p','localStorage','deviceKey','dialog',
  'let stick=null,layout=null,previous=[],keyboard=false,synced=false,paused=false,ui=0,keys=new Set();'+
  src.slice(src.indexOf('function action('),src.indexOf('for(const [id,key]'))+
  src.slice(src.indexOf('function poll()'),src.indexOf('function hud()'))+';return {poll,action}')
const {poll,action}=build({getGamepads:()=>[pad]},p,{getItem:()=>null},()=>'',()=>false)
poll();pad.buttons[8].pressed=true;poll();assert.equal(p.boost,3)
p.boost=0;p.charge=100;poll();assert.equal(p.boost,0)
action('KeyZ');assert.equal(p.boost,3)
const race=new Flight(5)
const controls=build({getGamepads:()=>[pad]},race,{getItem:()=>null},()=>'',()=>false)
controls.action('KeyP')
controls.action('KeyZ')
assert.equal(race.charge,100)
controls.action('KeyP')
pad.buttons[8].pressed=false;controls.poll()
pad.buttons[8].pressed=true;controls.poll()
assert.equal(race.boost,3)
fly(race,360)
controls.action('KeyZ')
assert.equal(race.boost,0)
const panel={}
const element=id=>panel[id]??={classList:{toggle(){}},style:{}}
const gaugeHud=new Function('p','$','document','paused','boostMax','boostDuration','focusDelay',
  src.slice(src.indexOf("  const gauge=$('boost')"),src.indexOf("  let bend=")))
const showGauge=sim=>gaugeHud(sim,element,{body:element('body')},false,100,3,10)
showGauge(race)
assert.ok(panel.boost.disabled&&panel.focus.hidden)
assert.equal(panel.fill.style.transform,'scaleX(0)')
const fresh=new Flight(5)
showGauge(fresh)
assert.ok(!panel.boost.hidden&&!panel.boost.disabled&&panel.focus.hidden)
assert.equal(panel.fill.style.transform,'scaleX(1)')
fresh.done='finished';fresh.ignite();showGauge(fresh)
assert.ok(panel.boost.hidden&&fresh.charge===100)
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

// Use fixed gate geometry so the normal and close passes are deterministic.
function gate(sim,edge=25,bank=0){
  const y=sim.y+20
  sim.x=canyon(y)[0]
  sim.obstacle=i=>({y:y+200*(i-sim.i),boxes:[[sim.x+edge+5,y,56,5,6,60,0]]})
  sim.acro=bank!==0;sim.bank=bank
  const before=sim.charge
  sim.y=y;sim.check(y-1,dt)
  assert.equal(sim.charge,before)
  if(sim.done)return
  sim.bank=0
  sim.y=y+15;sim.check(y+14,dt)
  assert.equal(sim.done,'')
}
for(let kind=0;kind<5;kind++){
  const normal=new Flight(3,kind)
  for(let n=1;n<=10;n++){
    gate(normal)
    assert.equal(normal.charge,n*10)
  }
  normal.ignite();gate(normal,7)
  assert.equal(normal.charge,0)
  const skill=new Flight(3,kind)
  gate(skill,7);assert.equal(skill.charge,30)
  gate(skill,25,-80);assert.equal(skill.charge,60)
  gate(skill,7,180);assert.equal(skill.charge,90)
  gate(skill,25,90);assert.equal(skill.charge,100)
  gate(skill);assert.equal(skill.charge,100)
  const crash=new Flight(3,kind)
  gate(crash,0)
  assert.ok(crash.done);assert.equal(crash.charge,0)
}
console.log('Gate boost rewards passed')
