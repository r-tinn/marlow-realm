import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, profile } from '../game.js'
import { clear, route } from '../nav.js'
import { level } from '../public/items.js'
import { wild, brink } from '../public/expansion.js'
import { actors, fences, houses, places, seeded, spawn, taverns } from '../public/world.js'

// Keep wandering and combat deterministic. Advance the same 10 Hz clock as
// the server without starting a socket, saving to disk or waiting in real time.
function world(t) {
  t.mock.method(Math,'random',seeded(1822))
  const game = new Game()
  const targets = [...game.targets.values()]
  const find = (name, i=0) => {
    const target = targets.filter(o => (o.job || o.kind) === name)[i]
    assert.ok(target, 'Missing ' + name)
    return target
  }
  function join(save) {
    const messages = []
    const player = game.join(save, msg=>messages.push(structuredClone(msg)))
    return { player, messages }
  }
  function tick(n=1) {
    for (let i=0; i<n; i++) game.tick()
  }
  function until(done, reason, limit=500) {
    for (let i=0; i<limit && !done(); i++) game.tick()
    assert.ok(done(), reason)
  }
  const act = (p, target, mode) => game.command(p,{type:'act',id:target.id,mode})
  const deal = (p, target, choice, item) => game.command(p,{type:'deal',id:target.id,choice,item})
  const use = (p, item) => game.command(p,{type:'use',item})
  function interact(p, target) {
    act(p,target)
    until(()=>!p.target, 'Did not finish interacting with ' + target.name)
    assert.ok(Math.hypot(p.x-target.x,p.z-target.z) <= game.range(p,target)+.01,
      'Could not reach ' + target.name)
  }
  const animal = kind => targets.find(o=>o.farm && o.kind===kind)
  return {game,join,find,animal,tick,until,act,deal,use,interact}
}

test('all marked destinations and interactions have legal approaches from High Street', t=>{
  const {game,join} = world(t)
  const {player:p} = join()
  const destinations = places.map(([name,x,z])=>({name,x,z,range:0}))
  for (const o of game.targets.values()) destinations.push({...o,range:game.range(p,o)})
  for (const {x,z,range,name} of destinations) {
    let prev=spawn
    for (const step of route(spawn,x,z,range)) {
      assert.equal(Math.max(Math.abs(prev.x-step.x),Math.abs(prev.z-step.z)),1,name)
      assert.ok(clear(step.x,step.z),name)
      // Check both orthogonal squares so diagonal steps can't cut a corner.
      assert.ok(clear(step.x,prev.z) && clear(prev.x,step.z),name)
      prev=step
    }
    assert.ok(Math.hypot(prev.x-x,prev.z-z)<=range,name)
  }
  for (const [x,z] of [[-34,49],[0,-52],[16,65],[-10,90],[3,100],[0,153]]) {
    assert.equal(clear(x,z),false)
    const end=route(spawn,x,z).at(-1)
    assert.ok(clear(end.x,end.z))
  }
  assert.ok(clear(0,100))
})

test('all 24 friends can join together without exhausting the spawn area', t=>{
  const game=new Game()
  // Bound random retries as well, so a regression in the old spawn loop
  // fails the test instead of hanging the entire test process.
  const random=seeded(10)
  let draws=0
  t.mock.method(Math,'random',()=>{
    assert.ok(++draws<10000,'spawn search did not terminate')
    return random()
  })
  const occupied=new Set()
  for (let i=0; i<24; i++) {
    const p=game.join({},()=>{})
    assert.ok(clear(p.x,p.z))
    occupied.add(p.x+','+p.z)
  }
  assert.equal(occupied.size,24)
  assert.equal(game.players.size,24)
})

test('a fractional last step can bring the player into harvesting range', t=>{
  const {join,find,interact}=world(t)
  const {player:p}=join()
  const tree=find('tree',4)
  // 2.4 units away, rounding to a tile only 2 units away. Reach is 2.25.
  Object.assign(p,{x:tree.x+2.4,z:tree.z})
  interact(p,tree)
  assert.equal(p.bag.logs,1)
})

test('keyboard movement expires, respects bridge rails and interrupts click-to-gather', t=>{
  const {game,join,tick,find,act,until} = world(t)
  const {player:p}=join()
  const tree=find('tree')
  act(p,tree)
  until(()=>p.action==='chop','never reached the tree')
  game.command(p,{type:'move',x:0,z:1})
  const start=p.z
  tick(10)
  assert.ok(p.z>start)
  assert.equal(p.dir,null)
  const stopped=p.z
  tick(30)
  assert.equal(p.z,stopped)
  assert.equal(p.bag.logs,undefined)
  assert.equal(p.xp.wood,0)
  Object.assign(p,{x:0,z:100})
  game.command(p,{type:'move',x:1,z:0})
  tick(10)
  assert.ok(p.x>0 && clear(p.x,p.z) && !clear(p.x+1,p.z))
  game.command(p,{type:'walk',x:0,z:125})
  until(()=>p.z===125,'never crossed the bridge')
  assert.equal(p.x,0)
})

