import {inside,dens} from './frontier.js'
import {atlas,chartHeight,page} from './atlas.js'
import {tracks,circles,onRoad} from './streets.js'
import {wildArt} from './wildart.js'
import {buildLaneArt} from './laneart.js'
import {buildCountryside} from './countryside.js'
import * as T from 'three'
import {bridge,church,school,court,obelisk} from './landmarks.js'
import {shop} from './shops.js'
import {seeded,props,houses,maze,fences,graves,actors,wild} from './world.js'
const pi=Math.PI, rng=seeded(4979),rnd=(a,b)=>a+rng()*(b-a),pick=a=>a[Math.floor(rng()*a.length)]
const boxGeo=new T.BoxGeometry(),stoneGeo=new T.DodecahedronGeometry(1),leafGeo=new T.IcosahedronGeometry(1),gemGeo=new T.OctahedronGeometry(1)
const colors=new Map(),plain=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})
function mat(c){if(!colors.has(c))colors.set(c,new T.MeshLambertMaterial({color:c}));return colors.get(c)}
const group=(g,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);g?.add(a);return a}
function mesh(g,geo,c,x,y,z,w=1,h=1,d=1){
 const m=new T.Mesh(geo,c?.isMaterial?c:mat(c));g.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m
}
const box=(g,c,...a)=>mesh(g,boxGeo,c,...a)
const stone=(g,c,...a)=>mesh(g,stoneGeo,c,...a)
const leaf=(g,c,...a)=>mesh(g,leafGeo,c,...a)
const pole=(g,c,x,y,z,r,h,top=r,n=8)=>mesh(g,new T.CylinderGeometry(top,r,h,n),c,x,y,z)
function beam(g,c,a,b,w,r=w){
 const p=new T.Vector3(...a),q=new T.Vector3(...b),m=p.clone().lerp(q,.5)
 const o=box(g,c,m.x,m.y,m.z,w,p.distanceTo(q),r)
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize())
 return o
}
// Bake static parts into one flat-shaded vertex-colour draw per object or terrain sector.
function bake(src,cast=true){
 const out=new T.Group(),others=[]
 const pos=[],rgb=[],idx=[]
 src.updateMatrixWorld(true)
 const v=new T.Vector3()
 src.traverse(m=>{
  if(!m.isMesh)return
  const {geometry:g,material:mt}=m
  if(mt.map||mt.transparent||mt.isMeshBasicMaterial){others.push(m);return}
  const p=g.attributes.position,c=mt.color,offset=pos.length/3,colors=g.attributes.color
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);pos.push(v.x,v.y,v.z)
   if(colors)rgb.push(colors.getX(i)*c.r,colors.getY(i)*c.g,colors.getZ(i)*c.b)
   else rgb.push(c.r,c.g,c.b)
  }
  if(g.index)for(const i of g.index.array)idx.push(i+offset)
  else for(let i=0;i<p.count;i++)idx.push(offset+i)
 })
 if(idx.length){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx)
  g.computeVertexNormals()
  const m=new T.Mesh(g,plain);m.castShadow=cast;m.receiveShadow=true;out.add(m)
 }
 for(const m of others){m.matrixWorld.decompose(m.position,m.quaternion,m.scale);out.add(m)}
 return out
}
// Triangle fans with irregular edges, stitched at the bends.
function ground(scene){
 function terrain(g,c,x,y,z){
  const m=mesh(scene,g,c,x,y,z);return m
 }
 const grass=new T.PlaneGeometry(510,510,170,170);grass.rotateX(-pi/2)
 const col=[],p=grass.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i)+30
  const factor=1+Math.sin(x*.45)*Math.cos(z*.27)*.11+Math.sin(z*.11+x*.15)*.09
  const c=new T.Color(pick([0x6a7327,0x697626,0x798034,0x747c28,0x718033])).multiplyScalar(factor)
  if(wild(x,z)){c.r*=.51;c.g*=.68;c.b*=1.33}
  col.push(c.r,c.g,c.b)
  p.setXYZ(i,x+rnd(-.62,.62),z>74&&z<121?-1.5:-.08,z)
 }
 grass.setAttribute('color',new T.Float32BufferAttribute(col,3));terrain(grass,plain,0,0,0)
 // Keep the bank beneath even the lowest of the overlaid footpaths.
 for(const z of [74,121])box(scene,0x696b30,0,-.595,z+(z===74?-2:2),510,1.02,4)
 const waterGeo=new T.PlaneGeometry(510,48,102,14).toNonIndexed()
 waterGeo.rotateX(-pi/2)
 const waterColor=[]
 for(let i=0;i<waterGeo.attributes.position.count;i+=3){
  const c=new T.Color(pick([0x285673,0x285778,0x285a7a,0x305b79,0x325e79]))
  for(let k=0;k<3;k++)waterColor.push(c.r,c.g,c.b)
 }
 waterGeo.setAttribute('color',new T.Float32BufferAttribute(waterColor,3))
 terrain(waterGeo,plain,0,-.56,97.5)
 const points=[],colors=[],chips=group()
 function tri(a,b,c,y,tint){
  const color=new T.Color(tint).multiplyScalar(rnd(.93,1.075))
  for(const [x,z] of [a,b,c]){points.push(x,y,z);colors.push(color.r,color.g,color.b)}
 }
 let order=0
 for(const [width,track] of tracks)for(let i=1;i<track.length;i++){
  const [x,z]=track[i-1],[X,Z]=track[i],dist=Math.hypot(X-x,Z-z),dx=(X-x)/dist,dz=(Z-z)/dist,n=Math.ceil(dist/1.84),y=-.021-order++*.00044
  let prev
  for(let j=0;j<=n;j++){
   const off=(l,d=0)=>[x+dx*(dist*j/n+d)+dz*l,z+dz*(dist*j/n+d)-dx*l]
   // Overlap consecutive track segments at bends so irregular edges
   // cannot leave triangular grass seams across a road.
   const overlap=j===0&&i>1?-.82:j===n&&i<track.length-1?.82:0
   const row=[-1,0,1].map(side=>off(width/2*side+rnd(-.42,.42),j&&j<n?rnd(-.32,.32):overlap))
   if(j)for(let k=0;k<2;k++){
    const tint=width>4?0x807770:0x9b835f
    tri(prev[k],row[k],row[k+1],y,tint);tri(prev[k],row[k+1],prev[k+1],y,tint)
   }
   if(rng()<.95){
    const [a,b]=off(rnd(-width*.45,width*.45))
    for(let k=0;k<4;k++){
     const w=rnd(.065,.19)
     leaf(chips,pick([0x756a5e,0x655a52,0x8c8173,0x9c9284]),a+rnd(-.39,.38),y,b+rnd(-.36,.38),w,w*.83,w*.72)
    }
   }
   prev=row
  }
 }
 // Paved turning circles with worn cart tracks and radial stone setts.
 // Heights are separated from the approaching dirt roads and from the plinth.
 function circle(cx,cz,outer,core,large){
  const n=large?40:24
  function at(i,r){const a=i*2*pi/n;return [cx+Math.sin(a)*r,cz+Math.cos(a)*r]}
  function strip(i,r,s,y,c,gap=0){
   const a=at(i+gap,r),b=at(i+gap,s),d=at(i+1-gap,r),e=at(i+1-gap,s)
   tri(a,b,e,y,c);tri(a,e,d,y,c)
  }
  for(let i=0;i<n;i++){
   strip(i,0,outer,-.012,0x837870)
   strip(i,core,core+.67,-.008,0x4f453d)
   strip(i,core+.032,core+.64,-.006,pick([0x94897b,0x807467,0xa49985,0x938270]),.032)
   if(large){
    for(let j=0;j<3;j++){
     const a=2*pi*(i+j/3)/n,r=2.38
     box(chips,pick([0x9f907c,0x958876,0xc0ad95]),cx+Math.sin(a)*r,.042,cz+Math.cos(a)*r,.117,.15,.23).rotation.y=a
    }
    if(i%2===0){
     const [u,v]=at(i,1.91)
     leaf(chips,pick([0x4c6522,0x718433,0x667220]),u,.093,v,.37,.163,.34)
     for(let j=0;j<3;j++)leaf(chips,pick([0xfacb51,0xece0b1,0x8c2824]),u+rnd(-.19,.19),.23,v+rnd(-.21,.21),.09,.086,.091)
    }
    strip(i,1.42,core,.006,0x686825)
    for(const r of [4.07,5.46])strip(i,r,r+.113,-.004,0x716359)
    const a=2*pi*(i+.5)/n
    const verge=Math.cos(a)<-.47 || Math.cos(a)>.58&&Math.abs(Math.sin(a))>.57
    if(verge)strip(i,outer-.33,outer,-.006,0xb0a091,.027)
   }else{
    strip(i,0,core,.003,0xb3a38a)
   }
  }
 }
 for(const [x,z,r,core] of circles)circle(x,z,r,core,r>6)
 const grid=new T.BufferGeometry()
 grid.setAttribute('position',new T.Float32BufferAttribute(points,3))
 grid.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 terrain(grid,plain,0,0,0);scene.add(bake(chips,false))
}
const leafMats=new Map()
function crownMat(color){
 if(leafMats.has(color))return leafMats.get(color)
 const cv=document.createElement('canvas');cv.width=cv.height=64
 const c=cv.getContext('2d');c.fillStyle='#b4b4b4';c.fillRect(0,0,64,64)
 for(let i=0;i<3300;i++){
  const v=pick(['77','88','99','aa','bb','cc','dd','ee','ff'])
  c.fillStyle='#'+v.repeat(3);c.fillRect(rng()*64,rng()*64,rng()*2+.7,rng()*2+.5)
 }
 const map=new T.CanvasTexture(cv)
 map.magFilter=T.NearestFilter;map.minFilter=T.NearestMipmapNearestFilter
 const m=new T.MeshLambertMaterial({color,map,flatShading:true,side:T.DoubleSide})
 leafMats.set(color,m);return m
}
function tree(small=false,resource){
 const g=group(),bark=resource==='yew'?0x492c1b:resource==='oak'?0x61402e:pick([0x593a1b,0x674624,0x644524])
 const tall=small?.79:rnd(1.05,1.42)
 const trunk=mesh(g,new T.CylinderGeometry(.235,.43,2.65,7,3),bark,0,1.26,0)
 const pos=trunk.geometry.attributes.position
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i)
  pos.setX(i,pos.getX(i)*(y< -1?1.46:1)+Math.sin(y*2)*.107)
  pos.setZ(i,pos.getZ(i)*(y< -1?1.46:1))
 }
 for(let i=0;i<4;i++){
  const a=i/4*pi*2
  beam(g,bark,[.04,1.28,0],[Math.cos(a)*.95,2.48,Math.sin(a)*.94],.25)
 }
 if(resource==='yew'){
  for(let i=0;i<4;i++){
   const h=3.24+i*.925,w=2.26-i*.337
   const c=[0x213f29,0x2d5230,0x325f35,0x446b39][i]
   pole(g,c,0,h,0,w,2.77,i===3?.07:.31,9).rotation.y=i*.44
   for(let j=0;j<10;j++){
    const t=j*.628+i*.44
    leaf(g,c,(w-.36)*Math.sin(t),h-1.11,(w-.36)*Math.cos(t),.447,.466,.445)
   }
  }
  return g
 }
 const color=resource==='oak'?pick([0x75802a,0x847b25,0x7d7924]):pick([0x566423,0x485b1d,0x606a20,0x535f1c,0x4c6025])
 const vertices=[],uv=[]
 const n=10,ph=rng()*6
 let previous
 const profile=small?[[1.83,.75],[2.3,1.44],[3.1,1.47],[4.3,.99],[4.88,.5],[5,0]]:[[1.92,.76],[2.47,1.74],[3.56,1.92],[4.36,1.51],[5.16,.83],[5.47,0]]
 for(const [y,r] of profile){
  const row=Array.from({length:n},(_,i)=>{
   const a=i/n*2*pi+ph+y*.12,s=r*rnd(.91,1.09)
   return [s*Math.cos(a),y+(r?rnd(-.14,.14):0),s*Math.sin(a)]
  })
  if(previous)for(let i=0;i<n;i++){
   const j=(i+1)%n
   vertices.push(...previous[i],...row[i],...row[j],...previous[i],...row[j],...previous[j])
   uv.push(0,0,0,.62,.65,.62,0,0,.65,.62,.65,0)
  }
  previous=row
 }
 const crown=new T.BufferGeometry()
 crown.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 crown.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 crown.computeVertexNormals()
 mesh(g,crown,crownMat(color),0,0,0)
 g.scale.set(tall,tall*(small?1.13:1)*rnd(.92,1.1),tall)
 return g
}
function flowers(g,x,y,z,count=14,r=.48){
 const color=pick([0xe23947,0xf5eaec,0xfc6b2d,0xc34594,0x9463e8])
 for(let i=0;i<count;i++){
  const a=i*2.39,b=Math.sqrt(rng())*r,X=x+Math.sin(a)*b,Z=z+Math.cos(a)*b,Y=y+.15*rng()
  leaf(g,pick([0x3e712b,0x69a233,0x4b872f]),X,Y,Z,.145,.16,.13)
  leaf(g,i%4?color:0xffbb27,X,Y+.143,Z,.09,.089,.092)
 }
}
function torch(g,x,z){
 pole(g,0x51341a,x,1.12,z,.114,2.34,.08,6)
 for(const y of [.23,2,2.4])pole(g,0x352e27,x,y,z,.139,.108)
 pole(g,0x342c21,x,2.55,z,.16,.31,.29,5)
 for(let j=0;j<4;j++)mesh(g,gemGeo,j%2?0xfd941c:0xffdd3e,x+Math.sin(j)*.093,2.88,z+Math.cos(j)*.105,.12,rnd(.28,.47),.13)
}
function barrel(g,x,z){
 pole(g,0x915529,x,.24,z,.34,.48,.415,10);pole(g,0xa96d36,x,.694,z,.414,.43,.345,10)
 for(const y of [.14,.43,.8])pole(g,0x494442,x,y,z,y===.43?.423:.38,.085,undefined,10)
 pole(g,0xc29356,x,.91,z,.29,.02)
}
function town(g){
 const brass=0xd39b45,oak=0x693f27
 for(const [x,z] of [[-6.15,-45.5],[6.15,-45.5],[-5.65,-58.1],[5.65,-58.1],[5,-34],[-6,-15],[6,-8],[-6,19],[6,24],[4,57],[-4,70],[4,72],[27,-18],[37,-29],[6,127],[-4,124]])torch(g,x,z)
 for(const [x,z] of [[7,1],[-7,-1],[-8,-17],[-6,10],[7,-9],[-6,24],[7,36],[6,-26],[-30,-56],[3,72],[27,-31],[36,-11],[37,-26]]){
  barrel(g,x,z);barrel(g,x+.72,z+.38)
 }
 for(const [x,z] of [[-12,40],[-18,64],[-40,70],[-28,38],[-7,56]]){
  for(const s of [-1,1]){box(g,0x393736,x+s*.84,.27,z,.12,.59,.71);box(g,0x393736,x+s*.84,.8,z-.34,.1,.74,.1)}
  for(let i=-1;i<=1;i++)box(g,oak,x,.58,z+i*.235,2.2,.1,.21)
  box(g,oak,x,1,z-.34,2.2,.31,.09)
 }
 // Old market handcart
 for(const [x,z] of [[-6,-30],[6,-19],[6,25],[-61,-49]]){
  const a=group(g,x,0,z);a.rotation.y=.23
  box(a,oak,0,.59,0,1.4,.16,2.2)
  for(const s of [-1,1]){
   const X=s*.83
   mesh(a,new T.TorusGeometry(.525,.072,5,14),0x433732,X,.59,0).rotation.y=pi/2
   for(let i=0;i<4;i++)box(a,0x925332,X,.59,0,.08,.063,1.03).rotation.x=i*.785
   bar(a,s)
  }
  function bar(a,s){
   box(a,oak,s*.55,.66,1.6,.095,.1,2.6)
   for(let j=0;j<3;j++){
    box(a,0xad6d3b,s*.676,.75+j*.193,0,.09,.15,2.14)
    box(a,0x9e602e,0,.75+j*.193,s*1.04,1.3,.15,.08)
   }
  }
  for(let i=0;i<50;i++)leaf(a,pick([0xbb2c21,0xdc5028,0xf5ab27]),rnd(-.56,.56),rnd(1.08,1.29),rnd(-.92,.92),.151,.155,.145)
 }
}
function garden(g){
 // Flush brick labyrinth in the grass, open at alternating ends.
 const lawn=group(g,maze.x,0,maze.z)
 const shades=[0xa45937,0x96432b,0x90402f,0xb4643d,0xaf5939]
 for(let j=1;j<=5;j++){
  const radius=maze.r*j/5, count=12*j
  for(let n=0;n<count;n++){
   if(n<2)continue
   const a=(n-.5)*2*pi/count+(j%2?pi:0)
   box(lawn,shades[(n+2*j)%5],Math.sin(a)*radius,-.046,Math.cos(a)*radius,.335,.106,.183).rotation.y=a
  }
  if(j<5)box(lawn,0x914128,0,-.045,(j%2?1:-1)*(radius+maze.r/10),.17,.102,.492)
 }
 pole(lawn,0xd8bc80,0,-.024,0,.247,.066,.247,8)
 // The formal beds flank the south terrace without blocking the footpaths.
 for(const side of [-1,1]){
  const cx=-34+side*4.86
  box(g,0x6a4830,cx,-.029,54,4.87,.161,1.05)
  for(const z of [53.45,54.55])box(g,0xa36b46,cx,.043,z,4.91,.236,.13)
  for(let k=-3;k<=3;k++)flowers(g,cx+k*.628,.153,54,7,.326)
  for(const x of [cx-2.27,cx+2.27]){
   pole(g,0xb27849,x,.25,54.02,.224,.438,.357)
   pole(g,0xe0b580,x,.476,54.02,.38,.103)
   stone(g,0x526925,x,.857,54.02,.458,.567,.45)
  }
 }
}
function details(g){
 garden(g)
 for(const {x,z,X,Z,style} of fences){
  const wall=style==='wall',n=Math.ceil(Math.hypot(X-x,Z-z)/(wall?2.45:2.9)),w=wall?.33:.15
  for(let i=0;i<=n;i++){
   const a=x+(X-x)*i/n,b=z+(Z-z)*i/n
   box(g,wall?0x96948a:0x684128,a,.59,b,w,1.28,w)
   if(wall)box(g,0xcac1ab,a,1.28,b,.49,.135,.49)
   if(i<n){
    const dx=(X-x)/n,dz=(Z-z)/n
    for(const y of [.41,.94])box(g,wall?0x8a8882:0x956039,a+dx/2,y,b+dz/2,Math.abs(dx)+.1,wall?.56:.13,Math.abs(dz)+.1)
    if(wall)box(g,0xc8beac,a+dx/2,1.14,b+dz/2,Math.abs(dx)+.3,.12,Math.abs(dz)+.3)
   }
  }
 }
 for(const [x,z] of graves){
  const a=group(g,x,0,z);a.rotation.z=rnd(-.1,.1);a.rotation.y=rnd(-.23,.23)
  const c=pick([0x95978b,0x88857c,0x99978c,0xb1a993])
  box(a,c,0,.14,0,1.17,.23,.56)
  if(rng()<.34){
   box(a,c,0,.91,0,.28,1.65,.24);box(a,c,0,1.18,0,1,.29,.24)
  }else{
   box(a,c,0,.75,0,.92,1.1,.23);stone(a,c,0,1.24,0,.51,.36,.127)
   box(a,0x56574d,0,1,.121,.054,.4,.03);box(a,0x56574d,0,1.07,.121,.28,.05,.03)
   for(let i=0;i<3;i++)box(a,0x5d5c55,0,.66-i*.09,.12,.57-.1*i,.027,.02)
  }
  if(rng()<.6)flowers(a,.43,.04,.32,5,.25)
 }
}
const wilderness=wildArt({group,box,beam,leaf,mesh,gemGeo,bake,seeded})
function model(p){
 const g=group()
 if(wilderness.resource(p,g))return g
 const oak=0x734728,iron=0x47434a
 switch(p.kind){
 case 'loot':{
  if(p.item==='coins'){
   for(let j=0;j<8;j++){
    const a=pi*.75*j,r=.184*Math.sqrt(j)
    const x=r*Math.sin(a),z=r*Math.cos(a),count=j<3?4-j:1
    for(let i=0;i<count;i++)pole(g,i%2?0xf9bd29:0xe9a61b,x,.106+i*.086,z,.18,.081,.167,9)
   }
  }else if(p.item==='logs'){
   for(const [x,y] of [[-.18,.174],[.18,.174],[0,.46]]){
    pole(g,oak,x,y,0,.199,1.08,.177,8).rotation.x=pi/2
    for(const s of [-1,1])pole(g,0xe6b46f,x,y,s*.544,.142,.019).rotation.x=pi/2
   }
  }else if(p.item==='egg'){
   for(let i=0;i<8;i++)box(g,0xad6f2a,Math.sin(.785*i)*.292,.11,Math.cos(.785*i)*.292,.487,.117,.127).rotation.y=.785*i
   stone(g,0xffefd1,0,.331,0,.29,.376,.273)
  }else if(p.item==='wool'){
   for(let i=0;i<8;i++)stone(g,i%2?0xf9efdc:0xe9d9b9,Math.sin(i)*.27,i%3*.117+.184,Math.cos(i)*.23,.321,.291,.32)
  }else if(p.item==='ore'){
   for(let i=0;i<4;i++)leaf(g,i%2?0xbc683d:0x665652,Math.cos(1.57*i)*.21,i%2*.151+.19,Math.sin(1.57*i)*.21,.357,.313,.341)
  }else{
   stone(g,0xcd7133,0,.224,0,.612,.357,.374)
   for(let i=-1;i<=1;i++)box(g,0xf6c782,i*.22,.482,0,.094,.084,.368).rotation.y=.342
  }
  break
 }
 case 'tree':return tree(Math.abs(p.x)<9,p.resource)
 case 'rock':{
  const oreColours=p.resource==='silver'?[0xd8dfeb,0xabbccc,0xaaceda]:p.resource==='iron'?[0x90939a,0x595c5e,0x42454a]:[0x934626,0xbe6538,0x884331]
  for(let i=0;i<5;i++){
   const x=Math.cos(i*1.25)*.63,z=Math.sin(i*1.25)*.58
   const r=leaf(g,pick([0x66544c,0x675852,0x514342]),x,.38,z,.95,rnd(.82,1.09),.95)
   r.rotation.y=rnd(0,6);r.rotation.z=rnd(-.4,.4)
   for(let j=0;j<3;j++){
    const n=leaf(g,pick(oreColours),x*1.57+rnd(-.21,.21),.89+rnd(-.18,.18),z*1.59,.23,.21,.23)
    n.rotation.z=rnd(-.7,.7)
   }
  }
  leaf(g,0x64514a,0,.84,0,.8,.91,.85)
  for(let j=0;j<5;j++)leaf(g,oreColours[1],rnd(-.36,.37),1.46,rnd(-.31,.27),.21,.22,.21)
  break
 }
 case 'fire':
  for(let i=0;i<9;i++)stone(g,0x696267,.64*Math.cos(i*.7),.12,.64*Math.sin(i*.7),.25,.25,.25)
  for(const a of [-1,1])box(g,oak,0,.24,0,.24,.25,1.2).rotation.y=a
  for(let j=0;j<7;j++)mesh(g,gemGeo,j%2?0xffdd59:0xff781d,.27*Math.cos(j),.57,.27*Math.sin(j),.29,rnd(.38,.81),.29)
  break
 case 'bones':
  for(const a of [-1,1]){
   const b=group(g,0,.14,0);b.rotation.y=a*.8
   box(b,0xf2e5bc,0,0,0,1.12,.16,.15)
   for(const s of [-1,1])for(const d of [-1,1])stone(b,0xffefc6,s*.51,0,d*.09,.16,.14,.12)
  }
  break
 case 'anvil':
  pole(g,oak,0,.38,0,.57,.76,.53);box(g,iron,0,.85,0,1,.22,.59);box(g,0x625e61,0,1.08,0,.64,.46,.49)
  box(g,0x727379,0,1.29,0,1.35,.27,.54);pole(g,0x64636a,.86,1.28,0,.265,.57,0).rotation.z=-pi/2
  break
 case 'altar':
  box(g,oak,0,.65,0,.77,1.3,.77);box(g,0xb78445,0,1.42,0,1.49,.14,1.14).rotation.x=.32
  for(const a of [-1,1])box(g,0xffda96,a*.27,1.54,0,.52,.11,.84).rotation.x=.32
  break
 case 'board':
  g.rotation.y=.27
  for(const s of [-1,1]){box(g,oak,s*.98,1.27,0,.19,2.55,.18);box(g,oak,0,2.48,s*.22,2.63,.19,.53).rotation.x=s*.38}
  box(g,0x563316,0,1.58,0,2,1.37,.19)
  for(let i=0;i<3;i++)box(g,[0xf4cb86,0xf3e7ae,0xefbc73][i],(i-1)*.54,1.52+i*.04,.12,.43,.65,.03).rotation.z=rnd(-.14,.14)
  break
 case 'cross':
  for(let i=0;i<4;i++)box(g,0xb5ab9a,0,i*.22+.11,0,2.8-i*.44,.22,2.8-i*.44)
  box(g,0xb8ab96,0,1.57,0,1.1,1.65,1.1)
  box(g,0xe9dbbc,0,2.41,0,1.32,.19,1.32);pole(g,0xd5c8a9,0,3.8,0,.29,2.8,.14)
  box(g,0xd5c8a9,0,5.5,0,.27,1.25,.27);box(g,0xd5c8a9,0,5.65,0,.98,.24,.24)
  break
 }
 return g
}
export function buildWorld(scene){
 const targets=[],occluders=[],objects=new Map()
 const add=(g,x,z,y=0)=>{scene.add(g);g.position.set(x,y,z);return g}
 function place(p){
  let g
  if(p.kind==='spot'){
   g=group()
   for(let j=0;j<3;j++){
    const r=mesh(g,new T.RingGeometry(.75,.83,24),new T.MeshBasicMaterial({color:0xc2f5ee,transparent:true,opacity:.8}),0,0,0)
    r.rotation.x=-pi/2
   }
   for(let j=0;j<4;j++)leaf(g,0xf5ffff,Math.sin(j)*.34,.1,Math.cos(j)*.45,.063,.17,.066)
  }else if(p.kind==='shrine')return
  else g=bake(model(p))
  add(g,p.x,p.z)
  g.userData.target=p;objects.set(p.id,g);targets.push(g)
  if(p.kind==='tree'||p.kind==='rock'){
   const h=group()
   if(!wilderness.resource(p,h,true)){
    if(p.kind==='tree'){pole(h,0x633f25,0,.26,0,.41,.62,.34);pole(h,0xe0b874,0,.578,0,.32,.022)}
    else stone(h,0x5d554c,0,.05,0,1.24,.49,1.03)
   }
   g.userData.stump=add(bake(h),p.x,p.z);g.userData.stump.visible=false
   if(p.kind==='tree'){
    const elder=p.resource==='elder'
    occluders.push({g,x:p.x,z:p.z,r:elder?2.77:2.1,h:elder?7.4:6})
   }
  }
 }
 ground(scene)
 const main=group();town(main);
 // Compact clusters of coarse grass along the worn edges of the High Street.
 const grass=seeded(457)
 for(let i=0;i<292;i++){
  const side=i%2?1:-1,x=(4.6+grass()*4.29)*side,z=grass()*116-45
  if(z>10&&z<16||z>37&&z<43||z>28&&z<34&&x>0||z>52&&x>6||houses.some(h=>h.indoor&&Math.abs(z-h.z)<1.36&&h.x*side>0))continue
  for(let j=0;j<4;j++){
   const h=.14+grass()*.33,u=x+grass()*.61,v=z+grass()*.5
   mesh(main,gemGeo,[0x6a771f,0x535f1b,0x828725,0x898e2b][j],u,.06,v,.092,h,.081).rotation.z=grass()-.5
  }
  if(i%4===0)leaf(main,0x707926,x,-.077,z,.88,.015,.42)
 }
 details(main);scene.add(bake(main))
 for(const [i,h] of houses.entries()){
  const {kind,x,z,w,d,dir,title,id}=h
  const creator={school,church,court,obelisk}[kind]
  const model=creator?creator():shop(kind,w,d,i+1,title)
  const roof=model.children.find(m=>m.userData.cutaway)
  if(roof)model.remove(roof)
  const g=add(group(),x,z)
  const base=bake(model);g.add(base)
  const cutaway=roof?bake(roof):null
  if(cutaway)g.add(cutaway)
  g.rotation.y=dir*pi/2
  let t=actors.find(a=>a.house===id)||(kind==='obelisk'?props.find(t=>t.kind==='shrine'):['school','church'].includes(kind)?actors.find(a=>a.job===kind):null)
  if(t){const pickable=cutaway||g;pickable.userData.target=t;targets.push(pickable)}
  if(cutaway)base.userData.shop=h.id
  // Leave the masonry footprint visible when tall architecture blocks the camera.
  let footprint
  if(!cutaway&&kind!=='obelisk'){
   const plan=group()
   box(plan,0x675746,0,.009,0,w,.09,d)
   for(let j=-w/2+.63;j<w/2;j+=1.25)for(let k=-d/2+.6;k<d/2;k+=1.2)
    box(plan,(Math.floor(j+k)%2?0x827668:0x897c6c),j,.057,k,1.21,.06,1.16)
   for(const side of [-1,1]){
    box(plan,0x765844,side*(w/2-.16),.35,0,.35,.72,d)
    box(plan,0x765844,side*(w/4+.48),.35,d/2-.16,w/2-.98,.72,.35)
   }
   box(plan,0x765844,0,.35,-d/2+.16,w,.72,.35)
   if(kind==='church'||kind==='school'){
    const nave=kind==='church',carpet=nave?0x762422:0x344354
    box(plan,carpet,0,.098,0,w-1,.035,1.66)
    for(const side of [-1,1]){
     box(plan,0xb79a54,0,.12,.76*side,w-1,.022,.059)
     for(let u=-w*.32;u<=w*.24;u+=nave?1.54:2.48){
      const v=side*2.39
      box(plan,0x68401e,u,.5,v,.56,.14,2.25)
      box(plan,0x502f18,u-.26,.69,v,.09,.83,2.27)
      for(const end of [-1,1])box(plan,0x53351c,u,.31,v+end,.45,.48,.12)
      if(!nave){
       box(plan,0x83532e,u+.73,.81,v,.82,.16,2.29)
       for(const end of [-1,1]){
        box(plan,0x59381a,u+.73,.42,v+end,.69,.79,.15)
        box(plan,0xdfd1a1,u+.72,.91,v+end*.58,.56,.035,.43).rotation.y=.24
       }
      }
     }
    }
    const a=w/2-2
    box(plan,0x604027,a,.59,0,1.24,1,3.8)
    box(plan,nave?0xeedfbf:0x8d572e,a,1.17,0,1.36,.17,3.87)
    for(const end of [-1,1]){
     pole(plan,0xc3a14e,a,1.49,end*1.55,.088,.48)
     leaf(plan,0xffcb37,a,1.81,end*1.55,.09,.18,.09)
     box(plan,0xe9c687,a,1.34,end*.21,.65,.14,.41).rotation.x=.13*end
    }
   }else{
    for(let i=0;i<3;i++)barrel(plan,w/2-1-i*.86,-d/2+1)
    box(plan,0x64371b,-w*.2,.87,.15,1.78,.14,3)
    for(const h of [-1,1])for(const k of [-1,1]){
     box(plan,0x452a15,-w*.2+h*.72,.46,.15+k*1.32,.16,.78,.16)
     pole(plan,0xc8bfa2,-w*.2+h*.55,.966,.15+k*.85,.235,.05)
    }
   }
   footprint=add(bake(plan),x,z);footprint.rotation.y=g.rotation.y;footprint.visible=false
  }
  occluders.push({g,x,z,monument:kind==='obelisk',footprint,cutaway,inside:base,w:(Math.abs(dir)===1?d:w)/2,d:(Math.abs(dir)===1?w:d)/2,h:kind==='church'?15:9.1})
 }
 const span=bridge()
 for(const pier of [...span.children]){
  if(pier.isGroup){
   span.remove(pier)
   const z=97.5+pier.position.z
   const g=add(bake(pier),0,97.5)
   occluders.push({g,x:0,z,w:5.1,d:1.04,h:8.3,arch:true})
  }
 }
 add(bake(span),0,97.5)
 for(const p of props)if(!p.countryside)place(p)
 const updateFrontier=wilderness.dress(scene,props,actors)
 const updateLanes=buildLaneArt(scene,{group,box,beam,stone,leaf,pole,mesh,bake,torch,flowers,barrel,occluders,targets})
 const updateCountryside=buildCountryside(scene,{bake,occluders,targets,objects,props,actors})
 for(let i=-7;i<=6;i++)for(let j=-7;j<=7;j++){
  const g=group()
  for(let k=0;k<110;k++){
   const x=(i+rng())*30,z=(j+rng())*30
   if(z>74&&z<121||Math.hypot(x,z+52)<7.6||onRoad(x,z)||houses.some(h=>Math.abs(x-h.x)<5.4&&Math.abs(z-h.z)<5.4))continue
   if(!inside(x,z)){
    if(k>33)continue
    // Rise from knee-high scrub to distant pines. At the shallowest
    // camera pitch (.42 radians), even the stretched eastern rim of the
    // chart projects at under three atlas tiles per world unit.
    const [u,v]=page(x,z)
    const edge=Math.max(-u,u-atlas.w,-v,v-chartHeight)/atlas.scale
    if(edge>55)continue
    const h=Math.min(rnd(4.7,7.44),.47+.12*edge)
    const colour=pick([0x40531e,0x50611c,0x374a1d,0x4b5621])
    if(h<1.6){
     stone(g,colour,x,h*.412,z,h*.93,h*.55,h*.94)
     stone(g,0x586428,x+.54*h,h*.271,z+.43*h,h*.59,h*.393,h*.572)
    }else{
     pole(g,0x58412b,x,h*.225,z,.047*h,.479*h)
     if(k%2){
      pole(g,0x314727,x,h*.492,z,.319*h,h*.617,.061*h,7)
      pole(g,0x42572c,x,h*.743,z,.222*h,h*.513,.009*h,7)
     }else{
      stone(g,colour,x,h*.586,z,h*.337,h*.416,h*.363)
     }
    }
    continue
   }
   if(wild(x,z)&&(k%3||dens.some(p=>(p.x-x)**2+(p.z-z)**2<20)))continue
   if(k%24===0){flowers(g,x,-.06,z,7,.35);continue}
   for(let m=-1;m<=1;m++)mesh(g,gemGeo,pick([0x535d17,0x546722,0x8d9030]),x+.09*m,.017,z,.05,rnd(.1,.35),.048).rotation.z=m*-.5
  }
  if(g.children.length)scene.add(bake(g,false))
 }
 const banks=group()
 // Small rush beds between the fishing swims on the Thames Path.
 for(const x of [-65,-57,-43,-37,-21,-8,14,24,44]){
  for(let j=0;j<14;j++){
   const h=rnd(.54,1.3),X=x+rnd(-1.3,1.3),z=rnd(74.29,75.2)
   pole(banks,0x759039,X,h/2-.56,z,.045,h,.021,5)
   pole(banks,0x99552e,X,h-.56,z,.061,.215,.051,5)
  }
 }
 for(let i=-172;i<148;i++){
  if(Math.abs(i)<4)continue
  for(const z of [74,121])box(banks,pick([0xb4a689,0x9d8b72,0xaba091]),i,-.41,z,.99,.97,.48)
 }
 // Two more skiffs are tied to the hotel quay on the opposite bank.
 for(const i of [-52,-29,19,37,11,23]){
  const hotel=i===11||i===23
  const b=group(banks,i,-.28,hotel?118.89:76.4)
  box(b,0x996543,0,0,0,4,.27,1.28)
  for(const s of [-1,1]){
   box(b,hotel?0x2d5048:0x603e24,0,.28,s*.6,4,.55,.09)
   box(b,hotel?0x30544b:0x7d5236,s*1.96,.28,0,.11,.55,1.21)
   box(b,0xb4885c,s,.27,0,.38,.16,1.1)
   pole(banks,0x745133,i+s*1.42,-.33,hotel?120.25:75,.14,1.6)
   if(hotel){
    box(b,0xf3ddad,0,.55,s*.6,4.1,.084,.144)
    beam(b,0x9e7749,[s*1.27,.49,.59],[s*1.42,.65,1.36],.053)
   }
  }
 }
 scene.add(bake(banks))
 const updateShadows=addUnderstory(scene)
 const ripples=new T.InstancedMesh(boxGeo,new T.MeshBasicMaterial({color:0xabdcdb,transparent:true,opacity:.5}),410)
 const ref=new T.Object3D()
 const waves=Array.from({length:ripples.count},()=>[rnd(-140,112),rnd(75,120),rnd(.3,1.9),rng()*6])
 scene.add(ripples)
 function update(time,down,fires,look){
  updateShadows(down)
  updateFrontier(time,down,look)
  updateLanes(time,look)
  updateCountryside(time,down)
  ripples.visible=look.z>6
  for(const p of fires)if(!objects.has(p.id))place(p)
  for(const [id,g] of objects){
   if(id.startsWith('f')&&!fires.some(f=>f.id===id)){
    objects.delete(id);scene.remove(g);targets.splice(targets.indexOf(g),1);g.children[0].geometry.dispose();continue
   }
   if(g.userData.target?.countryside)continue
   const close=g.position.distanceToSquared(look)<54*54
   g.visible=close&&!down.has(id)
   if(g.userData.stump)g.userData.stump.visible=close&&down.has(id)
   if(!g.visible)continue
   const p=g.userData.target
   if(p.kind==='spot'){
    g.position.set(p.x,-.51,p.z===74?75.53:119.6)
    for(let i=0;i<3;i++){
     const a=(time*.55+i/3)%1,r=g.children[i];r.scale.setScalar(.32+a*1.63);r.material.opacity=1-a
    }
    for(let i=3;i<7;i++)g.children[i].position.y=.26*Math.sin(time*5+i*2)
   }
   if(p.kind==='fire')g.scale.y=1+.09*Math.sin(time*12+p.x)
  }
  if(!ripples.visible)return
  waves.forEach(([x,z,len,t],i)=>{
   ref.position.set(x+Math.sin(time+t)*.36,-.53,z)
   ref.scale.set(len*(1+Math.sin(time*1.5+t)),.011,.088)
   ref.updateMatrix();ripples.setMatrixAt(i,ref.matrix)
  });ripples.instanceMatrix.needsUpdate=true
 }
 return {targets,occluders,objects,update}
}

