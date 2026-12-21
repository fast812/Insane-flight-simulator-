import {clearance} from './hull.js'

const {min,max,abs,sin,cos,PI}=Math
const bound=(v,lo,hi)=>max(lo,min(hi,v))
export const maxShots=6
const patterns=['좌우 협공','상하 압박','대각 교차','나선','시간차']
const lanes=[0,1,-1,2,-2,3]

// The first ring covers the plane; the rest cover different escape routes.
function formation(type,i,count,side){
  const lane=lanes[i]*side
  const a=2*PI*i/count
  switch(type){
    case 0:return [lane*12,0]
    case 1:return [0,lane*5.5]
    case 2:return [lanes[i]*10,lane*5]
    case 3:return i?[16*cos(a),side*9*sin(a)]:[0,0]
    default:return [i%2?side*9:0,i%3===0?0:i%3===1?5:-5]
  }
}

export class Volley{
  constructor(){
    this.next=2;this.wave=0;this.live=[];this.evaded=0
    this.bag=[];this.pattern='';this.gap=Infinity;this.stunt=false
  }
  launch(p,forward){
    const level=min(1,p.t/90)
    const count=min(maxShots,3+Math.floor(p.t/20))
    if(!this.bag.length)this.bag=patterns.map((_,i)=>i)
    let pick=Math.floor(Math.random()*this.bag.length)
    if(this.bag.length>1&&patterns[this.bag[pick]]===this.pattern)pick=(pick+1)%this.bag.length
    const type=this.bag.splice(pick,1)[0],side=Math.random()<.5?-1:1
    this.pattern=patterns[type]
    this.wave++;this.next=p.t+3.6-1.2*level
    this.gap=Infinity;this.stunt=false;this.count=count
    const speed=115+75*level
    for(let i=0;i<count;i++){
      const delay=type===4?i*.135:(i%3)*.065
      const duration=2.25-.65*level+delay
      const [dx,dz]=formation(type,i,count,side)
      const angle=2*PI*i/count+side*.48
      const x=bound(p.x+46*cos(angle),-76,76)
      const z=bound(p.z+1.4+31*sin(angle),11,149)
      this.live.push({x,z,y:p.y+(speed+forward)*duration,speed,dx,dz,
        startX:x,startZ:z,angle,spin:type===3?side*PI*1.4:side*.65,
        locked:false,curve:duration-(1.20-.22*level),age:0})
    }
  }
  step(p,dt,travel,drift){
    const forward=max(0,travel/dt)
    if(!this.live.length&&p.t+1e-9>=this.next)this.launch(p,forward)
    if(!this.live.length)return
    for(const m of this.live){
      m.y-=dt*m.speed
      const ahead=m.y-p.y
      if(!m.locked){
        m.age+=dt
        // Blend the animated approach into the current formation, then freeze
        // the lane. A late dodge always moves independently of the marker.
        const t=min(1,m.age/m.curve)
        const blend=t*t*(3-2*t)
        const arc=sin(PI*t)*(abs(m.spin)>1?25:12)
        const angle=m.angle+m.spin*t
        const tx=p.x+bound(drift/dt*.45,-7,7)+m.dx
        const tz=p.z+1.4+bound(p.vs*.45,-5,5)+m.dz
        m.x=bound(m.startX*(1-blend)+tx*blend+arc*cos(angle),-78,78)
        m.z=bound(m.startZ*(1-blend)+tz*blend+arc*sin(angle),10,150)
        m.locked=t===1||ahead<=(m.speed+forward)*.9
      }
      if(abs(ahead)>12)continue
      const gap=clearance(p.body.parts,p.x-m.x,p.z+1.4-m.z,ahead,.46,.46,1.85,0)
      if(gap<=0){p.done='미사일 피격';return}
      this.gap=min(this.gap,gap)
      this.stunt||=p.acro&&abs(p.bank)>=80
    }
    for(let i=this.live.length-1;i>=0;i--){
      if(this.live[i].y-p.y< -12)this.live.splice(i,1)
    }
    if(this.live.length)return
    this.evaded+=this.count
    const near=this.gap<5
    const points=1000*this.count+(near?500:0)+(this.stunt?500:0)
    p.score+=points
    p.note=(near?'NEAR MISS  ':'')+(this.stunt?'곡예  ':'')+'회피 +'+points
    p.until=p.t+1.1
    if(!p.boost&&p.charge<100){
      const gain=min(100-p.charge,near||this.stunt?30:10)
      p.charge+=gain;p.note+='\nBOOST +'+gain+'%'
    }
  }
}
