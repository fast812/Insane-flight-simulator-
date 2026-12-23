import {Ghost} from './ghost.js'
// All coordinates in metres. Stable IDs preserve records when courses are reordered.
function route(id,name,description,color,spacing,width,height,points){
  const last=points.length-1
  const gates=points.map(([x,z],i)=>({
    x,y:-740+spacing*i,z,w:i===0||i===last?56:width,h:i===0||i===last?34:height,
    label:i===0?'START':i===last?'FINISH':'CP '+String(i).padStart(2,'0')
  }))
  return {id,name,description,color,gates,km:(last*spacing/1000).toFixed(1)}
}
export const courses=[
  route('azure','Azure Strait','해상 · 완만한 선회','#59e5d1',400,43,27,
    [[0,60],[36,64],[125,83],[92,96],[-32,69],[-130,49],[-70,61],[58,90],[108,75],[0,55]]),
  route('mesa','Red Mesa','사막 · 저공 슬라럼','#ffab69',350,40,24,
    [[0,60],[-72,51],[-124,48],[-16,69],[103,54],[69,42],[-47,56],[-110,66],[-28,50],[76,45],[0,55]]),
  route('glacier','Glacier Pass','설산 · 연속 상승과 하강','#94d7ff',500,42,25,
    [[0,60],[55,98],[164,141],[185,180],[85,149],[-67,98],[-183,65],[-145,111],[-24,158],[103,128],[80,83],[0,55]]),
  route('metro','Neon Harbor','항구 도시 · 좁은 연속 코너','#e2a1ff',400,34,22,
    [[0,60],[80,79],[171,61],[74,49],[-65,73],[-157,100],[-56,82],[80,53],[148,71],[28,97],[-104,79],[-135,49],[-29,65],[0,55]])
]
// Signed velocities in course coordinates. Sample by distance so an earlier
// boost changes exposure time, never the location or direction of a gust.
const winds={
  azure:{name:'해풍',cross:3,along:2,lift:.6,period:1050,phase:.5},
  mesa:{name:'돌풍',cross:5,along:2,lift:1.2,period:610,phase:2.4},
  glacier:{name:'산악 기류',cross:4,along:3,lift:2.8,period:1300,phase:4.1},
  metro:{name:'빌딩풍',cross:6,along:2.5,lift:.9,period:720,phase:5.6}
}
export function raceWind(course,y){
  const w=winds[course.id]
  const a=(y-course.gates[0].y)*2*Math.PI/w.period+w.phase
  const pulse=Math.sin(3*a+.7)
  return {
    cross:w.cross*(.75*Math.sin(a)+.25*pulse),
    along:w.along*Math.cos(.6*a),
    lift:w.lift*(.8*Math.sin(1.3*a)+.2*Math.cos(4*a)),
    gust:w.cross*.09*pulse
  }
}
export function clock(ms){
  if(ms==null)return '--:--.---'
  const n=Math.round(ms)
  return String(Math.floor(n/60000)).padStart(2,'0')+':'+String(Math.floor(n/1000)%60).padStart(2,'0')+'.'+String(n%1000).padStart(3,'0')
}
export class Race{
  constructor(kind,course=courses[0],windy=true){
    this.course=course
    this.gates=course.gates
    this.windy=windy
    this.windName=windy?winds[course.id].name:'무풍'
    this.key='skybound.'+course.id+(windy?'.wind1.':'.v1.')+kind
    this.ghost=new Ghost(this.key)
    this.next=0
    this.start=null
    this.ms=0
    this.best=null
    this.finished=false
    this.record=false
    this.unavailable=false
    this.readBest()
  }
  readBest(){
    try{
      const value=Number(localStorage.getItem(this.key))
      if(Number.isSafeInteger(value)&&value>0)this.best=value
    }catch{this.unavailable=true}
  }
  step(p,dt,x,y,z){
    const gate=this.gates[this.next]
    if(this.start!==null)this.ms=Math.round((p.t-this.start)*1000)
    if(p.z<=8){p.done=['mesa','glacier'].includes(this.course.id)?'지면 충돌':'수면 충돌';return}
    if(p.y<y){p.done='역방향 비행';return}
    if(y>=gate.y||p.y<gate.y){
      if(this.start!==null)this.ghost.capture(this.ms,p)
      return
    }
    // Interpolate both position and timestamp at the gate plane, even for jets.
    const f=(gate.y-y)/(p.y-y),at=p.t-dt*(1-f)
    if(Math.abs(x+(p.x-x)*f-gate.x)>gate.w||Math.abs(z+(p.z-z)*f-gate.z)>gate.h){
      p.done=gate.label+' 통과 실패'
      return
    }
    if(this.next===0)this.start=at
    this.ms=Math.round((p.t-this.start)*1000)
    this.ghost.capture(Math.round((at-this.start)*1000),p,x+(p.x-x)*f,gate.y,z+(p.z-z)*f,true)
    this.next++
    if(this.next===this.gates.length){
      this.finished=true
      this.ms=Math.round((at-this.start)*1000)
      this.readBest()
      if(this.best===null||this.ms<this.best){
        try{
          localStorage.setItem(this.key,String(this.ms))
          this.best=this.ms
          this.record=true
        }catch{this.unavailable=true}
      }
      this.ghost.finish()
      p.done=this.record?'개인 최고 기록!':'레이스 완주'
    }else{
      p.note=gate.label+'  ·  '+(this.next===1?'GO!':clock((at-this.start)*1000))
      p.until=p.t+1.1
    }
  }
  ghostStatus(y){
    const ghost=this.ghost
    if(!ghost.enabled)return '고스트 꺼짐 · O'
    if(!ghost.replay)return '첫 완주 후 고스트 생성'
    if(this.start===null)return 'GHOST '+clock(ghost.duration)+' · O 숨기기'
    const other=ghost.sample(this.ms)
    if(!other)return '고스트 완주 · '+clock(ghost.duration)
    const gap=Math.round(y-other.y)
    return 'GHOST · '+(gap===0?'나란히':Math.abs(gap)+' m '+(gap>0?'앞서는 중':'뒤처짐'))+' · O 숨기기'
  }
  summary(){
    const checkpoints=this.gates.length-2
    return 'LAP '+clock(this.ms)+'　·　CP '+Math.min(checkpoints,Math.max(0,this.next-1))+'/'+checkpoints+
      '　·　'+(this.unavailable?'기록 저장 불가':'BEST '+clock(this.best))
  }
}
