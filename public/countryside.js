import * as T from 'three'
import {stalls, standingStones, pens, cinders, snags, brink, altar} from './expansion.js'

// Shapes are assembled in local coordinates and baked down to a single draw
// per prop. Instancing keeps meadow insects and drifting embers to two draws.
const pi=Math.PI, tau=2*pi
const pair=[-1,1]
const oak=0x5b3e22, chestnut=0x76502a, pine=0x977041, dark=0x39251a
const iron=0x413b35, gold=0xb18738, straw=0xbd9039, linen=0xd4c499
const moss=0x656132, chalk=0xbdb099, rock=0x736b60, flint=0x585350
const blockGeo=new T.BoxGeometry()
const blobGeo=new T.IcosahedronGeometry(), gemGeo=new T.OctahedronGeometry()
const materials=new Map()
function mesh(parent,geo,c,x,y,z,w=1,h=1,d=1){
  if(!materials.has(c))materials.set(c,new T.MeshLambertMaterial({color:c,side:T.DoubleSide,flatShading:true}))
  const m=new T.Mesh(geo,materials.get(c))
  m.position.set(x,y,z)
  m.scale.set(w,h,d)
  parent.add(m)
  return m
}
function group(parent,x=0,y=0,z=0,angle=0){
  const g=new T.Group()
  g.position.set(x,y,z);g.rotation.y=angle
  parent?.add(g)
  return g
}
const box=(g,c,...a)=>mesh(g,blockGeo,c,...a)
const blob=(g,c,...a)=>mesh(g,blobGeo,c,...a)
const gem=(g,c,...a)=>mesh(g,gemGeo,c,...a)
function pole(g,c,x,y,z,r,h,top=r,sides=8){
  return mesh(g,new T.CylinderGeometry(top,r,h,sides),c,x,y,z)
}
function strut(g,c,start,end,w,d=w){
  const a=new T.Vector3(...start), b=new T.Vector3(...end)
  const p=a.clone().lerp(b,.5)
  const part=box(g,c,p.x,p.y,p.z,w,a.distanceTo(b),d)
  part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
  return part
}
function patch(g,c,verts){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3))
  geo.setIndex(verts.length===3?[0,1,2]:[0,1,2,2,3,0])
  geo.computeVertexNormals()
  return mesh(g,geo,c,0,0,0)
}
function noise(seed){
  let n=seed|0
  return ()=>((n=(Math.imul(n,1664525)+1013904223)|0)>>>0)/4294967296
}
function sack(g,x,z,size=1,open=false){
  const bag=group(g,x,0,z)
  bag.scale.setScalar(size)
  pole(bag,0x927341,0,.24,0,.32,.5,.49)
  pole(bag,0xb18a52,0,.66,0,.49,.35,open?.36:.2)
  pole(bag,oak,0,.85,0,open?.38:.22,.07)
  pole(bag,0xae925a,0,.97,0,open?.36:.17,.19,open?.44:.31)
  if(open)blob(bag,0xe6d4ac,0,1.04,0,.45,.17,.45)
}
function barrel(g,x,z){
  pole(g,chestnut,x,.29,z,.41,.58,.47,9)
  pole(g,0x896137,x,.83,z,.47,.54,.41,9)
  for(const h of [.11,.55,1.02])pole(g,iron,x,h,z,h===.55?.49:.44,.093,undefined,9)
  pole(g,pine,x,1.104,z,.37,.025,undefined,9)
}
function wheel(g,x,y,z,r){
  mesh(g,new T.TorusGeometry(r,.08,4,12),dark,x,y,z)
  for(let i=0;i<5;i++)box(g,chestnut,x,y,z,.067,r*2,.09).rotation.z=i*pi/5
  pole(g,iron,x,y,z,.19,.3).rotation.x=pi/2
}

// Hand-laid rings of fieldstone. Segments taper from the broad base in a
// staggered bond, with occasional chips left open to reveal darker mortar.
function masonry(g,y,h,r,top,rows,n,tones,seed){
  const rnd=noise(seed)
  pole(g,tones[0],0,y+h/2,0,r-.026,h,top-.026,n)
  for(let j=0;j<rows;j++){
    const t=j/rows,u=(j+1)/rows
    const base=y+h*t+.013,cap=y+h*u-.013
    const radius=r+(top-r)*t,next=r+(top-r)*u
    for(let i=0;i<n;i++){
      const start=(i+(j%2)*.5)*tau/n
      const end=start+tau/n
      const off=.005+rnd()*.006
      const loc=(a,h,r)=>[Math.sin(a)*r,h,Math.cos(a)*r]
      patch(g,tones[Math.floor(rnd()*tones.length)],[
        loc(start+off,base,radius),loc(end-off,base,radius),
        loc(end-off,cap,next),loc(start+off,cap,next)])
    }
  }
}

