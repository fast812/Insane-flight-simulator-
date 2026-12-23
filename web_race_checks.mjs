import assert from 'node:assert/strict'
import {Flight,clamp,rad} from './docs/flight.js'
import {courses,clock,Race,raceWind} from './docs/race.js'

import {readFileSync} from 'node:fs'
import * as T from './docs/three.module.min.js'
import {buildTrack} from './docs/race-track.js'

const gates=courses[0].gates
const records=new Map()
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)}
assert.equal(clock(61005),'01:01.005')
function trial(interval,miss=-1){
  const race=new Race(0,courses[0],false),p={}
  for(const [i,g] of gates.entries()){
    Object.assign(p,{x:g.x+(miss===i?80:0),y:g.y+1,z:g.z,t:4+i*interval})
    race.step(p,.01,p.x,g.y-1,p.z)
    if(p.done)break
  }
  return race
}
for(let i=0;i<gates.length;i++)assert.ok(!trial(5,i).finished)
assert.equal(records.size,0)
// Legacy times have no path. Keep them, even if the first replay is slower.
records.set('skybound.azure.v1.0','70000')
assert.equal(trial(8).best,70000)
assert.equal(new Race(0,courses[0],false).ghost.duration,72000)
trial(5,3)
assert.equal(new Race(0,courses[0],false).ghost.duration,72000)
assert.equal(trial(9).best,70000)
assert.equal(new Race(0,courses[0],false).ghost.duration,72000)
assert.equal(trial(7).best,63000)
assert.equal(new Race(1,courses[0],false).best,null)
assert.equal(new Race(0,courses[0],false).ms,0)
assert.equal(new Race(0,courses[0],false).best,63000)
assert.equal(new Race(0,courses[0],false).ghost.duration,63000)
assert.equal(new Race(1,courses[0],false).ghost.duration,null)
assert.equal(new Race(0,courses[1]).ghost.duration,null)
records.clear()
for(const course of courses){
  const samples=[]
  for(let y=-740;y<course.gates.at(-1).y;y+=20)samples.push(raceWind(course,y))
  for(const k of ['cross','along','lift']){
    assert.ok(samples.some(v=>v[k]>.25)&&samples.some(v=>v[k]<-.25))
  }
  for(const acro of [false,true]){
    const windy=new Flight(5,4,course),calm=new Flight(5,4,course,false)
    if(acro){windy.toggle();calm.toggle()}
    const input=[0,0,0,.5,false,0]
    const wind=raceWind(course,windy.y)
    windy.step(1/120,input);calm.step(1/120,input)
    assert.deepEqual(windy.airflow,wind)
    assert.equal(calm.airflow,null)
    assert.ok(Math.abs(windy.x-calm.x)>1e-6)
    assert.ok(Math.abs(windy.y-calm.y)>1e-6)
    assert.ok(Math.abs(windy.z-calm.z)>1e-6)
    const retry=new Flight(5,4,course)
    retry.t=31
    retry.step(1/120,input)
    assert.deepEqual(retry.airflow,wind)
  }
}
// Fly each aircraft using only stick, rudder and throttle inputs.
for(const windy of [false,true])for(const useBoost of [false,true])for(const course of courses)for(let kind=0;kind<5;kind++){
  const p=new Flight(5,kind,course,windy)
  const axis=x=>clamp(x,-1,1)
  for(let i=0;i<18000&&!p.done;i++){
    if(useBoost&&p.race.next===course.gates.length-1&&p.charge)p.ignite()
    const g=course.gates[p.race.next],dy=Math.max(40,g.y-p.y)
    const heading=Math.atan2(g.x-p.x,dy)/rad
    const pitch=Math.atan2(g.z-p.z,dy)/rad
    const throttle=clamp((2.2+(46-p.v)*.6)/p.stats[2])
    p.step(1/120,[0,axis((pitch-p.pitch)*.22+pitch/(24*p.stats[3])),axis((heading-p.h)*.4),throttle,false,0])
  }
  assert.ok(p.race.finished,JSON.stringify([kind,p.done,p.x,p.y,p.z,p.v]))
  assert.equal(p.charge,useBoost?0:100)
  assert.equal(p.boost,0)
  const retry=new Flight(5,kind,course,windy).race
  assert.equal(retry.best,p.race.ms)
  assert.equal(retry.ghost.duration,p.race.ms)
  assert.equal(retry.ghost.sample(0).y,course.gates[0].y)
  assert.equal(retry.ghost.sample(p.race.ms).y,course.gates.at(-1).y)
  console.log(useBoost?'Boost':'Normal',course.name,p.stats[0],clock(p.race.ms))
}
assert.equal(records.size,4*5*courses.length)
assert.ok(records.has('skybound.azure.v1.0'))
// Use the game's geometry builders and a minimal canvas stand-in.
const sceneSource=readFileSync('docs/scene.js','utf8')
const helpers=new Function('T','scene',sceneSource.slice(sceneSource.indexOf('const cube='),sceneSource.indexOf('const dome='))+
  'return [group,box,batch,cone]')(T,new T.Scene())
