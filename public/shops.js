import * as THREE from 'three'

// All shopfronts face local +Z. One unit is a metre. Colours are sRGB.
const chalk = 0xe9dfca, stone = 0xd7c6a9, ashlar = 0xae977a, oak = 0x402c1a
const iron = 0x282320, brass = 0xbd8838, glass = 0x332a24, glow = 0xffbe38
const sides = [-1, 1], pi = Math.PI
const unitBox = new THREE.BoxGeometry(), unitPlane = new THREE.PlaneGeometry()
const leaf = new THREE.IcosahedronGeometry(1, 0), gem = new THREE.OctahedronGeometry(1)
const materialCache = new Map(), paintings = new Map()
function paint(colour) {
  if (!materialCache.has(colour)) materialCache.set(colour, new THREE.MeshLambertMaterial({color: colour}))
  return materialCache.get(colour)
}
function mesh(g, geo, mat, x, y, z, w=1, h=1, d=1) {
  const m = new THREE.Mesh(geo, typeof mat === 'number' ? paint(mat) : mat)
  m.position.set(x,y,z)
  m.scale.set(w,h,d)
  g.add(m)
  return m
}
const box = (g,c,x,y,z,w,h,d) => mesh(g,unitBox,c,x,y,z,w,h,d)
const plane = (g,c,x,y,z,w,h) => mesh(g,unitPlane,c,x,y,z,w,h)
function part(parent,x,y,z,yaw=0) {
  const g = new THREE.Group()
  g.position.set(x,y,z)
  g.rotation.y = yaw
  parent.add(g)
  return g
}
function panel(g,c,points,z=0) {
  const shape = new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)))
  return mesh(g,new THREE.ShapeGeometry(shape),c,0,0,z)
}
function beam(g,c,x1,y1,x2,y2,z,w,d=w) {
  const m = box(g,c,(x1+x2)/2,(y1+y2)/2,z,Math.hypot(x2-x1,y2-y1),w,d)
  m.rotation.z = Math.atan2(y2-y1,x2-x1)
}
function cylinder(g,c,x,y,z,top,bottom,h,n=8) {
  return mesh(g,new THREE.CylinderGeometry(top,bottom,h,n,1,false,pi/n),c,x,y,z)
}
// Painted in a tiny fixed palette and tiled at constant world scale. This preserves
// brick courses around a corner and across the gap between a roof and a cutaway.
const tilesByName = new Map()
const swatches = {
  brick: ['#877369','#985a41','#ac694c','#8d533c','#a46146','#905543','#a05e40'],
  flint: ['#514b40','#756e63','#736e68','#887e6b','#968972','#665c52','#706658'],
  ashlar:['#776650','#b8a489','#b4a288','#bbaa8c','#bcab93','#ab997e','#b3a08d'],
  shingle:['#382417','#68452b','#745034','#7a583a','#724a30','#845839','#795432'],
  boards:['#352416','#7c5734','#714e2f','#835b37','#825f3d','#835734','#805333'],
  lime:['#d9cdb2','#cabfa6','#e4dcc7','#d7ccb7','#e7dfd1','#c4bca7','#d4cabc']
}
function surfaceTexture(name) {
  if (tilesByName.has(name)) return tilesByName.get(name)
  const cv=document.createElement('canvas'), n=128
  cv.width=cv.height=n
  const ctx=cv.getContext('2d')
  let seed=7327+name.charCodeAt(1)
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const pal=swatches[name],fill=(x,y,w,h,c)=>{
    ctx.fillStyle=c
    ctx.fillRect(x,y,w,h)
    if(x+w>n)ctx.fillRect(x-n,y,w,h)
  }
  fill(0,0,n,n,pal[0])
  if(name!=='lime') {
    const bw={brick:16,flint:16,ashlar:32,shingle:16,boards:64}[name]
    const bh={brick:8,flint:8,ashlar:16,shingle:16,boards:16}[name]
    for(let y=0;y<n;y+=bh) {
      let x=(y/bh%2)*bw/2
      const end=x+n
      while(x<end){
        let w=Math.min(end-x,bw)
        if((name==='flint'||name==='shingle')&&end-x>bw+8)w+=Math.floor(rand()*3-1)*4
        const rise=name==='flint'?Math.floor(rand()*3)-1:0
        fill(x,y+rise,w-1,bh-1,pal[1+Math.floor(rand()*6)])
        if(name==='shingle') {
          fill(x,y,w,4,'#210f014d')
          fill(x,y,w,1,'#13080550')
          fill(x,y+bh-2,w-1,1,'#dfba801f')
        } else {
          fill(x,y+rise,w-1,1,'#eed29838')
          fill(x,y+bh-2+rise,w-2,1,'#1b140b38')
          fill(x+w-2,y+rise,1,bh-1,'#1b140b1a')
        }
        if(name==='boards')for(let j=0;j<20;j++)fill(x+rand()*w|0,y+rand()*(bh-3)+1|0,3+rand()*16|0,1,'#28190924')
        x+=w
      }
    }
  } else {
    for(let i=0;i<190;i++)fill(rand()*n|0,rand()*n|0,2+rand()*10|0,1+rand()*6|0,pal[1+(rand()*6|0)]+'32')
  }
  const pixels=ctx.getImageData(0,0,n,n)
  for(let i=0;i<pixels.data.length;i+=4) {
    const change=(rand()-.5)*(name==='lime'?8:name==='shingle'?15:27)
    for(let k=0;k<3;k++)pixels.data[i+k]+=change
  }
  ctx.putImageData(pixels,0,0)
  const tex=new THREE.CanvasTexture(cv)
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping
  tex.colorSpace=THREE.SRGBColorSpace
  tex.magFilter=THREE.NearestFilter
  tex.minFilter=THREE.NearestMipmapLinearFilter
  const material=new THREE.MeshLambertMaterial({map:tex,vertexColors:true,flatShading:true})
  tilesByName.set(name,material)
  return material
}

// All parts sharing a tile use a single draw call per building section.
export function surfaced(m, name, tint=0xffffff, scale=1) {
  m.userData.finish={name,tint,scale}
  return m
}
export function batchFacings(root){
  if(typeof document==='undefined')return root
  root.updateMatrixWorld(true)
  const groups = new Map(),processed=[]
  const v=new THREE.Vector3(), inv=root.matrixWorld.clone().invert()
  root.traverse(m=>{
    const f=m.userData.finish
    if(!f)return
    for(let a=m.parent;a&&a!==root;a=a.parent)if(a.userData.cutaway)return
    if(!groups.has(f.name))groups.set(f.name,{pos:[],uv:[],rgb:[],idx:[]})
    const {pos,uv,rgb,idx}=groups.get(f.name)
    const matrix=new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld)
    const p=m.geometry.attributes.position, normal=m.geometry.attributes.normal
    const base=pos.length/3, tint=new THREE.Color(f.tint)
    const scale=({brick:4.7,flint:4.25,ashlar:5.25,shingle:4.6,boards:3.1,lime:4}[f.name])*f.scale
    for(let i=0;i<p.count;i++){
      const ax=Math.abs(normal.getX(i)),ay=Math.abs(normal.getY(i)),az=Math.abs(normal.getZ(i))
      v.fromBufferAttribute(p,i).multiply(m.scale)
      const u=ax>az&&ax>ay?v.z:v.x
      const t=ay>az&&ay>ax?-v.z:v.y
      uv.push((u+m.position.x)/scale,(t+m.position.y)/scale)
      v.fromBufferAttribute(p,i).applyMatrix4(matrix)
      pos.push(v.x,v.y,v.z)
      const light=v.y<.2?.74:1
      rgb.push(light*tint.r,light*tint.g,light*tint.b)
    }
    if(m.geometry.index)for(const j of m.geometry.index.array)idx.push(j+base)
    else for(let j=0;j<p.count;j++)idx.push(j+base)
    processed.push(m)
  })
  for(const m of processed)m.removeFromParent()
  for(const [name,{pos,uv,rgb,idx}] of groups){
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3))
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals()
    const m=new THREE.Mesh(g,surfaceTexture(name))
    m.castShadow=true;m.receiveShadow=true
    root.add(m)
  }
  return root
}