function mill(){
  const g=group(), a=group(g,0,0,-3)
  masonry(a,0,4.55,3.38,2.77,13,28,[flint,0x897f6b,0x8c8276,0x938271,0x857867,0x766f64],53)
  for(const [h,r] of [[.18,3.43],[3.25,3.03],[4.51,2.95]])pole(a,h>.3?dark:rock,0,h,0,r,.26,undefined,14)
  pole(a,0xc0ad8e,0,6.6,0,2.79,4.1,2.44,12)
  for(let i=0;i<12;i++){
    const b=group(a,0,0,0,tau*i/12)
    strut(b,dark,[0,4.55,2.8],[0,8.65,2.45],.17)
    if(i%2){
      const timber=group(b,0,0,0,pi/12)
      for(const sign of pair)
        strut(timber,oak,[.64*sign,4.6,2.73],[-.6*sign,8.56,2.36],.122)
    }else{
      const window=group(b,0,6.63,0,pi/12)
      box(window,dark,0,0,2.57,.96,1.58,.23)
      box(window,0x25231e,0,.03,2.69,.75,1.27,.05)
      box(window,chestnut,0,0,2.74,.083,1.33,.06)
      box(window,chestnut,0,.02,2.74,.85,.08,.06)
      box(window,oak,0,-.8,2.75,1.1,.13,.33)
    }
  }
  for(const h of [4.73,5.75,7.53,8.63])pole(a,dark,0,h,0,2.9-(h-4.55)*.084,.15,undefined,12)
  // Bracketed timber gallery, with the door directly below the axle.
  pole(a,oak,0,4.39,0,3.45,.21,undefined,12)
  for(let i=0;i<12;i++){
    const b=group(a,0,0,0,tau*i/12)
    strut(b,dark,[0,3.32,2.91],[0,4.33,3.44],.19)
    box(b,dark,0,4.95,3.34,.12,1.23,.12)
    for(const h of [4.86,5.45])
      strut(b,oak,[0,h,3.34],[1.67,h,2.894],.118)
  }
  // Slate cap, finial and brass wind vane.
  for(let i=0;i<5;i++){
    const r=3.12-i*.53
    pole(a,[0x423930,0x504237,0x5c4c3a,0x514138,0x5f4b39][i],0,9+i*.53,0,r,.56,r-.64,12)
  }
  pole(a,iron,0,11.88,0,.09,1.69)
  gem(a,gold,0,11.38,0,.36,.38,.36)
  box(a,iron,0,12.32,0,2.62,.077,.08)
  patch(a,gold,[[-1.71,12.32,0],[-.98,12.67,0],[-.98,11.97,0]])
  patch(a,gold,[[.68,12.32,0],[1.43,12.68,0],[1.43,11.96,0]])
  // Ground floor doorway, scribed boards and iron strap hinges.
  const entrance=group(g,0,0,.33)
  box(entrance,dark,0,1.2,0,1.94,2.5,.4)
  for(let j=-3;j<=3;j++)box(entrance,j%2?chestnut:0x805930,j*.22,1.1,.23,.212,2.2,.12)
  for(const y of [.34,1.82])box(entrance,iron,0,y,.31,1.63,.127,.069)
  for(const sign of pair)box(entrance,rock,sign*.91,1.17,.23,.21,2.35,.41)
  box(entrance,0xaba08b,0,2.38,.26,2.33,.32,.49)
  box(entrance,rock,0,.05,.47,2.04,.18,.73)
  mesh(entrance,new T.TorusGeometry(.126,.036,4,8),iron,.52,1.05,.34)
  for(let j=1;j<=3;j++)sack(g,-1.16-.48*j,-.58+(j%2)*.54,.8+j*.094,j===1)
  wheel(g,2.22,1.13,-.46,1.02)
  pole(g,0x767263,2.7,.21,.53,.76,.44,undefined,12)
  pole(g,iron,2.7,.46,.53,.13,.12)
  return g
}

function sails(){
  const g=group()
  pole(g,dark,0,0,-.63,.31,2).rotation.x=pi/2
  for(let j=0;j<4;j++){
    const blade=group(g)
    blade.rotation.z=j*pi/2
    box(blade,oak,0,3,0,.22,6.53,.21)
    box(blade,chestnut,1.13,3.97,0,.108,4.65,.094)
    // Each blade has four panels of linen and an open lattice at its root.
    for(let i=0;i<=6;i++){
      const y=1.69+i*.744
      box(blade,oak,.59,y,.031,1.46,.092,.098)
      if(i<2)continue
      const billow=.11+.022*(i%2)
      for(const [a,b,z1,z2,c] of [[.08,.61,0,billow,linen],[.61,1.14,billow,0,0xbba77b]]){
        patch(blade,c,[[a,y-.71,z1],[b,y-.71,z2],[b,y-.056,z2],[a,y-.056,z1]])
      }
    }
    strut(blade,dark,[0,.65,0],[1.1,1.71,0],.094)
    box(blade,iron,0,1.24,0,.253,.22,.24)
  }
  pole(g,iron,0,0,.25,.46,.32).rotation.x=pi/2
  pole(g,pine,0,0,.45,.28,.19).rotation.x=pi/2
  return g
}

function oven(){
  const g=group()
  box(g,0x5b4539,0,.48,0,2.45,1.06,2.2)
  for(let i=0;i<3;i++)for(let j of pair)
    box(g,i%2?rock:0x88796c,.6*j,.18+i*.342,1.1,1.17,.309,.13)
  box(g,0xa59684,0,1.05,.04,2.68,.22,2.58)
  const dome=group(g,0,0,-.14)
  const bricks=[0x653422,0x994935,0xa45231,0x9b4832,0x82422d,0x783c28]
  masonry(dome,1.14,.91,1.23,1.05,5,16,bricks,29)
  masonry(dome,2.04,.66,1.06,.25,4,16,bricks,79)
  box(g,0x743c28,0,2.86,-.57,.74,2.12,.84)
  for(const h of [3.77,3.91])box(g,0x925034,0,h,-.57,1.04,.13,1.04)
  box(g,0x35231b,0,3.986,-.57,.64,.04,.65)
  const mouth=group(g,0,1.19,1.09)
  // Recessed mouth with a half-round arch.
  for(let i=0;i<11;i++){
    const a=pi*(i+.5)/11
    box(mouth,i===5?0xc27b50:bricks[1+i%5],Math.cos(a)*.839,Math.sin(a)*.839,.01,.316,.212,.53).rotation.z=a
  }
  for(let i=0;i<9;i++){
    const x=(i-4)*.154,h=Math.sqrt(.52-x*x)
    box(mouth,0x291813,x,h/2,.132,.16,h,.1)
    gem(mouth,i%2?0xd3501c:0xed8a31,x,.1,.187,.142,.08+(i*3%5)*.064,.099)
  }
  for(const sign of pair)box(mouth,0x70381d,0,.04,.244,1.08,.11,.11).rotation.y=.15*sign
  strut(g,pine,[-1.44,.05,1.18],[-1.05,2.44,.82],.093)
  box(g,chestnut,-1.05,2.44,.82,.52,.79,.092).rotation.z=-.162
  return g
}

