import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, profile } from '../game.js'
import { inBrawl, seeded, spawn, taverns } from '../public/world.js'
import { level } from '../public/items.js'

function setup(t){
 t.mock.method(Math,'random',seeded(901))
 const g=new Game(),targets=[...g.targets.values()]
 const get=kind=>targets.find(a=>kind===(a.job||a.kind))
 function player(save={}){
  const events=[]
  const p=g.join(save,m=>events.push(structuredClone(m)))
  p.events=events
  return p
 }
 function wait(n=1){while(n-->0)g.tick()}
 function until(ok,n=900){while(n--&&!ok())g.tick();assert.ok(ok())}
 const cmd=(p,type,t,args)=>g.command(p,{type,id:t?.id,...args})
 const deal=(p,npc,choice)=>cmd(p,'deal',get(npc),{choice})
 function act(p,t,mode){
  cmd(p,'act',t,{mode})
  until(()=>!p.target)
 }
 return {g,get,player,wait,until,cmd,deal,act,targets}
}

test('the entire Oarsman gang attacks beyond the red line and leaves bystanders alone',t=>{
 const {player,g,cmd,until,wait,targets}=setup(t)
 const p=player({xp:{combat:3600}}),b=player({school:true})
 const crew=targets.filter(t=>t.brawler)
 Object.assign(p,{x:39,z:-77})
 Object.assign(b,{x:39,z:-78})
 wait(80)
 const full=p.hp
 assert.equal(b.hp,30)
 cmd(p,'walk',null,{x:44,z:-77})
 until(()=>crew.every(a=>a.hit))
 assert.ok(p.hp<full&&p.hp>0)
 assert.equal(b.hp,30)
 assert.ok(crew.every(a=>!a.hitters.size))
 cmd(p,'walk',null,{x:38,z:-77})
 until(()=>!inBrawl(p.x,p.z))
 const hp=p.hp
 wait(60)
 assert.ok(p.hp>=hp)
 assert.equal(b.hp,30)
 assert.ok(crew.every(a=>inBrawl(a.x,a.z)))
 cmd(b,'spell',null,{spell:'burst'})
 assert.ok(crew.every(a=>a.hp===a.max))
 Object.assign(p,{hp:1,x:46,z:-77})
 until(()=>p.z===spawn.z,150)
 assert.equal(p.x,spawn.x)
 assert.equal(p.hp,full)
 assert.equal(p.coins,25)
 assert.equal(g.players.size,2)
})

test('two friends racing for ground loot get exactly one drop per respawn',t=>{
 const {player,g,cmd,wait,targets}=setup(t)
 const a=player(),b=player()
 const loot=targets.filter(t=>t.kind==='loot')
 assert.ok(loot.length>=12)
 for(const t of loot.filter(o=>!o.frontier&&!inBrawl(o.x,o.z))){
  const n=p=>t.item==='coins'?p.coins:p.bag[t.item]||0
  for(const p of [a,b]){p.x=t.x;p.z=t.z;cmd(p,'act',t)}
  const before=n(a)+n(b)
  wait(1)
  assert.equal(n(a)+n(b),before+(t.item==='coins'?5:1))
  assert.ok(t.down)
  cmd(b,'act',t);wait(2)
  assert.equal(n(a)+n(b),before+(t.item==='coins'?5:1))
  g.publish()
  for(const p of [a,b])assert.ok(p.events.at(-1).down.includes(t.id))
 }
 wait(450)
 assert.ok(loot.every(t=>!t.down))
})

test('a level-one character must train for older quest turn-ins even with gifts',t=>{
 const {player,act,get,deal}=setup(t)
 const p=player({bag:{ore:1,logs:1,raw:2,loaf:1,milk:1,egg:1}})
 for(const [job,k] of [['school','offer'],['baker','feast'],['angler','offer']]){
  act(p,get(job));deal(p,job,k)
 }
 assert.deepEqual([p.school,p.feast,p.angler],[false,false,false])
 for(const inn of taverns)act(p,get(inn))
 assert.equal(p.trail,false)
 assert.equal(p.coins+p.missing,25)
 p.xp.cooking=40
 act(p,get('duke'));act(p,get('duke'))
 assert.equal(p.trail,true)
 assert.equal(p.coins+p.missing,100)
})

