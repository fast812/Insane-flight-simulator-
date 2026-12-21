import {clearance} from './hull.js'

const {min,max,abs,hypot}=Math
const bound=(n,a,b)=>max(a,min(b,n))

// Coordinates match the course: x across, y along the run, z above water.
function blocked(p,m){
  if(abs(m.x)>79.6||m.z<8.4)return true
  for(let i=max(0,p.i-2);i<=p.i+1;i++){
    if(abs(p.rows.get(i)[0]-m.y)>31)continue
    for(const [x,y,z,w,d,h,angle] of p.obstacle(i).boxes){
      if(abs(m.y-y)>d+.45)continue
      const c=Math.cos(angle),s=Math.sin(angle),u=m.x-x,v=m.z-z
      if(abs(u*c-v*s)<=w+.4&&abs(u*s+v*c)<=h+.4)return true
    }
  }
  return false
}

export class Pursuit{
  constructor(){
    this.next=15;this.wave=0;this.live=[];this.bursts=[]
    this.evaded=0;this.traps=0;this.message='';this.until=0
  }
  launch(p){
    const count=p.t>=90?3:p.t>=45?2:1
    this.wave++
    for(let i=0;i<count;i++){
      const side=(i%2?-1:1)*(this.wave%2?1:-1)
      const m={x:bound(p.x+side*(10+i*4),-74,74),y:p.y-84-i*18,
        z:bound(p.z+1.4+side*(4+i*3),14,145),age:0,locked:false}
      // Never launch inside a wall or closer than the warning distance.
      for(let j=0;j<10&&blocked(p,m);j++)m.y-=8
      this.live.push(m)
    }
    this.next=p.t+max(10,15-this.wave*.6)
  }
  step(p,dt,travel){
    if(p.t+1e-9>=this.next)this.launch(p)
    while(this.bursts.length&&p.t-this.bursts[0].t>.65)this.bursts.shift()
    for(let i=this.live.length-1;i>=0;i--){
      const m=this.live[i]
      m.age+=dt
      // Arcade chase: fixed closing pace across aircraft, boost opens the gap.
      m.y+=travel+dt*(16+min(3,this.wave*.25)-(p.boost>0?34:0))
      const gap=p.y-m.y
      if(gap<23)m.locked=true
      if(!m.locked){
        const follow=min(1,dt*1.8)
        m.x+=bound((p.x-m.x)*follow,-19*dt,19*dt)
        m.z+=bound((p.z+1.4-m.z)*follow,-15*dt,15*dt)
      }
      const crash=blocked(p,m)
      if(!crash&&abs(gap)<8&&clearance(p.body.parts,p.x-m.x,p.z+1.4-m.z,-gap,.36,.36,.6,0)<=0){
        p.done='미사일 피격';return
      }
      if(crash||m.age>=8-1e-9||gap< -8){
        this.live.splice(i,1)
        this.evaded++
        if(crash){
          this.traps++;this.bursts.push({...m,t:p.t})
        }
        p.score+=crash?2000:1000
        this.message=crash?'장애물 유도 +2,000':'미사일 회피 +1,000'
        this.until=p.t+1.5
      }
    }
  }
  nearest(p){
    let best=null
    for(const m of this.live){
      const x=m.x-p.x,z=m.z-p.z-1.4,d=hypot(x,z,m.y-p.y)
      if(!best||d<best.d)best={x,z,d,locked:m.locked}
    }
    return best
  }
}
