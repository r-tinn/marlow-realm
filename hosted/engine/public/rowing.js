import * as T from './vendor/three.module.min.js'
import {Sculpt} from './characters.js'
import {quayX,berth,buoyX,midway,landings,stroke,grip,pinX,pinY,pinZ,gripX} from './river.js'

const wood=0x87512a,larch=0xb47d45,elm=0xd6a762,dark=0x553119
const gold=0xc49242,rope=0xb59b6a,cream=0xf4ddae,red=0xb33524,blue=0x25445d
const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})
const foam=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const both=[-1,1],water=-.56
const models=new Map()
function part(name,build,material=mat){
 if(!models.has(name)){
  const g=new Sculpt()
  build(g)
  models.set(name,g.geometry())
 }
 const m=new T.Mesh(models.get(name),material)
 m.name=name
 return m
}
const beam=(g,color,x,y,z,X,Y,Z,r)=>g.rod(color,[x,y,z],[X,Y,Z],r,r,6)
function pennant(g,x,y,z,size,dye){
 for(let j=0;j<4;j++){
  const end=i=>[x+i*size*.43,y-.029*i,z+size*.095*Math.sin(i*2)]
  const point=(i,s)=>{const a=end(i);a[1]+=s*size*(4-i)*.101;return a}
  g.membrane(j===1?cream:dye,point(j,-1),point(j,1),point(j+1,1),point(j+1,-1))
 }
}

function pier(g){
 // Split oak planks and strap iron over two lengthwise supports.
 for(let i=0;i<8;i++){
  const z=.11+i*.32
  g.box([wood,larch,0x96643a][i%3],0,.027,z,2.95,.15,.303)
  for(const s of both)g.box(0x443b31,s*.91,.106,z,.072,.02,.072)
 }
 for(const s of both){
  g.box(dark,s*.92,-.13,1.24,.21,.23,2.75)
  for(const z of [.32,2.28]){
   const x=s*1.35
   beam(g,dark,x,-1,z,x,.68,z,.145)
   beam(g,larch,x,.68,z,x,.712,z,.149)
   for(let i=0;i<3;i++)beam(g,rope,x,.29+.053*i,z,x,.335+.053*i,z,.16)
  }
  for(let i=0;i<6;i++){
   const Y=.355-.134*Math.sin((i+1)*Math.PI/6)
   beam(g,rope,s*1.35,.355-.134*Math.sin(i*Math.PI/6),.32+i*.327,s*1.35,Y,.647+i*.327,.029)
  }
 }
 beam(g,wood,1.35,.5,.32,1.35,3.52,.32,.058)
 g.bead(gold,1.35,3.55,.32,.092,.116,.092)
 pennant(g,1.35,3.06,.32,.94,blue)
 // A brass lantern on a projecting timber.
 beam(g,wood,-1.35,.6,.32,-1.35,2.48,.32,.081)
 beam(g,wood,-1.16,2.39,.32,-2.16,2.39,.32,.076)
 beam(g,dark,-2.02,2.42,.32,-2.02,2.06,.32,.022)
 g.lathe(0x50341d,[[1.54,.18,.18,-2.02,.32],[1.68,.22,.22,-2.02,.32],[1.96,.21,.21,-2.02,.32],[2.12,.069,.069,-2.02,.32]],4)
 g.box(0xffcc5d,-2.02,1.792,.32,.45,.28,.45)
 for(const i of both)for(const j of both)g.box(dark,-2.02+i*.21,1.792,.32+j*.21,.04,.32,.04)
}

function hull(g){
 // Carvel planking follows the waterline from a pointed bow to a flat stern.
 const frames=[[-2.23,.035,.23],[-1.81,.455,.12],[-1.05,.703,.046],[0,.81,.0],[.85,.768,.026],[1.57,.583,.08],[1.94,.445,.13]]
 const boards=[[.008,.71],[.21,.88],[.386,.975],[.456,1],[.528,1.005]]
 const edge=(i,j,s)=>{
  const [z,w,rise]=frames[i],[y,a]=boards[j]
  return [s*w*a,y+rise,z]
 }
 for(let i=1;i<frames.length;i++){
  g.membrane(0x66371c,edge(i-1,0,1),edge(i-1,0,-1),edge(i,0,-1),edge(i,0,1))
  for(const s of both){
   for(let j=1;j<boards.length;j++){
    const c=[0,dark,blue,cream,red][j]
    g.membrane(c,edge(i-1,j-1,s),edge(i-1,j,s),edge(i,j,s),edge(i,j-1,s))
   }
   g.rod(elm,edge(i-1,4,s),edge(i,4,s),.052)
   g.rod(larch,edge(i,0,s),edge(i,4,s),.044)
  }
 }
 for(const i of [0,6]){
  for(let j=1;j<boards.length;j++)g.membrane(wood,edge(i,j,-1),edge(i,j,1),edge(i,j-1,1),edge(i,j-1,-1))
 }
 for(let i=-5;i<=5;i++){
  g.box(i%2?wood:larch,0,.097,i*.254,1.081-.018*i*i,.038,.241)
 }
 for(const z of [-1.25,0,1.2]){
  g.box(larch,0,.417,z,z?1.18:1.55,.115,.39)
  for(const s of both){
   g.box(dark,s*(z?.42:.62),.278,z,.097,.32,.24)
   g.box(gold,s*(z?.45:.64),.478,z,.085,.014,.074)
  }
 }
 for(const s of both){
  g.box(wood,s*.735,.52,pinZ,.274,.088,.196)
  g.box(gold,s*pinX,.592,pinZ,.073,.156,.064)
  g.bead(0xd0aa5d,s*pinX,pinY,pinZ,.083,.086,.084)
 }
 // Painted foredeck with ivory inlay and a coiled mooring line.
 g.membrane(blue,edge(0,4,-1),edge(0,4,1),edge(1,4,1),edge(1,4,-1))
 beam(g,cream,0,.795,-2.23,0,.688,-1.8,.046)
 for(let i=0;i<20;i++){
  const p=j=>[.194*Math.cos(j*.624),.507+j*.003,1.22+.124*Math.sin(j*.624)]
  g.rod(rope,p(i),p(i+1),.024)
 }
}

