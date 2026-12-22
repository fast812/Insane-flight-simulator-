import assert from 'node:assert/strict'
import {Flight,clamp,rad} from './docs/flight.js'
import {courses,clock,Race} from './docs/race.js'

import {readFileSync} from 'node:fs'
import * as T from './docs/three.module.min.js'
import {buildTrack} from './docs/race-track.js'

const gates=courses[0].gates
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
for(const course of courses)for(let kind=0;kind<5;kind++){
  const p=new Flight(5,kind,course)
  const axis=x=>clamp(x,-1,1)
  for(let i=0;i<18000&&!p.done;i++){
    const g=course.gates[p.race.next],dy=Math.max(40,g.y-p.y)
    const heading=Math.atan2(g.x-p.x,dy)/rad
    const pitch=Math.atan2(g.z-p.z,dy)/rad
    const throttle=clamp((2.2+(46-p.v)*.6)/p.stats[2])
    p.step(1/120,[0,axis((pitch-p.pitch)*.22+pitch/(24*p.stats[3])),axis((heading-p.h)*.4),throttle,false,0])
  }
  assert.ok(p.race.finished,JSON.stringify([kind,p.done,p.x,p.y,p.z,p.v]))
  assert.equal(new Flight(5,kind,course).race.best,p.race.ms)
  console.log(course.name,p.stats[0],clock(p.race.ms))
}
assert.equal(records.size,5*courses.length)
assert.ok(records.has('skybound.azure.v1.0'))
// Use the game's geometry builders and a minimal canvas stand-in.
const sceneSource=readFileSync('docs/scene.js','utf8')
const helpers=new Function('T','scene',sceneSource.slice(sceneSource.indexOf('const cube='),sceneSource.indexOf('const dome='))+
  'return [group,box,batch,cone]')(T,new T.Scene())
const buttons=[]
globalThis.document={createElement:tag=>tag==='canvas'?{getContext:()=>({fillRect(){},fillText(){}})}:{style:{setProperty(){}}}}
const app=readFileSync('docs/app.js','utf8')
const menu={routes:{replaceChildren(){buttons.length=0},append:b=>buttons.push(b)},racePlane:{},courseMenu:{close(){}}}
const picker=new Function('courses','Race','clock','FLEET','p','$','show',
  'let selectedCourse=courses[0],mode;function reset(m){mode=m}'+
  app.slice(app.indexOf('function chooseCourse('),app.indexOf('function reset('))+
  'return {chooseCourse,state:()=>[mode,selectedCourse]}')(courses,Race,clock,[['Trainer']],{kind:0},id=>menu[id],()=>{})
picker.chooseCourse()
assert.equal(buttons.length,courses.length)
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
localStorage.setItem=()=>{throw Error('storage unavailable')}
assert.ok(trial(1).unavailable)