test('a tree shared by two cutters yields one log, disappears for both and regrows', t=>{
  const {game,join,find,tick,act,until}=world(t)
  const a=join(), b=join(), tree=find('tree',4)
  for (const [index,{player:p}] of [a,b].entries()) {
    Object.assign(p,{x:tree.x+1,z:tree.z+index})
    act(p,tree)
  }
  tick()
  assert.equal(a.player.action,'chop')
  assert.equal(b.player.action,'chop')
  until(()=>tree.down,'tree never depleted')
  assert.equal(a.player.xp.wood+b.player.xp.wood,30)
  assert.equal((a.player.bag.logs||0)+(b.player.bag.logs||0),1)
  game.publish()
  for (const {messages} of [a,b]) assert.ok(messages.at(-1).down.includes(tree.id))
  tick(tree.down-game.time)
  game.publish()
  for (const {messages} of [a,b]) assert.ok(!messages.at(-1).down.includes(tree.id))
})

test('mining and woodcutting supply the smith, with no charge on failed attempts', t=>{
  const {join,find,interact,deal}=world(t)
  const {player:p}=join()
  const anvil=find('anvil')
  interact(p,anvil)
  deal(p,anvil,'forge')
  assert.equal(p.coins,25)
  assert.equal(p.tier,0)
  for (const tree of [find('tree',4),find('tree',5)]) interact(p,tree)
  for (let i=0; i<3; i++) interact(p,find('rock',i))
  assert.equal(p.bag.logs,2)
  assert.equal(p.bag.ore,3)
  assert.equal(p.xp.mining,96)
  interact(p,anvil)
  deal(p,anvil,'forge')
  assert.equal(p.bag.logs,undefined)
  assert.equal(p.bag.ore,undefined)
  assert.equal(p.coins,15)
  assert.equal(p.tier,1)
  assert.equal(p.hp,35)
  assert.equal(p.xp.smithing,70)
})

test('Nell unlocks double catches and a temporary fire cooks exactly one trout', t=>{
  const {game,join,find,tick,interact,deal,use,until}=world(t)
  const {player:p}=join()
  const spot=find('spot'), angler=find('angler')
  interact(p,find('tree',4))
  interact(p,spot)
  interact(p,spot)
  assert.equal(p.bag.raw,2)
  interact(p,angler)
  deal(p,angler,'offer')
  deal(p,angler,'offer')
  assert.equal(p.coins,55)
  assert.equal(p.bag.raw,undefined)
  interact(p,spot)
  assert.equal(p.bag.raw,2)
  assert.equal(p.xp.fishing,128)
  use(p,'logs')
  const [fire]=game.fires
  assert.ok(fire && game.find(fire.id))
  use(p,'raw')
  until(()=>!p.target,'cooking did not end')
  assert.equal(p.bag.raw,1)
  assert.equal(p.bag.trout,1)
  assert.equal(p.xp.cooking,36)
  p.hp=7
  use(p,'trout')
  assert.equal(p.hp,25)
  tick(fire.end-game.time)
  assert.equal(game.fires.length,0)
  assert.equal(game.find(fire.id),undefined)
})

test('Sainsbury’s and player gifts enforce range, stock and gold balances', t=>{
  const {join,find,deal,interact}=world(t)
  const {player:a}=join(), {player:b}=join()
  const shop=find('sainsburys')
  deal(a,shop,'buy','bread')
  assert.equal(a.coins,25)
  interact(a,find('tree',4))
  interact(a,shop)
  deal(a,shop,'sell','logs')
  deal(a,shop,'sell','logs')
  deal(a,shop,'buy','potion')
  assert.equal(a.coins,24)
  assert.equal(a.bag.potion,3)
  deal(a,b,'give','potion')
  assert.equal(b.bag.potion,2)
  interact(b,a)
  deal(a,b,'give','potion')
  deal(a,b,'give','coins')
  assert.equal(a.bag.potion,2)
  assert.equal(b.bag.potion,3)
  assert.equal(a.coins,19)
  assert.equal(b.coins,30)
  for (let i=0; i<3; i++) deal(a,shop,'buy','pie')
  assert.equal(a.coins,5)
  assert.equal(a.bag.pie,2)
})

