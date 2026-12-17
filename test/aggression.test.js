import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../game.js'
import {clear,route} from '../nav.js'
import {props,seeded,spawn,wild} from '../public/world.js'

// Use the server's 10 Hz simulation and the same commands as the client.
function play(t){
 t.mock.method(Math,'random',seeded(709))
 const game=new Game(),targets=[...game.targets.values()]
 const foe=kind=>targets.find(a=>a.kind===kind&&a.damage)
 const join=save=>{
  const inbox=[]
  const p=game.join(save,m=>inbox.push(m))
  p.inbox=inbox
  return p
 }
 const tick=(n=1)=>{while(n-->0)game.tick()}
 const until=(ok,n=180)=>{while(n--&&!ok())tick();assert.ok(ok())}
 const send=(p,type,opts)=>game.command(p,{type,...opts})
 return {game,targets,foe,join,tick,until,send}
}

test('a highwayman notices, runs down and kills a fresh adventurer without a click',t=>{
 const {foe,join,tick,until}=play(t)
 const p=join(),h=foe('highwayman')
 const bag={...p.bag}
 Object.assign(p,{x:h.x+7,z:h.z})
 assert.ok(clear(p.x,p.z))
 tick()
 assert.equal(h.victim,p.id)
 assert.ok(h.x>h.start.x)
 assert.ok(p.inbox.some(m=>m.msg?.includes('Stand and deliver')))
 assert.equal(p.target,null)
 until(()=>p.hp<30)
 assert.ok(h.x>h.start.x+4)
 assert.ok(p.inbox.some(m=>m.id===p.id&&m.fx==='attack'&&m.src===h.id))
 assert.equal(h.hitters.size,0)
 assert.equal(p.xp.combat,0)
 until(()=>p.x===spawn.x&&p.z===spawn.z)
 assert.deepEqual(p.bag,bag)
 assert.equal(p.coins,25)
 assert.equal(p.hp,30)
 assert.equal(p.target,null)
 assert.ok(!h.victim)
 assert.ok(p.inbox.some(m=>m.msg?.includes('Highwayman defeated you')))
 until(()=>h.x===h.start.x&&h.z===h.start.z)
 tick(600)
 assert.equal(p.hp,30)
 assert.equal(p.inbox.filter(m=>m.fx==='home').length,1)
})

test('town and south bank ambushers can strike level one, including spellcasters and the drake',t=>{
 const {foe,targets,join,tick}=play(t)
 const kinds=['highwayman','skeleton','ghoul','giant','darkmage','dragon','demon']
 const pairs=targets.filter(t=>!t.frontier&&t.damage&&kinds.includes(t.kind)).map(a=>{
  const p=join()
  Object.assign(p,{x:a.x+1,z:a.z})
  assert.ok(clear(p.x,p.z),a.kind)
  return [a,p]
 })
 assert.ok(kinds.every(k=>foe(k)))
 tick()
 for(const [a,p] of pairs){
  assert.ok(p.hp<30,a.kind)
  assert.ok(p.inbox.some(m=>m.type==='effect'&&m.id===p.id&&m.src===a.id),a.kind)
  assert.equal(p.xp.combat,0)
  assert.equal(a.hitters.size,0)
 }
})

test('running away breaks pursuit, cancels the last chase path and returns the bandit',t=>{
 const {join,foe,tick,until,send}=play(t)
 const h=foe('highwayman'),p=join()
 Object.assign(p,{x:h.x,z:h.z+7})
 tick(7)
 assert.equal(h.victim,p.id)
 assert.ok(h.z>h.start.z)
 send(p,'walk',{x:h.x,z:h.start.z+18})
 until(()=>!h.victim)
 assert.ok(h.z<=h.start.z+14)
 assert.ok(h.path.every(v=>v.z<=h.z))
 until(()=>h.z===h.start.z)
 assert.equal(p.hp,30)
})

test('idle Wilderness beasts patrol separate areas and return after a chase',t=>{
 const {join,targets,tick,until,send}=play(t)
 const p=join(),beasts=targets.filter(t=>t.damage&&(t.frontier||['giant','demon','dragon','darkmage'].includes(t.kind)))
 const captain=targets.find(a=>a.job==='captain')
 assert.ok(beasts.length>=5)
 const visits=beasts.map(()=>new Set())
 for(let i=0;i<1200;i++){
  tick()
  for(const [j,b] of beasts.entries()){
   assert.ok(wild(b.x,b.z)&&clear(b.x,b.z),b.name)
   assert.ok(Math.hypot(b.x-b.start.x,b.z-b.start.z)<=4.25)
   assert.ok(beasts.every(o=>o===b||Math.hypot(o.x-b.x,o.z-b.z)>6))
   visits[j].add(Math.round(b.x)+','+Math.round(b.z))
  }
 }
 for(const [i,v] of visits.entries())assert.ok(v.size>=8,beasts[i].name+' is stuck at '+beasts[i].start.x+','+beasts[i].start.z)
 assert.equal(captain.x,captain.start.x)
 assert.equal(captain.z,captain.start.z)
 const giant=beasts.find(b=>b.kind==='giant'&&!b.frontier)
 Object.assign(p,{x:giant.x,z:giant.z})
 tick()
 assert.equal(giant.victim,p.id)
 send(p,'walk',{x:giant.start.x-10,z:giant.start.z})
 until(()=>Math.hypot(giant.x-giant.start.x,giant.z-giant.start.z)>5)
 send(p,'spell',{spell:'home'})
 until(()=>giant.x===giant.start.x&&giant.z===giant.start.z)
})

