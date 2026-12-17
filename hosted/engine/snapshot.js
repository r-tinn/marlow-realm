import {Game} from './game.js'
import {seeded} from './public/world.js'

// Only the server reads snapshots. Build immutable definitions, shared
// pastures, duty lists and secondary indexes from the current Game.
const defaults=new Game().targets
const fields=['x','z','face','hp','down','hit','left','length','pause','action','station','reps','victim']
const discard=()=>{}

// Navigation produces integer tiles with one of eight neighbouring steps.
// Keep the first absolute tile, then one ASCII digit per remaining step.
function pack(path){
 if(!path.length)return null
 let steps=''
 for(let i=1;i<path.length;i++){
  const prev=path[i-1],next=path[i]
  steps+=4+(next.x-prev.x)+3*(next.z-prev.z)
 }
 return [path[0].x,path[0].z,steps]
}
function unpack(path){
 if(!path)return []
 let [x,z,steps]=path
 const result=[{x,z}]
 for(const code of steps){
  x+=code%3-1;z+=Math.floor(code/3)-1
  result.push({x,z})
 }
 return result
}

// seeded() exposes each full 32-bit state as its output divided by 2^32.
// Preserve the sampled value for the next call so saving consumes no draw.
function resume(next){
 const draw=seeded(next*4294967296)
 let pending=true
 return ()=>{
  if(!pending)return draw()
  pending=false
  return next
 }
}

export function saveWorld(game){
 const changes={}
 for(const t of game.targets.values()){
  if(!t.start)continue // temporary fires are stored once below
  const base=defaults.get(t.id)
  const delta={}
  for(const key of fields)if(t[key]!==base[key])delta[key]=t[key]
  if(t.hitters.size)delta.hitters=[...t.hitters]
  if(t.path.length)delta.path=pack(t.path)
  if(Object.keys(delta).length)changes[t.id]=delta
 }
 const players=Array.from(game.players.values(),p=>({...p,send:undefined,path:pack(p.path)}))
 const next=game.localRandom()
 game.localRandom=resume(next)
 return JSON.stringify({time:game.time,next,players,changes,fires:game.fires})
}

export function loadWorld(json){
 const game=new Game()
 if(!json)return game
 const {time,next,players,changes,fires}=JSON.parse(json)
 game.time=time
 game.localRandom=resume(next)
 for(const [id,delta] of Object.entries(changes)){
  const t=game.targets.get(id)
  if(!t)continue
  if(delta.path)delta.path=unpack(delta.path)
  if(delta.hitters)delta.hitters=new Set(delta.hitters)
  Object.assign(t,delta)
 }
 game.fires=fires
 for(const fire of fires)game.targets.set(fire.id,fire)
 for(const p of players){
  p.path=unpack(p.path)
  p.send=discard
  game.players.set(p.id,p)
 }
 return game
}