function loaf(g,x,y,z,size=1){
  const roll=group(g,x,y,z)
  roll.scale.setScalar(size)
  blob(roll,0xbf7932,0,0,0,.385,.222,.237)
  for(let i=-1;i<=1;i++)box(roll,0xf2c67b,.122*i,.19-.022*Math.abs(i),0,.049,.043,.245).rotation.y=-.3
}

function wheat(seed,soil){
  const g=group(),rnd=noise(seed)
  // Low stubble and soil stay on the ground when the ripe heads disappear.
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.57
    box(soil,i%2?0x805831:0x70502e,x,-.046,0,.59,.13,3.8)
    for(let j=0;j<7;j++){
      const z=(j-3)*.51
      for(const s of pair){
        const X=x+s*.115+rnd()*.058,Z=z+rnd()*.19
        const dx=rnd()*.21+.021, h=.68+rnd()*.48
        const gold=[0xe7bd51,0xc59634,0xe0aa33,0xcf9d43][Math.floor(rnd()*4)]
        const stem=rnd()>.5?0xa47624:0xb8872e
        patch(soil,stem,[[X-.047,0,Z],[X+.052,0,Z],[X+.02,.14+rnd()*.1,Z]])
        patch(g,stem,[[X-.036,.05,Z],[X+.037,.05,Z],[X+dx+.02,h,Z],[X+dx-.02,h,Z]])
        patch(g,straw,[[X,.03,Z-.039],[X,.03,Z+.039],[X+dx,h,Z]])
        patch(g,0xb28a32,[[X,.13,Z],[X-.22,h*.74,Z+.11],[X+.045,h*.43,Z]])
        gem(g,gold,X+dx,h+.03,Z,.113,.253,.098).rotation.z=-dx*2
      }
    }
  }
  return g
}

function hay(g,x,z,r,h){
  pole(g,0xb18a3d,x,h*.45,z,r,h*.89,r*1.1)
  pole(g,0xd4a949,x,h*1.12,z,r*1.24,h*.5,r*.31)
  pole(g,oak,x,h*.82,z,.061,h*1.63)
  for(const height of [.21,.74])pole(g,0x765633,x,h*height,z,r*(1.027+height*.1),.072)
}

function farmyard(){
  const g=group()
  // The field's straw watchman has a patched coat and a battered wide brim.
  const watch=group(g,-55.95,0,-1,.71)
  box(watch,oak,0,1.24,0,.114,2.52,.118)
  box(watch,oak,0,1.63,0,2.01,.115,.118)
  pole(watch,0x743c26,0,1.35,0,.46,.91,.307,6)
  box(watch,0x6a462b,0,1.647,0,1.574,.304,.286)
  box(watch,0x987544,-.17,1.22,.342,.21,.23,.053).rotation.z=.34
  for(const s of pair){
    box(watch,straw,.894*s,1.641,0,.25,.171,.136)
    for(let i=0;i<3;i++)gem(watch,straw,(.124+i*.116)*s,.937,0,.087,.195,.093)
  }
  blob(watch,0xc49861,0,2.069,0,.356,.413,.363)
  for(const s of pair)box(watch,dark,s*.104,2.077,.281,.064,.091,.068)
  pole(watch,chestnut,0,2.306,0,.625,.124,.455)
  pole(watch,pine,0,2.496,0,.321,.275,.238)
  // Flour sacks, a kneading board, a rolling pin and fresh bread.
  const table=group(g,-49,0,15)
  for(const a of pair)for(const b of pair)box(table,oak,a*.91,.48,b*.54,.117,1.02,.117)
  for(const a of [-1,0,1])box(table,chestnut,0,1.02,.43*a,2.25,.126,.42)
  for(let i=0;i<3;i++)loaf(table,.53,1.21,.36*(i-1),.84)
  box(table,0xb18b55,-.51,1.11,0,.91,.057,1.07)
  blob(table,0xe6d9bb,-.5,1.166,.2,.39,.091,.33)
  pole(table,pine,-.51,1.22,-.31,.073,.68).rotation.z=pi/2
  box(table,oak,-.51,1.22,-.31,1,.061,.061)
  sack(g,-49.87,15.92,.8,true)
  sack(g,-48.12,15.74)
  paddocks(g,pens.slice(0,3),-68,13,17,26)
  return g
}

function paddocks(g,yards,coopX,coopZ,troughZ,hayZ){
  // Pop-hole and perch above a little ramp.
  const coop=group(g,coopX,0,coopZ)
  for(const a of pair)for(const b of pair)box(coop,dark,1.02*a,.36,b*.68,.123,.87,.123)
  for(let i=0;i<5;i++)box(coop,i%2?chestnut:0x72502d,0,.63+i*.207,0,2.43,.2,1.56)
  for(const a of pair){
    box(coop,oak,0,1.78,a*.44,2.81,.142,1.21).rotation.x=.54*a
    patch(coop,chestnut,[[1.21*a,1.55,-.8],[1.21*a,1.55,.8],[1.21*a,2.08,0]])
  }
  for(const a of pair)box(coop,dark,a*.46,1.01,.8,.087,1.05,.14)
  box(coop,0x231913,0,.97,.79,.78,.73,.11)
  box(coop,pine,0,.34,1.24,.61,.082,1.33).rotation.x=.53
  for(let i=0;i<4;i++)box(coop,chestnut,0,.61-.135*i,.89+.22*i,.61,.065,.076)
  // A timber trough for the cattle.
  const water=group(g,-68,0,troughZ)
  box(water,oak,0,.36,0,3.21,.73,1.22)
  box(water,0x527475,0,.72,0,3,.064,.95)
  for(const a of pair){
    box(water,pine,0,.77,.565*a,3.36,.1,.152)
    box(water,pine,1.528*a,.77,0,.13,.1,1.12)
  }
  hay(g,-68,hayZ,.99,1.43)
  hay(g,-68.86,hayZ+.67,.67,.91)
  const rnd=noise(coopZ)
  for(const [x,z,X,Z] of yards){
    for(let i=0;i<48;i++){
      const a=x+.22+rnd()*(X-x-.44),b=z+.22+rnd()*(Z-z-.44)
      box(g,i%2?0x988039:0x948044,a,.007,b,rnd()*.26+.068,.019,.036).rotation.y=rnd()*pi
    }
  }
}