test('friends share names and chat but receive only their own inventory', t=>{
  const {game,join}=world(t)
  const a=join(), b=join()
  const edit={type:'edit',name:'Peregrine',color:'#138877',skin:'#de9664',hair:'#483213',style:'braid'}
  game.command(a.player,edit)
  game.command(b.player,{...edit,name:'PEREGRINE'})
  assert.notEqual(b.player.name.toLowerCase(),'peregrine')
  game.command(a.player,{type:'chat',msg:'  Meet at the bridge!  '})
  for (const {messages} of [a,b]) {
    const message=messages.at(-1)
    assert.equal(message.type,'chat')
    assert.equal(message.name,'Peregrine')
    assert.equal(message.msg,'Meet at the bridge!')
  }
  a.player.bag.ore=8
  game.publish()
  for (const {messages,player} of [a,b]) {
    const state=messages.at(-1)
    assert.deepEqual(state.me.bag,player.bag)
    assert.ok(state.players.some(p=>p.name==='Peregrine' && p.appearance.style==='braid'))
    assert.ok(state.players.every(p=>!('bag' in p)))
  }
  game.leave(b.player)
  game.publish()
  assert.deepEqual(a.messages.at(-1).players.map(p=>p.id),[a.player.id])
})

test('the six unique pub stamps award the Tavern Trail bonus only once', t=>{
  const {join,find,interact,deal}=world(t)
  const {player:p}=join({xp:{cooking:40}})
  for (const job of [...taverns,taverns[0]]) interact(p,find(job))
  assert.deepEqual(p.visits,taverns)
  assert.equal(p.bag.pie,4)
  assert.equal(p.coins,100)
  p.hp=1
  p.mp=0
  deal(p,find(taverns[0]),'rest')
  assert.equal(p.coins,98)
  assert.equal(p.hp,30)
  assert.equal(p.mp,20)
})

test('Borlase training, spell cooldowns, consumables and passive recovery', t=>{
  const {game,join,find,tick,interact,deal,use}=world(t)
  const {player:p}=join({xp:{wood:30,mining:32}})
  const spell=spell=>game.command(p,{type:'spell',spell})
  const school=find('school')
  spell('burst')
  assert.equal(p.mp,20)
  interact(p,find('tree',4))
  interact(p,find('rock'))
  interact(p,school)
  deal(p,school,'offer')
  assert.ok(p.school)
  assert.equal(p.xp.magic,60)
  assert.equal(p.bag.logs,undefined)
  assert.equal(p.bag.ore,undefined)
  const goblin=find('goblin')
  Object.assign(p,{x:goblin.x,z:goblin.z+1})
  const mana=p.mp
  spell('burst')
  assert.ok(goblin.down)
  assert.equal(p.mp,mana-9)
  p.hp=8
  spell('heal')
  assert.equal(p.hp,8)
  tick(20)
  assert.equal(p.mp,mana-8)
  const before=p.hp
  spell('heal')
  assert.equal(p.hp,before+16)
  assert.equal(p.mp,mana-14)
  use(p,'potion')
  use(p,'potion')
  assert.equal(p.mp,22)
  assert.equal(p.bag.potion,1)
})

test('an empty mana pool falls back to melee and defeat preserves belongings', t=>{
  const {join,find,act,until}=world(t)
  const {player:p}=join({xp:{combat:160}})
  const thief=find('warden')
  Object.assign(p,{x:thief.x,z:thief.z-2,hp:1,mp:0})
  const pack={...p.bag}
  act(p,thief,'cast')
  until(()=>!p.target,'defeat did not stop combat',15)
  assert.equal(p.mode,'attack')
  assert.ok(thief.hp<thief.max)
  assert.equal(p.x,spawn.x)
  assert.equal(p.z,spawn.z)
  assert.equal(p.hp,34)
  assert.equal(p.mp,20)
  assert.deepEqual(p.bag,pack)
})

