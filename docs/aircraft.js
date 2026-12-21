import {wingStation} from './wing.js'
import * as T from './three.module.min.js'
import {FLEET} from './data.js'

const {PI,sin,cos}=Math,rad=PI/180
const V=(...a)=>new T.Vector3(...a)
const dark=0x182739,steel=0x8093a3,light=0xd0dce5
const enamel=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.43,metalness:.13})
const glass=new T.MeshPhongMaterial({color:0x215276,specular:0xbce9ff,shininess:22,side:T.DoubleSide})
const unitBox=new T.BoxGeometry(),unitBall=new T.SphereGeometry(1,20,12)
const cylinder=new T.CylinderGeometry(1,1,1,16)
const axle=V(0,1,0)

// One vertex-coloured draw per rigid assembly, including its trim and fittings.
class Assembly{
  constructor(){this.pos=[];this.norm=[];this.rgb=[]}
  add(shape,color,position=V(),scale=V(1,1,1),rotation=new T.Quaternion()){
    const g=shape.index?shape.toNonIndexed():shape.clone()
    g.applyMatrix4(new T.Matrix4().compose(position,rotation,scale))
    const {position:points,normal}=g.attributes,c=new T.Color(color)
    for(let i=0;i<points.count;i++){
      this.pos.push(points.getX(i),points.getY(i),points.getZ(i))
      this.norm.push(normal.getX(i),normal.getY(i),normal.getZ(i))
      this.rgb.push(c.r,c.g,c.b)
    }
  }
  ell(x,y,z,w,h,d,c){this.add(unitBall,c,V(x,y,z),V(w,h,d))}
  box(x,y,z,w,h,d,c){this.add(unitBox,c,V(x,y,z),V(w,h,d))}
  rod(a,b,r,c){
    const dir=b.clone().sub(a)
    this.add(cylinder,c,a.clone().lerp(b,.5),V(r,dir.length(),r),new T.Quaternion().setFromUnitVectors(axle,dir.normalize()))
  }
  mesh(parent,origin=V()){
    const geo=new T.BufferGeometry()
    for(const [key,arr] of [['position',this.pos],['normal',this.norm],['color',this.rgb]]){
      geo.setAttribute(key,new T.Float32BufferAttribute(arr,3))
    }
    geo.translate(-origin.x,-origin.y,-origin.z)
    const part=new T.Mesh(geo,enamel)
    part.position.copy(origin);parent.add(part)
    return part
  }
}

// Join ordered airframe cross sections into a closed shell.
function skin(rings){
  const n=rings[0].length,idx=[]
  const g=new T.BufferGeometry().setFromPoints(rings.flat())
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
    const a=j*n+i,b=j*n+(i+1)%n
    idx.push(a,b,a+n,b,b+n,a+n)
  }
  const end=(rings.length-1)*n
  for(let i=1;i<n-1;i++)idx.push(0,i+1,i,end,end+i,end+i+1)
  g.setIndex(idx);g.computeVertexNormals()
  return g
}
function oval([z,y,w,h],x=0){
  return Array.from({length:32},(_,i)=>V(x+w*cos(i*PI/16),y+h*sin(i*PI/16),z))
}
const loft=(rows,x)=>skin(rows.map(r=>oval(r,x)))

