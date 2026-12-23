import {Race,raceWind} from './race.js?v=21'
import {canyon,cliffX,stride} from './canyon.js'
import {Volley} from './volley.js?v=15'
import {BLOCKS,MOTION,ROWS,FLEET} from './data.js'
import {Quaternion,Euler,Vector3} from './three.module.min.js'
import {hull,clearance} from './hull.js?v=15'
export const rad=Math.PI/180, clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const {sin,cos,abs,max,min,exp}=Math
export function river(y){
  const u=clamp((y+920)/170,0,ROWS.length),i=min(ROWS.length-1,Math.floor(u))
  const [a,w]=ROWS[i-1]||[0,60],[b,v]=ROWS[i]
  return [a+(b-a)*(u-i),w+(v-w)*(u-i)]
}
export const modes=['자유비행','EXPERT','CRAZY','ENDLESS','MISSILE ESCAPE','RACE']
export const ceiling=150, grace=2
export const focusDelay=10, focusDuration=2, focusRate=.35
export const boostMax=100, boostDuration=3
export class Flight{
  constructor(mode=0,kind=0,course,windy=true){
    this.endless=mode===3||mode===4
    this.race=mode===5?new Race(kind,course,windy):null
    this.volley=mode===4?new Volley():null
    this.mode=mode;this.kind=kind;this.stats=FLEET[kind]
    this.body=hull(kind,this.stats[4])
    this.focusCharge=0;this.focus=0
    this.canBoost=this.endless||!!this.race
    this.charge=this.race?boostMax:0;this.boost=0;this.stunt=false;this.inverted=false
    this.x=0;this.y=this.race?-1020:-920;this.z=mode===2?48:mode?58:0
    this.air=!!mode;this.v=mode?45:0;this.vs=this.h=this.pitch=this.bank=this.t=0
    this.gear=this.targetGear=mode?0:1;this.flap=this.targetFlap=this.trim=0
    this.throttle=mode?.415:0;this.rpm=720+1980*this.throttle
    this.r=this.e=this.rudder=0;this.g=1;this.black=0
    this.weather=this.race?0:mode?2:1;this.wind=0;this.acro=false
    this.airflow=this.race?.windy?raceWind(this.race.course,this.y):null
    this.q=new Quaternion();this.rot=new Euler(0,0,0,'YXZ');this.f=new Vector3()
    this.time=mode===1?100:mode===2?102:Infinity
    this.total=[0,BLOCKS.length,ROWS.length,Infinity,Infinity][mode]
    this.i=this.score=this.combo=this.until=0;this.gap=Infinity
    this.done='';this.note='';this.rows=new Map();this.over=0
    if(mode===3){this.next=-920;this.extend()}
  }
  extend(){
    for(let j=this.i;j<this.i+8;j++)if(!this.rows.has(j)){
      const level=min(1,j/45)
      this.next+=1.15*(240-65*level)
      const y=this.next,kind=Math.floor(Math.random()*6)
      const [center]=canyon(y)
      // Fit the opening across the entire gate depth. The canyon is linear
      // between mesh seams; its rock faces can extend 2.8 m into the channel.
      let depth=kind===0?30:6,left,right,turn
      for(;;){
        left=-Infinity;right=Infinity;turn=0
        for(let at=y-depth;;at=min(y+depth,(Math.floor(at/stride)+1)*stride)){
          const [x,w]=canyon(at)
          left=max(left,x-w+4);right=min(right,x+w-4)
          turn=max(turn,abs(x-center))
          if(at===y+depth)break
        }
        if(depth<=6||turn<=12&&min(center-left,right-center)>=24)break
        depth-=3
      }
      const room=min(center-left,right-center)
      const width=min(34-13*level,room)
      const margin=max(0,min(room-width,width-turn-9))
      const motion=kind===4?min(7,margin):0
      const offset=(Math.random()*2-1)*min(14,margin-motion)
      this.rows.set(j,{y,x:center+offset,width,kind,depth,motion,phase:Math.random()*6})
    }
    this.rows.delete(this.i-3)
  }
  // Shared obstacle coordinates for display and collision: x, forward, altitude, half extents and roll.
  obstacle(i){
    if(this.mode===1){
      let [y,a,b,l,u]=BLOCKS[i], [x,z,s]=MOTION[i]||[0,0,0],w=sin(this.t*s+i)
      if(u===115)u=ceiling+25
      return {y,label:l?'아래로':u<92?'위로':a===-68?'오른쪽':b===68?'왼쪽':'양옆',boxes:[[(a+b)/2+x*w,y,(l+u)/2+z*w,(b-a)/2,10,(u-l)/2,0]]}
    }
    if(this.mode===2){
      const [x,w,k,h]=ROWS[i],y=-920+170*(i+1),wave=sin(this.t*(1.2+.11*(i%5))+i*1.9)
      let a=x-w-25,b=x+w+25,l=0,u=ceiling+25
      if(k==='L') a=x+h+(i<8?6:9)*wave
      if(k==='R') b=x+h+(i<8?6:9)*wave
      if(k==='B')l=h
      if(k==='D'){l=9*wave;u=h+l}
      return {y,label:({L:'왼쪽',R:'오른쪽',B:'다리 아래',D:'수문 위'})[k],boxes:[[(a+b)/2,y,(l+u)/2,(b-a)/2,7,(u-l)/2,0]]}
    }
    const {y,x:origin,width:w,kind:k,phase,depth:d,motion}=this.rows.get(i)
    const wave=sin(phase+this.t*(1+min(i,50)*.015))
    const x=origin+motion*wave,z=k===3?11*wave:0
    // Fixed-size side panels move with the opening and terminate inside rock.
    const boxes=[[x-w-60,y,85,60,d,90,0],[x+w+60,y,85,60,d,90,0]]
    if(k===1)boxes.push([x,y,111-(this.t*23+phase*20)%132,6,6,6,0])
    else if(k===2)boxes.push([x,y,56,w,2,1.5,this.t*48*rad+phase])
    else if(k===5)boxes.push([x,y,94-24*clamp(1.5-abs((this.t*.4+phase)%3-1.5)),w,6,17,0])
    else boxes.push([x,y,9+z,w,d,22,0],[x,y,133+z,w,d,52,0])
    return {y,label:['터널','낙석','회전 날개','리프트','이동문','붕괴 다리'][k],boxes,x}
  }
  focusNow(){
    if(!this.endless||this.done||this.focus>0||this.focusCharge<focusDelay)return
    this.focusCharge=0;this.focus=focusDuration
  }
  // Only called during live gameplay. Split the last slow frame at expiry.
  simulationDelta(seconds){
    if(this.done)return 0
    if(!this.endless)return min(.1,seconds)
    const slow=min(seconds,this.focus),normal=seconds-slow
    this.focus-=slow
    if(this.focus<1e-9)this.focus=0
    this.focusCharge=min(focusDelay,this.focusCharge+normal)
    if(focusDelay-this.focusCharge<1e-9)this.focusCharge=focusDelay
    return min(.1,seconds)*(seconds>0?(slow*focusRate+normal)/seconds:1)
  }
  ignite(){
    if(!this.canBoost||this.done||this.boost>0||this.charge<boostMax)return
    this.charge=0;this.boost=boostDuration
  }
  toggle(){
    if(!this.air||this.done)return
    if(this.acro&&(abs(this.bank)>75||abs(this.pitch)>25))return
    this.acro=!this.acro
    this.q.setFromEuler(this.rot.set(this.pitch*rad,-this.h*rad,-this.bank*rad,'YXZ'))
  }
  step(dt,input){
    if(this.done)return
    const [r,e,y,t,brake,tr]=input
    this.t+=dt
    this.trim=clamp(this.trim+tr*4*dt,-10,10)
    let u=this.t,amp=[0,.25,1][this.weather],gust=amp*(sin(2.1*u)+.55*sin(4.7*u))
    this.wind=[0,1.2,4][this.weather]+gust
    let vert=amp*(1.6*sin(1.8*u)+.65*sin(5.7*u))
    this.throttle=clamp(t);this.rpm+=(720+1980*this.throttle-this.rpm)*(1-exp(-2.8*dt))
    this.gear+=clamp(this.targetGear-this.gear,-dt/3,dt/3)
    this.flap+=clamp(this.targetFlap-this.flap,-10*dt,10*dt)
    if(this.race?.windy){
      this.airflow=raceWind(this.race.course,this.y)
      this.wind=this.airflow.cross
      vert=this.airflow.lift
      gust=this.airflow.gust
    }
    let f=1-exp(-6*dt)
    this.r+=(r-this.r)*f;this.e+=(e-this.e)*f;this.rudder+=(y-this.rudder)*f
    this.black=clamp(this.black+dt*(abs(this.g)>6?.65:-.85),0,.82)
    const [,cap,power,rate]=this.stats, v=this.v,old=this.y,oldX=this.x,oldZ=this.z
    const limit=this.acro||this.kind?cap:105
    const extra=this.boost>0?7+power*.6:0
    // Let excess speed bleed off after boost instead of snapping to the cap.
    const top=extra?limit*1.25:this.canBoost?max(limit,v-10*dt):limit
    if(this.acro){
      const auth=clamp(v/32,.2),pr=(this.e*52*rate+this.trim)*auth
      const turn=this.rot.set(pr*rad*dt,-this.rudder*32*rad*dt,-this.r*145*rate*auth*rad*dt,'YXZ')
      this.q.multiply(new Quaternion().setFromEuler(turn)).normalize()
      this.rot.setFromQuaternion(this.q,'YXZ')
      this.pitch=this.rot.x/rad;this.bank=-this.rot.z/rad;this.h=-this.rot.y/rad
      this.g=this.f.set(0,1,0).applyQuaternion(this.q).y+v*pr*rad/9.81
      this.f.set(0,0,-1).applyQuaternion(this.q)
      this.v=clamp(v+dt*(extra+power*(this.throttle-(v/cap)**2)-5*this.f.y-.02*abs(this.g)-this.gear*.65-this.flap*.025),0,top)
      this.vs=this.v*this.f.y+vert-max(0,28-v)*.9
      this.x+=(this.v*this.f.x+this.wind)*dt;this.y-=this.v*this.f.z*dt
    }else{
      const air=this.air,up=air?this.vs-vert:0,gamma=Math.atan2(up,max(v,1)),auth=clamp((v/30)**2)
      this.bank=clamp(this.bank+dt*((air?52*rate*this.r*auth+3*gust:0)-this.bank*(air?.32:6)),-78,78)
      this.pitch=clamp(this.pitch+dt*((24*rate*this.e+this.trim)*auth-this.pitch-1.3*max(0,(this.alpha||0)-15)),air?-32:0,air?26:24)
      this.alpha=this.pitch-gamma/rad
      const q=.5*1.225*exp(-this.z/8500)*(v*v+up*up)*16.2/1030*(this.kind?min(1,(46/max(1,v))**2):1)
      const cl=clamp(.49+.092*this.alpha+.018*this.flap,-1.15,1.65+.015*this.flap)*max(.32,1-.065*max(0,abs(this.alpha)-15))
      const lift=q*cl,drag=q*(.035+.014*this.gear+.055*cl*cl+.000085*this.flap**2+.01*max(0,abs(this.alpha)-15))
      const thrust=power*(this.rpm-720)/1980*(this.kind?1-.83*(v/cap)**2:1/(1+(v/56)**2))
      this.g=lift/9.81
      const normal=lift*cos(this.bank*rad)
      let az=normal*cos(gamma)-drag*sin(gamma)+thrust*sin(this.pitch*rad)-9.81
      let ax=thrust*cos(this.pitch*rad)-drag*cos(gamma)-normal*sin(gamma)
      if(!air){ax-=.32+6*brake;if(this.pitch<2)az=min(0,az)}
      this.vs+=az*dt;this.v=clamp(v+dt*(ax+extra),0,top)
      this.h+=dt*(this.rudder*(air?8:22)*clamp(v/7)+lift*sin(this.bank*rad)/max(19,v)/rad)
      // Give faster aircraft enough bank authority for the same bends.
      if((this.endless||this.race)&&air)this.h+=dt*max(0,v-48)*.20*sin(this.bank*rad)
      this.x+=(v*sin(this.h*rad)+this.wind*clamp(this.z/8))*dt;this.y+=v*cos(this.h*rad)*dt
    }
    // Airspeed stays relative to the air. Tailwind changes ground progress.
    if(this.airflow)this.y+=this.airflow.along*dt
    if(this.boost>0)this.boost=this.boost<=dt+1e-9?0:this.boost-dt
    this.z+=this.vs*dt
    if(this.z<=0){
      this.z=0
      if(this.acro||this.gear<.999||abs(this.x)>32||abs(this.y)>1060||(this.air&&(this.vs< -3.6||abs(this.bank)>12||this.pitch< -7||v>45)))this.done='착륙 실패'
      if(this.air)this.landed=true
      this.air=false;this.vs=0
    }else{this.air=true;this.landed=false}
    if(this.race&&!this.done)this.race.step(this,dt,oldX,old,oldZ)
    else if(this.mode&&!this.done)this.check(old,dt)
    if(this.volley&&!this.done)this.volley.step(this,dt,this.y-old,this.x-oldX)
  }
  check(old,dt){
    const z=this.z+1.4
    this.body.pose(this.pitch*rad,this.h*rad,this.bank*rad)
    const [cx,width]=this.endless?canyon(this.y):this.mode===2?river(this.y):[0,this.mode===1?68:80]
    let bottom=Infinity,back=0,front=0
    for(const {world:[o,a,b,f]} of this.body.parts){
      bottom=min(bottom,z+o.y-abs(a.y)-abs(b.y)-abs(f.y))
      const depth=abs(a.z)+abs(b.z)+abs(f.z)
      back=max(back,o.z+depth);front=max(front,depth-o.z)
      if(abs(this.x-cx)<width-(this.endless?18:11))continue
      for(let i=0;i<8;i++){
        const u=i&1?1:-1,v=i&2?1:-1,t=i&4?1:-1
        const x=this.x+o.x+u*a.x+v*b.x+t*f.x
        const y=this.y-o.z-u*a.z-v*b.z-t*f.z
        if(this.endless){
          const side=x<cx?-1:1,alt=z+o.y+u*a.y+v*b.y+t*f.y
          if(side*(x-cliffX(y,alt,side))>0){this.done=side<0?'왼쪽 벽 충돌':'오른쪽 벽 충돌';return}
          continue
        }
        const [center,limit]=this.mode===2?river(y):[cx,width]
        if(abs(x-center)>limit){this.done=x<center?'왼쪽 벽 충돌':'오른쪽 벽 충돌';return}
      }
    }
    this.over=this.z>ceiling?this.over+dt:0
    if(this.t>this.time)this.done='시간 초과'
    else if(bottom<=(this.mode===1?0:8))this.done=this.mode===1?'지면 충돌':'수면 충돌'
    else if(old>this.y)this.done='역방향 비행'
    else if(this.over>=grace-1e-9)this.done='고도 제한 초과'
    if(this.done||this.volley)return
    const {y,boxes}=this.obstacle(this.i)
    for(let [x,_,alt,a,d,b,angle] of boxes){
      if(this.y+front<y-d||this.y-back>y+d)continue
      const gap=clearance(this.body.parts,this.x-x,z-alt,y-this.y,a,b,d,angle)
      if(gap<=0){this.done='장애물 충돌';return}
      this.gap=min(this.gap,gap);this.inverted||=abs(this.bank)>150
      if(this.endless&&this.acro&&abs(this.bank)>=80)this.stunt=true
    }
    if(this.mode===2&&bottom<11&&this.v>30)this.score+=50*dt
    if(this.y>y+Math.max(...boxes.map(b=>b[4]))+back){
      const bonus=this.gap<1?500:this.gap<2?300:this.gap<5?100:0
      this.combo=bonus?min(5,this.combo+1):0
      const earned=(this.mode===1?100:150)+Math.round(min(this.v,65))+bonus*this.combo+(this.inverted?1000:0)
      this.score+=earned;this.note=(bonus?'NEAR MISS ×'+this.combo+'   ':'')+(this.inverted?'배면   ':'')+'+'+earned
      if(this.endless){
        if(this.stunt&&!this.inverted)this.note+='  곡예'
        if(!this.boost&&this.charge<boostMax){
          const gain=min(boostMax-this.charge,bonus||this.stunt||this.inverted?30:10)
          this.charge+=gain
          this.note+='\nBOOST +'+gain+'%'
        }
        this.stunt=false
      }
      this.until=this.t+1.35;this.gap=Infinity;this.inverted=false
      this.i++
      if(this.endless)this.extend()
      if(this.i===this.total)this.done='완주 성공'
    }
  }
}
