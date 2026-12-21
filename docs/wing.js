// Sections in metres, measured from the centreline to the wing tip.
// The renderer and collision model both use the same planform.
export function wingStation(kind,u,lower=false){
  const jet=kind>2,falcon=kind===4,biplane=kind===1,racer=kind===2
  const t=u/(lower?5.12:5.81)
  const level=lower?-.36:biplane?1.22:racer?.08:jet?.01:.86
  const sweep=jet?(falcon?.36:.4):racer?.046:.007
  return {
    y:level+(biplane?.006:jet?.018:.033)*u,
    z:jet?(falcon?1.12:.88)+sweep*u:.56+sweep*u,
    front:jet?(falcon?2.9-2.21*t:2.13-1.44*t):1.53-(racer?.9:.51)*t,
    back:jet?.68-.4*t:.43-.17*t,
    thick:(jet?.18:.147)*(1-.55*t)
  }
}