test('a bystander can draw aggression without taking credit for another player’s kill',t=>{
 const {game,join,foe,tick,until,send}=play(t)
 const h=foe('highwayman'),p=join(),q=join()
 Object.assign(p,{x:h.x+1,z:h.z})
 Object.assign(q,{x:h.x+4,z:h.z})
 tick()
 assert.ok(p.hp<30)
 send(q,'act',{id:h.id,mode:'cast'})
 until(()=>h.down)
 assert.equal(p.coins,25)
 assert.ok(!p.bag.bones)
 assert.equal(q.coins,25+h.reward)
 assert.equal(q.bag.bones,1)
 assert.ok(!h.victim)
 tick(h.down-game.time)
 assert.equal(h.hp,h.max)
 assert.equal(h.victim,p.id)
 assert.equal(h.hitters.size,0)
})

test('walls hide players and prevent strikes and spells in either direction',t=>{
 const {foe,join,tick,send,until}=play(t)
 const h=foe('highwayman'),p=join({school:true})
 // Place the two actors one square either side of a solid tree trunk.
 const tree=props.find(a=>a.kind==='tree'&&a.x< -70&&clear(a.x-1,a.z)&&clear(a.x+1,a.z))
 assert.ok(tree&&!clear(tree.x,tree.z))
 h.start={...h.start,x:tree.x-1,z:tree.z}
 Object.assign(h,{x:h.start.x,z:tree.z})
 Object.assign(p,{x:tree.x+1,z:tree.z})
 tick()
 assert.ok(!h.victim)
 send(p,'spell',{spell:'burst'})
 assert.equal(h.hp,h.max)
 assert.equal(p.mp,20)
 send(p,'act',{id:h.id,mode:'cast'})
 tick()
 assert.equal(h.hp,h.max)
 assert.equal(p.hp,30)
 until(()=>h.hp<h.max)
 until(()=>p.hp<30)
})

test('home recall, disconnect and boarding a skiff all end a chase',t=>{
 const {game,targets,foe,join,tick,send}=play(t)
 const h=foe('highwayman')
 const p=join()
 Object.assign(p,{x:h.x+1,z:h.z})
 send(p,'act',{id:h.id,mode:'attack'})
 tick()
 assert.ok(h.hitters.has(p.id))
 send(p,'spell',{spell:'home'})
 assert.ok(!h.victim&&!h.hitters.has(p.id))
 const q=join()
 Object.assign(q,{x:h.x+1,z:h.z})
 tick()
 assert.equal(h.victim,q.id)
 game.leave(q)
 assert.ok(!h.victim)
 const landing=targets.find(a=>a.job==='ferry')
 Object.assign(p,{x:landing.x,z:landing.z-1})
 h.start={...h.start,x:p.x,z:p.z-1}
 Object.assign(h,{x:h.start.x,z:h.start.z,path:[]})
 tick()
 assert.equal(h.victim,p.id)
 send(p,'deal',{id:landing.id,choice:'crossing'})
 tick(12)
 assert.ok(p.voyage)
 assert.ok(!h.victim)
})

test('frontier guardians engage untrained travellers even before they interact',t=>{
 const {join,targets,tick}=play(t)
 const p=join(),guards=targets.filter(t=>t.frontier&&t.damage)
 assert.ok(guards.length>=20)
 for(const guard of guards){
  assert.ok(clear(guard.x,guard.z)&&wild(guard.x,guard.z),guard.name)
  Object.assign(p,{x:guard.x,z:guard.z,hp:30})
  tick()
  assert.equal(guard.victim,p.id,guard.name)
  assert.ok(p.hp<30)
  assert.equal(guard.hitters.size,0)
 }
 assert.equal(p.xp.combat,0)
})

test('a single click from town tracks a distant roaming guardian through the final approach',t=>{
 const {targets,join,until,send}=play(t)
 const guardian=targets.find(a=>a.frontier&&a.kind==='darkmage')
 const p=join({tier:2,ward:16,xp:{combat:6400,magic:3200}})
 send(p,'act',{id:guardian.id,mode:'cast'})
 assert.ok(p.path.length>50)
 until(()=>!p.target,900)
 assert.ok(guardian.down)
 assert.equal(p.bag.shard,1)
})

