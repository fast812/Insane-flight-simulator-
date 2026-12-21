import {canyon} from './canyon.js'
import {clearance} from './hull.js?v=15'

const {min,max,abs,sin,cos,PI}=Math
const bound=(v,lo,hi)=>max(lo,min(hi,v))
export const maxShots=12
export const patterns=['좌우 협공','상하 압박','대각 교차','나선','시간차','교차 가위','S자 압박','이중 파동']
const lanes=[0,1,-1,2,-2,3]

// The first ring covers the plane; the rest cover different escape routes.
function formation(type,i,count,side){
  const lane=lanes[i]*side
  const a=2*PI*i/count
  switch(type){
    case 0:return [lane*12,0]
    case 1:return [i>2?side*9:0,lanes[i]*3.8]
    case 2:return [lanes[i]*10,lane*5]
    case 3:return i?[16*cos(a),side*9*sin(a)]:[0,0]
    case 4:return [i%2?side*9:0,i%3===0?0:i%3===1?5:-5]
    case 5:return [lanes[i]*7,side*[0,4,-4,-5,5,0][i]]
    case 6:return [side*[0,6,-6,12,-12,0][i],[0,-4,4,6,-6,3][i]]
    default:return [side*[0,-9,9,0,0,0][i],[0,0,0,5,-5,0][i]]
  }
}

export class Volley{
  constructor(){
    this.next=2;this.wave=0;this.live=[];this.evaded=0
    this.bag=[];this.pattern='';this.gap=Infinity;this.stunt=false
  }
  launch(p,forward){
    const level=min(1,p.t/90)
    const size=min(maxShots/2,3+Math.floor(p.t/20))
    // Draw two distinct patterns per wave, using every pattern in four waves.
    if(this.bag.length<2)this.bag=patterns.map((_,i)=>i)
    const draw=()=>this.bag.splice(Math.floor(Math.random()*this.bag.length),1)[0]
    const pair=[draw(),draw()]
    this.pattern=pair.map(type=>patterns[type]).join(' + ')
    this.wave++;this.next=p.t+3.6-1.2*level
    this.gap=Infinity;this.stunt=false;this.count=size*2
    const speed=115+75*level
    const [center,width]=canyon(p.y)
    const origin=bound((p.x-center)/(width-4),-1,1)
    const flank=abs(origin)>.25?-Math.sign(origin):Math.random()<.5?-1:1
    for(const [group,type] of pair.entries()){
      const side=group?flank:-flank
      for(let i=0;i<size;i++){
        const delay=type===4?i*.16:type===7?(i<Math.ceil(size/2)?0:.72):
          type===5?Math.floor(i/2)*.22:type===6?i*.115:(i%3)*.065
        const duration=2.25-.65*level+delay
        const [xOffset,zOffset]=formation(type,i,size,side)
        const dx=group?flank*min(29,width*.48)+xOffset*.86:xOffset*1.18
        const dz=zOffset*1.25+(group?flank*6:0)
        // Interleave the two sets around one wide ellipse, even near cliffs.
        const angle=2*PI*(2*i+group)/this.count+flank*.31
        const y=p.y+(speed+forward)*duration
        const [cx,w]=canyon(y)
        const lane=origin*.12+.86*cos(angle)
        const z=bound(p.z+1.4,50,110)+39*sin(angle)
        this.live.push({x:cx+lane*(w-4),lane,z,y,speed,dx,dz,type,side,group,
          startX:lane,startZ:z,angle,spin:type===3?side*PI*1.4:side*.65,
          locked:false,curve:duration-(1.20-.22*level),age:0})
      }
    }
    this.live.sort((a,b)=>a.y-b.y)
  }
  separate(m){
    // Keep nearby markers distinct when a canyon edge compresses the formation.
    const free=lane=>this.live.every(other=>!other.locked||other===m||
      abs(other.z-m.z)>=4||abs(other.lane-lane)>=.125)
    if(free(m.lane))return
    for(let i=1;i<=15;i++){
      for(const sign of [m.side,-m.side]){
        const lane=m.lane+sign*i*.13
        if(abs(lane)<=1&&free(lane)){m.lane=lane;return}
      }
    }
  }
  step(p,dt,travel,drift){
    const forward=max(0,travel/dt)
    if(!this.live.length&&p.t+1e-9>=this.next)this.launch(p,forward)
    if(!this.live.length)return
    const [center,width]=canyon(p.y)
    const crossSpeed=(drift-center+canyon(p.y-travel)[0])/dt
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
        const tx=p.x-center+bound(crossSpeed*.45,-7,7)+m.dx
        const sway=m.type===6?22*sin(3*PI*t)*m.side:m.type===5?-sin(PI*t)*m.dx*1.85:0
        const tz=p.z+1.4+bound(p.vs*.45,-5,5)+m.dz
        m.lane=bound(m.startX*(1-blend)+(tx*blend+arc*cos(angle)+sway)/(width-4),-1,1)
        m.z=bound(m.startZ*(1-blend)+tz*blend+arc*sin(angle),10,150)
        m.locked=t===1||ahead<=(m.speed+forward)*.9
        if(m.locked)this.separate(m)
      }
      // A locked lane follows the river, independently of later player input.
      const [cx,w]=canyon(m.y)
      m.x=cx+m.lane*(w-4)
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
