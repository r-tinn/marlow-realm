import test from 'node:test'
import assert from 'node:assert/strict'
import {tile,survey,atlas,chartHeight,fromPage,inside} from '../public/atlas.js'
import {northAngle,tracks} from '../public/streets.js'
import {houses,places,actors,spawn,wild,props} from '../public/world.js'
import {route,clear} from '../nav.js'

function page(x,z){
 const [u,v]=survey(x,z),cos=Math.cos(northAngle),sin=Math.sin(northAngle)
 return [atlas.x+atlas.scale*(cos*u-sin*v),atlas.y+atlas.scale*(sin*u+cos*v)]
}
test('the north-up atlas covers the entire walking grid and reverses the river bend at every tile',()=>{
 for(let z=-200;z<=200;z++)for(let x=-200;x<=200;x++){
  if(!clear(x,z))continue
  const p=tile(...survey(x,z))
  assert.ok(p&&Math.hypot(p.x-x,p.z-z)<1e-7)
  const [u,v]=page(x,z)
  assert.ok(u>0&&u<atlas.w&&v>0&&v<chartHeight)
 }
 for(const x of [-82,-19,0,45,68])for(const z of [74.5,92.35,120.5]){
  const p=tile(...survey(x,z))
  assert.ok(Math.hypot(p.x-x,p.z-z)<1e-7)
 }
})
test('real-world landmark bearings survive compression of the walking grid',()=>{
 const name=k=>{const h=houses.find(h=>h.kind===k);return page(h.x,h.z)}
 const [obX,obY]=name('obelisk'),[pubX,pubY]=name('keys')
 const [nearX,nearY]=page(0,74),[farX,farY]=page(0,121)
 const [hotelX,hotelY]=name('compleat')
 assert.ok(pubX>obX&&pubY<obY&&pubX-obX<obY-pubY)
 assert.ok(name('school')[0]<obX&&name('school')[1]>obY)
 assert.ok(nearX>obX&&nearY>obY)
 assert.ok((nearX-obX)/(nearY-obY)>(farX-nearX)/(farY-nearY))
 assert.ok(hotelX>farX&&hotelY>nearY)
 assert.ok(name('court')[0]<nearX&&name('church')[0]>nearX)
 const bank=houses.find(h=>h.kind==='bank')
 const local=houses.find(h=>h.kind==='sainsburys'&&h.x>0)
 assert.ok(bank.x<0&&Math.abs(bank.z-local.z)<4)
 assert.ok(actors.some(a=>a.job==='bank'&&a.house===bank.id))
})
test('every drawn street and footpath has a continuous walkable centre line',()=>{
 for(const [,p] of tracks)for(let i=1;i<p.length;i++){
  const [a,b]=p[i-1],[x,z]=p[i]
  const n=Math.ceil(Math.hypot(x-a,z-b)*12)
  for(let j=0;j<=n;j++){
   const X=a+(x-a)*j/n,Z=b+(z-b)*j/n
   assert.ok(clear(X,Z),'obstruction at '+X+', '+Z)
  }
 }
 for(const [name,x,z] of places){
  const to=route(spawn,x,z).at(-1)||spawn
  assert.deepEqual(to,{x,z},name)
 }
})

test('every corner of the atlas is reachable from High Street, with no islands of disconnected wilderness',()=>{
 for(const x of [3,atlas.w-3])for(const y of [3,chartHeight-3]){
  const t=fromPage(x,y)
  const dest=route(spawn,Math.round(t.x),Math.round(t.z)).at(-1)
  assert.ok(wild(dest.x,dest.z))
  const [u,v]=page(dest.x,dest.z)
  assert.ok(Math.hypot(u-x,v-y)<4)
 }
 // Four-way connectivity also proves no diagonal squeeze is required.
 const id=(x,z)=>x*500+z
 const open=[spawn],seen=new Set([id(spawn.x,spawn.z)])
 for(const {x,z} of open){
  for(const [u,v] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]){
   if(clear(u,v)&&!seen.has(id(u,v))){
    seen.add(id(u,v));open.push({x:u,z:v})
   }
  }
 }
 let count=0
 for(let x=-200;x<=200;x++)for(let z=-200;z<=200;z++){
  if(!clear(x,z)||!wild(x,z))continue
  assert.ok(seen.has(id(x,z)),'No route to '+x+', '+z)
  count++
 }
 assert.ok(count>30000)
})
test('the forest is open all the way to the map margin except solid obstacles and water',()=>{
 for(const [x,z] of [[-101,20],[-110,-10],[81,0],[0,-72],[-46,136],[82,133],[16,150]]){
  assert.ok(clear(x,z),'Blocked trail '+x+','+z)
 }
 for(const p of [...props,...actors].filter(p=>p.frontier)){
  assert.ok(inside(p.x,p.z)&&wild(p.x,p.z),p.name)
  const end=route(spawn,p.x,p.z,p.damage?0:2).at(-1)
  assert.ok(end&&Math.hypot(end.x-p.x,end.z-p.z)<=2,p.name)
 }
})