function hayBarn(){
  const g=group(),red=0x8c4230,trim=0xc9ae7e
  box(g,rock,0,.22,0,6.17,.54,4.4)
  for(let i=0;i<11;i++)box(g,i%2?red:0x7d3929,0,.56+i*.236,0,6,.228,4.15)
  for(const s of pair){
    for(const k of pair)box(g,oak,s*2.94,1.66,k*2.09,.24,3.28,.24)
    // A loft window facing the lane, framed by timber braces.
    const side=group(g,0,0,0,s===1?0:pi)
    patch(side,red,[[-3,3,2.1],[3,3,2.1],[0,5.58,2.1]])
    box(side,oak,0,3.04,2.13,6.17,.2,.17)
    box(side,0x271d19,0,3.92,2.127,1.31,1.49,.082)
    box(side,pine,0,3.22,2.31,1.67,.148,.64)
    for(const k of pair){
      strut(side,oak,[2.83*k,3.08,2.16],[0,5.48,2.16],.155)
      box(side,trim,.702*k,3.92,2.182,.13,1.57,.14)
      box(side,0x754128,k*.71,1.59,2.14,1.41,2.67,.16)
      for(const x of [.065,1.35])box(side,trim,k*x,1.62,2.25,.126,2.76,.11)
      for(const y of [.34,2.84])box(side,trim,.73*k,y,2.25,1.35,.124,.11)
      strut(side,trim,[.085*k,.42,2.25],[1.33*k,2.76,2.25],.118)
      for(const h of [.73,2.49])box(side,iron,1.264*k,h,2.32,.481,.106,.08)
      box(side,iron,.21*k,1.41,2.32,.076,.305,.081)
      blob(side,straw,.28*k,3.52,2.187,.415,.315,.35)
      box(side,0x302721,k*2.175,1.94,2.141,.886,1.133,.048)
      for(let j=-1;j<2;j++)box(side,oak,k*2.175+.31*j,1.94,2.194,.058,1.13,.052)
    }
    // The slate courses lap, with a different value in every row.
    for(let i=0;i<8;i++){
      const x=.217+i*.412
      box(g,[0x474945,0x52534d,0x4a4b49][i%3],x*s,5.658-x*.842,0,.617,.171,5.06).rotation.z=-.66*s
    }
  }
  box(g,dark,0,5.691,0,.244,.22,5.21)
  // A louvred ridge vent and a brass cock above the roofline.
  box(g,oak,0,5.82,-.63,.93,1.35,.93)
  for(let k=0;k<4;k++)box(g,trim,0,5.79+k*.19,-.63,1.04,.102,1.04)
  pole(g,0x384546,0,6.73,-.63,1,.659,.11,4).rotation.y=pi/4
  pole(g,iron,0,7.26,-.63,.052,.968)
  blob(g,gold,0,7.669,-.63,.417,.287,.078)
  blob(g,gold,-.32,7.925,-.63,.162,.247,.081)
  patch(g,gold,[[-.62,7.94,-.63],[-.335,8,-.63],[-.331,7.86,-.63]])
  patch(g,gold,[[.68,8.149,-.63],[.196,7.733,-.63],[.545,7.651,-.63]])
  barrel(g,-2.62,2.37)
  sack(g,2.39,2.33,1.07,true)
  return g
}

function meadow(){
  const g=group(),rnd=noise(83)
  paddocks(g,pens.slice(3),-47,55,46,58)
  const cart=group(g,-57,0,57,-.135)
  box(cart,oak,0,.72,0,1.75,.221,2.76)
  box(cart,iron,0,.66,0,2.31,.136,.152)
  for(const s of pair){
    wheel(group(cart,1.03*s,.62,0,pi/2),0,0,0,.593)
    box(cart,oak,s*.55,.57,1.97,.112,.141,2.57).rotation.x=.109
    for(const k of pair)box(cart,dark,s*.79,1.06,1.19*k,.112,1,.127)
    for(const y of [1,1.32]){
      box(cart,chestnut,s*.858,y,0,.091,.249,2.71)
      box(cart,pine,0,y,1.32*s,1.71,.249,.087)
    }
  }
  for(let i=0;i<26;i++){
    const y=1.189+rnd()*.319
    blob(cart,i%2?straw:0xd9aa47,rnd()*1.23-.593,y,rnd()*2.2-1.11,.397,.287,.482)
  }
  // Dense islands of long grass, oxeye daisies, poppies and wild lavender.
  for(const [x,z] of [[-60,61],[-52,53],[-50,52],[-51,49],[-61,44],[-52,60],[-56,60],[-53,69],[-45,66],[-64,64],[-42,57],[-54,44]]){
    for(let j=0;j<20;j++){
      const X=x+rnd()*2.93-1.465,Z=z+rnd()*1.874-.937,h=.208+rnd()*.463
      for(const s of pair)patch(g,s>0?0x698233:0x9e9d45,
        [[X-.07,0,Z],[X+.098,0,Z+.084],[X+.212*s,h,Z-.066]])
      if(j%2)continue
      strut(g,0x526321,[X,0,Z],[X,h,Z],.035)
      blob(g,[0xffefd7,0xdd4d26,0x8481c7][j%3],X,h,Z,.113,j%3===2?.18:.067,.121)
      if(j%3===0)gem(g,0xdfa831,X,h+.069,Z,.061,.042,.062)
    }
  }
  return g
}

