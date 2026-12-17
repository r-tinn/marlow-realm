import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,profile} from '../game.js'
import {route} from '../nav.js'
import {need,values} from '../public/items.js'
import {requirement,resourceKey} from '../public/skills.js'
import {spawn,wild} from '../public/world.js'

for(const [item,skill,previous] of [['elder','wood','yew'],['starore','mining','silver']]){
 test(item+' requires level 5 and awards only one player per wilderness harvest',()=>{
  const game=new Game(),targets=[...game.targets.values()]
  const nodes=targets.filter(t=>resourceKey(t)===item)
  assert.ok(nodes.length)
  assert.ok(nodes.every(t=>wild(t.x,t.z)))
  const node=nodes[0],xp=need(4)
  assert.deepEqual(requirement(node),{skill,lv:5})
  const messages=[]
  const a=game.join({xp:{[skill]:xp-1}},m=>messages.push(m))
  const b=game.join({xp:{[skill]:xp}},()=>{})
  const act=p=>game.command(p,{type:'act',id:node.id})
  act(a)
  assert.equal(a.target,null)
  assert.match(messages.at(-1).msg,/requires .* level 5/)
  assert.match(messages.at(-1).msg,new RegExp(previous))

  // Isolate the shared harvest timer from attacks. Use a legal approach
  // to the actual node so both players start their animation on one tick.
  for(const t of targets)if(t.max)t.down=Infinity
  a.xp[skill]++
  const spot=route(spawn,node.x,node.z,game.range(a,node)).at(-1)
  assert.ok(spot&&wild(spot.x,spot.z))
  for(const p of [a,b]){Object.assign(p,spot);act(p);assert.equal(p.target,node.id)}
  for(let i=0;i<30&&!node.down;i++)game.tick()
  assert.equal(a.bag[item],1)
  assert.ok(a.xp[skill]>=xp+100)
  assert.equal(b.bag[item],undefined)
  assert.equal(b.xp[skill],xp)
  assert.ok(node.down>game.time)
  game.time=node.down-1
  act(b)
  assert.equal(b.target,null)
  game.tick()
  act(b)
  for(let i=0;i<30&&!node.down;i++)game.tick()
  assert.equal(b.bag[item],1)
  assert.equal(b.xp[skill],a.xp[skill])
  assert.ok(values[item]>2*values[previous])
 })
}

test('new goods survive a rejoin and can be gifted and sold once, never bought as supplies',()=>{
 const game=new Game(),goods={elder:55,starore:65,leather:8,jerkin:32}
 const owner=game.join({},()=>{})
 for(const item of Object.keys(goods))owner.bag[item]=1
 const saved=structuredClone(profile(owner))
 game.leave(owner)
 const a=game.join(saved,()=>{}),b=game.join({},()=>{})
 const deal=(p,t,choice,item)=>game.command(p,{type:'deal',id:t.id,choice,item})
 for(const [item,price] of Object.entries(goods)){
  const job=['starore','jerkin'].includes(item)?'market':'sainsburys'
  const buyer=[...game.targets.values()].find(t=>t.job===job)
  const before=b.coins
  for(const p of [a,b])Object.assign(p,{x:buyer.x,z:buyer.z})
  deal(a,b,'give',item);deal(a,b,'give',item)
  assert.equal(a.bag[item],undefined)
  assert.equal(b.bag[item],1)
  deal(b,buyer,'sell',item);deal(b,buyer,'sell',item)
  deal(b,buyer,'buy',item)
  assert.equal(b.bag[item],undefined)
  assert.equal(b.coins,before+price)
 }
})
