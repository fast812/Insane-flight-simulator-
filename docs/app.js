import {courses,Race,clock} from './race.js?v=21'
import {canyon} from './canyon.js'
import {FLEET,ROWS,BLOCKS} from './data.js'
import {Flight,modes,clamp,rad,ceiling,grace,boostMax,boostDuration,focusDelay,focusDuration} from './flight.js?v=21'
import {resize,draw} from './scene.js?v=21'
import {intensity} from './boost-fx.js?v=15'
const $=id=>document.getElementById(id)
const keys=new Set(),down=k=>Number(keys.has(k))
const names=['경비행기','곡예기','레이싱 프로펠러기','소형 제트기','고출력 제트기']
let selectedCourse=courses[0],selectedWind=true
let p,view=0,low=false,muted=false,paused=false,audio,sources=[],acc=0,last=0,frames=0,fps=0,elapsed=0,ui=0
let look=[0,0],stick=null,layout=null,keyboard=false,synced=false,previous=[],phase=0,base=[],profile=[],minimum=[]
const bar=document.querySelector('footer')
const meters=['속도 KT','고도 FT','상승 FPM','출력 %','피치 °','롤 °'].map(n=>{
  let el=document.createElement('div')
  el.innerHTML='<small>'+n+'</small><b>0</b>';bar.append(el);return el.lastChild
})
let roar,filter,alarm,tone
async function unlock(){
  if(audio){if(audio.state==='suspended')audio.resume();return}
  if(!window.AudioContext)return
  audio=new AudioContext()
  const bus=audio.createDynamicsCompressor()
  bus.threshold.value=-8;bus.ratio.value=8;bus.attack.value=.004
  bus.knee.value=6;bus.connect(audio.destination)
  tone=audio.createOscillator();alarm=audio.createGain();alarm.gain.value=0
  tone.connect(alarm).connect(bus);tone.start()
  const noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1
  const jet=audio.createBufferSource()
  jet.buffer=noise;jet.loop=true
  filter=audio.createBiquadFilter();filter.type='lowpass';filter.Q.value=3
  roar=audio.createGain();roar.gain.value=0
  jet.connect(filter).connect(roar).connect(bus);jet.start()
  await audio.resume()
  await Promise.all(['exhaust','prop','air','valves'].map(async(name,i)=>{
    try{
      const res=await fetch('./sounds/'+name+'.wav')
      const src=audio.createBufferSource(),gain=audio.createGain()
      src.buffer=await audio.decodeAudioData(await res.arrayBuffer());src.loop=true
      gain.gain.value=0;src.connect(gain).connect(bus);src.start()
      sources[i]={src,gain}
    }catch(e){console.warn(name,e)}
  }))
}
function mix(quiet){
  if(!audio)return
  const flow=Math.min(1.4,p.v/55),levels=[.24+.34*p.throttle,.10+.23*p.throttle,flow*flow*(.18+.12*p.gear+.004*p.flap),.07+.055*p.throttle]
  const kick=intensity(p.boost),volume=muted||quiet?0:view===1?.42:.73
  if(p.volley){
    const near=p.volley.live.find(m=>m.y>p.y)
    const urgent=near?.locked
    const beep=near&&p.t%(urgent?.24:.68)<.12
    tone.frequency.setTargetAtTime(urgent?1150:770,audio.currentTime,.01)
    alarm.gain.setTargetAtTime(beep?volume*.14:0,audio.currentTime,.012)
  }
  const burst=kick*Math.exp(-3*(boostDuration-p.boost))
  levels[0]+=.42*kick;levels[2]+=.26*kick
  filter.frequency.setTargetAtTime(110+kick*(p.kind>2?340:170)+burst*1100,audio.currentTime,.055)
  roar.gain.setTargetAtTime(volume*(1.15*kick+.55*burst),audio.currentTime,.035)
  sources.forEach(({src,gain},i)=>{
    gain.gain.setTargetAtTime(volume*levels[i],audio.currentTime,.04)
    const rate=i===2?.7+.46*flow:p.rpm/1800
    src.playbackRate.setTargetAtTime(rate*(1+.24*kick)*(p.focus>0?.68:1),audio.currentTime,.05)
  })
}
function chooseCourse(){
  $('raceWind').checked=selectedWind
  $('raceWind').onchange=courseCards
  courseCards()
  show('courseMenu')
}
function courseCards(){
  const windy=$('raceWind').checked
  const list=$('routes')
  list.replaceChildren()
  for(const course of courses){
    const {name,description,km,gates,color}=course
    const button=document.createElement('button')
    const record=new Race(p.kind,course,windy)
    const points=gates.map((g,i)=>[6+i*228/(gates.length-1),33+g.x*.145])
    button.style.setProperty('--accent',color)
    button.innerHTML='<strong>'+name+'</strong><small>'+description+' · '+record.windName+'</small>'+
      '<svg aria-hidden="true" viewBox="0 0 240 66"><polyline fill="none" stroke="currentColor" stroke-width="2" points="'+points.join(' ')+'"/>'+
      points.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i&&i<points.length-1?2.6:5)+'" fill="currentColor"/>').join('')+
      '</svg><span>'+km+' km　·　CP '+(gates.length-2)+'</span><small>BEST　'+(record.unavailable?'저장 불가':clock(record.best))+'</small>'+
      '<small class="teal">'+(record.ghost.replay?'GHOST　'+clock(record.ghost.duration):'첫 완주 후 고스트 생성')+'</small>'
    button.onclick=()=>{selectedCourse=course;selectedWind=windy;$('courseMenu').close();reset(5)}
    list.append(button)
  }
  $('racePlane').textContent=FLEET[p.kind][0]+' · 코스를 선택하면 새 레이스가 시작됩니다.'
}
function reset(mode=0,kind=p?.kind||0){
  if(alarm)alarm.gain.setTargetAtTime(0,audio.currentTime,.01)
  p=new Flight(mode,kind,selectedCourse,selectedWind);paused=false;view=0;acc=0;look=[0,0];synced=false;keys.clear()
  if(p.race)p.race.ghost.enabled=$('ghostToggle').checked
  document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('on',+b.dataset.mode===mode))
  $('choose').textContent=FLEET[kind][0]+' ▾'
  $('end').hidden=true;ui=0
}
const dialog=()=>document.querySelector('dialog[open]')
function show(id){
  keys.clear()
  if(dialog())dialog().close()
  $(id).showModal()
}
function action(k){
  const mode=['','KeyG','KeyX','KeyE','KeyY','KeyU'].indexOf(k)
  if(mode===5&&p.mode!==5){chooseCourse();return}
  if(mode>0){reset(p.mode===mode?0:mode);return}
  if(/^Digit[1-5]$/.test(k)){reset(p.mode,+k.slice(-1)-1);return}
  switch(k){
    case 'KeyO':
      if(p.race)$('ghostToggle').checked=p.race.ghost.enabled=!p.race.ghost.enabled
      break
    case 'KeyR':reset(p.mode);break
    case 'KeyQ':if(!paused&&!dialog())p.focusNow();break
    case 'KeyZ':if(!paused&&!dialog())p.ignite();break
    case 'KeyP':paused=!paused;keys.clear();break
    case 'KeyM':muted=!muted;break
    case 'KeyC':view=(view+1)%3;look=[0,0];break
    case 'KeyJ':p.toggle();break
    case 'KeyH':if(p.air)p.targetGear=1-p.targetGear;break
    case 'KeyF':p.targetFlap=Math.min(30,p.targetFlap+10);break
    case 'KeyV':p.targetFlap=Math.max(0,p.targetFlap-10);break
    case 'KeyT':p.trim=0;break
    case 'KeyB':if(!p.mode)p.weather=(p.weather+1)%3;break
    case 'KeyN':reset();p.air=true;p.z=450;p.v=55;p.throttle=.415;p.gear=p.targetGear=0;p.toggle();break
    case 'KeyL':low=!low;resize(low);break
    case 'Escape':case 'F1':show('guide');break
  }
  ui=0
}
for(const [id,key] of Object.entries({sound:'KeyM',restart:'KeyR',camera:'KeyC',quality:'KeyL'}))$(id).onclick=()=>action(key)
$('help').onclick=()=>show('guide')
$('focus').onclick=()=>action('KeyQ')
$('boost').onclick=()=>action('KeyZ')
$('choose').onclick=()=>{
  $('choices').replaceChildren()
  FLEET.forEach(([name],i)=>{
    let b=document.createElement('button');b.innerHTML='<span>'+(i+1)+'　'+name+'</span><span>'+names[i]+'</span>'
    b.classList.toggle('current',i===p.kind)
    b.onclick=()=>{$('menu').close();reset(p.mode,i)}
    $('choices').append(b)
  })
  show('menu')
}
$('ghostToggle').onchange=()=>{if(p.race)p.race.ghost.enabled=$('ghostToggle').checked}
$('resume').onclick=()=>{if(p.done)reset(p.mode);else paused=false;ui=0}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close())
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>+b.dataset.mode===5?chooseCourse():reset(+b.dataset.mode))
document.querySelectorAll('[data-key]').forEach(b=>{
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)}
  b.onlostpointercapture=()=>keys.delete(b.dataset.key)
})
window.addEventListener('pointerdown',()=>unlock(),true)
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return
  unlock()
  if(dialog()){
    if(e.code==='Enter'&&$('setup').open){e.preventDefault();if(!e.repeat)record()}
    return
  }
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Space','F1'].includes(e.code))e.preventDefault()
  if(!e.repeat){keys.add(e.code);action(e.code)}
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>{keys.clear();if(p.t>0&&(p.air||p.v>0)){paused=true;mix(true)}})
window.addEventListener('resize',()=>resize(low))
window.addEventListener('contextmenu',e=>e.preventDefault())
window.addEventListener('pointermove',e=>{if(e.buttons&2)look=[(.5-e.clientX/innerWidth)*2.4,(.5-e.clientY/innerHeight)*1.2]})
window.addEventListener('pointerup',e=>{if(e.button===2)look=[0,0]})
const prompts=['조종간과 러더를 중립에 두세요.','스틱을 오른쪽 끝까지 미세요.','스틱을 끝까지 당기세요.','러더를 오른쪽 끝까지 돌리세요.','스로틀을 최저로 내리세요.','스로틀을 최고로 올리세요.']
const deviceKey=()=> 'skybound.pad.'+stick.id+'.'+stick.axes.length
$('calibrate').onclick=()=>{
  if(!stick){$('device').textContent='장치 미감지 · 연결 후 조이스틱 버튼을 누르세요.';return}
  phase=0;profile=[];$('prompt').textContent=prompts[0];show('setup')
}
$('keyboard').onclick=()=>{keyboard=!keyboard;synced=false}
function record(){
  if(!stick)return
  const axes=Array.from(stick.axes)
  if(!phase)base=axes
  else if(phase===4)minimum=axes
  else{
    const ref=phase===5?minimum:base
    const [idx]=axes.map((v,i)=>i).filter(i=>!profile.some(a=>a[0]===i)).sort((i,j)=>Math.abs(axes[j]-ref[j])-Math.abs(axes[i]-ref[i]))
    if(idx===undefined||Math.abs(axes[idx]-ref[idx])<.45){$('prompt').textContent=prompts[phase]+' 축 이동량 부족';return}
    profile.push([idx,ref[idx],axes[idx]])
  }
  if(++phase===6){
    layout=profile;keyboard=synced=false
    try{localStorage.setItem(deviceKey(),JSON.stringify(profile))}catch{}
    $('setup').close()
  }else $('prompt').textContent=prompts[phase]
}
$('record').onclick=record
function poll(){
  const next=Array.from(navigator.getGamepads?.()||[]).find(g=>g&&g.axes.length>=4&&/hotas|t.flight|thrustmaster|044f/i.test(g.id))||null
  if(next?.id!==stick?.id||next?.index!==stick?.index){
    stick=next;layout=null;synced=false;previous=[]
    if(!stick)$('setup').close()
    else try{layout=JSON.parse(localStorage.getItem(deviceKey()))}catch{}
  }
  stick=next
  const btn=i=>!!stick?.buttons[i]?.pressed
  const restart=btn(10)&&!previous[10]
  const ignite=btn(8)&&!previous[8]
  const focusPressed=btn(9)&&!previous[9]
  previous[10]=btn(10)
  previous[9]=btn(9)
  previous[8]=btn(8)
  if(restart&&!keyboard&&!dialog())action('KeyR')
  else if(ignite&&!keyboard&&!dialog())action('KeyZ')
  if(focusPressed&&!keyboard&&!dialog())action('KeyQ')
  if(!stick||!layout||keyboard||dialog())return [0,0,0,false,0]
  const a=layout.map(([i,lo,hi])=>(stick.axes[i]-lo)/(hi-lo))
  const dead=v=>clamp(Math.sign(v)*Math.max(0,Math.abs(v)-.11)/.89,-1,1)
  const map={1:'KeyF',2:'KeyV',5:'KeyH',6:'KeyC',7:'KeyJ'}
  for(const i in map){if(btn(i)&&!previous[i])action(map[i]);previous[i]=btn(i)}
  if(Math.abs(a[3]-p.throttle)<.05)synced=true
  if(!paused&&!p.done&&synced)p.throttle=clamp(a[3])
  return [dead(a[0]),dead(a[1]),dead(a[2]),btn(0),Number(btn(3))-Number(btn(4))]
}
function windLabel({cross,along,lift}){
  const speed=(v,pos,neg)=>(Math.abs(v)<.05?'·':v>0?pos:neg)+Math.abs(v).toFixed(1)
  return '바람　'+speed(cross,'→','←')+'　'+speed(along,'순풍 ','역풍 ')+'　'+speed(lift,'↑','↓')+' m/s'
}
function hud(){
  const num=n=>Math.round(n)
  const pad=stick&&!keyboard?(layout?'HOTAS'+(synced?'':' · 출력 맞춤'):'HOTAS · 조작법에서 설정'):'키보드'
  $('readout').innerHTML='<b class="teal">'+pad+'　'+fps+' FPS</b><br>HDG '+String((num(p.h)%360+360)%360).padStart(3,'0')+'°　'+p.g.toFixed(1)+' G<br>기어 '+(p.gear>.999?'내림':p.gear<.001?'접힘':'작동 중')+'　플랩 '+num(p.flap)+'°<br>바람 '+(p.race?p.race.windName:['없음','약풍','강풍'][p.weather])+'　'+(p.acro?'ACRO':'NORMAL')
  $('keyboard').textContent=keyboard?'HOTAS 사용':'키보드 전용'
  $('device').textContent=stick?stick.id+' · '+(layout?'설정됨':'축 설정 필요'):'PC 모드로 HOTAS 연결 후 버튼을 누르세요.'
  $('axes').textContent=stick&&$('setup').open?Array.from(stick.axes,v=>v.toFixed(2)).join('  '):''
  $('quality').textContent=low?'기본 화질':'저사양 전환'
  $('sound').textContent=muted?'소리 꺼짐':'소리 켜짐'
  $('camera').textContent=['추적','조종석','외부'][view]
  document.body.classList.toggle('cabin',view===1)
  ;[p.v*1.944,p.z*3.281,p.vs*196.85,p.throttle*100,p.pitch,p.bank].forEach((v,i)=>meters[i].textContent=num(v))
  let tip=!p.air?(p.landed?'착륙 성공 · S 출력 감소 + Space 제동':p.v<30?'W 가속　·　61 kt에서 ↓ 당기기　·　N 공중 출발':'↓ 약 1초 당겨 이륙'):(p.v<24?'실속 위험 · W 가속':p.gear<1&&p.z<18&&p.vs<0?'H 랜딩기어 내림':'')
  if(p.acro&&!p.mode)tip='ACRO　·　착륙 전 수평 자세에서 J로 해제'
  if(matchMedia('(pointer:coarse)').matches&&!p.air)tip='출력 ＋ 길게　·　61 kt에서 ↓'
  if(p.mode&&!p.race&&p.z>=ceiling-15)tip='고도 제한 '+ceiling+' m (약 '+num(ceiling*3.281)+' ft) · 하강하세요'+(p.over?' · '+(Math.ceil((grace-p.over)*10)/10).toFixed(1)+'초 남음':'')
  if(p.race&&!p.race.next)tip=p.race.course.name+'　·　출발선 통과 시 계측 시작'
  $('tip').textContent=p.done||paused?'':tip
  $('shade').style.opacity=p.black
  $('bonus').textContent=p.t<p.until?p.note:''
  $('goal').innerHTML=''
  const gauge=$('boost')
  gauge.hidden=!p.canBoost||!!p.done
  gauge.classList.toggle('racing',!!p.race)
  const focus=$('focus'),slowing=p.focus>0,charged=p.focusCharge>=focusDelay
  focus.hidden=!p.endless||!!p.done
  document.body.classList.toggle('slowing',slowing&&!focus.hidden&&!paused)
  if(!focus.hidden){
    focus.disabled=paused||!charged
    focus.classList.toggle('active',slowing)
    $('focusFill').style.transform='scaleX('+(slowing?p.focus/focusDuration:p.focusCharge/focusDelay)+')'
    $('focusStatus').textContent=slowing?(Math.ceil(p.focus*10)/10).toFixed(1)+' s':charged?'사용 가능':Math.floor(p.focusCharge*100/focusDelay)+'%'
  }
  if(!gauge.hidden){
    const active=p.boost>0,ready=p.charge>=boostMax
    gauge.disabled=paused||!ready
    gauge.classList.toggle('active',active)
    $('fill').style.transform='scaleX('+(active?p.boost/boostDuration:p.charge/boostMax)+')'
    $('status').textContent=active?'가속 중 '+(Math.ceil(p.boost*10)/10).toFixed(1)+' s':
      p.race?(ready?'100% · 1회':'사용 완료'):ready?'사용 가능':p.charge+'%'
  }
  let bend=''
  if(p.endless&&!p.done){
    const lookAhead=clamp(p.v*2,110,265)
    const offset=canyon(p.y+lookAhead)[0]-p.x-lookAhead*Math.tan(clamp(p.h*rad,-1.35,1.35))
    bend=offset>11?'우회전 ▶':offset< -11?'◀ 좌회전':'직진'
  }
  if(p.race&&!p.done){
    const race=p.race,gate=race.gates[race.next]
    const dx=gate.x-p.x,dz=gate.z-p.z
    const steer=Math.abs(dx)<8?'':(dx>0?'▶':'◀')+num(Math.abs(dx))+' m '
    const height=Math.abs(dz)<6?'':(dz>0?'↑':'↓')+num(Math.abs(dz))+' m'
    $('goal').innerHTML='<span class="teal">'+gate.label+'</span>　'+num(gate.y-p.y)+' m　'+steer+height+
      (p.airflow?'<small class="wind">'+windLabel(p.airflow)+'</small>':'')+
      '<small>'+race.summary()+'</small><small class="teal">'+race.ghostStatus(p.y)+'</small>'
  }else if(p.volley&&!p.done){
    const {wave,live,next,evaded,pattern}=p.volley
    const target=live.find(m=>m.y>p.y)
    const warning=target?pattern+'<br>'+p.volley.count+'발 · '+(target.locked?'회피!':'추적 중')+' '+num(target.y-p.y)+' m':'다음 발사 '+Math.max(0,Math.ceil(next-p.t))+'초'
    $('goal').innerHTML='<span class="'+(target?'incoming':'teal')+'">'+warning+'</span><small>'+bend+'　WAVE '+wave+'　회피 '+evaded+'발　'+num(p.score)+' 점</small>'
  }else if(p.mode&&!p.done){
    const ob=p.obstacle(p.i),after=p.i+1<p.total?p.obstacle(p.i+1).label:'결승'
    const time=p.endless?((p.y+920)/1000).toFixed(2)+' km':(p.time-p.t).toFixed(1)+' s'
    const count=p.endless?p.i:p.i+'/'+p.total
    $('goal').innerHTML=ob.label+'　'+Math.max(0,num(ob.y-p.y))+' m　·　'+time+'<small>'+(bend?bend+'　':'')+count+'　'+num(p.score)+' 점　|　다음 '+after+'</small>'
  }
  $('end').hidden=!p.done&&!paused
  if(!$('end').hidden){
    $('end').querySelector('h2').textContent=p.done||'일시정지'
    $('end').querySelector('p').textContent=p.race?p.race.course.name+' · '+p.race.windName+' · '+FLEET[p.kind][0]+'　'+p.race.summary():modes[p.mode]+'　'+num(p.score)+' 점　'+p.t.toFixed(1)+' s'+(p.volley?' · 회피 '+p.volley.evaded+'회':'')
    if(p.race?.finished){
      const ghost=p.race.ghost
      if(ghost.failed||ghost.saved)$('end').querySelector('p').textContent+=ghost.failed?' · 고스트 저장 불가':' · 고스트 저장 완료'
    }
    $('resume').textContent=p.done?(stick&&!keyboard?'다시 도전 (R / HOTAS 11)':'다시 도전 (R)'):'계속 (P)'
  }
}
function frame(now){
  const real=Math.max(0,(now-last)/1000),dt=Math.min(.1,real);last=now
  frames++;elapsed+=dt
  if(elapsed>=.6){fps=Math.round(frames/elapsed);frames=elapsed=0}
  const pad=poll(),stop=paused||!!p.done||!!dialog()
  if(!stop){
    acc+=p.simulationDelta(real)
    while(acc>=1/120){
      const power=down('KeyW')-down('KeyS')
      if(power)synced=false
      p.step(1/120,[down('ArrowRight')-down('ArrowLeft')||pad[0],down('ArrowDown')-down('ArrowUp')||pad[1],down('KeyD')-down('KeyA')||pad[2],p.throttle+power*.38/120,down('Space')||pad[3],down('PageUp')-down('PageDown')+pad[4]])
      acc-=1/120
    }
  }
  ui-=dt
  if(ui<=0){hud();mix(stop);ui=.075}
  draw(p,view,look)
  requestAnimationFrame(frame)
}
reset();resize(low);draw(p,0,look);$('loading').textContent=''
requestAnimationFrame(frame)