function painted(key,w,h,draw) {
  if (typeof document === 'undefined') return paint(iron)
  if (!paintings.has(key)) {
    const canvas = document.createElement('canvas')
    canvas.width=w; canvas.height=h
    draw(canvas.getContext('2d'), w, h)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.magFilter = THREE.NearestFilter
    map.minFilter = THREE.NearestMipmapLinearFilter
    paintings.set(key,new THREE.MeshBasicMaterial({map}))
  }
  return paintings.get(key)
}
function fascia(g,title,x,y,z,w,h,bg,ink) {
  // Keep the letters proportional even on the longest pub fronts.
  w = Math.min(w, (.65 + .544*title.length))
  const face = painted([title,bg,ink].join(':'),256,32,(ctx,W,H)=>{
    ctx.fillStyle = '#' + bg.toString(16).padStart(6,'0')
    ctx.fillRect(0,0,W,H)
    ctx.fillStyle = '#' + ink.toString(16).padStart(6,'0')
    ctx.font = 'bold 24px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(title,W/2,H*.54,W*.92)
    const a = Math.min(W*.92,ctx.measureText(title).width)
    for (const s of sides) {
      ctx.save()
      ctx.translate(W/2 + s * (W+a)/4,H/2)
      ctx.rotate(pi/4)
      ctx.fillRect(-2,-2,4,4)
      ctx.restore()
    }
  })
  plane(g,face,x,y,z,w,h)
}

// Hanging boards are legible from either end of the High Street.
function hangingSign(g,x,kind,field) {
  const a = part(g,x,4.391,1.39,pi/2)
  a.scale.setScalar(1.158)
  box(a,0x6a4621,0,.92,0,2.38,.182,.194)
  box(a,iron,1,.59,0,.14,1.06,.21)
  beam(a,iron,.34,.94,1,.24,0,.08)
  mesh(a,gem,brass,-1.2,.92,0,.13,.16,.13)
  for(const s of sides) box(a,iron,s*.41,.68,0,.055,.35,.055)
  const round = kind==='churchill' || kind==='duke' || kind==='bank'
  const board = round ? new THREE.CircleGeometry(.65,16) : unitPlane
  if(round) cylinder(a,brass,0,-.08,0,.71,.71,.17,16).rotation.x=pi/2
  else {
    box(a,oak,0,-.08,0,1.27,1.48,.15)
    box(a,iron,0,-.08,0,1.19,1.40,.17)
  }
  for(const s of sides) {
    const b = part(a,0,-.08,s*.087,s<0?pi:0)
    mesh(b,board,field,0,0,0,round?1:1.10,round?1:1.29)
    switch (kind) {
      case 'bank':
        scalesEmblem(b,.019)
        break
      case 'chequers':
        plane(b,chalk,0,0,.01,.9,.9)
        for(let i=0;i<4;i++) for(let j=0;j<4;j++) if((i+j)%2===0)
          plane(b,iron,(i-1.5)*.225,(j-1.5)*.225,.02,.225,.225)
        break
      case 'duke':
        panel(b,brass,[[-.46,.24],[-.2,.06],[0,.37],[.2,.06],[.46,.24],[.31,-.17],[-.31,-.17]],.01)
        plane(b,brass,0,-.26,.01,.63,.1)
        plane(b,0xae302b,0,-.01,.02,.11,.11).rotation.z=pi/4
        break
      case 'coach':
        for(const t of sides) mesh(b,new THREE.RingGeometry(.084,.137,10),chalk,t*.26,-.21,.01)
        plane(b,chalk,0,.04,.01,.61,.41)
        plane(b,chalk,0,.31,.01,.78,.08)
        for(const t of sides) plane(b,field,t*.132,.099,.02,.17,.18)
        break
      case 'george':
        panel(b,brass,[[.28,-.43],[-.25,-.28],[-.42,.04],[-.17,.48],[.08,.24],[.24,.33],[.22,.19],[.48,.05],[.37,-.11],[.16,-.02],[-.03,-.08],[-.09,-.22]],.01)
        plane(b,field,.2,.08,.02,.06,.06).rotation.z=pi/4
        break
      case 'ivy':
        panel(b,brass,[[-.31,-.41],[-.39,.14],[.04,.39],[.42,.46],[.36,-.09],[.03,-.36]],.01)
        beam(b,field,-.3,-.4,.28,.32,.022,.045,.01)
        break
      case 'sainsburys':
        for(const t of sides) mesh(b,new THREE.CircleGeometry(.26,9),chalk,t*.135,-.08,.01,1,1.17)
        plane(b,chalk,.08,.3,.012,.22,.11).rotation.z=.51
        break
      default:
        plane(b,chalk,.25,.02,.01,.35,.38)
        plane(b,field,.25,.02,.02,.18,.21)
        plane(b,brass,-.1,-.04,.03,.52,.65)
        for(const t of sides) plane(b,0xb36a24,-.1+t*.1,-.055,.04,.05,.48)
        plane(b,chalk,-.1,.27,.04,.58,.14)
        plane(b,chalk,-.1,-.36,.04,.58,.08)
    }
  }
}

