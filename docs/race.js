// Azure Strait, point-to-point. Coordinates use the same metres as Flight.
export const gates=[0,36,125,92,-32,-130,-70,58,108,0].map((x,i)=>({
  x,y:-740+400*i,z:[60,64,83,96,69,49,61,90,75,55][i],
  w:i===0||i===9?56:43,h:i===0||i===9?34:27,
  label:i===0?'START':i===9?'FINISH':'CP '+String(i).padStart(2,'0')
}))
export const checkpoints=gates.length-2
export function clock(ms){
  if(ms==null)return '--:--.---'
  const n=Math.round(ms)
  return String(Math.floor(n/60000)).padStart(2,'0')+':'+String(Math.floor(n/1000)%60).padStart(2,'0')+'.'+String(n%1000).padStart(3,'0')
}
export class Race{
  constructor(kind){
    this.key='skybound.azure.v1.'+kind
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
    const gate=gates[this.next]
    if(this.start!==null)this.ms=Math.round((p.t-this.start)*1000)
    if(p.z<=8){p.done='수면 충돌';return}
    if(p.y<y){p.done='역방향 비행';return}
    if(y>=gate.y||p.y<gate.y)return
    // Interpolate both position and timestamp at the gate plane, even for jets.
    const f=(gate.y-y)/(p.y-y),at=p.t-dt*(1-f)
    if(Math.abs(x+(p.x-x)*f-gate.x)>gate.w||Math.abs(z+(p.z-z)*f-gate.z)>gate.h){
      p.done=gate.label+' 통과 실패'
      return
    }
    if(this.next===0)this.start=at
    this.next++
    if(this.next===gates.length){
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
      p.done=this.record?'개인 최고 기록!':'레이스 완주'
    }else{
      p.note=gate.label+'  ·  '+(this.next===1?'GO!':clock((at-this.start)*1000))
      p.until=p.t+1.1
    }
  }
  summary(){
    return 'LAP '+clock(this.ms)+'　·　CP '+Math.min(checkpoints,Math.max(0,this.next-1))+'/'+checkpoints+
      '　·　'+(this.unavailable?'기록 저장 불가':'BEST '+clock(this.best))
  }
}
