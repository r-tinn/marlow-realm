import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,profile} from '../game.js'
import {seeded} from '../public/world.js'

function play(save){
 const game=new Game(),messages=[],targets=[...game.targets.values()]
 const p=game.join(save,m=>messages.push(m))
 const deal=(t,choice,item='')=>game.command(p,{type:'deal',id:t.id,choice,item})
 const approach=(t,mode)=>{
  game.command(p,{type:'act',id:t.id,mode})
  for(let i=0;i<500&&p.target;i++)game.tick()
  assert.equal(p.target,null,t.name)
  assert.ok(Math.hypot(p.x-t.x,p.z-t.z)<=game.range(p,t)+.01,'Did not reach '+t.name)
 }
 return {game,p,targets,messages,deal,approach}
}

test('a new player can slaughter cattle and sheep, tan the hides and keep the jerkin after rejoining',t=>{
 t.mock.method(Math,'random',seeded(901))
 const {game,p,targets,approach,deal,messages}=play()
 const cows=targets.filter(a=>a.farm&&a.kind==='cow').slice(0,2)
 const sheep=targets.find(a=>a.farm&&a.kind==='sheep')
 const tanner=targets.find(a=>a.tanner&&a.x>0)
 approach(cows[0])
 assert.equal(p.bag.milk,1)
 assert.ok(!p.bag.hide)
 for(const a of [...cows,sheep]){
  approach(a,'attack')
  assert.ok(a.down>game.time)
 }
 for(const key of ['hide','bones','meat'])assert.equal(p.bag[key],3)
 approach(tanner)
 assert.ok(messages.some(m=>m.type==='talk'&&m.id===tanner.id))
 const gold=p.coins
 deal(tanner,'tan')
 assert.equal(p.bag.hide,2)
 assert.equal(p.bag.leather,1)
 assert.equal(p.coins,gold-1)
 deal(tanner,'tan','all')
 assert.equal(p.bag.hide,undefined)
 assert.equal(p.bag.leather,3)
 deal(tanner,'stitch')
 deal(tanner,'stitch')
 assert.equal(p.coins,gold-3)
 assert.equal(p.bag.leather,undefined)
 assert.equal(p.bag.jerkin,1)
 assert.equal(p.bag.meat,3)
 assert.equal(p.bag.bones,3)
 const saved=structuredClone(profile(p))
 game.leave(p)
 const back=game.join(saved,()=>{})
 assert.equal(back.bag.jerkin,1)
 assert.equal(back.coins,gold-3)
 const feed=[]
 const friend=game.join(null,msg=>feed.push(msg))
 game.publish()
 const wearing=id=>feed.at(-1).players.find(p=>p.id===id).jerkin
 assert.equal(wearing(back.id),true)
 assert.equal(wearing(friend.id),false)
 game.command(back,{type:'deal',choice:'give',id:friend.id,item:'jerkin'})
 game.publish()
 assert.equal(wearing(back.id),false)
 assert.equal(wearing(friend.id),true)
})

test('only nearby tanners can process hides and leather',()=>{
 const {p,targets,deal}=play({bag:{hide:2,leather:3},coins:2})
 const tanner=targets.find(a=>a.tanner&&a.x<0)
 const merchant=targets.find(a=>a.job==='market'&&!a.tanner)
 const reject=vendor=>{
  deal(vendor,'tan','all')
  deal(vendor,'stitch')
  assert.deepEqual(p.bag,{hide:2,leather:3})
  assert.equal(p.coins,2)
 }
 reject(tanner)
 Object.assign(p,{x:merchant.x,z:merchant.z})
 reject(merchant)
 Object.assign(p,{x:tanner.x,z:tanner.z})
 deal(tanner,'tan','all')
 deal(tanner,'tan','all')
 deal(tanner,'stitch')
 assert.equal(p.coins,0)
 assert.deepEqual(p.bag,{leather:2,jerkin:1})
})

test('short funds or missing materials leave the entire batch intact',()=>{
 const {p,targets,deal,messages}=play({bag:{hide:3,leather:2},coins:1,bank:100})
 const tanner=targets.find(a=>a.tanner)
 Object.assign(p,{x:tanner.x,z:tanner.z})
 deal(tanner,'tan','all')
 assert.match(messages.at(-1).msg,/enough gold/)
 deal(tanner,'stitch')
 assert.match(messages.at(-1).msg,/three pieces/)
 assert.deepEqual(p.bag,{hide:3,leather:2})
 assert.equal(p.coins,1)
 deal(tanner,'tan')
 deal(tanner,'tan')
 assert.equal(p.coins,0)
 assert.equal(p.bank,100)
 assert.deepEqual(p.bag,{hide:2,leather:3})
 deal(tanner,'stitch')
 assert.deepEqual(p.bag,{hide:2,jerkin:1})
})

test('a carried jerkin reduces each hit once alongside armour and the brooch, even with spares',t=>{
 // Use identical damage rolls and let the highwayman initiate the encounter.
 t.mock.method(Math,'random',()=>.1)
 const hit=save=>{
  const {game,p,targets}=play(save)
  const foe=targets.find(a=>a.kind==='highwayman'&&a.damage)
  Object.assign(p,{x:foe.x+1,z:foe.z})
  const full=p.hp
  game.tick()
  assert.equal(foe.victim,p.id)
  return full-p.hp
 }
 const plain=hit()
 assert.ok(plain>5)
 assert.equal(hit({bag:{leather:3}}),plain)
 assert.equal(hit({bag:{jerkin:1}}),plain-1)
 assert.equal(hit({bag:{jerkin:3}}),plain-1)
 assert.equal(hit({bag:{jerkin:1},tier:1,charm:true}),plain-4)
 assert.equal(hit({bag:{jerkin:1},tier:2,charm:true,ward:1}),1)
})