function windowSash(g,x,y,w,h,trim=chalk,lit=false) {
  box(g,trim,x,y,.062,w,h,.14)
  plane(g,lit ? 0xf2ab52 : glass,x,y,.14,w-.18,h-.18)
  plane(g,lit ? 0xffd37b : 0x493f3b,x,y-.22*h,.147,w-.18,h*.43)
  plane(g,trim,x,y,.16,.065,h)
  plane(g,trim,x,y,.162,w,.085)
  box(g,trim,x,y-h/2,.095,w+.19,.11,.28)
}
function lamp(g,x,y,z) {
  box(g,iron,x,y+.31,z-.11,.07,.07,.4)
  box(g,iron,x,y+.21,z,.065,.21,.065)
  cylinder(g,iron,x,y+.13,z,.075,.27,.19,4)
  cylinder(g,glow,x,y-.104,z,.22,.17,.31,4)
  cylinder(g,iron,x,y-.3,z,.21,.105,.1,4)
}
function flowers(g,x,y,z,w,colour) {
  box(g,oak,x,y,z,w,.24,.35)
  box(g,0x966347,x,y+.085,z,w+.08,.07,.4)
  const n = Math.ceil(w/.44)
  for(let i=0;i<n;i++) {
    const u = x+w*((i+.5)/n-.5)
    mesh(g,leaf,i%2 ? 0x547431 : 0x70863c,u,y+.21,z,.36,.25,.27)
    mesh(g,gem,i%3 ? colour : 0xffbe4f,u+.025,y+.29+.063*(i%2),z+.12,.14,.145,.135)
  }
}
function awning(g,x,w,colour,stripes=false) {
  const n = stripes ? Math.round(w/.72)*2-1 : 1
  for(let i=0;i<n;i++) {
    const u=x+w*((i+.5)/n-.5), c=i%2 ? chalk : colour
    box(g,c,u,2.73,.65,w/n,.072,1.35).rotation.x=.373
    box(g,c,u,2.382,1.261,w/n,.24,.086)
  }
  box(g,stripes?oak:brass,x,2.27,1.262,w,.055,.098)
}
function doorway(g,x,paintColour,width=1.6) {
  box(g,iron,x,1.47,.12,width+.22,2.9,.25)
  box(g,paintColour,x,1.43,.25,width-.1,2.66,.08)
  for(const s of sides) {
    const u = x+s*width*.209
    plane(g,0x2d2526,u,1.98,.302,width*.37,1.24)
    plane(g,0xf2ad53,u,1.98,.312,width*.312,1.12)
    plane(g,oak,u,1.94,.317,width*.32,.063)
    plane(g,oak,u,.72,.306,width*.368,.88)
    plane(g,0x805337,u,.72,.316,width*.301,.74)
  }
  mesh(g,gem,brass,x+width*.335,1.24,.38,.09,.09,.09)
  box(g,stone,x,.112,.3,width+.51,.225,.89)
  box(g,ashlar,x,.041,.65,width+.62,.085,.58)
}
function display(g,x,w,frame,lit,lattice=false) {
  const n=Math.max(2,Math.round(w/.78))
  box(g,frame,x,1.61,.12,w,2.5,.28)
  plane(g,lit ? 0xe59a43 : 0x365565,x,1.62,.267,w-.2,2.17)
  plane(g,lit ? 0xffce73 : 0x63848b,x,2.35,.272,w-.2,.65)
  plane(g,lit ? 0xad5c32 : 0x233141,x,.89,.272,w-.2,.72)
  for(let i=1;i<n;i++) plane(g,frame,x-w/2+w*i/n,1.64,.282,.076,2.2)
  for(const yy of [1.24,2.04]) plane(g,frame,x,yy,.29,w,.085)
  if (lattice) {
    for(let i=0;i<n;i++) for(const s of sides) {
      const u=x-w/2+w*(i+.5)/n
      beam(g,frame,u-w/(2*n),1.64-s*.37,u+w/(2*n),1.64+s*.37,.292,.053,.04)
    }
  }
  box(g,frame,x,.425,.21,w+.12,.15,.44)
}
function marketCrate(g,x,y,z,c) {
  box(g,oak,x,y+.2,z,1.36,.4,.79)
  for(const yy of [.13,.36]) box(g,0xb57d4a,x,y+yy,z,1.4,.19,.82)
  for(const s of sides) box(g,0xd39855,x+s*.61,y+.23,z+.41,.095,.46,.085)
  for(let i=0;i<8;i++) mesh(g,leaf,c,x+(i%4-1.5)*.3,y+.492+.02*(i%3),z+(i<4?-.16:.16),.172,.18,.17)
}

function chimney(g,x,y,z,tall) {
  const red = 0x844c34
  surfaced(box(g,red,x,y-.82,z,.99,1.98+tall,.82),'brick',0xd6c4ac)
  box(g,0x774039,x,y+.12+tall/2,z,1.14,.19,.94)
  box(g,0xc37850,x,y+.235+tall/2,z,1.08,.093,.88)
  for(const s of sides) {
    cylinder(g,0xbb6a43,x+s*.255,y+.546+tall/2,z,.138,.184,.57)
    cylinder(g,0x90412e,x+s*.255,y+.822+tall/2,z,.186,.186,.105)
    cylinder(g,iron,x+s*.255,y+.88+tall/2,z,.117,.117,.012)
  }
}
function pediment(g,x,y,w,rise,fill,trim,projection=.23) {
  const z = projection
  panel(g,fill,[[x-w/2,y],[x+w/2,y],[x,y+rise]],z)
  box(g,trim,x,y,z,w+.23,.155,.31)
  for(const s of sides) beam(g,trim,x,y+rise,x+s*(w/2+.11),y-.036,z,.183,.32)
}
function dormer(g,x,y,z,w,rise,wall,cap) {
  const a = part(g,x,y,z)
  box(a,wall,0,.64,-.84,w,1.42,1.73)
  windowSash(a,0,.71,w-.39,1.16)
  pediment(a,0,1.34,w+.1,rise,wall,chalk,.065)
  for(const s of sides) {
    const run=w/2+.18
    box(a,cap,s*run/2,1.48+rise*.5,-.88,Math.hypot(run,rise)+.12,.158,2.16).rotation.z=-s*Math.atan2(rise,run)
  }
}