const buttons=[]
globalThis.document={createElement:tag=>tag==='canvas'?{getContext:()=>({fillRect(){},fillText(){}})}:{style:{setProperty(){}}}}
const app=readFileSync('docs/app.js','utf8')
const menu={raceWind:{},routes:{replaceChildren(){buttons.length=0},append:b=>buttons.push(b)},racePlane:{},courseMenu:{close(){}}}
const picker=new Function('courses','Race','clock','FLEET','p','$','show',
  'let selectedCourse=courses[0],selectedWind=true,mode;function reset(m){mode=m}'+
  app.slice(app.indexOf('function chooseCourse('),app.indexOf('function reset('))+
  'return {chooseCourse,state:()=>[mode,selectedCourse]}')(courses,Race,clock,[['Trainer']],{kind:0},id=>menu[id],()=>{})
picker.chooseCourse()
assert.equal(buttons.length,courses.length)
assert.ok(buttons[0].innerHTML.includes('해풍'))
menu.raceWind.checked=false
menu.raceWind.onchange()
assert.ok(buttons.every(b=>b.innerHTML.includes('무풍')))
for(const [i,course] of courses.entries()){
  assert.ok(buttons[i].innerHTML.includes(course.name))
  buttons[i].onclick()
  assert.deepEqual(picker.state(),[5,course])
  const {sea,markers}=buildTrack(...helpers,course)
  assert.equal(markers.length,course.gates.length)
  const signs=sea.children.filter(m=>m.material?.map)
  assert.equal(signs.length,course.gates.length)
  course.gates.forEach((gate,j)=>{
    assert.equal(signs[j].position.x,gate.x)
    assert.equal(signs[j].position.z,-gate.y)
  })
}
console.log('Course picker and 3D gate placement passed')
// The ghost follows race time, not wall time. Test overlap, pause, and hiding.
const hero=new T.Group(),cam=new T.PerspectiveCamera()
const render=new Function('T','hero','cam','group','clamp',
  sceneSource.slice(sceneSource.indexOf('const ghostPaint='),sceneSource.indexOf('let model,kind='))+
  'return p=>{drawGhost(p);return rival}')(T,hero,cam,helpers[0],clamp)
const player=new Flight(5,0,courses[0],false),race=player.race
assert.equal(render(player).visible,false)
race.start=0
race.ms=1350
const before=render(player).position.clone()
assert.ok(render(player).visible)
assert.ok(render(player).position.equals(before))
hero.position.copy(before)
assert.equal(render(player).visible,false)
hero.position.set(0,0,0)
race.ghost.enabled=false
assert.equal(render(player).visible,false)
race.ghost.enabled=true
race.ms=race.ghost.duration+1
assert.equal(render(player).visible,false)
assert.equal(render(new Flight()).visible,false)
records.set(race.ghost.key,'invalid')
assert.equal(new Race(0,courses[0],false).ghost.duration,null)
assert.equal(new Race(0,courses[0],false).best,race.best)
localStorage.setItem=()=>{throw Error('storage unavailable')}
const denied=trial(1)
assert.ok(denied.unavailable&&denied.ghost.failed&&denied.finished)
console.log('Ghost replay, rendering, record protection and storage fallback passed')
