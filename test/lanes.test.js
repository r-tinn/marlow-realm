import test from 'node:test'
import assert from 'node:assert/strict'
import {actors, props, houses, places, spawn, region} from '../public/world.js'
import {inBrawl, yard, laneTracks, parked, orchard, folds} from '../public/lanes.js'
import {clear,route} from '../nav.js'

test('each new road follows ground that a player can actually traverse',()=>{
 for(const [,track] of laneTracks){
  for(let n=1;n<track.length;n++){
   const [x,z]=track[n-1],[X,Z]=track[n]
   const steps=Math.ceil(Math.hypot(X-x,Z-z)*8)
   for(let i=0;i<=steps;i++){
    const u=x+(X-x)*i/steps,v=z+(Z-z)*i/steps
    assert.ok(clear(u,v),'blocked road at '+u+','+v)
   }
  }
 }
 for(const [x,z] of [...parked,...orchard])assert.ok(!clear(x,z))
 for(const [x,z] of [[-101,20],[81,0],[-100,-35]])assert.ok(clear(x,z))
 for(const [x,z] of [[60,75],[-76,75],[4,100],[0,153]])assert.equal(clear(x,z),false)
})

test('Portlands Alley connects West Street and the fair with the park, without visiting High Street',()=>{
 const waypoints=[[-41,-47],[-41,-40],[-33,-18],[-33,12],[-32,40],[-34,41]]
 const regions=new Set()
 let from={x:-53,z:-48}
 for(const [x,z] of waypoints){
  const steps=route(from,x,z)
  assert.deepEqual(steps.at(-1),{x,z})
  for(const p of steps){
   assert.ok(p.x<=-30)
   regions.add(region(p.x,p.z))
  }
  from=steps.at(-1)
 }
 for(const name of ['Portlands Alley','Horse Fair','Pound Footpath','Pound Lane'])assert.ok(regions.has(name),name)
 const detour=route({x:-55,z:-52},-98,-52)
 assert.deepEqual(detour.at(-1),{x:-98,z:-52})
 assert.ok(detour.some(p=>p.x===-78&&p.z< -59))
 const roadblock=route({x:-55,z:-52},-78,-52).at(-1)
 assert.equal(roadblock.x,-77)
 assert.ok(actors.some(t=>t.job==='sentry'&&Math.hypot(t.x-roadblock.x,t.z-roadblock.z)<=2.25))
})

test('The Oarsman is safe inside, all brawl routes cross the red line and unrelated journeys avoid the yard',()=>{
 const pub=houses.find(h=>h.kind==='keys')
 assert.ok(pub.indoor)
 for(let row=pub.z-pub.d/2;row<pub.z+pub.d/2;row++){
  for(let x=pub.x-pub.w/2;x<=pub.x+pub.w/2;x++)if(clear(x,row))assert.ok(!inBrawl(x,row))
 }
 for(const [,x,z] of places)if(!inBrawl(x,z)){
  const path=route(spawn,x,z)
  assert.ok(path.every(p=>!inBrawl(p.x,p.z)))
 }
 const brawlers=actors.filter(t=>t.brawler)
 assert.ok(brawlers.length>=3)
 for(const target of [...brawlers,...props.filter(p=>p.kind==='loot'&&inBrawl(p.x,p.z))]){
  assert.ok(inBrawl(target.x,target.z))
  const path=route(spawn,target.x,target.z)
  const i=path.findIndex(p=>inBrawl(p.x,p.z))
  assert.ok(i>0)
  assert.equal(path[i-1].x,yard.line-1)
  assert.equal(path[i].x,yard.line)
 }
})

test('the new livestock enclosures have working gates and a clear route to every animal',()=>{
 for(const pen of folds){
  const [x,z,X,Z]=pen
  const residents=actors.filter(a=>a.pasture===pen)
  assert.ok(residents.length>0)
  for(const t of residents){
   const path=route(spawn,t.x,t.z)
   assert.deepEqual(path.at(-1),{x:t.x,z:t.z})
   assert.ok(path.some(p=>p.x>=x&&p.x<=X&&p.z>=z&&p.z<=Z&&(p.x===x||p.x===X||p.z===z||p.z===Z)))
  }
 }
})