const slate = [0x50443a,0x443b34,0x645343]
const indoorShops = {
  // sign, paint, infill, roof tint, upper bays
  keys: ['THE OARSMAN',0x5c1720,0xf3ddad,0xe3aa91,4],
  bank: ['MARLOW BANK',0x1e3641,0xf2e5cc,0x7594c1,3],
  sainsburys: ["SAINSBURY’S",0x904119,0xd4c19e,0xc79978,3],
  churchill: ['CHURCHILL TAP',0x373835,0xc8c0af,0xe6e1d5,2],
  chequers: ['THE CHEQUERS',0x202534,0xfefefa,0xf4d8c3,4],
  george: ['GEORGE & DRAGON',0x5d1d1b,0xe8c5a7,0xf2cec7,5],
  duke: ['DUKE OF CLARENCE',0x702c24,0xf1dace,0xaeaaa2,4],
  ivy: ['THE IVY',0x314b39,0xebe8e3,0xe9dad2,4],
  brewery: ['THE OLD BREWERY',0x241e1a,0xe0c8b3,0xb6b8bf,3],
  coach: ['THE COACH',0x362b21,0xf6efcf,0xffefdd,3],
}
const cottages = [
  [0x51412e,0xf8f2e7,0xecdee3],
  [0x51352a,0xfcebd9,0xc0b5ac],
  [0x44332b,0xf9ead9,0xf2d6c6],
  [0x623b27,0xd6c299,0xffdfb8],
  [0x31412c,0xf1ecdf,0xe2cdbd],
  [0x5b281d,0xf4e4c5,0xc9977b],
  [0x243627,0xe7d8c0,0xebb293]
]
function barKeg(g,x,y,z,standing=true) {
  const b=part(g,x,y,z)
  if(!standing)b.rotation.x=pi/2
  cylinder(b,0x895326,0,-.246,0,.49,.413,.493,9)
  cylinder(b,0x885327,0,.246,0,.413,.49,.493,9)
  for(const s of sides)cylinder(b,0x443528,0,.347*s,0,.46,.467,.116,9)
  cylinder(b,0xb28348,0,.503,0,.392,.392,.036,9)
  if(!standing){
    box(b,iron,0,.618,.13,.09,.22,.094)
    box(b,brass,0,.698,.12,.099,.085,.29)
  }
}
function candle(g,x,y,z) {
  cylinder(g,0x886128,x,y+.04,z,.156,.121,.083,6)
  cylinder(g,0xdfd5ad,x,y+.23,z,.066,.082,.34,6)
  mesh(g,gem,0xffae0b,x,y+.48,z,.085,.163,.085)
  mesh(g,gem,0xfff99a,x,y+.44,z,.096,.073,.092)
}
function tankard(g,x,y,z){
  cylinder(g,0x9d8b63,x,y+.128,z,.123,.149,.257,6)
  cylinder(g,0xd8c997,x,y+.265,z,.126,.126,.036,6)
  box(g,0x8e7a5d,x+.13,y+.136,z,.153,.127,.056)
}
function table(g,x,z,kind) {
  const a=part(g,x,0,z)
  for(const s of sides) {
    for(const t of sides)box(a,0x563419,s*.798,.456,t*.386,.127,.91,.134)
    box(a,0x895728,0,.487,s*1.14,1.98,.129,.406)
    for(const t of sides)box(a,0x654222,t*.752,.224,s*1.14,.135,.45,.367)
  }
  surfaced(box(a,0x81572f,0,.947,0,2.185,.13,1.216),'boards',0xffeed9)
  candle(a,-.415,1.012,.03)
  if(kind==='ivy'){
    for(const s of sides){
      cylinder(a,chalk,.27,1.02,s*.337,.225,.174,.058,8)
      mesh(a,leaf,s>0?0x8b5424:0x78823d,.27,1.11,s*.337,.154,.081,.134)
    }
  }else {
    tankard(a,.654,1.012,-.24)
    tankard(a,.274,1.012,.357)
  }
}
function hearth(g,x,z) {
  const f=part(g,x,0,z)
  surfaced(box(f,0x766956,0,1.56,0,1.93,3.12,.64),'flint')
  box(f,0x231813,0,.75,.318,1.58,1.52,.055)
  for(const s of sides)box(f,0x6a5943,s*.839,.74,.407,.25,1.49,.47)
  box(f,0x53402f,0,1.537,.378,2,.174,.651)
  box(f,0x645849,0,.12,.572,1.68,.22,.711)
  for(let i=0;i<6;i++)mesh(f,gem,i%2?0xf9b611:0xd6470a,.194*i-.485,.4+(i%2)*.12,.604,.19,.52-i*.046,.189)
  for(const s of sides)box(f,0x442314,s*.246,.327,.749,.74,.146,.139).rotation.z=s*.242
}
const gilding=0xedb64a, vaultIron=0x46525b, bankPaint=indoorShops.bank[1]
function scalesEmblem(g,z){
  const c=0xffd675
  plane(g,c,0,0,z,.069,.704)
  plane(g,c,0,-.339,z,.426,.086)
  plane(g,c,0,.191,z,.889,.066)
  plane(g,c,0,.358,z,.122,.122).rotation.z=pi/4
  for(const s of sides){
    const x=s*.336
    for(const t of sides)beam(g,c,x,.187,x+t*.133,-.092,z,.033,.019)
    panel(g,c,[[x-.168,-.075],[x-.08,-.204],[x+.08,-.204],[x+.168,-.075]],z)
  }
}
function bankFront(g,w,d,h,title,colour) {
  const pitch=(w-.75)/3
  const front=part(g,0,0,d/2)
  surfaced(box(g,stone,0,(3.216+h)/2,0,w,h-3.216,d),'ashlar')
  surfaced(box(front,stone,0,1.608,-.116,w,3.216,.232),'ashlar')
  const rear=part(g,0,0,-d/2,pi)
  for(const s of sides) {
    for(const x of sides)windowSash(part(g,s*w/2,0,0,s*pi/2),x*2,4.52,1.03,1.589)
    windowSash(rear,s*w*.266,4.52,1.18,1.589)
    windowSash(front,s*pitch,1.494,1.643,1.986,stone,true)
    for(let i=-2;i<=2;i++)box(front,iron,s*pitch+i*.29,1.503,.184,.049,1.846,.066)
    box(front,stone,s*pitch,.41,.162,1.925,.218,.44)
    lamp(front,s*1.048,1.969,.577)
  }
  for(const i of [-1,0,1]) {
    const x=i*pitch
    windowSash(front,x,4.529,1.569,1.691,stone)
    box(front,chalk,x,5.417,.12,1.869,.169,.336)
    box(front,brass,x,5.49,.199,.321,.194,.244)
  }
  for(const i of [-1.5,-.5,.5,1.5]) {
    const x=pitch*i
    box(front,ashlar,x,.31,.378,.66,.636,.794)
    cylinder(front,stone,x,3.129,.415,.216,.263,5.1,10)
    for(const y of [.686,2.617,3.429,h-.473]){
      cylinder(front,chalk,x,y,.415,.323,.311,.144,10)
      cylinder(front,brass,x,y+.095,.415,.289,.275,.05,10)
    }
    box(front,stone,x,h-.317,.417,.641,.177,.719)
  }
  box(front,oak,0,1.318,.074,1.756,2.638,.187)
  for(const s of sides){
    box(front,colour,s*.407,1.276,.176,.752,2.398,.083)
    for(const y of [.716,1.848]) {
      box(front,brass,s*.407,y,.222,.584,.919,.046)
      box(front,colour,s*.407,y,.247,.498,.833,.041)
    }
    mesh(front,gem,gilding,s*.158,1.27,.291,.071,.091,.092)
  }
  box(front,stone,0,.123,.471,2.191,.247,.868)
  box(front,ashlar,0,.055,.936,2.414,.111,.454)
  box(front,stone,0,3.023,.392,w-.061,.58,.841)
  const sign=part(front,0,3.031,.862)
  sign.rotation.x=-.438
  box(sign,brass,0,0,0,w-.048,.808,.159)
  box(sign,colour,0,0,.09,w-.156,.711,.113)
  fascia(sign,title,0,0,.159,w-.724,.653,colour,0xffd675)
  // High pediment and the gold scales can be picked out from across the street.
  box(front,stone,0,h-.097,.354,w+.088,.267,1.012)
  for(let i=-7;i<=7;i++)box(front,chalk,i*w*.064,h-.222,.756,.174,.196,.183)
  pediment(front,0,h+.062,w-.322,1.758,colour,chalk,.686)
  for(const s of sides)beam(front,stone,0,h+1.82,s*(w/2-.109),h+.037,.006,.173,1.201)
  const crest=part(front,0,h+.756,.747)
  crest.scale.setScalar(1.337)
  scalesEmblem(crest,0)
  hangingSign(front,-w*.428,'bank',colour)
}
function balance(g,x,y,z) {
  const a=part(g,x,y,z)
  cylinder(a,brass,0,.059,0,.127,.237,.117)
  cylinder(a,gilding,0,.485,0,.032,.048,.826)
  box(a,brass,0,.805,0,1.236,.051,.056)
  mesh(a,gem,gilding,0,.947,0,.081,.128,.081)
  for(const s of sides) {
    const u=s*.504
    for(const t of sides)beam(a,brass,u,.805,u+t*.157,.416,0,.022)
    cylinder(a,brass,u,.361,0,.204,.129,.098,8)
    cylinder(a,gilding,u,.421,0,.208,.211,.024,8)
  }
}
function coinStacks(g,x,y,z) {
  for(const [u,v,n] of [[-.19,0,2],[0,-.091,4],[.169,.049,3],[-.046,.137,1]]) {
    const h=n*.058
    cylinder(g,brass,x+u,y+h/2,z+v,.123,.123,h)
    for(let j=0;j<n;j++)cylinder(g,j%2?0xffd456:gilding,x+u,y+.041+j*.058,z+v,.127,.127,.039)
  }
}
function desk(g,x,z) {
  box(g,oak,x,.461,z,1.767,.903,2.342)
  box(g,brass,x,.206,z,1.802,.066,2.394)
  box(g,bankPaint,x,.54,z,1.799,.483,2.39)
  surfaced(box(g,oak,x,.923,z,1.881,.151,2.459),'boards')
  box(g,0x325343,x,1.009,z,1.494,.029,1.983)
}
function countingHouse(g,w,d) {
  const side=w/2-1.7,back=-d/2,p=back+2.9
  surfaced(box(g,stone,0,-.044,0,w,.108,d),'ashlar',0xf3e7d8)
  box(g,brass,0,.015,1.27,2.169,.022,5.42)
  box(g,bankPaint,0,.025,1.27,2.053,.018,5.361)
  for(let i=-1;i<=1;i++) {
    box(g,brass,0,.043,1.277+i*1.544,.775,.021,.775).rotation.y=pi/4
    box(g,bankPaint,0,.056,1.277+i*1.544,.614,.02,.614).rotation.y=pi/4
    box(g,gilding,0,.071,1.277+i*1.544,.249,.018,.249).rotation.y=pi/4
  }
  // The teller and customer share the same clear centreline as the inns.
  box(g,oak,0,.508,p,w-2.161,1.017,.879)
  for(let i=-2;i<=2;i++){
    box(g,brass,i*1.251,.536,p+.444,1.191,.813,.061)
    box(g,bankPaint,i*1.251,.536,p+.492,1.094,.719,.049)
    mesh(g,gem,brass,i*1.251,.536,p+.526,.139,.191,.047)
  }
  box(g,oak,0,1.054,p,w-2,.146,1.03)
  box(g,brass,0,1.124,p,w-2.103,.034,.913)
  box(g,0x354c3e,0,1.146,p,w-2.252,.024,.774)
  balance(g,-1.574,1.158,p)
  coinStacks(g,1.37,1.158,p)
  for(const s of sides){
    candle(g,s*(w/2-1.72),1.158,p)
    desk(g,s*side,1.45)
    // Oak-framed banks of individual locked deposit boxes.
    const wall=part(g,s*(w/2-.353),1.931,1.45,-s*pi/2)
    box(wall,oak,0,0,0,2.954,1.565,.196)
    for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
      box(wall,bankPaint,.563*i,.472*j,.105,.509,.421,.074)
      box(wall,brass,.563*i,.472*j,.148,.221,.109,.04)
    }
  }
  const left=part(g,-side,1.024,1.45,.231)
  box(left,0x792e1a,0,.041,.217,1.129,.088,.93)
  for(const s of sides) {
    box(left,chalk,s*.261,.101,.21,.489,.071,.834)
    for(let i=0;i<5;i++)box(left,0x876441,s*.256,.141,i*.142-.108,.341,.012,.021)
  }
  cylinder(left,iron,.394,.071,-.566,.113,.135,.142)
  beam(left,chalk,.393,.117,.702,.837,-.566,.059)
  mesh(left,leaf,0xe2ceb2,.629,.681,-.569,.112,.371,.056).rotation.z=-.42
  candle(left,-.483,.01,-.737)
  // Bars and loose piles stand out even when the camera is overhead.
  const right=part(g,side,1.024,1.45)
  for(let j=0;j<3;j++)for(let i=0;i<3-j;i++) {
    box(right,j%2?gilding:0xffcf5a,(i+j*.5-1)*.39,.096+j*.182,-.419,.362,.171,.745)
  }
  coinStacks(right,-.256,.012,.427)
  coinStacks(right,.311,.012,.639)
  const vault=part(g,0,1.514,back+.322)
  box(vault,iron,0,0,0,4.412,2.974,.24)
  box(vault,vaultIron,0,0,.126,4.301,2.761,.11)
  const disc=(c,r,z,h)=>{cylinder(vault,c,0,0,z,r,r,h,16).rotation.x=pi/2}
  disc(iron,1.366,.197,.167)
  disc(brass,1.274,.294,.122)
  disc(0x596570,1.162,.373,.141)
  for(let j=0;j<8;j++){
    const a=pi*j/4,u=Math.sin(a),v=Math.cos(a)
    beam(vault,iron,.324*u,.324*v,.937*u,.937*v,.468,.108,.107)
    cylinder(vault,gilding,.957*u,.957*v,.55,.067,.067,.081,6).rotation.x=pi/2
  }
  disc(iron,.464,.538,.197)
  disc(brass,.359,.629,.131)
  for(const s of sides){
    beam(vault,brass,-.492,-.492*s,.492,.492*s,.731,.088,.081)
    for(const j of sides)box(vault,iron,s*1.376,j*.691,.281,.451,.231,.378)
    const a=part(g,s*side,0,back+.932)
    box(a,oak,0,.478,0,1.384,.929,.824)
    box(a,brass,0,.765,0,1.426,.137,.853)
    box(a,brass,0,.57,.44,.237,.271,.068)
    coinStacks(a,0,.945,0)
  }
}