function awning(g,dye){
  for(const s of pair){
    for(const a of pair){
      box(g,dark,2.32*a,1.48,1.33*s,.126,3,.126)
      strut(g,oak,[2.32*a,2.25,1.33*s],[1.68*a,2.84,1.33*s],.108)
      strut(g,chestnut,[2.32*a,2.84,1.6*s],[2.32*a,3.72,0],.113)
    }
    box(g,oak,0,2.86,1.36*s,4.92,.138,.139)
    for(let j=0;j<9;j++){
      const x=(j-4)*.606,c=j%2?linen:dye
      box(g,c,x,3.31,.855*s,.61,.07,1.963).rotation.x=.51*s
      box(g,c,x,2.711,1.7*s,.61,.309,.074)
      patch(g,c,[[x-.303,2.56,1.7*s],[x+.303,2.56,1.7*s],[x,2.34,1.7*s]])
    }
  }
  box(g,oak,0,3.805,0,5.84,.13,.13)
  for(const s of pair)gem(g,gold,s*2.83,3.81,0,.119,.237,.117)
  box(g,dark,0,.51,.86,4.54,1.03,1.13)
  for(let i=0;i<10;i++)box(g,i%3?chestnut:0x805b34,(i-4.5)*.44,.55,1.44,.43,.98,.054)
  box(g,pine,0,1.045,.9,4.78,.127,1.22)
  for(const z of [.325,1.48])box(g,oak,0,1.16,z,4.8,.178,.113)
  for(const x of [-2.32,-.79,.79,2.32])box(g,oak,x,1.17,.9,.085,.181,1.21)
  // Cross-bracing leaves sightlines through to the goods from both sides.
  for(const s of pair){
    strut(g,oak,[2.31*s,.14,-1.34],[0,2.53,-1.34],.118)
    box(g,dark,2.32*s,1.393,-1.34,.16,2.84,.17)
  }
  box(g,oak,0,.287,-1.34,4.64,.173,.119)
  box(g,oak,0,1.563,-1.34,4.64,.166,.119)
  box(g,chestnut,0,1.65,-1.08,4.48,.13,.5)
}

function pottery(g,x,y,z,c,s=1){
  const a=group(g,x,y,z)
  a.scale.setScalar(s)
  pole(a,c,0,.18,0,.21,.36,.33)
  pole(a,c,0,.472,0,.33,.23,.139)
  pole(a,c,0,.68,0,.137,.2,.14)
  pole(a,c,0,.799,0,.195,.065)
  pole(a,dark,0,.833,0,.126,.012)
  pole(a,0xd7b679,0,.384,0,.338,.059,.298)
}

function stall({goods,dye}){
  const g=group(),rnd=noise(dye)
  awning(g,dye)
  for(let j=0;j<3;j++){
    const x=(j-1)*1.56
    switch(goods){
    case 'fish': {
      for(let k=0;k<4;k++){
        const a=group(g,x+(k-1.5)*.313,1.24,.91,k%2?.13:3.26)
        blob(a,[0x658383,0xb37c58,0xb0a992][j],0,0,0,.19,.16,.41)
        patch(a,0x5c6358,[[-.18,.06,-.53],[.18,.06,-.53],[0,.02,-.26]])
        gem(a,dark,-.056,.087,.234,.04,.04,.04)
      }
      break
    }
    case 'fruit': {
      for(let k=0;k<14;k++){
        const angle=k*2.4,r=Math.sqrt(k/14)
        const X=x+Math.sin(angle)*r*.58,Z=.92+Math.cos(angle)*r*.35,Y=1.33-r*.07+rnd()*.119
        blob(g,[0x90372a,0x738037,0xc67c2e][j],X,Y,Z,.197,.191,.197)
        if(k%2===0)gem(g,0x4f6427,X+.04,Y+.16,Z,.102,.049,.057)
      }
      break
    }
    case 'cloth':
      for(let i=0;i<4;i++){
        const c=[0x752834,0x3e5770,0x9a7847,0x4b653a,0x693c60][(i+j)%5]
        box(g,c,x,1.21+i*.17,.92,1.16,.172,.71)
        box(g,linen,x-.34,1.21+i*.17,1.284,.062,.17,.027)
      }
      break
    case 'bread':
      for(const a of pair)for(const b of pair)loaf(g,x+.343*a,1.279,.91+.221*b,.911)
      loaf(g,x,1.497,.91)
      break
    case 'pottery':
      for(const k of pair)pottery(g,x+.307*k,1.09,.92,[0x9b5435,0x683328,0x7d6139][j],.88+k*.174)
      break
    case 'runes':
      for(let i=0;i<7;i++){
        const a=i/7*tau
        const X=x+.45*Math.sin(a),Z=.917+.31*Math.cos(a)
        blob(g,0x989287,X,1.217,Z,.213,.129,.19)
        gem(g,[0x53608c,0x8e2918,0x523452][j],X,1.324,Z,.066,.059,.083)
      }
      break
    case 'herbs':
      for(let k=0;k<4;k++){
        const s=.62+rnd()*.43,X=x+(k-1.5)*.325
        blob(g,[0x657337,0x644465,0x505c7f][j],X,1.34,.9,.19,.226*s,.237)
        pole(g,0x978c77,X,1.34+.227*s,.9,.066,.214)
        pole(g,chestnut,X,1.34+.361*s,.9,.09,.079)
      }
      break
    }
    if(goods==='pottery'||goods==='herbs')pottery(g,x,1.715,-1.13,0x99472a,.76)
    else if(goods==='bread'||goods==='fruit')sack(g,x,-.86,1.07,true)
    else if(goods==='fish')barrel(g,x,-.71)
    else for(const sign of pair){
      box(g,j%2?0x423753:dye,x+sign*.293,2.23,-1.1,.51,1.072,.12)
      box(g,0xc9a266,x+sign*.293,1.85,-1.01,.51,.095,.07)
    }
  }
  return g
}

