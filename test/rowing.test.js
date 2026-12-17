import test from 'node:test'
import assert from 'node:assert/strict'
import {embark,row} from '../rowing.js'
import {Game,profile} from '../game.js'
import {fleet} from '../public/rowing.js'
import {landings,quayX,buoyX,midway,gripX,pinX,pinY,pinZ,grip,stroke} from '../public/river.js'
import {makeActor,pose} from '../public/characters.js'
import {actors,spawn} from '../public/world.js'
import {clear,route} from '../nav.js'
import * as T from '../public/vendor/three.module.min.js'

test('both landings are reachable and both types of crossing finish on walkable dry land',()=>{
 for(const landing of landings)for(const mode of ['cross','regatta']){
  const {job,z,sign}=landing
  const dock=actors.find(a=>a.job===job)
  const p={...route(spawn,dock.x,dock.z,2).at(-1)}
  assert.equal(embark(p,dock,'invalid'),false)
  assert.equal(embark({...spawn},dock,mode),false)
  assert.ok(embark(p,dock,mode))
  assert.equal(embark(p,dock,mode),false)
  let result,closest=Infinity
  for(let i=0;i<260&&p.voyage;i++){
   const prev={...p}
   result=row(p)
   assert.ok(Number.isFinite(p.face))
   if(p.action==='row'){
    assert.ok(p.x<=-15&&p.z>=78&&p.z<=117)
    if(prev.action==='row'){
     const angle=p.face-prev.face
     assert.ok(Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))<.17)
     assert.ok(Math.hypot(p.x-prev.x,p.z-prev.z)<=.5)
    }
    const distance=Math.hypot(p.x-buoyX,p.z-midway)
    closest=Math.min(closest,distance)
   }
  }
  assert.equal(result,mode)
  assert.ok(closest>3.7)
  assert.equal(closest<4,mode==='regatta')
  assert.equal(p.x,quayX)
  assert.equal(p.z,2*midway-z+sign)
  assert.ok(clear(p.x,p.z))
  assert.equal(p.action,'')
  assert.equal(p.voyage,null)
 }
})

test('rower grips stay on both oar shafts, turning and disembarking preserve equipment',()=>{
 const scene=new T.Scene(),world={targets:[]},river=fleet(scene,world,actors)
 const adventurer=makeActor('player','#a22c33','Lou')
 const player={kind:'player',action:'row',x:-19,z:91,face:2.4}
 adventurer.userData.target=player
 adventurer.userData.setTier(2)
 const people=new Map([['test',adventurer]])
 scene.add(adventurer)
 adventurer.rotation.y=player.face
 adventurer.position.set(player.x,0,player.z)
 const skinned=adventurer.children.find(child=>child.isSkinnedMesh)
 const fists=skinned.skeleton.bones.filter(b=>b.position.y===-.323)
 assert.equal(fists.length,2)
 const point=new T.Vector3(),hand=new T.Vector3()
 const equipment=[]
 skinned.traverse(m=>{if(m.isMesh&&m!==skinned)equipment.push(m)})
 assert.equal(equipment.length,3)
 for(let i=0;i<96;i++){
  const t=i/48
  pose(adventurer,t,0,player.action)
  river(t,people,adventurer.position,49)
  scene.updateMatrixWorld(true)
  const skiff=adventurer.userData.skiff
  assert.ok(skiff.visible)
  assert.equal(equipment.filter(m=>m.visible).length,1)
  const handles=skiff.children.filter(m=>m.name==='Scull')
  const target=grip(stroke(t))
  const radius=Math.hypot(pinX-gripX,pinY-target.y,pinZ-target.z)
  for(const [j,fist] of fists.entries()){
   hand.set(0,-.323,0).applyMatrix4(fist.matrixWorld)
   point.set(-radius,0,0).applyMatrix4(handles[j].matrixWorld)
   assert.ok(hand.distanceTo(point)<.002)
  }
 }
 player.action=''
 pose(adventurer,2,0,'')
 river(2,people,adventurer.position,49)
 assert.equal(adventurer.userData.skiff.visible,false)
 assert.ok(skinned.skeleton.bones[0].position.y>1)
 assert.equal(equipment.filter(m=>m.visible).length,3)
 adventurer.userData.dispose()
})

