import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,profile} from '../game.js'
import {level,need,gifts,values} from '../public/items.js'
import {actors,seeded,taverns} from '../public/world.js'
import {livestock,locked,requirement,resourceKey} from '../public/skills.js'

// Use the same command path as the clients, including the time spent walking,
// interrupted animations and the gap between a server tick and a state update.
function play(t){
 t.mock.method(Math,'random',seeded(717))
 const game=new Game(),world=[...game.targets.values()]
 const select=(name,index=0)=>world.filter(o=>(o.job||o.kind)===name)[index]
 const client=(save={})=>{
  const inbox=[]
  const p=game.join(save,m=>inbox.push(structuredClone(m)))
  return {p,inbox}
 }
 const tick=(n=1)=>{while(n-->0)game.tick()}
 const until=(ok,msg='Timed out',limit=700)=>{
  for(let i=0;i<limit&&!ok();i++)tick()
  assert.ok(ok(),msg)
 }
 const send=(p,type,t,args)=>game.command(p,{type,id:t?.id,...args})
 const act=(p,o,mode)=>send(p,'act',o,{mode})
 const deal=(p,o,choice,item)=>send(p,'deal',o,{choice,item})
 const use=(p,item)=>send(p,'use',null,{item})
 const finish=(p,o,mode)=>{
  act(p,o,mode)
  until(()=>!p.target,'Could not finish '+o.name)
  assert.ok(Math.hypot(p.x-o.x,p.z-o.z)<=game.range(p,o)+.02,'Out of reach of '+o.name)
 }
 return {game,world,select,client,tick,until,send,act,deal,use,finish}
}

test('a fresh adventurer progresses from starter tools through both material tiers by gathering',t=>{
 const {client,world,finish,act,game}=play(t)
 const {p,inbox}=client()
 for(const [skill,basic,next,rare] of [['wood','logs','oak','yew'],['mining','ore','iron','silver']]){
  const nodes=key=>world.filter(o=>resourceKey(o)===key)
  const common=nodes(basic),mid=nodes(next),high=nodes(rare)
  for(const node of [mid[0],high[0]]){
   act(p,node)
   assert.equal(p.target,null)
   assert.match(inbox.at(-1).msg,/requires .* level/)
   assert.ok(!node.down)
  }
  finish(p,common[0])
  assert.equal(level(p.xp[skill]),1)
  finish(p,common[1])
  assert.equal(level(p.xp[skill]),2)
  assert.equal(p.bag[basic],2)
  finish(p,mid[0])
  assert.equal(p.bag[next],1)
  act(p,high[0])
  assert.equal(p.target,null)
  assert.equal(p.bag[rare],undefined)
  let i=1
  while(level(p.xp[skill])<4)finish(p,mid[i++])
  finish(p,high[0])
  assert.equal(p.bag[rare],1)
  assert.ok(high[0].down>game.time)
 }
 const saved=structuredClone(profile(p))
 game.leave(p)
 const {p:q}=client(saved)
 assert.equal(level(q.xp.wood),4)
 assert.equal(level(q.xp.mining),4)
 assert.equal(q.bag.yew,1)
 assert.equal(q.bag.silver,1)
})

test('only quest bosses require Combat training; level one can fight back with melee and spells',t=>{
 const {client,select,act,send,game}=play(t)
 const {p}=client({school:true,knight:1})
 for(const k of ['cutpurse','sentry'])assert.equal(locked(p,select(k)),'',k)
 for(const k of ['goblin','skeleton','brawler','ghoul','highwayman','giant','darkmage','demon','dragon']){
  const foe=select(k)
  assert.equal(locked(p,foe),'',k)
  for(const mode of ['attack','cast']){
   act(p,foe,mode)
   assert.equal(p.target,foe.id)
  }
 }
 for(const [kind,lv] of Object.entries({warden:3,knight:5})){
  const foe=select(kind)
  assert.equal(requirement(foe).lv,lv)
  p.xp.combat=need(lv-1)-1
  for(const mode of ['attack','cast']){
   act(p,foe,mode)
   assert.equal(p.target,null,kind+' incorrectly unlocked')
  }
  p.xp.combat++
  assert.equal(locked(p,foe),'')
  act(p,foe,'attack')
  assert.equal(p.target,foe.id)
 }
 const dragon=select('dragon'),warden=select('warden')
 send(p,'stop')
 Object.assign(p,{x:warden.x,z:warden.z})
 p.xp.combat=0
 send(p,'spell',null,{spell:'burst'})
 assert.equal(warden.hp,warden.max)
 assert.equal(p.mp,20)
 assert.equal(p.xp.combat,0)
 Object.assign(p,{x:dragon.x,z:dragon.z+1})
 send(p,'spell',null,{spell:'burst'})
 assert.ok(dragon.hp<dragon.max)
 assert.ok(dragon.hitters.has(p.id))
 assert.equal(p.mp,11)
 assert.ok(actors.filter(a=>a.farm).every(a=>a.pasture))
 assert.ok(game.townsfolk.some(t=>t.farm))
})

