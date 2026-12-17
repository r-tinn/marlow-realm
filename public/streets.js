// Street bearings from Marlow town centre (© OpenStreetMap contributors).
// A tile is about four metres on High Street. The local grid follows its
// long axis. Geographic north lies 32 degrees clockwise from grid north.
import {houses,parkPaths} from './world.js'
import {laneTracks} from './lanes.js'
export {northAngle} from './atlas.js'
export const circles=[[0,-52,7.44,2.44],[.25,32,5.2,.96],[-.4,39,4.95,.85]]
export const streets=[
 [8.4,[[0,-48],[0,32],[0,39],[0,74]]],
 [7.2,[[0,120],[0,145]]],
 // West Street, Market Square and the rising curve of Spittal Street.
 [6.2,[[-77,-52],[-68,-51],[-57,-48.5],[-44,-47],[-33,-47],[-24,-47.5],[-15,-49],[-6,-52],[-3,-52]]],
 [6.2,[[2,-54],[7,-58],[13,-62],[21,-68],[30,-74],[36,-77],[45,-78]]],
 // Institute Road, Station Road, Pound Lane.
 [5,[[0,5],[12,5],[24,4.5],[35,3.8],[47,3]]],
 [4.5,[[0,32],[10,33],[16,32],[26,29.6],[37,28.5],[46,28.5]]],
 [4.7,[[0,39],[-8,38],[-17,36],[-26,33],[-34,31],[-47,30],[-58,30.5]]]
]
export const tracks=[
 ...streets,...laneTracks,...parkPaths,
 [2.4,[[2,123],[9,124],[16,124],[28,124],[35,123]]],
 [2.2,[[0,52],[17,52],[26,55],[26,69]]],[2.6,[[7,65],[0,64]]],
 [2.5,[[-33,12],[-17,13],[0,13]]]
]
for(const h of houses)if(h.indoor){
 const {x,z,dir,kind}=h,side=Math.sign(x)
 if(Math.abs(dir)===1)tracks.push([2.35,[[side*3,z],[side*9,z]]])
 else tracks.push([2.35,[[x,kind==='keys'?-76:kind==='coach'?-47.5:-47],[x,z+(dir===2?-5:5)]]])
}
const segments=tracks.flatMap(([w,p])=>p.slice(1).map(([X,Z],i)=>{
 const [x,z]=p[i],dx=X-x,dz=Z-z
 return {x,z,dx,dz,length2:dx*dx+dz*dz,r2:(w/2+.24)**2}
}))
export function onRoad(x,z){
 return circles.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r)||segments.some(s=>{
  const u=x-s.x,v=z-s.z
  const t=Math.max(0,Math.min(1,(u*s.dx+v*s.dz)/s.length2))
  return (u-t*s.dx)**2+(v-t*s.dz)**2<s.r2
 })
}
