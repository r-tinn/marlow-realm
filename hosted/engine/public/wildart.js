import * as T from 'three'
import {isFrontier} from './frontier.js'

const tau=Math.PI*2
const up=new T.Vector3(0,1,0)
const branch=new T.CylinderGeometry(.61,1,1,6)
const crystal=new T.CylinderGeometry(.76,1,1,5)
const point=new T.ConeGeometry(1,1,5)
const coin=new T.CylinderGeometry(1,1,1,8)
const bark=0x44283d,wood=0xb87836,ring=0xf5c24d

// Every resource is a single baked target. Stumps and spent stone are
// baked separately so the normal harvesting timer controls the whole model.
export function wildArt({group,box,beam,leaf,mesh,gemGeo,bake,seeded}){
 function limb(g,c,a,b,r){
  const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v)
  const o=mesh(g,branch,c,...v.addScaledVector(d,.5).toArray(),r,d.length()+.045,r)
  o.quaternion.setFromUnitVectors(up,d.normalize())
 }
 function elder(g,rnd,cut){
  g.rotation.y=rnd()*tau
  for(let i=0;i<6;i++){
   const a=tau*(i+rnd()*.41)/6,x=Math.sin(a),z=Math.cos(a),r=1.04+.48*rnd()
   const knee=[x*.79,.158,z*.77]
   limb(g,i%2?bark:0x5b3931,[x*.29,.44,z*.23],knee,.216)
   limb(g,i%2?bark:0x5b3931,knee,[x*r-z*.292,-.043,z*r+x*.292],.149)
  }
  mesh(g,branch,bark,0,.259,0,.704,.731,.704)
  if(cut){
   for(const [r,y,c] of [[.433,.632,ring],[.332,.65,wood],[.214,.664,ring],[.125,.677,wood]]){
    mesh(g,coin,c,0,y,0,r,.028,r)
   }
   return
  }
  const knot=[-.23,1.8,.12]
  limb(g,bark,[.025,.49,0],knot,.502)
  limb(g,0x563246,knot,[.25,3.8,0],.449)
  for(let i=0;i<3;i++){
   const a=i*tau/3,x=Math.sin(a),z=Math.cos(a)
   const elbow=[x*1.14,2.45+i*.36,z*1.14]
   const tip=[x*1.61,3.69+i*.44,z*1.61]
   limb(g,0x543039,knot,elbow,.262)
   limb(g,bark,elbow,tip,.189)
   limb(g,0x704638,elbow,[x*1.9-z*.44,elbow[1]+.53,z*1.9+x*.44],.111)
   // Gold resin in the fork and berries under scalloped teal leaf canopies.
   mesh(g,gemGeo,ring,x*.54,1.91,z*.54,.105,.305,.114)
   leaf(g,0x0d4c47,...tip,1.44,.95,1.28)
   for(let j=0;j<4;j++){
    const u=tip[0]+Math.cos(j*tau/4)*.69,v=tip[2]+Math.sin(j*tau/4)*.72
    leaf(g,[0x1d665b,0x2a7963,0x246e65,0x286b60][j],u,tip[1]+.31+rnd()*.36,v,1.01,.934,1.01)
    if(j%2===0)mesh(g,gemGeo,0xffcb58,u,tip[1]-.65,v,.094,.178,.1)
   }
  }
  leaf(g,0x17453e,.16,4.52,0,1.69,1.81,1.75)
  for(let i=0;i<5;i++){
   const a=tau*i/5
   leaf(g,i%2?0x388b72:0x337f6b,Math.sin(a),5.41+rnd()*.33,Math.cos(a),1.25,1.13,1.27)
  }
  leaf(g,0x4ea18b,.08,6.21,.06,1.43,1.21,1.35)
 }
 function ore(g,rnd,cut){
  g.rotation.y=rnd()*tau
  for(let i=0;i<5;i++){
   const a=i*tau/5,x=Math.sin(a),z=Math.cos(a)
   const h=cut?.312:.59+.22*rnd()
   leaf(g,[0x30293e,0x43306b,0x513b63,0x342544,0x493257][i],x*.578,h*.56,z*.578,.86,h,.858)
   leaf(g,0x5b496d,x*1.27,.116,z*1.27,.277,.251,.298)
   if(cut)continue
   const shard=group(g,x*.69,.563,z*.69)
   shard.rotation.y=a
   shard.rotation.x=.39+.46*rnd()
   const s=1.028+.41*rnd()
   mesh(shard,crystal,i%2?0x36929f:0x3384ad,0,s/2,0,.266,s,.266)
   mesh(shard,point,0x9beaf0,0,s+.164,0,.202,.328,.202)
   leaf(g,ring,x*1.087,.798,z*1.087,.155,.164,.171)
  }
  if(cut)return
  mesh(g,crystal,0x337391,0,1.33,0,.517,1.39,.517)
  mesh(g,point,0xa0e7dc,0,2.32,0,.393,.59,.393)
  for(let j=0;j<3;j++){
   const a=group(g,0,1.68,0)
   a.rotation.y=tau*j/3
   mesh(a,gemGeo,0xffdd66,0,0,.449,.094,.29,.097)
   mesh(a,gemGeo,0xffcb43,0,0,.449,.237,.104,.097)
  }
 }
 function cache(g){
  for(const [x,y,z,turn,tilt] of [[-.31,.173,.08,-.57,.14],[.24,.226,.183,.36,.19],[0,.444,-.132,0,.78]]){
   const coinGroup=group(g,x,y,z)
   coinGroup.rotation.order='YXZ'
   coinGroup.rotation.y=turn
   coinGroup.rotation.x=tilt
   mesh(coinGroup,coin,0x585561,0,0,0,.461,.226,.434)
   mesh(coinGroup,coin,0xb7b9b6,0,.109,0,.409,.086,.388)
   const glyph=[[-.237,.183],[0,-.249],[.218,.169],[-.053,.169],[.012,.035]]
   for(let j=1;j<glyph.length;j++){
    const [x,z]=glyph[j-1],[u,v]=glyph[j]
    beam(coinGroup,0x274dcc,[x,.166,z],[u,.166,v],.071)
   }
  }
 }
 function resource(p,g,cut=false){
  if(p.resource==='elder')elder(g,seeded(167*p.x+1931*p.z),cut)
  else if(p.resource==='starore')ore(g,seeded(167*p.x+1931*p.z),cut)
  else if(p.item==='rune')cache(g)
  else return false
  return true
 }
 // A den is the ground a monster has worn down. No walls or large props
 // here: all of this is low enough to walk over or hide behind the grass.
 function den(g,kind,rnd){
  const hot=kind==='dragon'||kind==='demon', magic=kind==='darkmage'
  const radius=kind==='dragon'?4.24:magic?2.86:3.47, n=16, vertices=[]
  const edge=[]
  for(let i=0;i<n;i++){
   const a=tau*i/n,r=radius*(.75+.29*rnd())
   edge.push([r*Math.sin(a),-.042,r*Math.cos(a)])
  }
  for(let i=0;i<n;i++)vertices.push(0,-.045,0,...edge[i],...edge[(i+1)%n])
  const geo=new T.BufferGeometry()
  const tone=hot?.71:.8, colors=[]
  for(let i=0;i<n;i++){
   const k=.88+.16*Math.sin(i*1.67)
   colors.push(tone,tone,tone,k,k,k,1,1,1)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.computeVertexNormals()
  mesh(g,geo,hot?0x43312d:magic?0x493d51:0x70603d,0,0,0)
  for(const [x,,z] of edge){
   leaf(g,hot?0x3a3336:magic?0x605478:0x756953,x,.014,z,.221+.316*rnd(),.165*rnd()+.059,.24)
  }
  if(magic){
   for(let i=0;i<18;i++){
    const a=group(g,0,0,0)
    a.rotation.y=tau*i/18
    box(a,0x9284b6,0,-.004,1.825,.54,.041,.087)
    if(i%3===0)box(a,0xb4caed,0,.009,1.658,.206,.063,.225).rotation.y=.785
   }
   for(let i=0;i<3;i++){
    const a=group(g,0,0,0)
    a.rotation.y=tau*i/3
    box(a,0x9e91ba,0,-.017,.787,2.69,.048,.065)
   }
  }else if(hot){
   for(let i=0;i<5;i++){
    const a=group(g,0,0,0)
    a.rotation.y=tau*(i+rnd()*.41)/5
    let x=0,z=.44
    for(let j=0;j<4;j++){
     const X=x+(rnd()-.5)*.81,Z=z+.54
     beam(a,0x241d24,[x,-.021,z],[X,-.021,Z],.137,.069)
     if(j<3)beam(a,j===1?0xf38534:0xb54b23,[x,.025,z],[X,.025,Z],.064,.043)
     x=X;z=Z
    }
   }
   if(kind==='dragon'){
    // A row of bleached ribs half buried in the charcoal.
    for(let i=0;i<5;i++){
     const x=-1.24+i*.436,r=.57-.058*i
     limb(g,0xd3be96,[x,-.09,2.3],[x,r*.73,2.14],.099)
     limb(g,0xead6a9,[x,r*.73,2.14],[x+.075,r*.98,2.15-r*.65],.073)
    }
   }
  }else{
   // Heavy footfalls on either side of the giant's resting place.
   for(let i=0;i<4;i++){
    const x=i%2?.54:-.54,z=-1.94+i*1.3
    leaf(g,0x50412f,x,-.003,z,.374,.043,.532)
    for(let j=-1;j<=1;j++)leaf(g,0x50412f,x+j*.22,.011,z+.547-.065*Math.abs(j),.105,.042,.14)
   }
  }
 }
 function dress(scene,props,actors){
  const sectors=new Map(),rnd=seeded(91207),lights=[]
  function patch(x,z){
   const key=Math.floor(x/32)+','+Math.floor(z/32)
   if(!sectors.has(key))sectors.set(key,group())
   const g=group(sectors.get(key),x,0,z)
   g.rotation.y=tau*rnd()
   return g
  }
  const dens=actors.filter(a=>a.frontier)
  for(const a of dens){
   const {x,z,kind}=a
   den(patch(x,z),kind,rnd)
   if(kind!=='giant')lights.push({x,z,r:1.55,h:.36,dy:1.09,count:6,color:kind==='darkmage'?0xba9ada:0xff9a41})
  }
  for(const {x,z,id,item,resource} of props){
   if(resource==='elder')lights.push({x,z,id,r:1.83,h:1.94,dy:1.27,count:4,color:0xffde86})
   if(resource==='starore')lights.push({x,z,id,r:.86,h:1.33,dy:1.26,count:4,color:0x8be4f3})
   if(item==='rune')lights.push({x,z,id,r:.351,h:.735,dy:.6,count:2,color:0x94b9fe})
  }
  for(let x0=-185;x0<175;x0+=7)for(let z0=-165;z0<195;z0+=7){
   const x=x0+rnd()*7,z=z0+rnd()*7
   if(!isFrontier(x,z)||z>72.9&&z<122.2)continue
   if(dens.some(a=>(a.x-x)**2+(a.z-z)**2<19))continue
   const g=patch(x,z),ash=z>120,pine=x>0
   const tint=ash?0x745d3e:pine?0x3a643f:0x6f732d
   const choice=rnd()
   if(choice<.24){
    for(let i=0;i<4;i++){
     const r=.18+rnd()*.411
     leaf(g,ash?0x59464b:0x736b55,rnd()*1.93-.92,-.008,rnd()-.5,r,.411*r,r*.83)
    }
   }else if(choice<.35){
    // Windthrow at ankle height.
    const wood=ash?0x3a2a27:0x64422b
    limb(g,wood,[-1.28,.115,0],[1.35,.067,.211],.164)
    limb(g,wood,[.129,.118,.123],[.56,.228,-.417],.102)
    mesh(g,coin,ash?0x98603f:0xcd9567,-1.31,.117,0,.131,.034,.131).rotation.z=Math.PI/2
   }else{
    for(let j=-2;j<=2;j++){
     const h=.19+.27*rnd()
     const blade=mesh(g,gemGeo,j%2?tint:ash?0x9a7747:pine?0x528253:0x929439,j*.174,h*.39,rnd()*.47,.103,h,.087)
     blade.rotation.z=-j*.46
     blade.rotation.x=rnd()-.5
    }
    if(!ash&&choice>.83){
     for(let j=0;j<3;j++){
      const h=.125+.14*rnd()
      mesh(g,branch,0xe3cda5,.314*j-.37,h*.5,-.376,.051,h,.051)
      mesh(g,point,pine?0x99432a:0xdf8d41,.314*j-.37,h,-.376,.154,h*.64,.154)
     }
    }
   }
  }
  for(const g of sectors.values())scene.add(bake(g,false))
  // One draw for all nearby motes. Depletion skips the emitter as well
  // as the target model so a harvested vein leaves no floating glints.
  if(!lights.length)return ()=>{}
  const sparks=new T.InstancedMesh(gemGeo,new T.MeshBasicMaterial(),lights.reduce((n,p)=>n+p.count,0))
  const o=new T.Object3D(),color=new T.Color()
  sparks.frustumCulled=false
  scene.add(sparks)
  return (time,down,look)=>{
   let n=0
   for(const p of lights){
    const d=(look.x-p.x)**2+(look.z-p.z)**2
    if(d>900||p.id&&down.has(p.id))continue
    color.setHex(p.color)
    for(let i=0;i<p.count;i++){
     const a=i*2.39+time*.49+p.z,f=(time*.306+i/p.count+Math.abs(p.x*.183))%1
     const r=p.r*(.944+.119*Math.sin(2*a)),s=.067*Math.sin(f*Math.PI)*Math.min(1,(900-d)/301)
     o.position.set(p.x+r*Math.sin(a),p.h+p.dy*f,p.z+r*Math.cos(a))
     o.scale.set(s,s*1.86,s)
     o.updateMatrix()
     sparks.setColorAt(n,color)
     sparks.setMatrixAt(n++,o.matrix)
    }
   }
   sparks.visible=n>0
   sparks.count=n
   if(n){sparks.instanceMatrix.needsUpdate=true;sparks.instanceColor.needsUpdate=true}
  }
 }
 return {resource,dress}
}