test('both contributors restore the bell and keep their rewards across a save', t=>{
  const {game,join,find,interact,act,deal,use,until}=world(t)
  const team=[join({xp:{combat:160}}).player,join({xp:{combat:160}}).player]
  const captain=find('captain'), priest=find('church'), thief=find('warden')
  for (const [i,p] of team.entries()) {
    interact(p,captain)
    deal(p,captain,'quest')
    assert.equal(p.quest,1)
    for (let j=0;j<3;j++) {
      interact(p,find('bones',i*3+j))
      use(p,'bones')
    }
    assert.equal(p.quest,2)
    assert.equal(p.xp.spirit,66)
    interact(p,priest)
    deal(p,priest,'quest')
    assert.equal(p.quest,3)
    assert.equal(p.bag.pie,3)
    game.command(p,{type:'walk',x:thief.start.x-4+i,z:139})
    until(()=>p.z===139 && !p.path.length,'did not reach the south bank')
  }
  const {player:witness}=join()
  Object.assign(witness,{x:17,z:138})
  for (const p of team) act(p,thief,'cast')
  until(()=>{
    for (const p of team) if (p.hp<16) use(p,'pie')
    return thief.down
  },'the team did not defeat the Bell Thief')
  assert.equal(witness.coins,25)
  assert.equal(witness.bag.bones,undefined)
  for (const p of team) {
    assert.equal(p.quest,4)
    assert.equal(p.bag.bell,1)
    assert.equal(p.coins,25+thief.reward)
    game.command(p,{type:'spell',spell:'home'})
    interact(p,captain)
    deal(p,captain,'quest')
    deal(p,captain,'quest')
    assert.equal(p.quest,5)
    assert.equal(p.bag.bell,undefined)
    assert.equal(p.coins,25+thief.reward+125)
    assert.equal(p.tier,2)
    const save=JSON.parse(JSON.stringify(profile(p)))
    game.leave(p)
    const {player:restored}=join(save)
    assert.deepEqual(profile(restored),save)
    assert.notEqual(restored.id,p.id)
  }
})

test('the Regatta Feast consumes farm produce once and unlocks double baking across saves', t=>{
  const {game,join,find,animal,interact,deal,use}=world(t)
  const {player:p}=join()
  const mill=find('mill'), oven=find('oven'), betty=find('baker')
  interact(p,find('farmer'))
  interact(p,mill)
  interact(p,oven)
  assert.equal(p.xp.farming,0)
  assert.equal(p.xp.cooking,0)
  assert.equal(p.bag.flour,undefined)
  assert.equal(p.bag.loaf,undefined)

  function bake(player) {
    interact(player,find('wheat'))
    assert.equal(player.bag.wheat,1)
    interact(player,mill)
    assert.equal(player.bag.wheat,undefined)
    assert.equal(player.bag.flour,1)
    interact(player,oven)
    assert.equal(player.bag.flour,undefined)
  }
  bake(p)
  assert.equal(p.bag.loaf,1)
  interact(p,animal('hen'))
  interact(p,betty)
  deal(p,betty,'feast')
  assert.equal(p.feast,false)
  assert.equal(p.bag.loaf,1)
  assert.equal(p.bag.egg,1)
  interact(p,animal('cow'))
  assert.equal(p.bag.milk,1)
  interact(p,betty)
  deal(p,betty,'feast')
  deal(p,betty,'feast')
  assert.equal(p.feast,true)
  for (const k of ['loaf','milk','egg']) assert.equal(p.bag[k],undefined)
  assert.equal(p.bag.pie,3)
  assert.equal(p.coins,70)
  assert.equal(p.xp.farming,20+18+12+12)
  assert.equal(p.xp.cooking,34+64)
  const saved=structuredClone(profile(p))
  game.leave(p)
  const {player:q}=join(saved)
  bake(q)
  assert.equal(q.bag.loaf,2)
  assert.equal(q.xp.cooking,34+64+34)
  use(q,'loaf')
  assert.equal(q.bag.loaf,2,'full health should preserve food')
  q.hp=3
  use(q,'loaf')
  assert.equal(q.hp,25)
  assert.equal(q.bag.loaf,1)
})

test('friends share the wheat field but each can tend the same animal', t=>{
  const {game,join,find,animal,act,interact,until,tick}=world(t)
  const a=join(), b=join(), crop=find('wheat'), hen=animal('hen')
  for(const {player} of [a,b]) act(player,crop)
  until(()=>!a.player.target&&!b.player.target,'wheat gathering did not finish')
  assert.equal((a.player.bag.wheat||0)+(b.player.bag.wheat||0),1)
  assert.equal(a.player.xp.farming+b.player.xp.farming,20)
  game.publish()
  for(const {messages} of [a,b])assert.ok(messages.at(-1).down.includes(crop.id))
  tick(crop.down-game.time)
  game.publish()
  for(const {messages} of [a,b])assert.ok(!messages.at(-1).down.includes(crop.id))
  interact(a.player.bag.wheat?b.player:a.player,crop)
  for(const {player} of [a,b]){
    interact(player,hen)
    interact(player,hen)
    assert.equal(player.bag.egg,1)
    assert.equal(player.xp.farming,32)
  }
  tick(160)
  interact(a.player,hen)
  assert.equal(a.player.bag.egg,2)
  assert.equal(b.player.bag.egg,1)
  interact(a.player,animal('sheep'))
  assert.equal(a.player.bag.wool,1)
})