function shopInterior(g,kind,w,d) {
  if(kind==='bank')return countingHouse(g,w,d)
  const market=kind==='sainsburys',z=-d/2,sz=w/2-1.7
  // Door centreline stays clear. The keeper stands between the casks and counter.
  surfaced(box(g,0x855937,0,-.044,0,w,.108,d),market?'ashlar':'boards',market?0xb5aba4:0xd8c2ab)
  box(g,0x55391d,0,.5,z+2.9,w-3,1,.6)
  surfaced(box(g,0x9c6c3e,0,1.023,z+2.9,w-2.95,.114,.722),'boards',0xffedde)
  for(let i=0;i<w-3;i++)box(g,0x372417,-w/2+1.53+i,.54,z+3.208,.073,.86,.051)
  box(g,0x331f12,0,.211,z+3.213,w-2.96,.144,.082)
  const shelf=market?w-2.2:Math.min(w-3.68,6.32)
  const mid=market?0:Math.min(0,sz-1.08-shelf/2)
  box(g,0x593b22,mid,.811,z+.68,shelf,.144,.855)
  box(g,0x2d1f13,mid,1.742,z+.649,shelf,.113,.683)
  // Flat woven runners identify the inns when the exterior is hidden.
  if(!market){
    const colour={duke:0x852d28,ivy:0x304931,coach:0x674822,brewery:0x5d2521,
      chequers:0x273650,george:0x6a2015,churchill:0x504239}[kind]
    box(g,0x3e2315,0,.015,1.683,1.86,.013,4.371)
    box(g,colour,0,.025,1.683,1.736,.014,4.235)
    for(const s of sides)box(g,0xa07a40,s*.721,.037,1.683,.045,.009,4.23)
    for(let i=0;i<5;i++){
      box(g,0x937240,0,.037,.114+i*.772,.355,.009,.355).rotation.y=pi/4
      box(g,colour,0,.045,.114+i*.772,.215,.008,.215).rotation.y=pi/4
    }
  }
  for(const s of sides) {
    const x=s*sz
    candle(g,s*(w/2-1.95),1.1,z+2.94)
    if(market){
      for(const row of [-1,0,1]){
        const b=part(g,x,0,1.46+row*.915,s<0?pi/2:-pi/2)
        box(b,oak,0,.48,0,.85,.96,1.75)
        marketCrate(b,0,.96,0,[0x7d8a2c,0xad3815,0xf2b449,0x753f56,0xb58443,0x4a772b][row+1+(s<0?3:0)])
      }
      marketCrate(g,s*1.2,.89,z+.7,s<0?0x954328:0xe9b45e)
      for(let j=0;j<3;j++)mesh(g,leaf,0xe5a34d,s*(.63+j*.392),1.249,z+2.91,.198,.184,.314)
    }else{
      table(g,x,1.45,kind)
      barKeg(g,s*1.14,1.35,z+.746,false)
      if(s===-1||w>11)barKeg(g,s*2.166,1.35,z+.746,false)
      tankard(g,s*.378,1.1,z+2.931)
      if(s>0)hearth(g,x+.254,z+.511)
      else {
        const c=part(g,x-.94,0,z+1.735,pi/2)
        barKeg(c,.035,.507,.035)
        barKeg(c,-1.074,.507,.035)
      }
    }
    // A row of hand-blown bottles of different heights on the back shelf.
    for(let i=0;i<4;i++){
      const u=s*(.306+i*.352)
      const bottle=[0x42552a,0x896133,0x345053,0x753123][i]
      const h=.318+i*.037
      cylinder(g,bottle,u,1.8+h*.5,z+.672,.083,.143,h,6)
      cylinder(g,bottle,u,1.83+h,z+.672,.044,.058,.199,5)
    }
    box(g,oak,mid+s*(shelf/2-.055),.846,z+.643,.155,1.692,.361)
  }
  if(market && w>12)for(const s of sides) {
    marketCrate(g,s*3.516,.892,z+.71,s>0?0x99231b:0x7c9830)
    marketCrate(g,s*3.516,1.804,z+.71,0xd38541)
  }
}
function timber(g,w,y,h,bays) {
  const pitch=w/bays
  for(let i=0;i<=bays;i++) {
    const x=-w/2+i*pitch
    box(g,oak,x,y+h/2,.095,.147,h,.162)
    if(i>0) {
      // Short knee braces above narrow windows.
      for(const s of sides)beam(g,oak,x-pitch*.5+s*pitch*.49,y+h-.746,x-pitch*.5+s*(pitch*.49-.619),y+h-.06,.085,.139,.11)
    }
  }
  for(const yy of [y,y+h]) box(g,oak,0,yy,.12,w+.12,.19,.19)
}
function tileRoof(g,w,d,h,rise,tint,tudor,bank) {
  const run=d/2+.24, slope=Math.hypot(run,rise), angle=Math.atan2(rise,run)
  for(const s of sides) {
    const side=part(g,s*w/2,h,0,s*pi/2)
    const gable=panel(side,tudor?chalk:0x874b35,[[-d/2,0],[d/2,0],[0,rise]])
    if(bank)surfaced(gable,'ashlar')
    if(tudor){
      for(const k of sides)beam(side,oak,k*d/2,.012,0,rise,.028,.16)
      box(side,oak,0,rise*.46,.029,.163,rise*.925,.12)
      box(side,oak,0,.01,.028,d,.146,.119)
      if(rise>2.6)for(const k of sides)beam(side,oak,k*d*.18,.12,0,rise*.369,.029,.127)
    }
    const pitch=part(g,0,h+rise,0,s<0?pi:0)
    pitch.rotation.order='YXZ'
    pitch.rotation.x=angle
    box(pitch,oak,0,-.079,slope/2,w+.166,.176,slope)
    surfaced(box(pitch,0x724b2b,0,.019,slope/2,w+.184,.082,slope+.012),'shingle',tint)
    box(g,0x36231a,0,h-.065,s*run,w+.17,.171,.154)
  }
  box(g,0x59371d,0,h+rise+.09,0,w+.21,.185,.34)
}
function storey(g,w,d,y,h,bays,tint,tudor,kind,rnd){
  const front=part(g,0,0,d/2)
  surfaced(box(g,tudor?chalk:0x93492e,0,y+h/2,0,w,h,d),tudor?'lime':'brick',tint)
  if(tudor)timber(front,w-.214,y+.045,h-.1,bays)
  else box(front,0x6d3927,0,y+.031,.036,w,.143,.162)
  const pitch=(w-.21)/bays
  for(let i=0;i<bays;i++){
    const x=(i+.5-bays/2)*pitch
    const a=part(front,x,y+h/2,tudor?.172:0)
    windowSash(a,0,0,Math.min(1.34,pitch*.493),1.559,chalk,rnd()<.16)
    if(!tudor)box(a,0x773c2a,0,.867,.053,1.582,.145,.193)
    if(kind==='churchill'||kind==='ivy'&&i%2===0)flowers(a,0,-.884,.232,1.44,kind==='ivy'?0xfdeacb:0xb82938)
  }
  for(const s of sides) {
    const edge=part(g,s*w/2,0,0,s*pi/2)
    if(tudor)timber(edge,d-.12,y+.01,h-.04,4)
    for(const u of sides)windowSash(part(edge,0,0,tudor?.17:0),u*d*.121,y+h*.51,1.079,1.523)
    const back=part(g,0,0,-d/2,pi)
    windowSash(back,w*.266*s,y+h*.5,1.12,1.559,chalk)
    if(tudor)box(back,oak,s*w*.448,y+h*.5,.04,.16,h,.16)
  }
  box(g,oak,0,y+h-.053,0,w+.112,.146,d+.202)
}
function publicFront(g,w,d,kind,title,colour,variant,open) {
  const chequers=kind==='chequers',market=kind==='sainsburys',ivy=kind==='ivy'
  const george=kind==='george',duke=kind==='duke',brewery=kind==='brewery'
  const front=part(g,0,0,d/2)
  const wd=2.38,offset=(wd+w)/4,side=(w-wd)/2
  for (const s of sides) {
    surfaced(box(front,0x965c42,s*offset,1.608,-.12,side,3.216,.24),'brick',duke||george?0xfff5ec:0xe6dace)
    box(front,oak,s*(wd/2+.035),1.56,.082,.14,3.12,.196)
    box(front,oak,s*(w/2-.121),1.548,.061,.215,3.093,.218)
    const x=s*offset,ww=side-.51
    if(george || !open&&variant%2===1){
      const bays=george?2:1
      for(let j=0;j<bays;j++){
        const a=part(front,x+(j+.5-bays/2)*ww/bays,1.589,.013)
        windowSash(a,0,0,Math.min(ww/bays*.72,1.36),1.71,chalk,george)
      }
    }else{
      const frame=ivy?0x2c4537:oak
      box(front,frame,x,1.49,.12,ww,1.857,.232)
      const panes=Math.max(2,Math.round(ww/.665))
      for(let i=0;i<panes;i++){
        const u=x+ww*((i+.5)/panes-.5)
        plane(front,open?(i%2?0xc68a42:0xe3aa55):glass,u,1.48,.24,ww/panes-.112,1.573)
      }
      box(front,frame,x,1.864,.242,ww,.086,.061)
      box(front,0x67452b,x,.55,.217,ww+.053,.129,.357)
    }
    if(chequers||market||ivy||!open&&variant===0){
      awning(front,x,ww+.17,chequers?0x344c88:colour,!ivy)
    }
    if(ivy||kind==='churchill'||duke||george)flowers(front,x,.564,.451,ww-.12,duke?0x955477:0xbd4543)
    if(market)for(let j=0;j<(w>12?3:1);j++){
      marketCrate(front,x+1.42*(j-(w>12?1:0)),.047,.762,[0xbd421f,0xd99535,0x6f8029][s>0?j:2-j])
    }
    if(open&&s>0)lamp(front,s*(wd*.5+.068),2.189,.433)
  }
  box(front,oak,0,2.917,-.035,w+.061,.672,.558)
  if(!open)doorway(front,0,colour,wd)
  else {
    box(front,0x6d5440,0,.028,-.027,wd,.055,.487)
    box(front,oak,0,2.565,.067,wd+.228,.153,.212)
    box(front,oak,0,1.251,-.135,wd,2.501,.118)
    for(let i=0;i<8;i++)plane(front,i%3===0?0x67412a:0x754a31,wd*((i+.5)/8-.5),1.275,-.07,wd/8-.027,2.42)
    for(const s of sides) {
      for(const y of [.512,1.943])box(front,iron,s*wd*.334,y,-.066,wd*.342,.091,.069)
      mesh(front,gem,brass,s*.155,1.209,-.017,.1,.1,.1)
    }
  }
  if(title) {
    const depth=brewery?1.14:(chequers||ivy||market)?.91:.473
    const board=part(front,0,2.921,depth)
    board.rotation.x=-.435
    box(front,oak,0,2.898,depth*.493,w-.018,.476,depth)
    box(board,colour,0,0,-.025,w-.026,.709,.226)
    fascia(board,title,0,0,.107,w-.49,.628,colour,duke||market?0xf7ecc9:0xe9cb8b)
  }
  if(brewery) {
    box(front,oak,0,3.316,.533,w*.548,.167,1.144)
    for(let i=-5;i<=5;i++) box(front,iron,w*.05*i,3.669,1.022,.079,.631,.074)
    box(front,oak,0,4.031,1.022,w*.557,.11,.119)
  }
  if(open)hangingSign(front,-w*.428,kind,chequers?0x211d19:colour)
}
function townHall(g,w,d) {
  // The old Crown Hotel: three arcades, a blind panel above each sash, and an open bell lantern.
  const h=7.92, bay=(w-.68)/3, radius=bay*.384
  surfaced(box(g,stone,0,h/2,0,w,h,d),'ashlar',0xfff5e1)
  const front=part(g,0,0,d/2)
  const rear=part(g,0,0,-d/2,pi)
  for (let i=-1;i<=1;i++) {
    windowSash(rear,i*bay,5.318,bay*.534,2.464,chalk)
    if(i===0) doorway(rear,0,0x31534e,1.94)
    else windowSash(rear,i*bay,1.79,bay*.534,2.25,chalk)
    const a=part(front,i*bay,0,0)
    const verts=[[-radius,.134],[radius,.134]]
    for(let j=0;j<=12;j++) verts.push([Math.cos(pi*j/12)*radius,2.337+Math.sin(pi*j/12)*1.07])
    panel(a,iron,verts,.093)
    for(let j=0;j<12;j++) {
      const t=pi*j/12, u=t+pi/12
      beam(a,chalk,Math.cos(t)*radius,2.337+Math.sin(t)*1.07,Math.cos(u)*radius,2.337+Math.sin(u)*1.07,.178,.192,.25)
    }
    if(i!==0) display(a,0,radius*1.521,0x3e4a51,true)
    else doorway(a,0,0x31534e,1.94)
    box(a,chalk,0,3.417,.173,.383,.442,.34)
    windowSash(a,0,5.318,bay*.534,2.464,chalk)
    box(a,chalk,0,6.993,.09,bay*.554,.648,.163)
    plane(a,ashlar,0,6.993,.179,bay*.49,.43)
    for(const s of sides) box(a,stone,s*bay*.143,5.3,.157,.058,2.36,.026)
  }
  for(let i=-1.5;i<2;i++) {
    const x=i*bay
    box(front,chalk,x,h/2,.148,.556,h,.349)
    for(const y of [.29,3.87,h-.599]) box(front,chalk,x,y,.23,.779,.25,.404)
    lamp(front,x,2.47,.687)
  }
  for(const s of sides) {
    const side=part(g,w/2*s,0,0,s*pi/2)
    for(let j=-1;j<2;j++) {
      windowSash(side,j*d*.307,5.34,1.8,2.48)
      windowSash(side,j*d*.307,1.91,1.68,2.19)
    }
  }
  for(const [y,t,offset,c] of [[.154,.311,.29,ashlar],[3.734,.26,.42,chalk],[7.395,.2,.29,chalk],[7.81,.31,.55,chalk],[8.056,.168,.675,ashlar]]) {
    box(g,c,0,y,0,w+offset,t,d+offset)
  }
  // Low hipped slate roof.
  const rise=1.54
  for(const s of sides) {
    const pitch=part(g,0,8.118,s*d/2,s>0?0:pi)
    pitch.rotation.order='YXZ'
    pitch.rotation.x=-Math.atan2(d/2,rise)
    const ridge=Math.max(.08,w-d)/2
    surfaced(panel(pitch,slate[0],[[-w/2,0],[w/2,0],[ridge,Math.hypot(d/2,rise)],[-ridge,Math.hypot(d/2,rise)]]),'shingle',0xb7afb8)
    const side=part(g,s*w/2,8.118,0,s*pi/2)
    side.rotation.order='YXZ'
    side.rotation.x=pitch.rotation.x
    surfaced(panel(side,slate[1],[[-d/2,0],[d/2,0],[0,Math.hypot(d/2,rise)]]),'shingle',0xb7afb8)
  }
  const clock=part(g,0,8.087,d*.272)
  box(clock,stone,0,1.837,0,3.18,3.66,3.18)
  for(const y of [.2,3.348,3.649]) box(clock,chalk,0,y,0,y===3.649?3.78:3.47,.233,y===3.649?3.78:3.47)
  const dial=painted('dial',256,256,(ctx)=>{
    ctx.translate(128,128)
    ctx.fillStyle='#28313c'
    ctx.fillRect(-128,-128,256,256)
    ctx.fillStyle='#ffdf86'
    ctx.textAlign='center'
    ctx.font='bold 27px Georgia, serif'
    for(const mark of ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']) {
      ctx.fillText(mark,0,-84)
      ctx.fillRect(-2,-124,4,9)
      ctx.rotate(pi/6)
    }
    ctx.rotate(-pi/3)
    ctx.fillRect(-5,-63,10,75)
    ctx.rotate(2*pi/3)
    ctx.fillRect(-4,-82,8,98)
  })
  for(let j=0;j<4;j++) {
    const a=part(clock,0,1.9,0,j*pi/2)
    for(const s of sides) box(a,chalk,s*1.383,0,1.621,.277,2.78,.149)
    cylinder(a,brass,0,0,1.638,1.169,1.169,.184,24).rotation.x=pi/2
    mesh(a,new THREE.CircleGeometry(1.083,24),dial,0,0,1.742)
  }
  cylinder(clock,ashlar,0,3.911,0,1.316,1.495,.323)
  for(let j=0;j<8;j++) cylinder(clock,chalk,Math.cos(pi*j/4)*1.036,4.841,Math.sin(pi*j/4)*1.036,.123,.142,1.629)
  cylinder(clock,brass,0,4.912,0,.246,.457,.829)
  cylinder(clock,brass,0,4.437,0,.466,.625,.166)
  cylinder(clock,chalk,0,5.679,0,1.36,1.29,.243)
  cylinder(clock,slate[0],0,6.03,0,1.026,1.421,.505)
  cylinder(clock,slate[2],0,6.503,0,.367,1.027,.45)
  cylinder(clock,iron,0,7.297,0,.043,.082,1.356)
  mesh(clock,leaf,brass,0,6.924,0,.26,.26,.26)
  box(clock,brass,0,7.653,0,1.831,.088,.088)
  for(const s of sides) {
    const vane=part(clock,0,0,0,s===1?0:pi)
    panel(vane,brass,[[-.979,7.667],[-.461,7.924],[-.461,7.42]])
    panel(vane,brass,[[.411,7.668],[.854,7.923],[.854,7.394]])
  }
  return g
}


