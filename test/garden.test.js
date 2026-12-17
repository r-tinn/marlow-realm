import test from 'node:test'
import assert from 'node:assert/strict'
import {actors,houses,maze,parkPaths,props,region} from '../public/world.js'
import {clear} from '../nav.js'

test('Higginson footpaths are unobstructed around Court Garden and along the Thames',()=>{
 const house=houses.find(h=>h.kind==='court')
 assert.equal(clear(house.x,house.z),false)
 assert.ok(clear(maze.x,maze.z))
 assert.equal(region(maze.x,maze.z),'Millennium Maze')
 for(const [,path] of parkPaths){
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[X,Z]=path[i], steps=Math.ceil(4*Math.hypot(X-x,Z-z))
   for(let j=0;j<=steps;j++){
    const u=x+(X-x)*j/steps, v=z+(Z-z)*j/steps
    assert.ok(clear(u,v),'Footpath blocked at '+u+','+v)
   }
  }
 }
})

test('All fishing spots sit on dry land beside water and Nell fishes beside the first spot',()=>{
 const spots=props.filter(p=>p.kind==='spot')
 for(const spot of spots){
  const {x,z}=spot
  assert.ok(clear(x,z))
  assert.ok(z===74||z===121)
  assert.ok(!clear(x,z+(z===74?1:-1)))
 }
 const nell=actors.find(a=>a.job==='angler')
 const {x,z}=spots[0]
 assert.deepEqual(nell.duties[0].slice(0,5),[nell.x,nell.z,x,z,'fish'])
 assert.ok(Math.hypot(nell.x-x,nell.z-z)<=3)
 assert.ok(props.some(p=>p.kind==='fire'&&Math.hypot(nell.x-p.x,nell.z-p.z)<4))
 for(const duck of actors.filter(a=>a.kind==='duck')){
  assert.ok(duck.z>74&&duck.z<121&&!clear(duck.x,duck.z))
 }
})