// A merchant guild pavilion closes the end of Spittal Street. Its scarlet
// canvas is laced to a central ridge pole. The scale below weighs traded ore.
function pavilion(){
  const g=group(),red=0x8d362c,canvas=0xd4bf92
  for(const s of pair){
    for(const k of pair){
      box(g,dark,3.04*s,1.52,2.1*k,.19,3.12,.19)
      gem(g,gold,3.04*s,3.08,2.1*k,.18,.31,.18)
    }
    const b=group(g,0,0,0,s===1?0:pi)
    for(let i=0;i<9;i++){
      const lo=i/9,hi=(i+1)/9
      patch(b,i%2?canvas:red,[[lo*6.66-3.33,2.99,2.45],[hi*6.66-3.33,2.99,2.45],
        [hi*2.35-1.175,5.51,0],[lo*2.35-1.175,5.51,0]])
      patch(b,i%2?canvas:red,[[lo*6.66-3.33,2.99,2.45],[hi*6.66-3.33,2.99,2.45],[(hi+lo)*3.33-3.33,2.51,2.45]])
    }
    for(let i=0;i<7;i++){
      const x=4.9/7
      patch(b,i%2?red:canvas,[[-3.33,2.99,2.45-i*x],[-3.33,2.99,2.45-(i+1)*x],[-1.175,5.51,0]])
      box(b,i%2?red:canvas,-3.04,1.55,(i-3)*.614,.064,2.96,.625)
    }
    box(b,oak,-3.065,2.98,0,.135,.133,5)
    box(b,gold,-3.08,.38,0,.119,.099,4.35)
    patch(b,red,[[-3,3,2.09],[-1.41,3,2.09],[-2.23,1.54,2.2],[-3,1.54,2.07]])
    patch(b,red,[[-3,1.54,2.1],[-2.23,1.54,2.2],[-1.53,.022,2.12],[-3,.022,2.1]])
    box(b,gold,-2.61,1.54,2.17,1.01,.161,.136)
    pole(b,oak,1.175,5.56,0,.072,1.87)
    gem(b,gold,1.175,6.51,0,.16,.28,.16)
    patch(b,red,[[1.175,6.28,0],[1.175,5.67,0],[2.67,6.12,0]])
    barrel(b,2.27,-1.23)
  }
  box(g,red,0,1.57,-2.075,6,3,.069)
  box(g,oak,0,3,2.23,6.73,.131,.137)
  box(g,oak,0,5.53,0,2.55,.099,.098)
  box(g,0x59212a,0,.03,.21,5.33,.034,3.92)
  box(g,gold,0,.04,2.05,5.13,.027,.063)
  box(g,chestnut,0,.6,1.06,4.29,1.26,1.19)
  box(g,pine,0,1.22,1.06,4.57,.14,1.37)
  box(g,0x493450,0,1.29,1.14,1.5,.051,1.29)
  box(g,0x493450,0,.785,1.772,1.5,1.02,.051)
  box(g,gold,0,.39,1.81,1.5,.088,.061)
  gem(g,gold,0,.884,1.81,.259,.297,.049)
  pole(g,gold,0,1.98,1.09,.064,1.34)
  box(g,gold,0,2.5,1.09,1.72,.071,.071)
  for(const sign of pair){
    const x=sign*.71
    for(const a of pair)strut(g,iron,[x,2.5,1.09],[x+a*.27,1.82,1.09],.026)
    pole(g,gold,x,1.804,1.09,.14,.121,.34)
    for(let i=0;i<4;i++)blob(g,sign===1?0xd2a244:0x817572,x*2.25+.175*Math.sin(i),1.37+.124*i,1.07,.202,.16,.22)
  }
  return g
}

function candles(g,x,y,z,n){
  for(let i=0;i<n;i++){
    const dx=x+(i%2)*.18,dz=z+i*.184,height=.18+.106*((i*7)%3)
    pole(g,0xe5d1a3,dx,y+height/2,dz,.083,height)
    gem(g,0xffcb43,dx,y+height+.107,dz,.064,.148,.064)
  }
}

function shrine(magic){
  const g=group(),darkPlate=magic?0x484143:rock,stone=magic?0x686061:0xada08c
  for(const [w,h,y] of [[2.74,.19,.052],[2.27,.15,.224],[1.79,.16,.36],[1.65,.116,1.09],[2.41,.2,1.22]]){
    box(g,darkPlate,0,y,0,w,h,w*.66)
    box(g,stone,0,y+h*.37,0,w+.022,h*.27,w*.66+.02)
  }
  box(g,stone,0,.707,0,1.56,.795,1.04)
  for(const sign of pair){
    box(g,darkPlate,sign*.667,.731,0,.19,.707,1.18)
    box(g,magic?0x53284f:0x833531,0,.742,.574*sign,.81,.76,.045)
    gem(g,magic?0xae71b3:gold,0,.765,.605*sign,.159,.246,.05)
    candles(g,sign*.812,1.312,-.32,3)
  }
  if(magic){
    pole(g,0x362a38,0,1.367,0,.47,.12,.58)
    pole(g,0xb47d9f,0,1.434,0,.435,.03)
    for(const sign of pair)gem(g,0x74476a,sign*.53,1.614,0,.14,.435,.17).rotation.z=sign*.257
  }else{
    for(const [color,z,w,d] of [[chestnut,-.46,.214,.19],[gold,-.344,.121,.036]]){
      box(g,color,0,1.993,z,w,1.51,d)
      box(g,color,0,2.317,z,1.04,w,d)
    }
    for(const s of pair){
      box(g,dark,s*.26,1.365,.29,.562,.093,.692).rotation.z=s*.158
      box(g,0xe5d5af,s*.254,1.435,.29,.503,.098,.646).rotation.z=s*.158
      for(let j=0;j<4;j++)box(g,chestnut,s*.25,1.491,.134+j*.107,.29,.018,.02).rotation.z=s*.158
    }
  }
  return g
}