// The long glazed dining room faces the river. Keep its roof inside the
// hotel footprint so people can pass between it and the edge of the Thames.
function compleatAngler(g,w,d){
  const white=0xf5ecd9, green=0x203e39, zinc=0x515c5c
  const core=part(g,0,0,-1.34)
  surfaced(box(core,0xa3593b,0,3.32,0,w,6.64,d-2.68),'brick')
  tileRoof(core,w,d-2.68,6.64,2.52,0xebbfac,true)
  const front=part(core,0,0,d/2-1.34)
  const back=part(core,0,0,-d/2+1.34,pi)
  for(let i=-3;i<=3;i++){
    const x=i*w/7
    windowSash(front,x,5.13,1.52,1.86,white,i===-1||i===3)
    windowSash(back,x,5.13,1.44,1.89,white)
    if(i===0)doorway(back,0,green)
    else windowSash(back,x,1.8,1.41,1.75,white,i%2===0)
    if(i%2===0){
      dormer(core,x,6.77,3.16,2.16,.83,white,zinc)
      flowers(front,x,4.14,.28,1.73,0xce4346)
    }
  }
  for(const s of sides){
    const side=part(core,w/2*s,0,0,s*pi/2)
    for(const i of [-1,0,1]){
      windowSash(side,i*2.35,5.08,1.31,1.83,white)
      if(i)windowSash(side,i*2.35,1.69,1.32,1.8,white,true)
      else doorway(side,0,green)
    }
    chimney(core,s*w*.42,9.12,-.49,s>0?.56:.11)
    lamp(side,1.14,2.49,.47)
    const bay=part(g,s*w*.28,0,d/2-2.68)
    const span=w*.439
    surfaced(box(bay,white,0,1.54,1.34,span,3.08,2.68),'lime')
    const panes=part(bay,0,0,2.53)
    display(panes,0,span-.1,white,false)
    for(const v of sides)display(part(bay,v*(span*.5-.14),0,1.34,v*pi/2),0,2.48,white,true)
    const pitch=part(bay,0,3.405,1.335)
    pitch.rotation.x=.255
    box(pitch,zinc,0,0,0,span+.18,.135,2.94)
    for(let i=0;i<9;i++){
      const x=span*((i+.5)/9-.5)
      box(pitch,i%3===0?0x718c94:0x84a4a8,x,.076,0,span/9-.058,.043,2.87)
      box(pitch,white,x-span/18,.129,0,.071,.104,2.96)
    }
    box(pitch,white,span*.5,.129,0,.071,.104,2.96)
    box(panes,white,0,3,.134,span+.14,.191,.384)
    flowers(panes,0,.36,.25,span-.41,0xc53346)
  }
  const portico=part(g,0,0,d/2-.153)
  box(portico,white,0,1.54,-1.317,2.42,3.08,2.68)
  box(portico,zinc,0,3.46,-1.2,2.39,.18,2.96).rotation.x=.255
  doorway(portico,0,green,1.96)
  for(const s of sides)lamp(portico,1.19*s,2.45,.391)
  const sign=part(portico,0,3.267,.237)
  sign.rotation.x=-.35
  box(sign,green,0,0,0,8.34,.863,.268)
  fascia(sign,'THE COMPLEAT ANGLER',0,0,.141,8.12,.76,green,0xffdb8e)
  return g
}

