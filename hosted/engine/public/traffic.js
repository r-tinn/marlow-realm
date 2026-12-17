import * as T from './vendor/three.module.min.js'
import {makeCart,poseCart} from './cart.js'

// Coordinates follow the British left-hand circuit. High Street follows the Z axis.
// Sample by arc length so the wheel speed matches on straights and bends.
const line=[
 [-2.06,22],[-2.06,10],[-2.06,-6],[-2.06,-23],[-2.06,-39],[-2.3,-44.5],
 [-3.78,-48.3],[-4.74,-51.9],[-3.4,-55.37],[0,-56.78],[3.4,-55.37],
 [4.74,-51.9],[3.78,-48.3],[2.3,-44.5],[2.06,-39],[2.06,-23],[2.06,-6],
 [2.06,10],[2.06,22],[2.15,28],[2.9,31.8],[2.44,33.85],[.55,35.02],
 [-1.4,34.6],[-2.55,32.4],[-2.22,28]
].map(([x,z])=>new T.Vector3(x,0,z))
const course=new T.CatmullRomCurve3(line,true)
course.arcLengthDivisions=line.length*120
const length=course.getLength(),speed=2.62
export const freight=Array.from({length:3},(_,i)=>({offset:length*i/3+9}))
export function cartAt(clock,offset=0){
 const u=((clock*speed+offset)%length+length)%length/length
 const p=course.getPointAt(u),a=course.getTangentAt(u)
 return {x:p.x,z:p.z,face:Math.atan2(a.x,a.z)}
}

export function traffic(scene){
 const shade=new T.MeshBasicMaterial({color:0x140e06,opacity:.22,transparent:true,depthWrite:false})
 const shadow=new T.CircleGeometry(1,10)
 const rigs=freight.map(({offset},i)=>{
  const g=makeCart()
  for(const z of [-1.93,.36]){
   const m=new T.Mesh(shadow,shade)
   m.rotation.x=-Math.PI/2;m.position.set(0,.026,z);m.scale.set(.86,1.14,1);g.add(m)
  }
  scene.add(g)
  return {g,offset,i}
 })
 return (time,look,radius)=>{
  for(const {g,offset,i} of rigs){
   const {x,z,face}=cartAt(time,offset)
   g.visible=Math.hypot(x-look.x,z-look.z)<radius
   if(!g.visible)continue
   g.position.set(x,0,z);g.rotation.y=face
   poseCart(g,time+i*2.7,speed)
  }
 }
}