function menhirs(cover){
  const g=group(),rnd=noise(421)
  for(const [x,z,height] of standingStones){
    const a=group(null,0,0,0,Math.atan2(altar.x-x,altar.z-z))
    a.rotation.z=(rnd()-.5)*.24
    pole(a,0x534f49,0,height*.124,0,1.061,.27*height,.817,5)
    pole(a,0x6a6360,0,height*.55,0,.888,.61*height,.644,8).rotation.y=pi/8
    pole(a,0x79716c,0,height*.9,0,.645,.13*height,.53,5)
    pole(a,0x686a44,0,height*.986,0,.564,.044*height,.391,5)
    for(const sign of pair){
      const sigil=group(a,0,height*.58,.705*sign)
      sigil.rotation.x=-sign*.114
      for(const side of pair)for(const h of pair)
        strut(sigil,0x393136,[0,h*.546,0],[side*.365,0,0],.082,.031)
      gem(sigil,0xd193c5,0,0,0,.112,.269,.061)
    }
    cover(a,x,z,1.08,height)
    for(let i=0;i<7;i++){
      const theta=rnd()*tau
      blob(g,i%2?moss:flint,x+.96*Math.cos(theta),.125,z+.99*Math.sin(theta),.362,.22+rnd()*.41,.36)
    }
  }
  // Old chalk scuffs around the altar and the bones of river giants.
  for(let i=0;i<26;i++){
    const a=group(g,altar.x,.019,altar.z,i*tau/26)
    box(a,i%2?0x938271:0x887d70,0,0,3.84,.766,.053,.29)
    if(i%2===0)box(a,0xac9f87,0,.013,3.87,.123,.065,.593)
  }
  for(const [x,z,rot] of [[48,128,-.46],[72,137,-.952]]){
    const b=group(g,x,0,z,rot)
    box(b,0xbfb49a,0,.098,0,.242,.239,2.81)
    for(const s of pair)for(let i=0;i<5;i++){
      const u=.44+.182*i
      strut(b,0xbfb49a,[0,.15,i*.53-1.22],[u*s,.441,i*.53-1.22],.146)
      strut(b,chalk,[u*s,.441,i*.53-1.22],[u*.83*s,.47+u*.763,i*.53-1.22],.143)
    }
  }
  return g
}

function warning(){
  const post=group(null,0,0,0,-1.82)
  box(post,dark,0,1.56,0,.252,3.126,.21)
  for(const s of pair){
    box(post,oak,0,2+.506*s,0,1.95,.49,.21)
    box(post,0x522722,0,2+.386*s,0,1.76,.354,.269)
    box(post,pine,0,2+.9*s,0,2.127,.114,.262)
    const side=group(post,0,2,0,s===1?0:pi)
    // Crossbones and a bleached skull, visible from both sides of the trail.
    for(const dir of pair){
      strut(side,chalk,[-.727,.598*dir,.17],[.727,-.598*dir,.17],.104)
      for(const k of pair)blob(side,chalk,.716*k,-.596*k*dir,.17,.138,.124,.088)
    }
    blob(side,0xe4d8bc,0,.121,.22,.52,.495,.212)
    box(side,chalk,0,-.183,.236,.53,.334,.27)
    for(const d of pair)blob(side,0x291e1a,d*.173,.139,.401,.136,.143,.06)
    gem(side,0x271c17,0,-.053,.418,.08,.102,.048)
    for(let i=-1;i<=1;i++)box(side,0xe3d9b8,i*.142,-.344,.369,.109,.149,.063)
  }
  gem(post,iron,0,3.189,0,.181,.298,.188)
  return post
}

function ashField(cover){
  const g=group(),rnd=noise(699)
  // Distorted concentric rings keep the strip of scorched earth ragged
  // along its edges and leave the riverside road clear.
  const colors=[
    [0x362b2b,0x3f3331,0x372d2b],[0x443335,0x433632,0x503b34],
    [0x54433c,0x4e3e38,0x554036],[0x69543e,0x635139,0x604a36]
  ]
  let inner
  for(let i=0;i<4;i++){
    const rim=[]
    for(let j=0;j<36;j++){
      const a=j*tau/36
      const k=(i+.894+rnd()*.31)*.25
      const shape=Math.pow(Math.abs(Math.cos(a))**4+Math.abs(Math.sin(a))**4,-.25)
      rim.push([69+Math.cos(a)*11.1*k*shape,-.017,136+Math.sin(a)*9.1*k*shape])
    }
    for(let j=0;j<36;j++){
      const n=(j+1)%36
      const c=colors[i][Math.floor(rnd()*3)]
      const pts=inner?[inner[j],inner[n],rim[n],rim[j]]:[[69,-.017,136],rim[j],rim[n]]
      patch(g,c,pts)
    }
    inner=rim
  }
  // Split seams in the cold lava. Exposed orange cores lead to the vents.
  for(const [x,z,height] of cinders){
    for(let i=0;i<6;i++){
      let a=tau*i/6+rnd(),p=x,q=z
      const len=2+Math.floor(rnd()*5)
      for(let j=0;j<len;j++){
        a+=(rnd()-.5)*1.667
        const X=p+Math.cos(a)*.907,Z=q+Math.sin(a)*.907
        if(X<59||X>80||Z<121.5||Z>145.7)break
        const w=.155*(1-j/len)
        const seam=group(g,(p+X)/2,0,(q+Z)/2,pi/2-a)
        box(seam,0x281e1d,0,0,0,2*w,.018,.989)
        if(j<len-1)box(seam,j<2?0xf08a23:0xc3481a,0,.013,0,w,.014,.962)
        p=X;q=Z
      }
    }
    for(let i=0;i<11;i++){
      const a=i*2.39,b=Math.sin(a),d=Math.cos(a),r=.819+rnd()*.693
      blob(g,i%2?0x463b3b:0x352f32,x+b*r,.169,z+d*r,.41,.175+rnd()*.446,.404)
      gem(g,i%2?0xdf4e17:0xea7a1a,x+b*.524,.326,z+d*.521,.286,.337+rnd()*.567,.273)
    }
    for(let i=-1;i<=1;i++){
      const h=height*(1-.376*Math.abs(i))
      const rock=group(g,x+i*.611,0,z-.312)
      rock.rotation.z=-i*.256
      pole(rock,0x252127,0,h*.41,0,.542,h*.84,.419,5)
      pole(rock,0x514342,0,h*.85,0,.42,h*.32,.094,5)
    }
  }
  for(const [x,z] of snags){
    const snag=group(null,0,0,0,rnd()*pi)
    snag.scale.y=.74+rnd()*.5
    pole(snag,0x322523,0,1.815,0,.427,3.8,.151,6)
    for(const s of pair){
      const y=s===1?1.57:2.634
      strut(snag,0x382a26,[0,y,0],[1.14*s,y+.66,-.16],.198)
      strut(snag,0x322523,[1.12*s,y+.66,-.16],[1.34*s,y+1.586,.095],.124)
      strut(snag,0x382a26,[1.18*s,y+.91,-.1],[1.737*s,y+1.096,-.194],.083)
      strut(snag,0x2d2120,[0,.536,0],[s*.916,.054,s*.497],.179)
    }
    cover(snag,x,z,.79,4.2*snag.scale.y)
  }
  for(let i=0;i<89;i++){
    const x=36+rnd()*44,z=122+rnd()*23
    gem(g,i%2?0x413631:0x6a5850,x,.006,z,rnd()*.248,.059+rnd()*.14,.131)
  }
  return g
}