export function shop(kind,width=10,depth=8,seed=0,sign='') {
  const g=new THREE.Group(), w=width-.052, d=depth
  g.name=kind
  if(kind==='hall')return batchFacings(townHall(g,w,d))
  if(kind==='compleat')return batchFacings(compleatAngler(g,w,d))
  const variant=Math.abs(seed|0)%cottages.length
  let state=(seed|0)+kind.length*281+Math.ceil(w*83)
  function rnd() { state=(Math.imul(state,1664525)+1013904223)>>>0; return state/4294967296 }
  const open=Object.hasOwn(indoorShops,kind),bank=kind==='bank'
  const [title,colour,tint,roofTint,bays]=open?indoorShops[kind]:[sign,...cottages[variant],Math.max(2,Math.round(w/3))]
  const tudor=['coach','churchill','chequers','sainsburys'].includes(kind)||!open&&![1,3].includes(variant)
  const floors=['ivy','duke'].includes(kind)||!open&&variant===1?2:1
  const story=2.675+rnd()*.252
  const h=3.216+floors*story
  const rise=d*(kind==='george'?.354:tudor?.353:kind==='sainsburys'?.228:.242+rnd()*.068)
  // The cutaway is one top-level group, sharing the footprint's local origin.
  const upper=open?part(g,0,0,0):g
  if(open){
    upper.userData.cutaway=true
    upper.name='roof'
    // The closed shop renders without the interior, including its side walls.
    surfaced(box(upper,0x905537,0,1.608,-.116,w,3.216,d-.232),bank?'ashlar':'brick')
    shopInterior(g,kind,w,d)
  }
  for(const s of sides){
    const x=s*(w/2-.117)
    surfaced(box(g,0x905537,x,1.608,0,.234,3.216,d),bank?'ashlar':'brick')
    box(g,oak,x,3.159,0,.29,.145,d)
    const wing=part(upper,s*w/2,0,0,s*pi/2)
    for(const n of sides)windowSash(wing,n*2,1.732,1.042,1.5)
    box(wing,oak,d/2-.177,1.573,.018,.193,3.127,.181)
    box(wing,oak,-d/2+.177,1.573,.018,.193,3.127,.181)
    if(open){
      const lining=part(g,s*(w/2-.24),0,0,-s*pi/2)
      box(lining,0x57391f,0,.583,.004,d-.32,1.155,.054)
      box(lining,oak,0,1.17,.029,d-.32,.121,.11)
      if(!bank)for(const u of sides)windowSash(lining,2.033*u,1.983,.989,1.332,oak,true)
    }
  }
  surfaced(box(g,0x905537,0,1.608,-d/2+.12,w-.472,3.216,.24),bank?'ashlar':'brick')
  box(g,oak,0,3.157,-d/2+.105,w,.138,.29)
  const back=part(upper,0,0,-d/2,pi)
  for(const s of sides)windowSash(back,w*.266*s,1.77,1.19,1.511)
  box(back,oak,0,1.223,.051,1.33,2.454,.132)
  if(open) {
    for(const s of sides)box(g,oak,s*w*.443,1.644,-d/2+.247,.175,3.162,.174)
    box(g,oak,0,2.855,-d/2+.241,w-.411,.164,.175)
    for(const s of sides)box(g,oak,s*w*.281,.274,d/2-.115,w*.439-.98,.548,.226)
  }
  if(bank)bankFront(upper,w,d,h,title,colour)
  else {
    publicFront(upper,w,d,kind,title,colour,variant,open)
    for(let i=0;i<floors;i++)storey(upper,w,d,3.216+i*story,story,bays,tint,tudor,kind,rnd)
  }
  tileRoof(upper,w,d,h,rise,roofTint,tudor,bank)
  const chimneySide=rnd()<.5?1:-1
  chimney(upper,chimneySide*(w/2-.861),h+rise+.368,d*.055,rnd()*.742)
  if(w>10.9||tudor)chimney(upper,-chimneySide*(w/2-.927),h+rise+.279,-d*.089,.43)
  if(kind==='george'){
    const front=part(upper,0,0,d/2)
    for(const s of sides)dormer(upper,w*.382*s,h+.956,d*.365,1.841,.55,stone,slate[0])
    pediment(front,0,h-.125,w*.594,1.68,0x894930,chalk,.337)
    cylinder(front,chalk,0,h+.533,.43,.464,.464,.19,16).rotation.x=pi/2
    mesh(front,new THREE.CircleGeometry(.349,16),glass,0,h+.533,.542)
    for(let j=-5;j<=5;j++)box(front,stone,j*w*.088,h-.346,.143,.14,.278,.303)
  }else if(!open&&variant===0||kind==='brewery'||kind==='coach'){
    dormer(upper,0,h+.579,d*.391,1.978,.637,stone,slate[1])
  }
  if(open)batchFacings(upper)
  return batchFacings(g)
}