test('the skiff stays under the adventurer with one model at launch and at tie-up',()=>{
 for(const observer of [false,true]){
  const world={targets:[]},river=fleet(new T.Scene(),world,actors)
  const p={kind:'player',x:quayX,z:73}
  const avatar=new T.Group()
  avatar.userData.target=p
  const people=new Map([['hero',avatar]])
  const berth=world.targets.filter(o=>o.isGroup)
  const source=berth[0],destination=berth[1]
  assert.equal(berth.length,2)
  embark(p,actors.find(a=>a.job==='ferry'),'regatta')
  let castOff=false
  for(let i=0;p.voyage;i++){
   row(p)
   avatar.position.set(p.x,0,p.z)
   // Observer stays on the shore. Hero's camera follows the boat.
   const look=observer?new T.Vector3(quayX,1,73):avatar.position
   river(i*.1,people,look,60,observer?'friend':'hero')
   if(p.action==='row'){
    castOff=true
    assert.ok(avatar.userData.skiff.visible)
    assert.equal(source.visible,false)
    if(!observer)assert.equal(destination.visible,false)
   }else if(castOff){
    assert.equal(avatar.userData.skiff.visible,false)
    assert.ok(destination.visible)
   }else assert.ok(source.visible)
  }
  assert.ok(castOff)
 }
})

function sail(game,p,index,choice){
 const {job,z,sign}=landings[index]
 const dock=actors.find(a=>a.job===job)
 Object.assign(p,{x:quayX,z:z-sign})
 const action={type:'deal',choice,id:dock.id}
 game.command(p,action)
 return action
}

test('opposite crossings stay independent, allow chat and ignore mid-channel movement, trading and spells',()=>{
 const game=new Game(),messages=[]
 const a=game.join({regatta:1},()=>{}),b=game.join(null,msg=>messages.push(msg))
 const crossing=sail(game,a,0,'regatta')
 Object.assign(b,{x:a.x+1,z:a.z})
 game.command(b,{type:'deal',choice:'give',item:'coins',id:a.id})
 assert.deepEqual([a.coins,b.coins],[25,25])
 sail(game,b,1,'crossing')
 game.command(a,{type:'chat',msg:'Ahoy!'})
 assert.ok(messages.some(m=>m.type==='chat'&&m.msg==='Ahoy!'))
 for(let i=0;i<240&&a.voyage;i++){
  for(const cmd of [crossing,{type:'stop'},{type:'spell',spell:'home'},{type:'move',x:1,z:1},
    {type:'walk',x:0,z:0},{type:'use',item:'bread'},{type:'act',id:b.id},{type:'emote',emote:'dance'}]){
   game.command(a,cmd)
  }
  game.tick()
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>5)
  assert.equal(a.target,null)
  if(a.voyage)assert.equal(a.bag.pennant,undefined)
 }
 assert.equal(a.voyage,null)
 assert.equal(b.voyage,null)
 assert.deepEqual([a.regatta,a.bag.pennant,a.z,b.z],[2,1,122,73])
 assert.equal(b.regatta,0)
 assert.equal(b.bag.pennant,undefined)
 assert.equal(a.bag.bread,3)
})

test('interrupted regatta saves the fitted skiff but never awards a pennant until the rider lands',()=>{
 const game=new Game(),first=game.join({xp:{wood:160,fishing:160},bag:{oak:2,trout:1}},()=>{})
 const launch=sail(game,first,0,'regatta')
 assert.equal(first.regatta,1)
 assert.equal(first.bag.oak,undefined)
 game.command(first,launch)
 for(let i=0;i<110;i++)game.tick()
 assert.equal(first.action,'row')
 const save=structuredClone(profile(first))
 game.leave(first)
 assert.equal(save.voyage,undefined)
 const again=game.join(save,()=>{})
 assert.equal(again.regatta,1)
 assert.equal(again.bag.pennant,undefined)
 assert.ok(clear(again.x,again.z))
 game.command(again,launch)
 assert.equal(again.voyage,undefined)
 sail(game,again,1,'regatta')
 for(let i=0;i<240;i++)game.tick()
 assert.equal(again.regatta,2)
 assert.equal(again.bag.pennant,1)
 assert.equal(again.z,73)
 game.command(again,launch)
 assert.equal(again.voyage,null)
 assert.equal(again.bag.pennant,1)
})