test('trading ingredients during grinding or baking cannot duplicate food or XP', t=>{
  const {join,find,interact,act,until,deal}=world(t)
  const {player:a}=join(), {player:b}=join()
  interact(a,find('wheat'))
  for(const [machine,ingredient,product,skill,action] of [
    ['mill','wheat','flour','farming','harvest'],['oven','flour','loaf','cooking','bake']
  ]) {
    const target=find(machine)
    interact(b,target)
    const xp=a.xp[skill]
    act(a,target)
    until(()=>a.action===action,'never started '+machine)
    deal(a,b,'give',ingredient)
    until(()=>!a.target,'did not stop after losing '+ingredient)
    assert.equal(a.bag[ingredient],undefined)
    assert.equal(a.bag[product],undefined)
    assert.equal(b.bag[ingredient],1)
    assert.equal(a.xp[skill],xp)
    deal(b,a,'give',ingredient)
    interact(a,target)
    assert.equal(a.bag[product],1)
  }
})

test('all market traders buy farm produce and enforce stock, prices and range', t=>{
  const {join,find,animal,interact,deal}=world(t)
  const {player:p}=join()
  const [mara,edwin,jory]=[0,1,2].map(i=>find('market',i))
  interact(p,animal('sheep'))
  deal(p,mara,'sell','wool')
  assert.equal(p.bag.wool,1)
  interact(p,find('sainsburys'))
  deal(p,find('sainsburys'),'buy','wheat')
  assert.equal(p.bag.wheat,undefined)
  interact(p,mara)
  deal(p,mara,'sell','wool')
  deal(p,mara,'sell','wool')
  deal(p,mara,'buy','rune')
  assert.equal(p.coins,32)
  assert.equal(p.bag.wool,undefined)
  assert.equal(p.bag.rune,undefined)
  interact(p,edwin)
  deal(p,edwin,'buy','shard')
  assert.equal(p.bag.shard,undefined)
  deal(p,edwin,'buy','wheat')
  assert.equal(p.bag.wheat,1)
  interact(p,jory)
  deal(p,jory,'buy','egg')
  deal(p,jory,'buy','milk')
  assert.equal(p.bag.egg,1)
  assert.equal(p.bag.milk,1)
  assert.equal(p.coins,32-4-6-7)
})

test('prayer restores mana, scales with burial XP and mitigates incoming spells', t=>{
  const {game,join,find,act,interact,use,until}=world(t)
  const {player:p,messages}=join({xp:{combat:160}})
  const altar=find('prayer'), shrine=find('prayer',1), mage=find('darkmage')
  interact(p,altar)
  assert.equal(p.ward,6)
  interact(p,altar)
  assert.equal(p.ward,6,'praying twice cannot stack protection')
  for(const i of [0,1]){
    interact(p,find('bones',i))
    use(p,'bones')
  }
  assert.equal(p.xp.spirit,44)
  interact(p,shrine)
  assert.equal(p.ward,7)
  p.mp=1
  interact(p,shrine)
  assert.equal(p.mp,20)
  assert.equal(p.action,'pray')
  // Isolate spell mitigation from giant patrols along the approach.
  Object.assign(p,route(p,mage.x,mage.z,3).at(-1))
  const before=p.hp
  act(p,mage,'cast')
  until(()=>p.ward<7,'warlock never cast')
  assert.equal(p.ward,6)
  const hit=messages.find(m=>m.type==='effect'&&m.fx==='cast'&&m.src===mage.id&&m.id===p.id)
  assert.ok(hit && hit.n>=mage.damage-5 && hit.n<=mage.damage-3)
  assert.equal(p.hp,before-hit.n)
  game.command(p,{type:'stop'})
  interact(p,shrine)
  assert.equal(p.ward,7)
})