test('friends earn the knight’s crest only after accepting the commission, fighting and surviving',t=>{
 const {player,act,get,deal,cmd,until}=setup(t)
 const knight=get('knight')
 const ready=()=>player({xp:{spirit:160,combat:640,magic:160},tier:2,bag:{iron:2,hide:1},ward:10})
 const party=[ready(),ready()],watcher=ready()
 Object.assign(watcher,{x:-30,z:125})
 cmd(watcher,'act',knight,{mode:'cast'})
 assert.equal(watcher.target,null)
 for(const p of party){
  act(p,get('sentry'))
  deal(p,'sentry','knight')
  assert.equal(p.knight,1)
  assert.ok(!p.bag.iron&&!p.bag.hide)
  Object.assign(p,{x:-30,z:125})
 }
 for(const p of party)cmd(p,'act',knight,{mode:'cast'})
 until(()=>knight.down)
 assert.equal(watcher.bag.crest,undefined)
 assert.ok(watcher.events.some(m=>m.id===knight.id&&m.fx==='burst'))
 for(const p of party){
  assert.equal(p.knight,2)
  assert.equal(p.bag.crest,1)
  act(p,get('sentry'));deal(p,'sentry','knight')
  assert.equal(p.knight,3)
  assert.equal(p.coins+p.missing,25+85+150)
  assert.equal(p.hp,30+2*(level(p.xp.combat)-1)+10+8)
  assert.equal(player(profile(p)).hp,p.hp)
 }
})

test('two same-tick departures from one landing do not stack boats or consume a permit',t=>{
 const {player,deal,wait}=setup(t)
 const a=player(),b=player({regatta:1})
 for(const p of [a,b])Object.assign(p,{x:-19,z:73})
 deal(a,'ferry','crossing')
 deal(b,'ferry','regatta')
 assert.ok(a.voyage&&!b.voyage)
 assert.equal(b.regatta,1)
 wait(30)
 deal(b,'ferry','regatta')
 assert.ok(a.voyage&&b.voyage)
 wait(250)
 assert.equal(b.bag.pennant,1)
 assert.equal(a.bag.pennant,undefined)
})

test('disconnecting a player during a shared campfire leaves the server and cooking intact',t=>{
 const {player,g,cmd,wait}=setup(t)
 const host=player({bag:{logs:1}}),friend=player({bag:{meat:1}})
 Object.assign(friend,{x:1,z:1})
 cmd(host,'use',null,{item:'logs'})
 assert.equal(g.fires.length,1)
 cmd(friend,'act',g.fires[0])
 wait(5)
 g.leave(host)
 wait(12)
 assert.equal(friend.bag.roast,1)
 assert.equal(g.players.size,1)
 g.publish()
 assert.equal(friend.events.at(-1).fires.length,1)
 wait(600)
 assert.equal(g.fires.length,0)
 g.leave(friend)
})