function fieldEffects(scene,meadowGroup,lairGroup){
  const o=new T.Object3D(),rnd=noise(108)
  const make=(count,x,z,r)=>{
    const m=new T.InstancedMesh(gemGeo,new T.MeshBasicMaterial(),count)
    m.boundingSphere=new T.Sphere(new T.Vector3(x,1,z),r)
    scene.add(m)
    return m
  }
  const embers=make(7*cinders.length,70,136,18)
  const wings=make(16,-56,55,18)
  const sparks=Array.from({length:embers.count},(_,i)=>{
    embers.setColorAt(i,new T.Color(i%2?0xff731c:0xffba39))
    return {speed:.374+rnd()*.417,angle:rnd()*tau,y:1.55+rnd()*2.51}
  })
  for(let i=0;i<wings.count;i++)wings.setColorAt(i,new T.Color([0xeab849,0xf5ebca,0x8db5df][(i>>1)%3]))
  function part(m,i,x,y,z,w,h,d,angle){
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=angle;o.updateMatrix()
    m.setMatrixAt(i,o.matrix)
  }
  return time=>{
    embers.visible=lairGroup.visible
    wings.visible=meadowGroup.visible
    if(embers.visible){
      sparks.forEach(({speed,angle,y},i)=>{
        const [x,z]=cinders[i%cinders.length],k=(time*speed+angle)%1
        const r=.819+k*.419,s=.094*(1-k*.84)
        part(embers,i,x+Math.sin(angle+k)*r,.621+y*k,z+Math.cos(angle)*r,s,2*s,s,k)
      })
      embers.instanceMatrix.needsUpdate=true
    }
    if(wings.visible){
      for(let i=0;i<8;i++){
        const x=-66+(i%4)*5.35+Math.sin(time+i)*1.99,z=51+(i>>2)*8+Math.cos(time*.91+i*3)*2.814
        const h=1.097+.469*Math.cos(time*2.116+i),flap=.611+.611*Math.sin(time*21+i)
        for(const s of pair)part(wings,2*i+(s+1)/2,x+s*.087*Math.cos(flap),h,z,.105,.021,.118,s*flap)
      }
      wings.instanceMatrix.needsUpdate=true
    }
  }
}

export function buildCountryside(scene,{bake,occluders,targets,objects,props,actors}){
  let rotor,crystal
  const fields=[]
  function place(src,x=0,z=0,angle=0,cast=true){
    const g=bake(src,cast)
    scene.add(g);g.position.set(x,0,z);g.rotation.y=angle
    return g
  }
  function link(g,p){
    if(!p)return
    g.userData.target=p
    targets.push(g)
    if(p.countryside)objects.set(p.id,g)
  }
  for(const p of props){
    if(!p.countryside)continue
    const {x,z,kind}=p
    let g
    if(kind==='mill'){
      g=place(mill(),x,z)
      rotor=bake(sails())
      rotor.position.set(0,7.672,.964);g.add(rotor)
      occluders.push({g,x,z:z-3,r:3.58,h:11.85})
    }else if(kind==='oven'){
      g=place(oven(),x,z,-pi*.14)
      occluders.push({g,x,z,r:1.04,h:3.37})
    }else if(kind==='wheat'){
      const soil=group(),ripe=wheat(x*27+z,soil)
      place(soil,x,z,0,false)
      g=place(ripe,x,z,0,false)
      fields.push(g)
    }else if(kind==='prayer'){
      const magic=z>120
      g=place(shrine(magic),x,z,magic?0:-pi*.2)
      if(magic){
        const gemGroup=group()
        gem(gemGroup,0x935b96,0,0,0,.36,.68,.36)
        gem(gemGroup,0xdfa3d8,0,0,0,.398,.254,.398)
        crystal=bake(gemGroup)
        crystal.position.y=2.24;g.add(crystal)
      }
    }
    if(g)link(g,p)
  }
  place(farmyard())
  // Fade individual uprights that block the hero without hiding the shrine
  // or cutting a hole in the terrain when the camera turns.
  const cover=(src,x,z,r,h)=>occluders.push({g:place(src,x,z),x,z,r,h})
  place(menhirs(cover))
  cover(warning(),brink.x,brink.z,1.08,3.4)
  const barn=place(hayBarn(),-55,49)
  occluders.push({g:barn,x:-55,z:49,w:3.08,d:2.26,h:5.72})
  const drift=fieldEffects(scene,place(meadow()),place(ashField(cover)))
  const merchants=actors.filter(t=>t.job==='market')
  function booth(src,x,z,w,d,h,angle){
    const g=place(src,x,z,angle)
    const nearest=merchants.slice().sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]
    link(g,nearest)
    occluders.push({g,x,z,w,d,h})
  }
  for(const s of stalls)booth(stall(s),s.x,s.z,2.54,1.48,3.57,s.z===-57?0:pi)
  booth(pavilion(),44,-52,2.17,3.07,5.12,-pi/2)
  return function updateCountryside(time,down){
    drift(time)
    for(const g of fields)g.visible=!down.has(g.userData.target.id)
    if(rotor)rotor.rotation.z=.347-time*.357
    if(crystal){
      crystal.position.y=2.316+Math.sin(time*1.94)*.097
      crystal.rotation.y=time*1.08
    }
  }
}
