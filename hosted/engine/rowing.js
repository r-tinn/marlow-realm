import {quayX,berth,buoyX,midway,landings} from './public/river.js'

// A route has two Bézier bends. Parameterise it by travelled distance to
// maintain a steady pace around the turn and gently accelerate at the berths.
function makeCourse({sign,z},long){
 const arc=[],start=z+sign*berth
 const width=sign*3.85+(long?buoyX-quayX:0)
 const radius=long?11:7
 for(let i=0;i<=200;i++){
  const t=i/200,u=1-t
  const x=quayX+(3-2*t)*t*t*width
  const Z=start+(midway-start)*(3-2*t)*t*t+sign*radius*3*t*u*(1-2*t)
  arc.push({x,z:Z})
 }
 for(let i=199;i>=0;i--)arc.push({x:arc[i].x,z:2*midway-arc[i].z})
 let distance=0
 for(const [i,p] of arc.entries()){
  if(i)distance+=Math.hypot(p.x-arc[i-1].x,p.z-arc[i-1].z)
  p.s=distance
 }
 const samples=[],ticks=Math.ceil(distance/0.49)+8
 let i=0
 for(let j=0;j<=ticks;j++){
  const edge=Math.min(j,ticks-j)
  const s=distance*(j-4+(j<ticks/2?1:-1)*Math.max(0,8-edge)**2/16)/(ticks-8)
  while(i<arc.length-2&&arc[i+1].s<s)i++
  const a=arc[i],b=arc[i+1],u=(s-a.s)/(b.s-a.s)
  samples.push({x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,face:Math.atan2(a.x-b.x,a.z-b.z)})
 }
 return samples
}
const courses=landings.map(l=>({cross:makeCourse(l,false),regatta:makeCourse(l,true)}))
const walkTicks=11

export function embark(p,dock,trip){
 const side=landings.findIndex(l=>l.job===dock.job)
 if(p.voyage||side<0||!['cross','regatta'].includes(trip))return false
 const {z,sign}=landings[side]
 if(Math.hypot(p.x-quayX,p.z-z)>4)return false
 p.voyage={side,trip,tick:0,x:p.x,z:p.z}
 p.action='board'
 p.face=sign>0?0:Math.PI
 return true
}

// Only finish after walking back onto dry land. Saves never include a
// voyage or a partial completion, so reconnecting cannot skip the course.
export function row(p){
 const v=p.voyage,{trip,side}=v
 const {z,sign}=landings[side],to=landings[1-side]
 const path=courses[side][trip]
 const step=++v.tick-walkTicks
 if(step<0){
  const u=Math.min(1,v.tick/4)
  p.x=v.x+(quayX-v.x)*u
  p.z=v.z+(z-v.z)*u+Math.max(0,(v.tick-4)/6)*sign*berth
  // Turn to face the stern as the last step lands on the thwart.
  if(v.tick>=9)p.face=(sign>0?0:Math.PI)+(v.tick-8)*Math.PI/3
 }else if(step<path.length){
  p.action='row'
  p.left=path.length-step
  p.length=path.length
  Object.assign(p,path[step])
 }else{
  const k=step-path.length+1
  p.left=0;p.action='board'
  p.face=sign>0?0:Math.PI
  p.x=quayX
  p.z=to.z-sign*berth+sign*k*(berth+1)/walkTicks
  if(k>=walkTicks){
   p.z=to.z+sign
   p.voyage=null;p.action=''
   return trip
  }
 }
}