function addUnderstory(scene){
 // Low, soft grounding shadows remain visible on the low graphics setting.
 const cv=document.createElement('canvas');cv.width=cv.height=128
 const ctx=cv.getContext('2d'),fade=ctx.createRadialGradient(64,64,0,64,64,64)
 fade.addColorStop(0,'#1c130d99');fade.addColorStop(.4,'#29170c55');fade.addColorStop(1,'#29170c00')
 ctx.fillStyle=fade;ctx.fillRect(0,0,128,128)
 const tex=new T.CanvasTexture(cv)
 const capacity=props.length+graves.length+houses.reduce((n,h)=>n+Math.ceil(h.w/2.2)+1,0)
 const shade=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),capacity)
 const o=new T.Object3D();o.rotation.x=-pi/2;let count=0
 const responsive=[]
 function shadow(x,z,w,d,i=count++){
  o.scale.set(w,d,1);o.position.set(x,.023,z);o.updateMatrix()
  shade.setMatrixAt(i,o.matrix)
 }
 for(const {x,z,kind,id} of props){
  if(kind==='spot')continue
  const w=kind==='rock'?4.6:kind==='tree'?4.7:kind==='bones'||kind==='loot'?1.5:2.4
  if(['tree','rock','bones','loot','wheat'].includes(kind)){
   responsive.push({id,x,z,w,i:count,small:kind==='tree'?1.82:kind==='rock'?2.7:0,depleted:false})
  }
  shadow(x,z,w,w*.89)
 }
 for(const [x,z] of graves)shadow(x,z,2.7,1.9)
 for(const {x,z,w,d,dir} of houses){
  const a=dir*pi/2
  for(let n=-w/2;n<=w/2;n+=2.2)shadow(x+Math.sin(a)*d/2+n*Math.cos(a),z+Math.cos(a)*d/2-n*Math.sin(a),5,4.2)
 }
 shade.count=count;scene.add(shade)
 const rand=seeded(6236)
 for(const [x0,z0,w,d] of [[-71,18,64,55],[8,46,38,27],[-67,-32,45,28]]){
  const g=group()
  for(let i=0;i<w*d*.14;i++){
   const x=x0+w*rand(),z=z0+d*rand()
   if(onRoad(x,z)||houses.some(h=>Math.abs(x-h.x)<5.4&&Math.abs(z-h.z)<5.4))continue
   const c=pick([0x676f2a,0x7a8028,0x717926,0x677223,0x727d2f])
   const size=.28+rand()*.78
   for(let j=0;j<3;j++){
    const ox=x+rand()*.9,oz=z+rand()*.7
    leaf(g,c,ox,-.08,oz,size,.012+j*.006,size*.57).rotation.y=rand()*2
    if(i%5===0){
     const h=.14+rand()*.21
     box(g,0x526d28,ox,h/2-.07,oz,.037,h,.035)
     leaf(g,[0xfceea2,0xf6faf4,0xfd8c49,0x9494da][i%4],ox,h-.06,oz,.091,.092,.084)
    }
   }
  }
  scene.add(bake(g,false))
 }
 // Cut trees cast only stump-size shadows. Picked-up goods leave no
 // visible spot. Skip all GPU updates while the depletion list is the same.
 let previous
 return down=>{
  if(previous===down)return
  previous=down
  let dirty=false
  for(const p of responsive){
   const depleted=down.has(p.id)
   if(depleted===p.depleted)continue
   p.depleted=depleted
   const size=depleted?p.small:p.w
   shadow(p.x,p.z,size,size*.89,p.i)
   dirty=true
  }
  if(dirty)shade.instanceMatrix.needsUpdate=true
 }
}
