import {clearance} from './hull.js'

const {min,max,abs}=Math

// Each volley keeps its lanes from launch to pass. No steering after launch.
export class Volley{
  constructor(){
    this.next=3;this.wave=0;this.live=[];this.evaded=0
    this.gap=Infinity;this.stunt=false
  }
  launch(p,forward,lateral){
    const level=min(1,p.t/120)
    const count=p.t>=60?3:p.t>=25?2:1
    const speed=85+level*65
    const warning=2.5-.85*level
    const vertical=this.wave%2===1
    const side=this.wave%4<2?1:-1
    const centerX=max(-76,min(76,p.x+lateral*warning))
    const centerZ=max(11,min(147,p.z+1.4+p.vs*warning))
    this.wave++
    this.next=p.t+5.5-level*2.5
    this.gap=Infinity;this.stunt=false
    for(let i=0;i<count;i++){
      const offset=[0,1,-1][i]*side
      let x=centerX+(vertical?0:offset*15)
      let z=centerZ+(vertical?offset*10:0)
      // Fold edge lanes inward without stacking missiles on the same line.
      if(abs(x)>78){x=centerX;z+=centerZ>80?-12:12}
      if(z<10||z>149){z=centerZ;x+=centerX>0?-16:16}
      this.live.push({x,z,y:p.y+(speed+forward)*warning,speed})
    }
  }
  step(p,dt,travel,drift){
    const forward=max(0,travel/dt)
    if(!this.live.length&&p.t+1e-9>=this.next)this.launch(p,forward,drift/dt)
    if(!this.live.length)return
    for(const m of this.live){
      m.y-=dt*m.speed
      const ahead=m.y-p.y
      if(abs(ahead)>12)continue
      const gap=clearance(p.body.parts,p.x-m.x,p.z+1.4-m.z,ahead,.46,.46,1.85,0)
      if(gap<=0){p.done='미사일 피격';return}
      this.gap=min(this.gap,gap)
      this.stunt||=p.acro&&abs(p.bank)>=80
    }
    if(this.live[0].y-p.y>=-12)return
    this.evaded+=this.live.length
    const near=this.gap<5
    const points=1000*this.live.length+(near?500:0)+(this.stunt?500:0)
    p.score+=points
    p.note=(near?'NEAR MISS  ':'')+(this.stunt?'곡예  ':'')+'회피 +'+points
    p.until=p.t+1.1
    if(!p.boost&&p.charge<100){
      const gain=min(100-p.charge,near||this.stunt?30:10)
      p.charge+=gain;p.note+='\nBOOST +'+gain+'%'
    }
    this.live.length=0
  }
}