test('a party earns river shards together, sees shared respawns and turns in separately', t=>{
  const {game,join,find,act,interact,deal,until,use,tick}=world(t)
  const team=[join({xp:{combat:160}}),join({xp:{combat:160}})], witness=join()
  const first=find('giant'), second=find('giant',1), mage=find('darkmage')
  const shrine=find('prayer',1), school=find('school')
  for(const {player} of [...team,witness])interact(player,shrine)
  let shards=0, coins=25
  for(const foe of [first,mage,second]){
    for(const {player} of team)act(player,foe,'cast')
    until(()=>{
      for(const {player:p} of team)if(p.hp<17) use(p,'bread')
      return foe.down
    },'party failed to defeat '+foe.name)
    coins+=foe.reward
    shards++
    game.publish()
    for(const {messages,player} of [...team,witness]){
      const state=messages.at(-1)
      const helped=player!==witness.player
      assert.ok(state.down.includes(foe.id))
      assert.ok(!state.moving.some(m=>m.id===foe.id))
      assert.equal(state.me.coins,helped?coins:25)
      assert.equal(state.me.bag.shard,helped?shards:undefined)
      assert.equal(state.me.bag.bones,helped?shards:undefined)
      assert.ok(state.players.every(p=>!('bag' in p)&&!('ward' in p)))
    }
  }
  tick(second.down-game.time)
  game.publish()
  for(const {messages} of team){
    const state=messages.at(-1)
    assert.ok(!state.down.includes(second.id))
    assert.equal(state.moving.find(m=>m.id===second.id).hp,second.max)
  }
  const [a,b]=team.map(s=>s.player)
  for(const p of [a,b]){
    game.command(p,{type:'spell',spell:'home'})
    interact(p,school)
  }
  deal(a,b,'give','shard')
  deal(a,school,'giants')
  assert.equal(a.giants,false)
  assert.equal(a.bag.shard,2)
  assert.equal(b.bag.shard,4)
  deal(b,a,'give','shard')
  for(const p of [a,b]){
    const magic=p.xp.magic
    deal(p,school,'giants')
    deal(p,school,'giants')
    assert.equal(p.giants,true)
    assert.equal(p.xp.magic,magic+85)
    assert.equal(p.bag.shard,undefined)
    assert.equal(p.bag.rune,3)
    assert.equal(p.mp,28+2*(level(p.xp.magic)-1))
  }
  assert.equal(witness.player.giants,false)
})

test('flint runes empower ten strikes without stacking and a partial charge survives reconnects', t=>{
  const {game,join,find,interact,deal,act,use,until}=world(t)
  const {player:p}=join({xp:{combat:160},coins:70,giants:true,tier:2})
  const trader=find('market')
  interact(p,trader)
  for(let i=0;i<2;i++)deal(p,trader,'buy','rune')
  assert.equal(p.coins,0)
  use(p,'rune')
  use(p,'rune')
  assert.equal(p.fury,10)
  assert.equal(p.bag.rune,1)
  interact(p,find('prayer',1))
  const giant=find('giant')
  act(p,giant,'cast')
  until(()=>p.fury<10,'first rune hit did not land')
  assert.equal(p.fury,9)
  assert.ok(giant.max-giant.hp>=7+3*p.tier+level(p.xp.magic)+4)
  const saved=JSON.parse(JSON.stringify(profile(p)))
  game.leave(p)
  assert.ok(!giant.hitters.has(p.id))
  const {player:q,messages}=join(saved)
  assert.deepEqual(profile(q),saved)
  assert.equal(q.mp,28)
  assert.equal(q.target,null)
  for(const foe of [giant,find('giant',1),find('darkmage')]){
    act(q,foe,'cast')
    until(()=>foe.down,'failed to defeat '+foe.name)
  }
  const hits=messages.filter(m=>m.type==='effect'&&m.fx==='cast'&&m.src===q.id)
  assert.ok(hits.length>9,'must test at least one hit after the rune expires')
  for(const [i,hit] of hits.entries()){
    const base=7+q.tier*3+level(saved.xp.magic+(i+1)*7)
    const bonus=hit.n-base
    assert.ok(i<9?bonus>=4&&bonus<=7:bonus>=0&&bonus<=3,'unexpected bonus on hit '+(i+1))
  }
  assert.equal(q.fury,0)
  use(q,'rune')
  assert.equal(q.bag.rune,undefined)
  assert.equal(q.fury,10)
})

test('legacy saves keep equipment, quests and skills while new progression starts at zero', t=>{
  const {game,join,find,interact}=world(t)
  const legacy={
    name:'Daisy',color:'#18736c',appearance:{style:'braid',skin:'#de9664',hair:'#483213'},
    xp:{combat:96,magic:40,wood:30,mining:32,fishing:26,cooking:30,spirit:66,smithing:70},
    bag:{sword:1,axe:1,pick:1,rod:1,logs:4,pie:3,bell:1},tier:1,quest:4,buried:3,
    angler:true,school:true,visits:[taverns[0]],coins:100,mode:'cast'
  }
  const {player:p}=join(structuredClone(legacy))
  assert.deepEqual(profile(p),{
    ...legacy,regatta:0,knight:0,tavern:0,inn:'',charm:false,missing:0,trail:false,xp:{...legacy.xp,farming:0},bank:0,bounty:0,ward:0,fury:0,feast:false,giants:false
  })
  assert.equal(p.hp,37)
  assert.equal(p.mp,22)
  interact(p,find('wheat'))
  interact(p,find('prayer'))
  const saved=JSON.parse(JSON.stringify(profile(p)))
  assert.equal(saved.xp.farming,20)
  assert.equal(saved.ward,7)
  assert.deepEqual(saved.bag,{...legacy.bag,wheat:1})
  game.leave(p)
  assert.deepEqual(profile(join(saved).player),saved)
})

