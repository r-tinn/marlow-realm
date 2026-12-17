import test from 'node:test'
import assert from 'node:assert/strict'
import {freight,cartAt} from '../public/traffic.js'
import {clear} from '../nav.js'

// Project both oriented wagons onto both sets of local axes. Bounds include
// the horse's nose, all four corners of the cart, and the moving wheels.
function clearOfOtherCart(p,q){
 for(const a of [p.face,p.face+Math.PI/2,q.face,q.face+Math.PI/2]){
  const extent=v=>2.35*Math.abs(Math.cos(v.face-a))+.872*Math.abs(Math.sin(v.face-a))
  const center=v=>Math.sin(a)*v.x+Math.cos(a)*v.z-.525*Math.cos(v.face-a)
  if(Math.abs(center(p)-center(q))>extent(p)+extent(q))return true
 }
 return false
}

test('the three horse carts complete their circuit without touching each other, walls or the central island',()=>{
 const seen=new Set()
 for(let i=0;i<8000;i++){
  const time=i/100
  const list=freight.map(({offset})=>cartAt(time,offset))
  for(const [j,p] of list.entries()){
   for(let k=j+1;k<list.length;k++)assert.ok(clearOfOtherCart(p,list[k]))
   if(p.z< -56)seen.add(j)
   const prev=cartAt(time-.01,freight[j].offset)
   const speed=Math.hypot(p.x-prev.x,p.z-prev.z)*100
   assert.ok(speed>2.5&&speed<2.8)
   for(const z of [-2.84,-1.34,.1,1.81])for(const x of [-.87,.87]){
    const X=p.x+x*Math.cos(p.face)+z*Math.sin(p.face)
    const Z=p.z-x*Math.sin(p.face)+z*Math.cos(p.face)
    assert.ok(clear(X,Z))
    assert.ok(Math.hypot(X,Z+52)>2.43)
   }
  }
 }
 assert.equal(seen.size,3)
})
