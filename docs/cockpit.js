import * as T from './three.module.min.js'

const {PI,sin,cos,round,abs,min,max}=Math,rad=PI/180
const clamp=(x,a,b)=>min(b,max(a,x))
const ice='#ebf5f7',green='#83f6c9',gold='#ffb64b',muted='#99b2c1'
const centers=[210,505,800,1095,1390]
const degree=h=>(round(h)%360+360)%360

export function readings(p){
  return {kt:p.v*1.944,ft:p.z*3.281,fpm:p.vs*196.85,heading:degree(p.h),
    rpm:p.rpm,pitch:p.pitch,bank:p.bank,throttle:round(p.throttle*100),
    speedMax:[240,300,400,600,1100][p.kind]}
}
function screen(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d',{alpha:false})
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
  return {ctx,tex}
}
function rect(c,x,y,w,h,color,r=0){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function disk(c,r,color){
  c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,2*PI);c.fill()
}
function text(c,t,x,y,size,color=ice){
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
  c.font='bold '+size+'px Consolas, monospace';c.fillText(t,x,y)
}
function line(c,x,y,u,v,color,width=2){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
function band(c,r,start,end,color,width){
  c.beginPath();c.arc(0,0,r,(start-90)*rad,(end-90)*rad)
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function tick(c,angle,length,label){
  c.save();c.rotate(angle*rad)
  line(c,0,-111,0,-111+length,ice,label===undefined?2:4)
  c.translate(0,-84);c.rotate(-angle*rad)
  if(label!==undefined)text(c,label,0,0,19)
  c.restore()
}
function needle(c,angle,length=97,width=5,color=ice){
  c.save();c.rotate(angle*rad)
  c.fillStyle=color;c.beginPath();c.moveTo(0,-length)
  c.lineTo(width,-length*.69);c.lineTo(width,24);c.lineTo(-width,24)
  c.lineTo(-width,-length*.69);c.closePath();c.fill()
  disk(c,13,'#03070a');disk(c,8,'#687481');disk(c,4,'#273440')
  c.restore()
}
function readout(c,v){
  rect(c,-51,46,102,31,'#010609',5);text(c,v,0,62,27,green)
}
function face(c,i,s){
  const rim=c.createLinearGradient(0,-140,0,140)
  rim.addColorStop(0,'#8293a0');rim.addColorStop(.36,'#253139');rim.addColorStop(1,'#04070a')
  disk(c,141,'#0b1016');disk(c,137,rim);disk(c,129,'#090f16');disk(c,122,'#3f4b55')
  const dial=c.createLinearGradient(0,-120,0,120)
  dial.addColorStop(0,'#263441');dial.addColorStop(1,'#080f15')
  disk(c,119,dial)
  if(i===2)return
  if(i===1){
    for(let j=0;j<50;j++)tick(c,j*7.2,j%5?7:14,j%5?undefined:j/5)
    text(c,'ALT',0,-45,20);text(c,'FT',0,30,15,muted)
  }else if(i===3){
    for(let j=-20;j<=20;j++)tick(c,-90+7.6*j,j%5?7:14,j%5?undefined:abs(j/5))
    text(c,'VSI',0,-39,21);text(c,'FPM ×1000',0,29,15,muted)
    text(c,'+',53,-22,21,green);text(c,'−',53,6,21,gold)
  }else{
    const speed=i===0,limit=speed?s.speedMax:30,div=speed?(limit===1100?11:limit===600||limit===240?12:10):10
    band(c,115,-110,87,'#51d6a4',5);band(c,115,87,118,gold,5);band(c,115,118,136,'#fa6151',5)
    for(let j=0;j<=div*5;j++)tick(c,-136+272*j/(div*5),j%5?7:14,j%5?undefined:round(limit*j/(div*5)))
    text(c,speed?'KNOTS':'RPM',0,-38,20)
    if(!speed)text(c,'×100',0,30,16,muted)
  }
}
function attitude(c,s){
  c.save();c.beginPath();c.arc(0,0,113,0,2*PI);c.clip()
  c.rotate(-s.bank*rad)
  c.save();c.translate(0,s.pitch*3)
  rect(c,-170,-440,340,440,'#237cc1');rect(c,-170,0,340,440,'#98502a')
  for(let i=-60;i<=60;i+=5){
    const w=i===0?160:i%10?13:34
    line(c,-w,-i*3,w,-i*3,ice,i?2:4)
    if(i&&i%10===0)text(c,abs(i),-52,-i*3,14)
  }
  c.restore()
  for(const a of [-60,-45,-30,-20,-10,0,10,20,30,45,60]){
    c.save();c.rotate(a*rad);line(c,0,-112,0,a%30?-104:-96,ice,3);c.restore()
  }
  c.restore()
  for(const side of [-1,1]){
    line(c,side*87,0,side*30,0,'#192028',11);line(c,side*87,0,side*30,0,gold,6)
    line(c,side*30,-3,side*30,15,gold,6)
  }
  disk(c,6,gold);text(c,'▲',0,-83,20,gold)
  rect(c,-57,65,114,26,'#101922',6);text(c,round(s.bank)+'°',0,79,19)
}

function dashboard(){
  const base=screen(1600,420),panel=screen(1600,420),heading=screen(480,74)
  let lastKind=-1
  function paintBase(s,kind){
    const c=base.ctx
    const bg=c.createLinearGradient(0,0,0,420)
    bg.addColorStop(0,'#1a222b');bg.addColorStop(.32,kind>2?'#37434e':'#45515a');bg.addColorStop(1,'#202932')
    rect(c,0,0,1600,420,bg)
    for(const [i,x] of centers.entries()){
      c.save();c.translate(x,157)
      for(const a of [-121,121])for(const b of [-118,118]){
        c.save();c.translate(a,b);disk(c,8,'#141b23');disk(c,6,'#939fa7');line(c,-4,-3,4,3,'#25303b',2);c.restore()
      }
      face(c,i,s);c.restore()
    }
    for(const x of [36,1564]){
      for(let y=38;y<400;y+=56){
        c.save();c.translate(x,y);disk(c,15,'#11171e');disk(c,11,'#5d6a73');disk(c,7,'#18232e');c.restore()
      }
    }
    line(c,65,308,1535,308,'#131a21',4)
    lastKind=kind
  }
  function draw(p){
    const s=readings(p),c=panel.ctx
    if(p.kind!==lastKind)paintBase(s,p.kind)
    c.drawImage(base.ctx.canvas,0,0)
    centers.forEach((x,i)=>{
      c.save();c.translate(x,157)
      switch(i){
        case 0:needle(c,-136+272*clamp(s.kt/s.speedMax,0,1));readout(c,round(s.kt));break
        case 1:needle(c,s.ft*.036,62,7,gold);needle(c,s.ft*.36);readout(c,round(s.ft));break
        case 2:attitude(c,s);break
        case 3:needle(c,-90+clamp(s.fpm/4000,-1,1)*152);readout(c,round(s.fpm));break
        case 4:needle(c,-136+272*clamp(s.rpm/3000,0,1));readout(c,round(s.rpm));break
      }
      c.restore()
    })
    const gear=p.gear>.999?'DOWN':p.gear<.001?'UP':'MOVE'
    const cells=[[345,'GEAR',gear],[538,'FLAP',round(p.flap)+'°'],
      [1062,'TRIM',p.trim.toFixed(1)+'°'],[1255,'LOAD',p.g.toFixed(1)+' G'],[1446,'PWR',s.throttle+'%']]
    for(const [x,key,val] of cells){
      rect(c,x-90,321,180,72,'#0c141b',7)
      text(c,key,x,339,18,muted)
      text(c,val,x,372,30,gear==='MOVE'&&key==='GEAR'?gold:green)
    }
    const h=heading.ctx
    rect(h,0,0,480,74,'#09131a')
    for(let j=-8;j<=8;j++){
      const angle=Math.floor(p.h/5)*5+5*j,x=240+(angle-p.h)*6
      const d=degree(angle)
      line(h,x,0,x,d%10?12:19,ice,3)
      if(d%10===0)text(h,({0:'N',90:'E',180:'S',270:'W'})[d]||d,x,42,22)
    }
    rect(h,192,1,96,72,'#20303b',5)
    text(h,String(s.heading).padStart(3,'0')+'°',240,37,33,gold)
    panel.tex.needsUpdate=heading.tex.needsUpdate=true
  }
  return {panel:panel.tex,heading:heading.tex,draw}
}

// A separate near-field camera keeps the panel stationary during boost FOV
// changes. Its orientation follows head movement, not the outside horizon.
export function cockpit(){
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(56,1,.025,8)
  const dash=dashboard(),materials=new Map()
  const black=0x10171e,coal=0x29333e,rubber=0x151b23,alloy=0x94a1a7,red=0xe34022
  const cube=new T.BoxGeometry(),roundBar=new T.CylinderGeometry(1,1,1,24)
  const bulb=new T.SphereGeometry(1,16,10)
  const axis=new T.Vector3(0,1,0)
  const hemi=new T.HemisphereLight(0xe7f3ff,0x93b5df,1.55)
  const sun=new T.DirectionalLight(0xffefde,2.1);sun.position.set(-4,6,2)
  scene.add(hemi,sun)
  function part(parent,g,color,x,y,z,w,h,d){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({
      color,metalness:color===alloy?.5:.12,roughness:color===rubber?.8:.46}))
    const m=new T.Mesh(g,materials.get(color))
    m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m
  }
  const box=(parent,color,...args)=>part(parent,cube,color,...args)
  const cyl=(parent,color,x,y,z,r,h)=>part(parent,roundBar,color,x,y,z,r,h,r)
  const ball=(parent,color,x,y,z,r)=>part(parent,bulb,color,x,y,z,r,r,r)
  function rail(a,b,r,col){
    const start=new T.Vector3(...a),end=new T.Vector3(...b)
    const mid=start.clone().lerp(end,.5)
    const m=cyl(scene,col,mid.x,mid.y,mid.z,r,start.distanceTo(end))
    m.quaternion.setFromUnitVectors(axis,end.sub(start).normalize())
  }
  function screenFace(tex,w,h,x,y,z){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))
    m.position.set(x,y,z);scene.add(m)
  }
  // Glare shield, compass binnacle, windshield pillars and sill trim.
  box(scene,black,0,-.66,-1.2,2.38,.82,.155)
  box(scene,coal,0,-.53,-1.14,1.89,.55,.075)
  box(scene,rubber,0,-.243,-1.14,1.96,.055,.21)
  box(scene,0x4b5862,0,-.229,-1.05,1.92,.009,.025)
  box(scene,black,0,-.204,-1.098,.4,.087,.11)
  screenFace(dash.heading,.37,.057,0,-.202,-1.041)
  screenFace(dash.panel,1.42,.402,0,-.470,-1.10)
  for(const side of [-1,1]){
    const s=side
    rail([s*.87,-.26,-1.12],[s*.62,.47,-.91],.047,coal)
    rail([s*.82,-.26,-1.12],[s*.574,.47,-.91],.014,black)
    rail([s*.87,-.26,-1.12],[s*.96,-.21,.46],.07,black)
    rail([s*.62,.47,-.91],[s*.71,.58,.6],.046,coal)
    for(let i=0;i<6;i++)ball(scene,alloy,s*(.87-i*.045),-.236+.13*i,-1.075+.037*i,.008)
    box(scene,coal,s*.986,-.59,-.42,.12,.65,1.65)
    box(scene,black,s*.904,-.57,-.63,.24,.43,.92)
    rail([s*.818,-.37,-1.09],[s*.818,-.37,-.13],.019,alloy)
    for(let i=0;i<6;i++){
      const z=-1.02+i*.1
      cyl(scene,alloy,s*.833,-.351,z,.026,.014)
      cyl(scene,black,s*.833,-.326,z,.022,.043)
      box(scene,i===1?red:alloy,s*.833,-.303,z,.007,.005,.03)
    }
  }
  rail([-.62,.47,-.91],[.62,.47,-.91],.045,black)
  // Stick pivot below the grip. The shaft, hat and thumb switches move as one.
  const stick=new T.Group(),grip=new T.Group()
  scene.add(stick);stick.add(grip)
  stick.position.set(0,-.645,-.647)
  grip.position.y=.226
  cyl(stick,alloy,0,.1,0,.022,.2)
  cyl(grip,rubber,0,-.031,0,.046,.155)
  for(let j=0;j<4;j++)cyl(grip,coal,0,-.088+j*.022,0,.048,.007)
  box(grip,black,0,.028,.002,.126,.094,.084)
  box(grip,coal,0,.032,.046,.111,.076,.016)
  const hat=cyl(grip,black,-.019,.038,.059,.025,.022);hat.rotation.x=PI/2
  box(grip,0x596571,-.019,.038,.072,.036,.009,.004)
  box(grip,0x596571,-.019,.038,.072,.009,.036,.004)
  const button=cyl(grip,red,.03,.054,.059,.014,.018);button.rotation.x=PI/2
  box(grip,alloy,.028,.02,.056,.025,.013,.009)
  box(grip,red,0,.008,-.046,.064,.047,.02)
  // Left quadrant: a forward sweep increases power.
  const throttle=new T.Group()
  scene.add(throttle);throttle.position.set(-.614,-.588,-.773)
  box(scene,black,-.614,-.59,-.728,.166,.23,.32)
  box(scene,0x45505c,-.614,-.465,-.728,.17,.025,.32)
  box(scene,black,-.614,-.450,-.728,.048,.012,.31)
  for(let i=0;i<11;i++)box(scene,i===10?red:alloy,-.56,-.449,-.59-i*.028,i%5?.021:.042,.006,.006)
  box(throttle,alloy,0,.115,0,.028,.23,.036)
  const handle=cyl(throttle,rubber,0,.217,0,.043,.157)
  handle.rotation.z=PI/2
  for(const s of [-1,1]){
    cyl(throttle,coal,s*.079,.217,0,.048,.013).rotation.z=PI/2
    cyl(throttle,0xffad31,s*.061,.217,0,.044,.007).rotation.z=PI/2
  }
  box(throttle,red,.028,.254,0,.038,.016,.024)
  let last=-Infinity,previous
  function render(renderer,p,look,low){
    const ratio=innerWidth/innerHeight
    if(eye.aspect!==ratio){
      eye.aspect=ratio
      eye.fov=2*Math.atan(max(Math.tan(28*rad),.83/ratio))/rad
      eye.updateProjectionMatrix()
    }
    eye.rotation.set(look[1]-.135,look[0],0,'YXZ')
    stick.rotation.set(p.e*.32,0,-p.r*.36,'ZXY')
    grip.rotation.y=-p.rudder*.23
    throttle.rotation.x=.36-p.throttle*.81
    const now=performance.now()
    if(previous!==p||now-last>=(low?66:40)){
      dash.draw(p);last=now;previous=p
    }
    renderer.autoClear=false
    renderer.clearDepth()
    renderer.render(scene,eye)
    renderer.autoClear=true
  }
  return {render,stick,grip,throttle}
}
