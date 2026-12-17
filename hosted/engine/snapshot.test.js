import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,profile} from './game.js'
import {saveWorld,loadWorld} from './snapshot.js'
import {seeded} from './public/world.js'

const join=(g,save)=>g.join(save,()=>{})
const copy=g=>loadWorld(saveWorld(g))
const actor=(g,kind)=>Array.from(g.targets.values()).find(a=>a.kind===kind)
function advance(g,ticks){
 for(let i=0;i<ticks;i++)g.tick()
}

test('saving does not consume any draws from the village random stream',()=>{
 const g=loadWorld(null),reference=new Game()
 for(let n=0;n<40;n++){
  const saved=saveWorld(g)
  assert.equal(saveWorld(g),saved)
  const expected=reference.localRandom()
  assert.equal(g.localRandom(),expected)
  assert.equal(loadWorld(saved).localRandom(),expected)
 }
})

test('all paths, profiles, NPC shifts and live actions survive repeated cold starts',t=>{
 const rng=t.mock.method(Math,'random',seeded(311))
 const reference=new Game()
 const walker=join(reference,{name:'Lou',xp:{combat:550},coins:91})
 const rower=join(reference,{name:'Fred'})
 reference.command(walker,{type:'walk',x:72,z:175})
 assert.ok(walker.path.length>150)
 const dock=[...reference.targets.values()].find(a=>a.job==='ferry')
 Object.assign(rower,{x:dock.x,z:dock.z})
 reference.command(rower,{type:'deal',choice:'crossing',id:dock.id})
 assert.ok(rower.voyage)
 let g=copy(reference)
 for(let tick=0;tick<200;tick++){
  // Use matching future combat rolls for both worlds. The ambient villager
  // random stream belongs to each game and is part of the snapshot.
  rng.mock.mockImplementation(seeded(501+tick));reference.tick()
  rng.mock.mockImplementation(seeded(501+tick));g.tick()
  g=copy(g)
  assert.equal(saveWorld(g),saveWorld(reference))
 }
 assert.ok(!g.find(rower.id).voyage)
 assert.deepEqual(profile(g.find(walker.id)),profile(walker))
 assert.ok(g.townsfolk.every(a=>a===g.targets.get(a.id)&&a.start===reference.targets.get(a.id).start))
 assert.ok(g.thieves.every(a=>a===g.targets.get(a.id)))
 const messages=[]
 g.find(walker.id).send=m=>messages.push(m)
 g.publish()
 assert.equal(messages.length,1)
 assert.equal(messages[0].me.name,'Lou')
})

test('shared hit credit, aggro, cooldown, loot and respawn remain linked to both players',()=>{
 let g=new Game()
 const one=join(g),two=join(g),enemy=actor(g,'goblin')
 for(const p of [one,two]){
  Object.assign(p,{x:enemy.x+1,z:enemy.z})
  g.hurt(p,enemy,3,'attack')
 }
 g.tick()
 const old=g
 g=copy(g)
 const t=g.find(enemy.id)
 assert.ok(t.hitters instanceof Set)
 assert.deepEqual([...t.hitters],[one.id,two.id])
 assert.equal(t.victim,one.id)
 assert.equal(t.hit,enemy.hit)
 assert.equal(t.hp,enemy.hp)
 g.hurt(g.find(two.id),t,t.hp,'attack')
 assert.equal(old.find(enemy.id).hitters.size,2)
 g=copy(g)
 for(const p of [one,two]){
  assert.equal(g.find(p.id).coins,p.coins+enemy.reward)
  assert.equal(g.find(p.id).bag.bones,1)
 }
 assert.ok(g.find(t.id).down)
 assert.equal(g.find(t.id).hitters.size,0)
 advance(g,150)
 assert.equal(g.find(t.id).down,0)
 assert.equal(g.find(t.id).hp,t.max)
})

test('in-flight gathering, depletion, cooking on a temporary fire and expiry round-trip',()=>{
 let g=new Game()
 const {id}=join(g,{bag:{meat:1,axe:1}})
 const tree=[...g.targets.values()].find(t=>t.kind==='tree'&&!t.resource)
 const p=g.find(id)
 Object.assign(p,{x:tree.x+1,z:tree.z})
 g.command(p,{type:'act',id:tree.id})
 g.tick()
 assert.equal(p.action,'chop')
 g=copy(g)
 advance(g,16)
 assert.equal(g.find(id).bag.logs,1)
 const cook=g.find(id)
 Object.assign(cook,{x:0,z:1})
 g.command(cook,{type:'use',item:'logs'})
 assert.equal(g.fires.length,1)
 const fire=g.fires[0]
 g.command(cook,{type:'use',item:'meat'})
 g.tick()
 g=copy(g)
 assert.equal(g.fires[0],g.targets.get(fire.id))
 assert.equal(g.find(id).action,'cook')
 assert.equal(g.find(id).ingredient,'meat')
 assert.ok(g.find(tree.id).down)
 advance(g,16)
 assert.equal(g.find(id).bag.roast,1)
 assert.equal(g.find(id).bag.meat,undefined)
 advance(g,600)
 g=copy(g)
 assert.equal(g.find(tree.id).down,0)
 assert.equal(g.find(fire.id),undefined)
 assert.equal(g.fires.length,0)
})