test('friends share a frontier drake kill and see a fresh guardian on respawn',t=>{
 const {game,join,targets,tick,until,send}=play(t)
 const drake=targets.find(a=>a.frontier&&a.kind==='dragon')
 const party=[0,1].map(()=>join({xp:{combat:6400,magic:3200},tier:2,ward:16}))
 const watcher=join()
 for(const p of [...party,watcher])Object.assign(p,{x:drake.x,z:drake.z})
 for(const p of party)send(p,'act',{id:drake.id,mode:'cast'})
 until(()=>drake.down)
 game.publish()
 for(const p of party){
  assert.equal(p.coins,25+drake.reward)
  assert.equal(p.bag.shard,1)
  assert.equal(p.bounty,0)
  assert.ok(p.inbox.at(-1).down.includes(drake.id))
 }
 for(const p of party)send(p,'spell',{spell:'home'})
 assert.equal(watcher.coins,25)
 assert.ok(!watcher.bag.rune&&!watcher.bag.shard)
 tick(drake.down-game.time)
 game.publish()
 assert.equal(drake.victim,watcher.id)
 assert.equal(drake.hitters.size,0)
 assert.ok(watcher.hp<30)
 for(const p of party)assert.equal(p.inbox.at(-1).moving.find(t=>t.id===drake.id).hp,drake.max)
})

test('only frontier monsters can drop a bonus flint rune, and only the named beasts count for the bounty',t=>{
 const {game,join,targets}=play(t)
 const partners=[join(),join()]
 const guards=targets.filter(a=>a.frontier&&a.damage)
 const shareKill=enemy=>{
  for(const p of partners)Object.assign(p,{x:enemy.x,z:enemy.z})
  game.hurt(partners[0],enemy,1,'cast')
  game.hurt(partners[1],enemy,enemy.hp,'attack')
  assert.ok(enemy.down)
  assert.equal(partners[0].bag.rune,partners[1].bag.rune)
 }
 for(const guard of guards)shareKill(guard)
 const runes=partners[0].bag.rune
 assert.ok(runes>0&&runes<guards.length)
 for(const p of partners){
  assert.equal(p.bounty,0)
  assert.equal(p.bag.shard,guards.length)
 }
 for(const kind of ['dragon','demon'])shareKill(targets.find(a=>!a.frontier&&a.kind===kind))
 for(const p of partners){
  assert.equal(p.bounty,3)
  assert.equal(p.bag.rune,runes)
 }
})

test('each rune cache starts guarded, awards one pickup in a race and returns after the timer',t=>{
 const {game,targets,join,tick,send}=play(t)
 const caches=targets.filter(t=>t.kind==='loot'&&t.item==='rune'&&wild(t.x,t.z))
 const guards=targets.filter(t=>t.frontier&&t.damage)
 assert.ok(caches.length>0)
 const friends=[join(),join()]
 const total=()=>friends.reduce((n,p)=>n+(p.bag.rune||0),0)
 for(const cache of caches){
  const guard=guards.find(a=>Math.hypot(a.start.x-cache.x,a.start.z-cache.z)<=3.5)
  assert.ok(guard,cache.name+' has no guardian')
  assert.ok(clear(cache.x,cache.z))
  const before=total()
  for(const p of friends){
   Object.assign(p,{x:cache.x,z:cache.z,hp:30})
   send(p,'act',{id:cache.id})
  }
  tick()
  assert.ok(friends.some(p=>guard.victim===p.id))
  assert.ok(cache.down)
  assert.equal(total(),before+1)
 }
 for(const p of friends)send(p,'spell',{spell:'home'})
 tick(caches.at(-1).down-game.time)
 assert.ok(caches.every(a=>!a.down))
})

test('a frontier pursuit stops at the town edge even when a spell would be in range',t=>{
 const {targets,join,tick,send,until}=play(t)
 const guard=targets.find(a=>a.frontier&&a.kind==='giant')
 const path=route(guard,spawn.x,spawn.z)
 const i=path.findIndex(v=>!wild(v.x,v.z))
 assert.ok(i>=0)
 // Put a guardian near its local exit so the town boundary ends the chase
 // before distance alone could stop it.
 const at=i>=6?path[i-6]:guard.start
 guard.start={...guard.start,x:at.x,z:at.z}
 Object.assign(guard,{x:at.x,z:at.z})
 const p=join({tier:2,school:true})
 Object.assign(p,{x:at.x,z:at.z})
 tick()
 assert.equal(guard.victim,p.id)
 send(p,'walk',path[i])
 until(()=>!wild(p.x,p.z))
 const hp=p.hp
 assert.ok(Math.hypot(p.x-guard.x,p.z-guard.z)<7)
 send(p,'spell',{spell:'burst'})
 assert.equal(guard.hp,guard.max)
 for(let n=0;n<100;n++){
  tick()
  assert.ok(wild(guard.x,guard.z))
  assert.ok(p.hp>=hp)
  assert.ok(!guard.victim)
 }
})