test('farm clicks tend animals, explicit hunts yield meat, and pairs of clients see one respawn',t=>{
 const {game,select,client,finish,act,until,tick}=play(t)
 const a=client(), b=client()
 for(const [kind,product] of [['hen','egg'],['cow','milk'],['sheep','wool']]){
  const animal=select(kind)
  finish(a.p,animal)
  assert.equal(a.p.bag[product],1)
  assert.ok(!animal.down)
  const meat=a.p.bag.meat||0,hide=a.p.bag.hide||0
  act(a.p,animal,'attack')
  until(()=>animal.down,kind+' not hunted')
  assert.equal(a.p.bag.meat,meat+1)
  assert.equal(a.p.bag.bones,meat+1)
  assert.equal(a.p.bag.hide||0,hide+Number(kind!=='hen'))
  act(b.p,animal,'attack')
  assert.equal(b.p.target,null)
  game.publish()
  for(const {inbox} of [a,b]){
   assert.ok(inbox.at(-1).down.includes(animal.id))
   assert.ok(!inbox.at(-1).locals.some(o=>o.id===animal.id))
  }
  tick(animal.down-game.time)
  game.publish()
  for(const {inbox} of [a,b]){
   const state=inbox.at(-1)
   assert.ok(!state.down.includes(animal.id))
   const live=state.locals.find(o=>o.id===animal.id)
   assert.equal(live.hp??livestock[kind].hp,livestock[kind].hp)
  }
  finish(b.p,animal)
  assert.equal(b.p.bag[product],1)
 }
 assert.equal(level(a.p.xp.combat),2)
 assert.equal(a.p.xp.farming,36)
 assert.ok(!b.p.bag.meat)
})

test('racing for the same hen awards one drop and a cancelled hunt cannot change a gentle click',t=>{
 const {game,select,client,act,send,finish,tick}=play(t)
 const hen=select('hen'),a=client().p,b=client().p
 for(const p of [a,b]){
  Object.assign(p,{x:hen.x,z:hen.z})
  act(p,hen,'attack')
 }
 tick(2)
 assert.equal((a.bag.meat||0)+(b.bag.meat||0),1)
 assert.ok(!a.target&&!b.target)
 assert.ok(hen.down>game.time)
 const cow=select('cow')
 act(b,cow,'attack')
 send(b,'stop')
 finish(b,cow)
 assert.equal(b.bag.milk,1)
 assert.equal(cow.hp??livestock.cow.hp,livestock.cow.hp)
 assert.ok(!b.hunt)
})

test('a new hunter can light a fire, cook, eat the roast, bury bones and sell hide',t=>{
 const {game,select,client,finish,until,use,deal}=play(t)
 const {p}=client()
 finish(p,select('tree'))
 finish(p,select('cow'),'attack')
 use(p,'logs')
 assert.ok(game.fires.length)
 use(p,'meat')
 until(()=>!p.target)
 assert.equal(p.bag.meat,undefined)
 assert.equal(p.bag.roast,1)
 assert.equal(p.xp.cooking,40)
 use(p,'roast')
 assert.equal(p.bag.roast,1,'no waste at full health')
 p.hp=2
 use(p,'roast')
 assert.equal(p.hp,22)
 assert.equal(p.bag.roast,undefined)
 use(p,'bones')
 assert.equal(p.xp.spirit,22)
 const market=select('market')
 finish(p,market)
 const before=p.coins
 deal(p,market,'sell','hide')
 deal(p,market,'sell','hide')
 assert.equal(p.coins,before+values.hide)
 assert.equal(p.bag.hide,undefined)
})

test('a campfire never substitutes a second ingredient, duplicates traded meat or cooks after expiry',t=>{
 const {game,client,send,until,use,deal,tick}=play(t)
 const a=client().p,b=client().p
 Object.assign(a.bag,{logs:1,meat:2,raw:1})
 use(a,'logs')
 use(a,'meat')
 until(()=>!a.target)
 assert.equal(a.bag.raw,1)
 assert.equal(a.bag.roast,1)
 const xp=a.xp.cooking
 use(a,'meat')
 until(()=>a.action==='cook')
 deal(a,b,'give','meat')
 until(()=>!a.target)
 assert.equal(a.xp.cooking,xp)
 assert.equal(b.bag.meat,1)
 assert.equal(a.bag.raw,1)
 assert.equal(a.bag.roast,1)
 assert.equal(a.bag.trout,undefined)
 // The cook lights a neighbouring tile. The friend has to step over
 // before starting a recipe in the last half-second of the fire.
 assert.ok(Math.hypot(game.fires[0].x-a.x,game.fires[0].z-a.z)>1)
 send(b,'walk',null,{x:a.x,z:a.z})
 until(()=>!b.path.length)
 tick(game.fires[0].end-game.time-5)
 use(b,'meat')
 until(()=>b.action==='cook')
 until(()=>!b.target)
 assert.equal(b.bag.meat,1)
 assert.equal(b.xp.cooking,0)
 assert.equal(game.fires.length,0)
})

