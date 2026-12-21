const {sin,cos,floor,min,max}=Math
export const stride=17
export const strata=[8,23,39,58,76,94,111,133,157,207]

// Each cliff section is built from these same cross sections, including seams.
function sample(y){
  const d=y+920
  const t=max(0,min(1,d/440))
  const bend=(d-150)/224+.29*sin(d/344)
  const center=t*t*(3-2*t)*(111*sin(bend)+27*sin(d/135)+19*sin(d/397))
  const width=62+9*cos(d/167)+6*sin(d/83)+4*sin(d/51)
  return [center,width]
}
export function canyon(y){
  const a=floor(y/stride)*stride,t=(y-a)/stride
  const [x,w]=sample(a),[u,v]=sample(a+stride)
  return [x+(u-x)*t,w+(v-w)*t]
}
export function cliffVertex(y,side,j){
  const [x,w]=sample(y)
  const n=y/stride
  const face=sin(n*1.17+side*5+j*.66)+cos(n*.54+j*1.73)
  const rock=5+2.4*face+3*sin(n*.33+j*.82)+max(0,j-7)*8
  const z=strata[j]+(j===9?19*sin(n*.58+side)+10*face:0)
  return [x+side*(w+rock),z,-y]
}
// Interpolate across the same diagonal as the two rendered triangles.
export function cliffX(y,z,side){
  const a=floor(y/stride)*stride,t=(y-a)/stride
  let j=0
  while(j<7&&z>strata[j+1])j++
  const f=max(0,min(1,(z-strata[j])/(strata[j+1]-strata[j])))
  const x=cliffVertex(a,side,j)[0],u=cliffVertex(a+stride,side,j+1)[0]
  if(f<=t)return x*(1-t)+cliffVertex(a+stride,side,j)[0]*(t-f)+u*f
  return x*(1-f)+cliffVertex(a,side,j+1)[0]*(f-t)+u*t
}
