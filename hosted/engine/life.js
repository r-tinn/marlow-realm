import {route,clear} from './nav.js'
import {props} from './public/world.js'

const cycle={count:23,wave:14,fish:32,chop:18,mine:18,hammer:17}
const deposits=new Map(props.filter(p=>p.kind==='rock'||p.kind==='tree').map(p=>[p.x+','+p.z,p.id]))

// Use the server clock so two visitors see the same shift change. Workers
// borrow the player's walk grid but never take actual resources from a node.
export function work(game,t){
 if(t.pause>game.time)return
 if(t.path.length){
  game.advance(t,t.pasture?(t.kind==='hen'?.096:.064):.238)
  return
 }
 if(t.pause===undefined){
  t.pause=game.time+parseInt(t.id.slice(1))*13%26
  t.station=0;t.reps=0
  return
 }
 if(t.pasture){
  const [x,z,X,Z]=t.pasture
  const cells=[]
  for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
   const u=t.x+dx,v=t.z+dz
   if(dx===0&&dz===0||u<=x||u>=X||v<=z||v>=Z||!clear(u,v))continue
   if(game.townsfolk.some(a=>a!==t&&a.pasture===t.pasture&&Math.hypot((a.path.at(-1)||a).x-u,(a.path.at(-1)||a).z-v)<1))continue
   cells.push([u,v])
  }
  if(cells.length){
   const path=route(t,...cells[Math.floor(game.localRandom()*cells.length)])
   if(path.every(p=>p.x>x&&p.x<X&&p.z>z&&p.z<Z))t.path=path
  }
  t.pause=game.time+16+Math.floor(game.localRandom()*49)
  return
 }
 const [,,x,z,action,times]=t.duties[t.station]
 const depleted=game.targets.get(deposits.get(x+','+z))?.down
 if(t.left>0&&!depleted){
  t.left--
  if(!t.left){
   t.action='';t.reps++
   t.pause=game.time+2
  }
  return
 }
 if(depleted||t.reps>=times){
  t.station=(t.station+1)%t.duties.length
  t.reps=0;t.left=0;t.action=''
  t.pause=game.time+8+Math.floor(game.localRandom()*11)
  const [u,v]=t.duties[t.station]
  if(t.duties.length>1)t.path=route(t,u,v)
  return
 }
 t.face=Math.atan2(x-t.x,z-t.z)
 t.length=t.left=cycle[action]
 t.action=action
}