test('each shop and pub is entered from the street and stops you on the customer side of the counter', ()=>{
  for(const h of houses.filter(h=>h.indoor)){
    const vendor=actors.find(a=>a.house===h.id)
    const sin=Math.sin(h.dir*Math.PI/2),cos=Math.cos(h.dir*Math.PI/2)
    const localDepth=p=>(p.x-h.x)*sin+(p.z-h.z)*cos
    const steps=route(spawn,vendor.x,vendor.z,2.25)
    const customer=steps.at(-1),counter=2.9-h.d/2
    assert.ok(steps.some(p=>Math.abs(localDepth(p)-h.d/2)<.01),h.kind+' entrance')
    assert.ok(localDepth(customer)>counter&&localDepth(customer)<0,h.kind+' customer')
    assert.ok(localDepth(vendor)<counter,h.kind+' vendor')
    assert.equal(clear(h.x+sin*counter,h.z+cos*counter),false,h.kind+' solid counter')
  }
})

test('the churchyard boundary stays clear of neighbouring pub interiors', ()=>{
  for(const h of houses.filter(h=>h.indoor)){
    const sideways=Math.abs(h.dir)===1
    const halfWidth=(sideways?h.d:h.w)/2,halfDepth=(sideways?h.w:h.d)/2
    for(const f of fences.filter(f=>f.style==='wall')){
      const dx=Math.abs(h.x-Math.min(Math.max(h.x,Math.min(f.x,f.X)),Math.max(f.x,f.X)))
      const dz=Math.abs(h.z-Math.min(Math.max(h.z,Math.min(f.z,f.Z)),Math.max(f.z,f.Z)))
      assert.ok(dx>halfWidth||dz>halfDepth,h.kind+' churchyard wall')
    }
  }
})

test('the bank saves privately and rejects invalid, unfunded, repeated and remote transfers', t=>{
  const {game,join,find,interact,deal}=world(t)
  const {player:p,messages}=join(), bystander=join(), bank=find('bank')
  deal(p,bank,'deposit','all')
  assert.equal(p.bank,0)
  interact(p,bank)
  for(const amount of ['100','-10','10gold',0,null,'__proto__',{}])deal(p,bank,'deposit',amount)
  assert.equal(p.coins,25)
  deal(p,bank,'deposit','10')
  deal(p,bank,'deposit','all')
  deal(p,bank,'deposit','all')
  assert.deepEqual([p.coins,p.bank],[0,25])
  game.publish()
  assert.equal(messages.at(-1).me.bank,25)
  assert.equal(bystander.messages.at(-1).me.bank,0)
  assert.ok(bystander.messages.at(-1).players.every(actor=>!('bank' in actor)))
  game.leave(p)
  const q=join(JSON.parse(JSON.stringify(profile(p)))).player
  interact(q,bank)
  deal(q,bank,'withdraw','10')
  assert.deepEqual([q.coins,q.bank],[10,15])
  deal(q,bank,'withdraw','all')
  deal(q,bank,'withdraw','all')
  assert.deepEqual([q.coins,q.bank],[25,0])
})

test('shifts repeat on traversable tiles, livestock stay in their pens and friends see identical positions',t=>{
  const {game,join,tick}=world(t)
  const a=join(),b=join()
  const workers=game.townsfolk.filter(a=>a.duties)
  const positions=new Map(game.townsfolk.map(a=>[a,new Set()]))
  const seen=new Set()
  for(let i=0;i<1150;i++){
    tick(1)
    for(const n of game.townsfolk){
      if(n.action)seen.add(n.action)
      assert.ok(clear(n.x,n.z),n.name+' left the walkable grid')
      positions.get(n).add(Math.round(n.x)+','+Math.round(n.z))
      if(n.pasture){
        const [x,z,X,Z]=n.pasture
        assert.ok(n.x>x&&n.x<X&&n.z>z&&n.z<Z,n.name+' escaped')
      }
    }
  }
  for(const [a,tiles] of positions)if(a.pasture||a.duties.length>1)assert.ok(tiles.size>=2,a.name+' never moved')
  for(const n of workers)for(const step of n.duties)assert.ok(positions.get(n).has(step[0]+','+step[1]),n.name+' missed a stop')
  for(const action of ['mine','chop','fish','count','hammer','wave'])assert.ok(seen.has(action))
  game.publish()
  assert.deepEqual(a.messages.at(-1).locals,b.messages.at(-1).locals)
  assert.ok(!a.messages.at(-1).down.length)
})