export function aircraft(kind){
  const jet=kind>=3,falcon=kind===4,biplane=kind===1,racer=kind===2
  const paint=[0xe83219,0xffb000,0x00c9c4,0x1465cf,0xff6926][kind]
  const base=[0xf5f4ee,0x16355b,0xeaf9fb,0xe0ebf7,0x62768e][kind]
  const trim=[0x123762,0xf8f7ee,0x0a2737,0x102c58,0x233348][kind]
  const root=new T.Group(),fixed=new Assembly(),hinges=[]
  root.scale.x=FLEET[kind][4]
  function joint(part,a,b,type,side=0){
    const mesh=part.mesh(root,a)
    mesh.name=type
    const axis=b.clone().sub(a).normalize()
    hinges.push({mesh,axis,type,side})
  }
  const body=jet?[
    [-4.56,.01,.025,.025],[-4.1,.01,.24,.23],[-3.4,.02,.44,.4],[-2.3,.02,.62,.54],
    [-1.1,0,.74,.64],[.4,0,.86,.69],[1.6,.03,.81,.62],[2.8,.08,.61,.49],
    [3.65,.18,.36,.28],[4.45,.2,.045,.05]
  ]:[
    [-2.54,0,.36,.4],[-2.44,0,.54,.52],[-2.1,.01,.61,.6],[-1.35,.04,.68,.66],
    [-.35,.03,.79,.75],[.55,.04,.77,.73],[1.1,.09,.67,.64],[1.9,.17,.51,.49],
    [2.8,.25,.34,.34],[3.8,.3,.18,.19],[4.42,.33,.055,.07]
  ]
  fixed.add(loft(body),base)
  // Fuselage cheatlines follow each oval rather than floating on a flat decal.
  for(const side of [-1,1]){
    for(const [start,end,col] of [[-.18,.06,paint],[.12,.20,trim]]){
      const stripe=body.map(([z,y,w,h])=>{
        const bias=.24*(z+2)/6
        return [start,end].map(a=>V(side*(w+.009)*cos(a+bias),y+h*sin(a+bias),z))
      })
      for(let i=1;i<stripe.length;i++){
        const [a,b]=stripe[i-1],[c,d]=stripe[i]
        const g=new T.BufferGeometry().setFromPoints([a,b,c,c,b,d])
        g.computeVertexNormals();fixed.add(g,col)
      }
    }
  }
  const cabin=jet?[[-2.94,.4,.18,.09],[-2.38,.53,.48,.39],[-1.76,.57,.53,.55],[-1.2,.6,.51,.53],[-.58,.61,.42,.35],[.08,.61,.24,.07]]:
    [[-1.33,.49,.47,.12],[-.87,.55,.68,.51],[-.25,.57,.71,.58],[.44,.57,.68,.54],[.96,.54,.56,.36],[1.4,.53,.37,.1]]
  root.add(new T.Mesh(loft(cabin),glass))
  for(const i of jet?[1,4]:[1,3,4]){
    const rim=oval(cabin[i])
    for(let j=0;j<16;j++)fixed.rod(rim[j],rim[j+1],.025,trim)
  }
  for(const side of [-1,1]){
    for(let i=1;i<cabin.length;i++){
      const point=([z,y,w])=>V(side*w,y,z)
      fixed.rod(point(cabin[i-1]),point(cabin[i]),.035,trim)
    }
  }
  if(!jet){
    fixed.add(loft([[-2.58,0,.4,.42],[-2.45,0,.56,.55],[-2.12,.01,.63,.61]]),paint)
    fixed.ell(0,0,-2.61,.235,.235,.37,light)
    for(const s of [-1,1]){
      fixed.ell(s*.315,.025,-2.557,.153,.098,.045,dark)
      fixed.rod(V(s*.5,-.28,-1.94),V(s*.58,-.38,-1.52),.078,steel)
    }
  }else{
    fixed.add(loft([[-4.59,.01,.02,.02],[-4.12,.01,.25,.24],[-3.41,.02,.45,.41]]),trim)
    for(const s of [-1,1]){
      const x=s*.6
      fixed.add(loft([[-.95,-.02,.44,.4],[-.78,-.02,.51,.46],[.66,0,.54,.49],[2.63,0,.46,.44],[3.16,0,.405,.4]],x),base)
      fixed.ell(x,-.025,-.958,.4,.36,.028,dark)
      fixed.add(loft([[3.13,0,.415,.41],[3.39,0,.42,.42],[3.75,0,.35,.35]],x),0x3b4652)
      fixed.ell(x,0,3.758,.31,.31,.012,0x160f12)
      fixed.ell(x,0,3.774,.219,.219,.01,0xe24818)
      for(let j=0;j<16;j++){
        const a=j*PI/8
        fixed.rod(V(x+.42*cos(a),.42*sin(a),3.38),V(x+.35*cos(a),.35*sin(a),3.75),.018,steel)
      }
    }
  }

  // Each station describes the hinge centre, leading edge and trailing edge.
  // Split the fixed airfoil from the moving panel along the real hinge line.
  function foil(station,lo,hi,mode,color,side,vertical=false){
    const point=(u,q,r)=>{
      const {pivot,front,back,thick}=station(u)
      const v=pivot.clone()
      v.z+=q<0?q*front:q*back
      if(vertical)v.x+=r*thick
      else v.y+=r*thick
      return v
    }
    const a=station(lo).pivot,b=station(hi).pivot
    const strip=(assembly,profile,c)=>{
      const rings=[lo,hi].map(u=>profile.map(([q,r])=>point(u,q,r)))
      assembly.add(skin(rings),c)
    }
    strip(fixed,[[-1,0],[-.96,.51],[-.82,.86],[-.6,1],[-.24,.78],[-.012,.48],[-.012,-.34],[-.7,-.62],[-.95,-.35]],color)
    const panel=mode?new Assembly():fixed
    strip(panel,[[.024,.46],[.9,.068],[1,0],[.99,-.095],[.024,-.33]],mode==='flap'?(falcon?0x52657b:0xc0cbd8):color)
    if(mode){
      const seam=vertical?V(.045,0,0):V(0,.049,0)
      fixed.rod(a.clone().add(seam),b.clone().add(seam),.013,0x354557)
      if(b.x<a.x&&!vertical)joint(panel,b,a,mode,side)
      else joint(panel,a,b,mode,side)
    }
  }

  for(const s of [-1,1]){
    function wing(lower=false){
      const span=lower?5.12:5.81
      function section(u){
        const {y,z,front,back,thick}=wingStation(kind,u,lower)
        return {pivot:V(s*u,y,z),front,back,thick}
      }
      const inner=jet?1.08:.68
      const cut=span*.55,tip=span-.46
      foil(section,.28,inner,null,base,s)
      foil(section,inner,cut-.018,lower?null:'flap',base,s)
      foil(section,cut,tip,'aileron',biplane?paint:base,s)
      foil(section,tip,tip+.12,null,trim,s)
      foil(section,tip+.12,span,null,paint,s)
      // Conformal paint follows the same profile as the wing, including sweep.
      function band(lo,hi,col,slant=0){
        const profile=[[-.96,.51],[-.82,.86],[-.6,1],[-.24,.78],[-.012,.48]]
        function point(u,[f,h]){
          const {pivot,front,thick}=section(u+slant*f)
          return pivot.add(V(0,thick*h+.009,front*f))
        }
        for(let j=1;j<profile.length;j++){
          const a=point(lo,profile[j-1]),b=point(hi,profile[j-1])
          const c=point(lo,profile[j]),d=point(hi,profile[j])
          const g=new T.BufferGeometry().setFromPoints([a,c,b,c,d,b])
          g.computeVertexNormals();fixed.add(g,col)
        }
      }
      band(span-1.23,span-1.155,trim,.32)
      band(span-1.09,span-.79,paint,.32)
      band(span-.74,span-.68,trim,.32)
      for(const u of [inner+.42,cut,span-1.9])band(u,u+.018,biplane?steel:0x576375)
      if(jet){
        // Service hatch and fasteners on the upper wing.
        const {pivot,front,thick}=section(2.13)
        fixed.ell(pivot.x,pivot.y+thick,pivot.z-.59*front,.14,.009,.15,trim)
        fixed.ell(pivot.x,pivot.y+thick+.006,pivot.z-.59*front,.11,.011,.12,steel)
      }
      for(const u of [inner+.18,cut-.2,cut+.18,tip-.2]){
        const {pivot:v,thick}=section(u)
        fixed.ell(v.x,v.y+.45*thick,v.z,.045,.023,.078,steel)
      }
      const end=section(span).pivot
      fixed.ell(end.x,end.y,end.z-.27,.083,.087,.205,s<0?0xff1020:0x00ef84)
      if(jet){
        fixed.ell(end.x,end.y,end.z-.32,.078,.082,.79,trim)
        fixed.ell(end.x,end.y,end.z-.96,.071,.076,.21,paint)
      }
    }
    wing()
    if(biplane){
      wing(true)
      for(const z of [-.48,.38])fixed.rod(V(s*3.76,-.35,z),V(s*4.05,1.23,z+.11),.049,paint)
      fixed.rod(V(s*.76,-.28,0),V(s*4.04,1.22,.05),.015,steel)
      fixed.rod(V(s*.68,1.14,0),V(s*3.76,-.35,.05),.015,steel)
    }else if(kind===0){
      fixed.rod(V(s*.56,-.41,.16),V(s*3.68,.96,-.25),.055,light)
      fixed.rod(V(s*2.5,.47,-.08),V(s*2.5,.94,.16),.033,steel)
    }
    function tail(u){
      return {pivot:V(s*u,.46+u*(jet?.036:.012),3.92+u*(jet?.21:.04)),
        front:(jet?1.45:.92)-u*(jet?.48:.22),back:.48-.085*u,thick:.093-.022*u}
    }
    foil(tail,.08,1.97,'elevator',jet?base:paint,s)
    foil(tail,1.97,2.16,null,trim,s)
  }
  for(const s of falcon?[-1,1]:[0]){
    function vertical(u){
      return {pivot:V(s*(.7+.29*u),.29+u,3.87+u*.31),
        front:(jet?1.91:1.36)-u*(jet?.79:.54),back:.49-.095*u,thick:.112-.036*u}
    }
    foil(vertical,0,1.42,'rudder',jet?trim:base,s,true)
    foil(vertical,1.42,1.51,null,light,s,true)
    foil(vertical,1.51,1.69,null,paint,s,true)
    // Two-digit fin codes, laid out on both sides of the tapered fin.
    const digits=['1110111','0010010','1011101','1011011','0111010','1101011']
    for(const face of [-1,1]){
      const pen=(x,y)=>{
        const {pivot,thick}=vertical(.64+y*.175)
        return pivot.add(V(face*(.98*thick+.012),0,-.5-face*x*.175))
      }
      const lines=[[0,2,1,2],[0,1,0,2],[1,1,1,2],[0,1,1,1],[0,0,0,1],[1,0,1,1],[0,0,1,0]]
      for(let d=0;d<2;d++){
        const offset=d*1.38-1.19
        lines.forEach(([x,y,u,v],j)=>{
          if(digits[d?kind+1:0][j]==='1')fixed.rod(pen(offset+x,y),pen(offset+u,v),.024,jet||biplane?light:trim)
        })
      }
    }
    const tip=vertical(1.69).pivot
    fixed.ell(tip.x,tip.y,tip.z-.16,.069,.057,.17,0xff2921)
  }
  fixed.mesh(root).name='airframe'

  const legs=[]
  for(const s of [-1,0,1]){
    const leg=new Assembly(),z=s?.62:-1.76
    const mount=V(s*.58,-.28,z),hub=V(s*1.09,-1.16,z+.09)
    leg.rod(mount,hub,.063,steel)
    leg.rod(mount,mount.clone().lerp(hub,.57),.093,light)
    leg.rod(V(s*.38,-.28,z+.32),hub,.036,steel)
    const q=new T.Quaternion().setFromAxisAngle(V(0,0,1),PI/2)
    leg.add(cylinder,0x101721,hub,V(.24,.165,.24),q)
    leg.add(cylinder,steel,hub,V(.13,.18,.13),q)
    leg.add(cylinder,light,hub,V(.069,.193,.069),q)
    legs.push({mesh:leg.mesh(root,mount),s})
  }
  let rotor,disc,prev=0
  if(!jet){
    const blades=new Assembly(),num=kind===0?2:kind===1?3:4
    for(let i=0;i<num;i++){
      const a=i*2*PI/num
      const at=r=>V(r*sin(a),r*cos(a),-2.68)
      const q=new T.Quaternion().setFromAxisAngle(V(0,0,1),-a)
      blades.add(unitBall,0x202531,at(.65),V(.092,.54,.04),q)
      blades.add(unitBall,0xffc542,at(1.12),V(.055,.082,.037),q)
    }
    rotor=blades.mesh(root)
    disc=new T.Mesh(new T.CircleGeometry(1.19,48),new T.MeshBasicMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,color:0x384653
    }))
    disc.position.z=-2.68;root.add(disc)
  }
  function update(p){
    for(const {mesh,axis,type,side} of hinges){
      const angle=type==='flap'?p.flap:type==='aileron'?-side*p.r*24:
        type==='elevator'?-p.e*25-p.trim*.55:p.rudder*29
      mesh.quaternion.setFromAxisAngle(axis,angle*rad)
    }
    for(const {mesh,s} of legs){
      mesh.visible=p.gear>.01
      mesh.rotation.z=-s*(1-p.gear)*1.82
      mesh.rotation.x=s?0:-(1-p.gear)*1.76
    }
    if(rotor){
      rotor.rotation.z+=Math.max(0,p.t-prev)*p.rpm*PI/30;prev=p.t
      disc.material.opacity=.045+.16*p.throttle
    }
  }
  return {root,update,hinges,legs}
}
