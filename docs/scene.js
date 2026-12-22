import {buildTrack} from './race-track.js?v=18'
import {cockpit} from './cockpit.js'
import {canyonMesh} from './canyon-mesh.js'
import {canyon} from './canyon.js'
import {maxShots} from './volley.js?v=15'
import * as T from './three.module.min.js'
import {exhaust,updateEffects} from './boost-fx.js?v=15'
import {river,rad,clamp,ceiling} from './flight.js?v=19'
import {aircraft} from './aircraft.js'
const {sin,cos,PI}=Math
const scene=new T.Scene(),cam=new T.PerspectiveCamera(56,1,.08,14000)
export const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',canvas:document.querySelector('canvas')})
const sky=new T.Color(0xcbe8ee)
scene.background=sky;scene.fog=new T.FogExp2(sky,.00059)
scene.add(new T.HemisphereLight(0xfffaff,0xc4cedd,1.85))
const sun=new T.DirectionalLight(0xffecd2,2.1);sun.position.set(-8,12,-5);scene.add(sun)
let seed=8
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const cube=new T.BoxGeometry(),cone=new T.ConeGeometry(1,1,7),ball=new T.DodecahedronGeometry(1,0)
const mats=new Map()
function mat(color){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,flatShading:true,roughness:.85}))
  return mats.get(color)
}
function group(parent=scene){const g=new T.Group();parent.add(g);return g}
function box(g,x,y,z,w,h,d,col,shape=cube){
  let obj=new T.Mesh(shape,mat(col));obj.position.set(x,y,z);obj.scale.set(w,h,d);g.add(obj);return obj
}
// Combine static geometry into instanced batches for integrated GPUs.
function batch(g){
  const batches=new Map()
  for(const m of [...g.children]){
    if(!m.isMesh)continue
    let k=m.geometry.uuid+m.material.uuid
    if(!batches.has(k))batches.set(k,[])
    m.updateMatrix();batches.get(k).push(m);g.remove(m)
  }
  for(const list of batches.values()){
    const m=list[0],inst=new T.InstancedMesh(m.geometry,m.material,list.length)
    list.forEach((part,i)=>inst.setMatrixAt(i,part.matrix));g.add(inst)
  }
}
const dome=new T.Mesh(new T.SphereGeometry(11000,32,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 v;void main(){vec3 n=normalize(v);float glow=pow(max(0.,dot(n,normalize(vec3(-.6,.38,-1.)))),12.);gl_FragColor=vec4(mix(vec3(.82,.93,.95),vec3(.10,.47,.86),pow(clamp(n.y*1.25,0.,1.),.62))+glow*vec3(.18,.1,.035),1.);}'
}))
dome.renderOrder=-5;scene.add(dome)
const clouds=group(),coast=group(),track=group(),hero=group()
scene.add(cam)
let cabin
for(let i=0;i<84;i++){
  const x=random()*5100-2550,z=random()*4900-2900,y=230+random()*490
  for(let j=0;j<6;j++)box(clouds,x+random()*240,y+random()*30,z+random()*64,55+random()*88,20+random()*35,80,0xffffff,ball)
}
batch(clouds)
box(coast,0,-5,0,14000,2,14000,0x178eab)
box(coast,-650,-2,0,2230,2,4130,0xf2db9a)
box(coast,-650,-1,0,2190,1.9,4100,0x8ea960)
for(let i=0;i<180;i++){
  let x=random()*2060-1640,z=random()*3950-1975
  if(Math.abs(x)<250)continue
  box(coast,x,-.5,z,80+random()*140,.95,100+random()*170,[0x94b86b,0xbcbc63,0x81ad72][i%3])
}
for(let i=0;i<78;i++){
  let x=random()*3800-1950,z=i<44?-1550-random()*1000:random()*4200-2100
  if(i>=44)x=-850-random()*950
  let h=160+random()*530
  box(coast,x,-40,z,h*.95,h*1.6,h,[0x538779,0x608a80,0x386e78][i%3],cone)
  if(h>420)box(coast,x,h*.62-40,z,h*.225,h*.37,h*.23,0xeef2ec,cone)
}
for(let i=0;i<490;i++){
  let x=random()*1800-1410,z=random()*3350-1675
  if(x>-270&&x<75)continue
  box(coast,x,5,z,4,14+random()*9,4,[0x276858,0x2d7853,0x487e43][i%3],cone)
}
for(let i=0;i<380;i++)box(coast,480+random()*2400,-3.9,random()*4200-2100,8+random()*52,.1,1.8,0x82ccce)
box(coast,0,-.05,0,64,.15,2120,0x353f51)
box(coast,-104,-.02,0,45,.09,1980,0x606777)
for(let k of [-1,1]){
  box(coast,k*30,.045,0,.55,.03,2110,0xffffff)
  for(let z=-1050;z<=1050;z+=30){
    box(coast,k*33,.26,z,.7,.5,.65,0xffbd3b)
    box(coast,k*30,.07,z,1.35,.04,7,0xf9f7e9)
  }
  for(let j=-26;j<=26;j+=5)box(coast,j,.065,k*1000,2,.025,60,0xffffff)
  for(let j of [-1,1])box(coast,16*j,.065,k*760,5,.03,40,0xffffff)
}
for(let z=-945;z<950;z+=45)box(coast,0,.06,z,1.1,.03,20,0xffffff)
for(let z=-900;z<990;z+=145){
  box(coast,-159,9,z,55,18,85,0xdce0db)
  box(coast,-159,18.4,z,60,2,90,0x41617b)
  box(coast,-131,7,z,1,14,58,0x465b70)
  box(coast,-130,13,z,1,1,58,0xf67632)
}
box(coast,-94,21,580,14,42,14,0xf2e3c9)
box(coast,-94,40,580,23,4,23,0xf05c2f)
box(coast,-94,46,580,21,8,21,0x204258)
box(coast,-94,51,580,25,2,25,0xfff9df)
box(coast,-94,59,580,.6,16,.6,0xfefefe)
batch(coast)
const shadow=group(),silhouette=group(shadow)
shadow.scale.y=.0006
const shadeMaterial=new T.MeshBasicMaterial({color:0x233345,side:T.DoubleSide})
const flames=exhaust(),fleet=new Map()
// Independent mesh and material. No collision body or flight physics.
const ghostPaint=new T.MeshBasicMaterial({color:0x50fff6,transparent:true,depthWrite:false})
const rival=group()
function drawGhost(p){
  rival.visible=false
  if(!p.race||p.race.start===null||p.done)return
  const pos=p.race.ghost.sample(p.race.ms,rival.quaternion)
  if(!pos)return
  rival.position.set(pos.x,pos.z+1.4,-pos.y)
  // Fade near the player and camera so coincident paths never obscure the view.
  const distance=Math.min(rival.position.distanceTo(hero.position),rival.position.distanceTo(cam.position))
  ghostPaint.opacity=.48*clamp((distance-2)/9)
  rival.visible=ghostPaint.opacity>0
}
let model,kind=-1
function plane(n){
  kind=n;hero.clear();silhouette.clear()
  if(!fleet.has(n))fleet.set(n,aircraft(n))
  model=fleet.get(n)
  hero.add(model.root)
  if(n>2)hero.add(flames)
  const outline=model.root.getObjectByName('airframe')
  const shape=new T.Mesh(outline.geometry,shadeMaterial)
  shape.scale.copy(model.root.scale)
  silhouette.add(shape)
  rival.clear()
  const ghost=new T.Mesh(outline.geometry,ghostPaint)
  ghost.scale.copy(model.root.scale)
  rival.add(ghost)
  flames.scale.x=model.root.scale.x
}
let active=null,obstacles=new Map(),sections=new Map()
function clear(node){node.traverse(child=>{if(child.isInstancedMesh)child.dispose();if(child.userData.section)child.geometry.dispose()});node.removeFromParent()}
function walls(mode,j){
  const g=group(track),base=j*340
  box(g,0,mode===1?-.5:7.5,-base-170,500,1,340,mode===1?0x495868:0x168598)
  if(mode===3||mode===4){
    for(let n=0;n<36;n++){
      const y=base+random()*340,[x,w]=canyon(y)
      const ripple=box(g,x+(random()*2-1)*w,8.04,-y,.3+random(),.05,2+random()*8,0x60afbb)
      ripple.rotation.y=-Math.atan2(canyon(y+10)[0]-x,10)
    }
    batch(g);g.add(canyonMesh(base));sections.set(j,g);return
  }
  for(let n=0;n<20;n++){
    const y=base+n*17, [x,w]=mode===2?river(y):[0,mode===1?68:80]
    const [x2,w2]=mode===2?river(y+17):[x,w]
    for(let k of [-1,1]){
      const dx=x2-x+k*(w2-w),cx=x+k*w+dx*.5
      if(mode===1){
        box(g,cx+k*4,87.5,-y-8.5,8,175,17,0x394859)
        for(let h of [1,ceiling])box(g,cx,h,-y-8.5,.5,1,17,0x64efdc)
      }else{
        for(let l=0;l<8;l++){
          const inset=19*Math.hypot(17,dx)/17
          const m=box(g,cx+k*inset,l*20+7,-y-8.5,38,l===7?25+random()*34:21,Math.hypot(17,dx)+2,[0x9a4633,0xbf5e3b,0xd67948,0x9c4330,0xe59253,0xb45333,0xe99459,0xc46943][l])
          m.rotation.y=-Math.atan2(dx,17)
        }
        box(g,cx-k*2,8.09,-y,2,.05,17,0xa1e4d6)
      }
    }
    if(mode!==1)box(g,x+(random()-.5)*w,8.05,-y,.54,.07,random()*12,0x7bcbd0)
  }
  batch(g);sections.set(j,g)
}
function barrier(parent,b,mode){
  const g=group(parent),[,,,w,d,h]=b,rock=mode===2&&h<29
  box(g,0,0,0,2*w,2*h,2*d,rock?0xa95033:0x25394c)
  for(let k of [-1,1]){
    box(g,k*(w-.63),0,d,1.3,h*2,.44,0xff6131)
    box(g,0,k*(h-.5),d,w*2,1,.48,0xffc452)
    for(let l=-h+4;l<h;l+=9)box(g,k*(w-.64),l,d+.3,1.35,Math.min(3,h),.13,0xfff6ce)
  }
  for(let l=-h+6;l<h-1;l+=8)box(g,0,l,d+.02,2*w-3,.69,.21,rock?0xdf784f:0x546d7b)
  batch(g);return g
}
const circuits=new Map()
let circuit
function updateCourse(p){
  if(active!==p){
    for(const node of [...sections.values(),...obstacles.values()])clear(node)
    sections.clear();obstacles.clear();active=p
  }
  track.visible=!!p.mode&&!p.race;coast.visible=!p.mode
  if(p.race&&circuit?.course!==p.race.course){
    if(circuit)circuit.sea.visible=false
    const course=p.race.course
    if(!circuits.has(course.id))circuits.set(course.id,buildTrack(group,box,batch,cone,course))
    circuit=circuits.get(course.id)
  }
  if(circuit)circuit.sea.visible=!!p.race
  if(p.race){
    circuit.markers.forEach((m,i)=>m.visible=i===p.race.next)
    return
  }
  if(!p.mode)return
  const j=Math.floor(p.y/340)
  for(const [id,g] of sections)if(id<j-1||id>j+4){clear(g);sections.delete(id)}
  for(let id=j-1;id<=j+4;id++)if(!sections.has(id))walls(p.mode,id)
  if(p.volley)return
  for(const [id,g] of obstacles)if(id<p.i-1){clear(g);obstacles.delete(id)}
  for(let id=Math.max(0,p.i-1);id<Math.min(p.total,p.i+7);id++){
    const {boxes}=p.obstacle(id)
    if(!obstacles.has(id)){
      const parent=group(track)
      for(const b of boxes)barrier(parent,b,p.mode)
      obstacles.set(id,parent)
    }
    boxes.forEach(([x,y,z,w,d,h,r],idx)=>{
      const g=obstacles.get(id).children[idx];g.position.set(x,z,-y);g.rotation.z=-r
    })
  }
}
export function resize(low){
  const w=innerWidth,h=innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt((low?570000:1250000)/(w*h))))
  renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?72:56;cam.updateProjectionMatrix()
  clouds.visible=!low
}
export function draw(p,view,look){
  if(kind!==p.kind)plane(p.kind)
  updateEffects(cam,flames,p,cam.aspect<1)
  updateCourse(p)
  hero.visible=view!==1
  hero.position.set(p.x,p.z+1.4,-p.y)
  hero.rotation.set(p.pitch*rad,-p.h*rad,-p.bank*rad,'YXZ')
  model.update(p)
  shadow.visible=p.z<32;shadow.position.set(p.x,p.mode>1?8.16:.105,-p.y)
  silhouette.quaternion.copy(hero.quaternion)
  cam.up.set(0,1,0)
  if(view===1){
    cam.position.set(0,.82,0).applyQuaternion(hero.quaternion).add(hero.position)
    cam.quaternion.copy(hero.quaternion);cam.rotateY(look[0]);cam.rotateX(look[1]-.135)
  }else{
    const dir=new T.Vector3(0,0,-1).applyQuaternion(hero.quaternion)
    let distance=Math.max(14.3,11/cam.aspect)
    if(view===2){
      const az=.86+p.h*rad+look[0],el=clamp(.31+look[1],-.45,1.12)
      const radius=Math.max(12.6,10/cam.aspect)
      cam.position.set(sin(az)*cos(el),sin(el),-cos(az)*cos(el)).multiplyScalar(radius).add(hero.position)
    }
    else cam.position.copy(hero.position).addScaledVector(dir,-distance).add(new T.Vector3(0,5.25,0))
    cam.position.y=Math.max(cam.position.y,p.mode>1?9:1)
    cam.lookAt(hero.position.clone().addScaledVector(dir,view===2?0:7))
    if(!view&&!p.acro)cam.rotateZ(-p.bank*rad*.1)
  }
  drawGhost(p)
  displayVolley(p)
  dome.position.copy(cam.position);renderer.render(scene,cam)
  if(view===1){cabin??=cockpit();cabin.render(renderer,p,look,!clouds.visible)}
}