test('a drake ambushes the party and both contributors can claim the Ash Bounty once',t=>{
  const {game,join,tick,act,deal,find,until,interact}=world(t)
  const bank=find('bank')
  const party=[join({tier:2,xp:{magic:3200,combat:6400},ward:16}),join({tier:2,xp:{magic:3200,combat:6400},ward:16})]
  const witness=join().player
  interact(witness,bank);deal(witness,bank,'bounty')
  assert.equal(witness.coins,25)
  const dragon=find('dragon'),demon=find('demon')
  for(const {player} of party)Object.assign(player,{x:dragon.x-2,z:dragon.z})
  tick(1)
  assert.ok(party.some(({player})=>player.hp<64))
  assert.equal(dragon.hitters.size,0)
  assert.ok(party.some(a=>a.messages.some(m=>m.fx==='flame'&&m.src===dragon.id)))
  for(const t of [dragon,demon]){
    for(const {player} of party)act(player,t,'cast')
    until(()=>t.down,'beast was not defeated')
  }
  for(const {player:p} of party){
    assert.equal(p.bounty,3)
    const reward=p.coins+180
    game.leave(p)
    const q=join(profile(p)).player
    interact(q,bank)
    deal(q,bank,'bounty')
    deal(q,bank,'bounty')
    assert.equal(q.coins,reward)
    assert.equal(q.bag.rune,3)
    assert.equal(q.bounty,4)
  }
  assert.equal(witness.bounty,0)
})

test('a player can circle the milestone and read it from any compass point',t=>{
  const {game,join,find,interact}=world(t)
  const {player:p,messages}=join()
  const stone=find('shrine')
  for(let n=0;n<16;n++){
    const a=2*Math.PI*n/16
    Object.assign(p,{x:Math.round(4*Math.sin(a)),z:-52+Math.round(4*Math.cos(a))})
    assert.ok(clear(p.x,p.z))
    interact(p,stone)
    assert.equal(messages.at(-1).type,'talk')
    assert.equal(messages.at(-1).id,stone.id)
    game.publish()
    assert.ok(!messages.at(-1).down.includes(stone.id))
  }
})

test('the hotel, south landing, shrine and bell route remain outside the Wilderness',t=>{
  const {game,join,find,interact,tick}=world(t)
  const hotel=houses.find(h=>h.kind==='compleat')
  assert.ok(hotel.x-hotel.w/2>3 && hotel.x+hotel.w/2<brink.x)
  assert.ok(hotel.dir===2 && hotel.z-hotel.d/2>121)
  const shore=places.filter(([,x,z])=>z>120&&!wild(x,z))
  const warden=find('warden')
  shore.push([warden.name,warden.x,warden.z])
  for(const [,x,z] of shore){
    const path=route({x:0,z:100},x,z)
    assert.deepEqual(path.at(-1),{x,z})
    for(const step of path)assert.ok(!wild(step.x,step.z))
  }
  const {player:p}=join()
  Object.assign(p,{x:0,z:121})
  const [label,x,z]=shore.find(([name])=>name===hotel.title)
  game.command(p,{type:'walk',x,z})
  tick(100)
  assert.deepEqual([p.x,p.z],[x,z],label)
  interact(p,find('prayer',1))
  tick(200)
  assert.ok(!wild(p.x,p.z))
  assert.equal(p.ward,6)
  assert.equal(p.hp,30)
  for(const kind of ['giant','demon','dragon','darkmage']){
    const enemy=find(kind)
    assert.ok(wild(enemy.x,enemy.z))
  }
})

test('the Wilderness boundary stops spells in both directions and keeps beasts off the road',t=>{
  const {game,join,find,act,tick,until}=world(t)
  const p=join({school:true,xp:{combat:160}}).player
  const g=find('giant',1)
  Object.assign(p,{x:brink.x-1,z:g.z})
  assert.ok(Math.hypot(g.x-p.x,g.z-p.z)<7)
  game.command(p,{type:'spell',spell:'burst'})
  assert.equal(g.hp,g.max)
  const before=p.hp
  act(p,g,'cast')
  until(()=>g.hp<g.max,'did not enter the wilderness')
  assert.ok(wild(p.x,p.z))
  game.command(p,{type:'stop'})
  Object.assign(p,{x:brink.x-1,z:g.z})
  for(let i=0;i<600;i++){
   tick(1)
   assert.ok(wild(g.x,g.z))
   assert.equal(p.hp,before)
  }
})
