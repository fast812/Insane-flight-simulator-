import assert from 'node:assert/strict'
import {Flight} from './docs/flight.js'
import {readFileSync} from 'node:fs'
for(const fps of [24,30,60,120,144]){
  const sim=new Flight(3)
  const advance=n=>{
    let total=0
    for(let i=0;i<n;i++)total+=sim.simulationDelta(1/fps)
    return total
  }
  advance(fps*10-1);sim.focusNow();assert.equal(sim.focus,0)
  advance(1);sim.focusNow();assert.equal(sim.focus,1.5)
  sim.charge=100;sim.ignite()
  const delta=advance(fps*1.5)
  assert.ok(Math.abs(delta-.525)<1e-8)
  assert.equal(sim.focus,0)
  assert.ok(sim.focusCharge<1e-8)
  assert.equal(sim.boost,3)
  advance(fps*10);sim.focusNow();assert.equal(sim.focus,1.5)
}
for(const mode of [0,1,2]){
  const sim=new Flight(mode)
  for(let i=0;i<120;i++)sim.simulationDelta(.1)
  sim.focusNow();assert.equal(sim.focus,0);assert.equal(sim.focusCharge,0)
}
const src=readFileSync('docs/app.js','utf8')
const pad={id:'HOTAS One',index:0,axes:[0,0,0,0],buttons:Array.from({length:11},()=>({pressed:false}))}
const build=new Function('navigator','p','localStorage','deviceKey','dialog',
  'let stick=null,layout=null,previous=[],keyboard=false,synced=false,paused=false,ui=0,keys=new Set(),last=0,elapsed=0,frames=0,acc=0,fps=0;'+
  src.slice(src.indexOf('function action('),src.indexOf('for(const [id,key]'))+
  src.slice(src.indexOf('function poll()'),src.indexOf('function hud()'))+
  src.slice(src.indexOf('function frame('),src.indexOf('  ui-=dt'))+'}return {poll,action,frame}')
const p=new Flight(3)
const {poll,action,frame}=build({getGamepads:()=>[pad]},p,{getItem:()=>null},()=>'',()=>false)
action('KeyP');frame(50);assert.equal(p.focusCharge,0)
p.focusCharge=10;action('KeyQ');assert.equal(p.focus,0)
action('KeyP');action('KeyQ');assert.equal(p.focus,1.5)
action('KeyP');frame(100);assert.equal(p.focus,1.5)
action('KeyP')
p.simulationDelta(1.5);p.focusCharge=10
pad.buttons[10].pressed=true;poll();assert.equal(p.focus,1.5)
p.simulationDelta(1.5);p.focusCharge=10;poll();assert.equal(p.focus,0)
console.log('Focus timing, mode, pause and input checks passed')
