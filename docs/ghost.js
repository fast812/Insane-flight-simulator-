import {Euler,Quaternion} from './three.module.min.js'

const rad=Math.PI/180
const maxFrames=6000
// Frame: elapsed milliseconds, position in decimetres, attitude in tenths of a degree.
function load(key){
  try{
    const frames=JSON.parse(localStorage.getItem(key))
    if(Array.isArray(frames)&&frames.length>=2&&frames.length<=maxFrames&&
       frames.every((v,i)=>Array.isArray(v)&&v.length===7&&v.every(Number.isSafeInteger)&&
         (i===0?v[0]===0:v[0]>frames[i-1][0]&&v[2]>=frames[i-1][2])))return frames
  }catch{}
  return null
}
const angles=new Euler(),target=new Quaternion()
function attitude(frame){
  return angles.set(frame[4]*rad/10,-frame[5]*rad/10,-frame[6]*rad/10,'YXZ')
}

export class Ghost{
  constructor(key){
    this.key=key+'.ghost1'
    this.replay=load(this.key)
    this.frames=[]
    this.enabled=true
    this.saved=false
    this.failed=false
  }
  get duration(){return this.replay?.at(-1)[0]??null}
  capture(ms,p,x=p.x,y=p.y,z=p.z,gate=false){
    if(!this.frames)return
    const last=this.frames.at(-1)
    if(last&&!gate&&ms-last[0]<100)return
    if(last&&ms===last[0])this.frames.pop()
    if(this.frames.length>=maxFrames){this.frames=null;return}
    this.frames.push([ms,...[x,y,z,p.pitch??0,p.h??0,p.bank??0].map(v=>Math.round(v*10))])
  }
  finish(){
    // Keep the fastest replayable lap independently of pre-ghost personal bests.
    const previous=load(this.key)
    if(!this.frames){this.failed=true;return}
    if(previous&&previous.at(-1)[0]<=this.frames.at(-1)[0])return
    try{
      localStorage.setItem(this.key,JSON.stringify(this.frames))
      this.saved=true
    }catch{this.failed=true}
  }
  sample(ms,rotation){
    if(!this.enabled||!this.replay||ms<0||ms>this.duration)return null
    let lo=0,hi=this.replay.length-1
    while(hi-lo>1){
      const mid=(lo+hi)>>1
      if(this.replay[mid][0]<=ms)lo=mid
      else hi=mid
    }
    const a=this.replay[lo],b=this.replay[hi],f=(ms-a[0])/(b[0]-a[0])
    const mix=i=>(a[i]+(b[i]-a[i])*f)/10
    if(rotation)rotation.setFromEuler(attitude(a)).slerp(target.setFromEuler(attitude(b)),f)
    return {x:mix(1),y:mix(2),z:mix(3)}
  }
}