// The red rings are HUD markers. Only the physical missile can hit the plane.
const incoming=Array.from({length:maxShots},()=>{
  const body=group()
  box(body,0,0,0,.46,.46,1.85,0xf6f2df,ball)
  const nose=box(body,0,0,1.45,.36,.36,.53,0xff3024,ball)
  nose.material=new T.MeshBasicMaterial({color:0xff3415,fog:false})
  box(body,0,0,-1.15,1.85,.11,.73,0xd72813)
  box(body,0,0,-1.15,.11,1.85,.73,0xd72813)
  const flare=box(body,0,0,-4,.25,.25,3,0xffb019,ball)
  flare.material=new T.MeshBasicMaterial({color:0xffb22e})
  const marker=new T.Mesh(new T.RingGeometry(.87,1,48),new T.MeshBasicMaterial({
    color:0xff3420,transparent:true,depthWrite:false,depthTest:false,fog:false,side:T.DoubleSide
  }))
  marker.renderOrder=10;scene.add(marker)
  const path=new T.BufferGeometry()
  path.setAttribute('position',new T.BufferAttribute(new Float32Array(36),3))
  const trail=new T.Line(path,new T.LineBasicMaterial({color:0xffc977,transparent:true,opacity:.76,depthWrite:false,fog:false}))
  trail.frustumCulled=false
  scene.add(trail)
  return {body,marker,flare,trail,shot:null,last:0}
})
function displayVolley(p){
  for(let i=0;i<incoming.length;i++){
    const {body,marker,flare,trail}=incoming[i],m=p.volley?.live[i]
    body.visible=trail.visible=!!m
    marker.visible=!!m&&m.y>p.y+3
    if(!m)continue
    body.position.set(m.x,m.z,-m.y)
    body.rotation.y=-Math.atan2(canyon(m.y+5)[0]-canyon(m.y-5)[0],10)
    const slot=incoming[i],points=trail.geometry.attributes.position
    if(slot.shot!==m){
      for(let j=0;j<points.count;j++)points.setXYZ(j,m.x,m.z,-m.y)
      slot.shot=m;slot.last=p.t
    }else if(p.t-slot.last>=.028){
      points.array.copyWithin(3,0,-3)
      slot.last=p.t
    }
    points.setXYZ(0,m.x,m.z,-m.y)
    points.needsUpdate=true
    flare.scale.z=3+.45*sin(p.t*47+i)
    marker.position.copy(body.position)
    marker.quaternion.copy(cam.quaternion)
    marker.scale.setScalar(Math.max(2.2,(m.y-p.y)*.017))
    marker.material.color.setHex(m.locked?0xff2416:m.group?0xffd330:0xff8414)
    marker.material.opacity=m.locked?.97:.8+.17*sin(12*p.t)
  }
}