test('an entirely new adventurer can earn a deed by farming, cooking, gathering, visiting pubs and trading',t=>{
 const {player,g,get,deal,act,targets,cmd,until}=setup(t)
 const p=player()
 const find=(kind,n)=>targets.filter(o=>o.kind===kind&&!o.down&&!o.resource).slice(0,n)
 for(const tree of find('tree',2))act(p,tree)
 for(const oak of targets.filter(t=>t.resource==='oak').slice(0,2))act(p,oak)
 for(const copper of find('rock',2))act(p,copper)
 for(const iron of targets.filter(t=>t.resource==='iron').slice(0,2))act(p,iron)
 assert.equal(level(p.xp.mining),3)
 act(p,get('cow'))
 for(const cow of find('cow',2))act(p,cow,'attack')
 act(p,get('fire'))
 assert.equal(p.bag.roast,1)
 act(p,get('fire'))
 assert.equal(p.bag.roast,2)
 const bread=()=>{
  const wheat=find('wheat',1)[0]
  act(p,wheat);act(p,get('mill'));act(p,get('oven'))
 }
 for(let i=0;i<3;i++)bread()
 assert.equal(level(p.xp.cooking),3)
 for(const pub of taverns)act(p,get(pub))
 assert.equal(p.trail,true)
 act(p,get('keys'));deal(p,'keys','tavern')
 assert.equal(p.tavern,1)
 act(p,get('orchard'));deal(p,'orchard','tavern')
 assert.equal(p.tavern,2)
 act(p,get('duke'));deal(p,'duke','tavern')
 assert.equal(p.tavern,2)
 for(let i=0;i<9;i++)bread()
 act(p,get('market'))
 for(let i=p.bag.loaf;i>0;i--)cmd(p,'deal',get('market'),{choice:'sell',item:'loaf'})
 assert.ok(p.coins>=200)
 act(p,get('chequers'));deal(p,'chequers','tavern')
 assert.equal(p.tavern,3)
 assert.equal(p.bag.charter,1)
 assert.equal(p.inn,'chequers')
 const balance=p.coins
 deal(p,'chequers','rest')
 assert.equal(p.coins,balance)
 const reload=structuredClone(profile(p))
 g.leave(p)
 assert.equal(player(reload).inn,'chequers')
})

test('a fresh adventurer can train, restore the bell and earn the Drowned Knight reward',t=>{
 const {player,get,deal,act,targets,cmd,until,wait}=setup(t)
 const p=player()
 act(p,get('captain'));deal(p,'captain','quest')
 cmd(p,'act',get('warden'))
 assert.equal(p.target,null)
 for(let i=0;i<10&&level(p.xp.combat)<3;i++){
  const goblin=targets.find(a=>a.kind==='goblin'&&!a.down)
  act(p,goblin,'cast')
  if(p.bag.bones)cmd(p,'use',null,{item:'bones'})
  if(p.hp<15||p.mp<6){act(p,get('church'));deal(p,'church','rest')}
 }
 assert.equal(p.quest,2)
 act(p,get('church'));deal(p,'church','quest')
 act(p,get('prayer'))
 cmd(p,'act',get('warden'),{mode:'cast'})
 until(()=>{
  if(p.hp<=18)cmd(p,'use',null,{item:'pie'})
  if(p.mp<2)cmd(p,'use',null,{item:'potion'})
  return !p.target
 })
 assert.equal(p.quest,4)
 cmd(p,'spell',null,{spell:'home'})
 wait(10);act(p,get('captain'));deal(p,'captain','quest')
 assert.equal(p.quest,5)
 assert.equal(p.tier,2)
 for(let i=0;i<8&&(level(p.xp.combat)<5||level(p.xp.spirit)<3);i++){
  act(p,get('prayer'))
  const giant=targets.find(a=>a.kind==='giant'&&!a.down)
  act(p,giant,'cast')
  if(p.bag.bones)cmd(p,'use',null,{item:'bones'})
  act(p,get('church'));deal(p,'church','rest')
 }
 assert.ok(level(p.xp.combat)>=5&&level(p.xp.spirit)>=3)
 for(const rock of targets.filter(t=>t.kind==='rock'&&!t.resource).slice(0,2))act(p,rock)
 for(const rock of targets.filter(t=>t.resource==='iron').slice(0,2))act(p,rock)
 act(p,get('cow'),'attack')
 act(p,get('sentry'));deal(p,'sentry','knight')
 assert.equal(p.knight,1)
 act(p,get('duke'))
 for(let i=0;i<6;i++)cmd(p,'deal',get('duke'),{choice:'buy',item:'pie'})
 act(p,get('prayer'))
 act(p,get('ferry'));deal(p,'ferry','crossing')
 until(()=>!p.voyage)
 assert.equal(p.z,122)
 cmd(p,'act',get('knight'),{mode:'cast'})
 until(()=>{
  if(p.hp<=23&&p.bag.pie)cmd(p,'use',null,{item:'pie'})
  return !p.target
 })
 assert.equal(p.knight,2)
 act(p,get('sentry'));deal(p,'sentry','knight')
 assert.equal(p.knight,3)
})