test('a friend can supply goods but cannot bypass another player’s quest levels or buy their trophies',t=>{
 const {client,select,deal}=play(t)
 const a=client().p,b=client().p
 a.visits=[...taverns]
 Object.assign(b.bag,{oak:2,trout:1,iron:2,hide:1,roast:2,loaf:2,milk:1})
 for(const key of ['oak','trout','iron','hide','roast','loaf','milk']){
  const count=b.bag[key]
  for(let i=0;i<count;i++)deal(b,a,'give',key)
  assert.equal(a.bag[key],count)
 }
 const goods={...a.bag}
 for(const [where,quest] of [['ferry','regatta'],['sentry','knight'],['keys','tavern']]){
  const npc=select(where)
  Object.assign(a,{x:npc.x,z:npc.z})
  deal(a,npc,quest)
  assert.equal(a[quest],0)
  assert.deepEqual(a.bag,goods)
 }
 const market=select('market')
 for(const p of [a,b])Object.assign(p,{x:market.x,z:market.z})
 for(const key of ['pennant','crest','charter']){
  assert.ok(!gifts.includes(key))
  assert.equal(values[key],undefined)
  b.bag[key]=1
  deal(b,a,'give',key)
  deal(b,market,'sell',key)
  assert.equal(b.bag[key],1)
  assert.ok(!a.bag[key])
 }
})

test('bank withdrawals, gifts and repeat hand-ins cannot pay for two taverns or two suppers',t=>{
 const {client,select,deal,finish,game}=play(t)
 const a=client({tavern:2,coins:5,bank:195}).p,b=client().p
 const bank=select('bank'),pub=select(taverns[0])
 finish(a,bank)
 finish(b,bank)
 deal(a,bank,'withdraw','all')
 deal(a,bank,'withdraw','all')
 deal(a,b,'give','coins')
 assert.deepEqual([a.coins,b.coins,a.bank],[195,30,0])
 finish(a,pub)
 deal(a,pub,'tavern')
 assert.equal(a.tavern,2)
 assert.equal(a.coins,195)
 finish(b,pub)
 deal(b,a,'give','coins')
 deal(a,pub,'tavern')
 deal(a,pub,'tavern')
 assert.equal(a.inn,pub.job)
 assert.equal(a.coins,0)
 assert.equal(a.bag.charter,1)
 Object.assign(a.bag,{loaf:1,egg:1,roast:1})
 deal(a,b,'give','egg')
 deal(a,pub,'serve')
 assert.equal(a.coins,0)
 assert.equal(a.bag.roast,1)
 deal(b,a,'give','egg')
 deal(a,pub,'serve')
 deal(a,pub,'serve')
 assert.equal(a.coins,45)
 assert.ok(!a.bag.loaf&&!a.bag.roast&&!a.bag.egg)
 const save=structuredClone(profile(a))
 game.leave(a)
 const q=client(save).p
 q.coins=250
 const other=select(taverns[1])
 finish(q,other)
 deal(q,other,'tavern')
 assert.equal(q.coins,250)
 assert.equal(q.inn,pub.job)
 assert.equal(q.bag.charter,1)
})

test('one silver brooch and one payout each survive repeated clicks and reconnects',t=>{
 const {game,client,select,deal,finish}=play(t)
 const a=client({knight:2,regatta:2,bounty:3,xp:{smithing:40},coins:100}).p
 Object.assign(a.bag,{silver:4,yew:2,crest:1,pennant:1})
 const stops=[['smith','charm'],['bank','bounty'],['captain','regatta'],['sentry','knight']]
 function claim(p){
  for(const [where,choice] of stops){
   const npc=select(where)
   finish(p,npc)
   deal(p,npc,choice)
   deal(p,npc,choice)
  }
  assert.equal(p.coins,100-50+180+90+150)
  assert.deepEqual([p.bag.silver,p.bag.yew,p.bag.rune],[2,1,3])
  assert.equal(p.xp.smithing,180)
  assert.ok(!p.bag.crest&&!p.bag.pennant)
  assert.deepEqual([p.knight,p.regatta,p.bounty,p.charm],[3,3,4,true])
 }
 claim(a)
 const save=structuredClone(profile(a))
 game.leave(a)
 claim(client(save).p)
})

test('a returning player can reclaim a stolen purse and walk away without immediate theft',t=>{
 const {client,select,game,deal,finish,tick}=play(t)
 const {p}=client({bank:100,coins:2})
 const thief=select('cutpurse')
 finish(p,thief)
 assert.deepEqual([p.coins,p.missing,p.bank],[0,2,100])
 const save=structuredClone(profile(p))
 game.leave(p)
 const {p:q}=client(save)
 finish(q,thief)
 deal(q,thief,'recover')
 deal(q,thief,'recover')
 tick(10)
 assert.deepEqual([q.coins,q.missing,q.bank],[2,0,100])
})
