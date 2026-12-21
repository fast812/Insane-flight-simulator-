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