function blade(g){
 // Shaft points along local +X. The grip at -.64 reaches the rower's hands.
 beam(g,elm,-.68,0,0,1.61,0,0,.047)
 beam(g,dark,-.734,0,0,-.478,0,0,.055)
 beam(g,gold,-.111,0,0,.132,0,0,.062)
 for(const [x,w,c] of [[1.544,.264,cream],[1.75,.157,red],[1.895,.316,blue]]){
  g.box(c,x,0,0,w,.186,.078)
 }
}
function wake(g){
 for(const s of both){
  for(let i=0;i<5;i++){
   const z=.13+i*.81,x=s*(.825+.28*i)
   const w=s*(.133-.012*i)
   const end=x+.23*s
   g.membrane(i%2?0x5795ae:0x8dbac5,[x,.047,z],[x+w,.047,z],[end+.64*w,.047,z+.67],[end,.047,z+.67])
  }
 }
}
const axis=new T.Vector3(1,0,0),aim=new T.Vector3()
function makeSkiff(active){
 const boat=new T.Group()
 boat.add(part('Regatta skiff',hull))
 const oars=both.map(()=>part('Scull',blade))
 boat.add(...oars)
 if(!active){
  for(const [i,s] of both.entries()){
   oars[i].position.set(s*.31,.556,.47)
   oars[i].rotation.set(Math.PI/2,Math.PI/2,0,'YXZ')
  }
  return boat
 }
 const froth=part('Skiff wake',wake,foam)
 boat.add(froth)
 boat.userData.stroke=time=>{
  const pose=stroke(time),hand=grip(pose)
  froth.scale.z=1+.09*pose.height
  for(const [i,s] of both.entries()){
   const oar=oars[i]
   aim.set(s*(pinX-gripX),pinY-hand.y,pinZ-hand.z).normalize()
   oar.position.set(s*pinX,pinY,pinZ)
   oar.quaternion.setFromUnitVectors(axis,aim)
  }
 }
 return boat
}

function marker(g){
 g.lathe(red,[[-.118,.45,.45],[.23,.48,.48],[.394,.238,.238]])
 g.lathe(cream,[[.048,.48,.48],[.143,.492,.492]])
 beam(g,wood,0,.324,0,0,2.77,0,.064)
 g.bead(gold,0,2.79,0,.115,.115,.115)
 pennant(g,0,2.21,0,1.066,0xffbd19)
}

export function fleet(scene,world,actors){
 const mark=part('Pennant buoy',marker)
 scene.add(mark)
 const docks=landings.map(({job,sign,z})=>{
  const station=part('Thames landing',pier),boat=makeSkiff(false)
  const target=actors.find(a=>a.job===job)
  station.position.set(quayX,0,z)
  station.rotation.y=sign>0?0:Math.PI
  boat.position.set(quayX,water,z+sign*berth)
  boat.rotation.y=sign>0?Math.PI:0
  station.userData.target=boat.userData.target=target
  scene.add(station,boat)
  world.targets.push(station,boat)
  return {boat,station,sign,occupied:false}
 })
 return (time,people,look,reach,me)=>{
  mark.visible=Math.hypot(look.x-buoyX,look.z-midway)<reach
  if(mark.visible){
   mark.position.set(buoyX,water+.034*Math.sin(time*2.7),midway)
   mark.rotation.z=.074*Math.sin(time*2)
   mark.rotation.y=.18*Math.sin(time*3.1)
  }
  const aboard=people.get(me)?.userData.target.action==='row'
  for(const [id,m] of people){
   const p=m.userData.target
   if(p.kind!=='player')continue
   const rowing=p.action==='row'
   // Hand the docked model to the rider at cast-off and back at tie-up.
   // A friend watching from the bank sees the berth stay empty until the
   // next departure or arrival. Don't respawn a duplicate in the wake.
   const near=docks[p.z<midway?0:1]
   if(p.action==='board'){
    near.occupied=false
    if(m.userData.wasRowing)near.boat.rotation.y=near.sign>0?0:Math.PI
    else {
     const heading=near.sign>0?Math.PI:0
     near.boat.rotation.y+=(heading-near.boat.rotation.y)*.19
    }
   }else if(rowing){
    if(id===me||Math.hypot(p.x-quayX,p.z-near.station.position.z)<7)near.occupied=true
   }
   if(p.action!=='board')m.userData.wasRowing=rowing
   if(!m.visible)continue
   if(m.userData.skiff)m.userData.skiff.visible=rowing
   if(!rowing)continue
   if(!m.userData.skiff){
    const boat=makeSkiff(true)
    m.add(boat);m.userData.skiff=boat
   }
   m.position.y=water+.018*Math.sin(time*4.8)
   m.userData.skiff.userData.stroke(time)
  }
  for(const d of docks){
   const {boat,station,sign}=d
   station.visible=station.position.distanceTo(look)<reach
   if(!station.visible&&!aboard)d.occupied=false
   boat.visible=!aboard&&!d.occupied&&boat.position.distanceTo(look)<reach
   if(boat.visible){
    boat.position.y=water+.027*Math.sin(time*2.7+sign)
    boat.rotation.z=.038*Math.sin(time*2.1+sign)
   }
  }
 }
}
