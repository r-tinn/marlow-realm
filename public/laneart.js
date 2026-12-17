import * as T from 'three'
import {makeCart,poseCart} from './cart.js'
import {orchard,parked,pitches,yard as boundary} from './lanes.js'
import {actors,seeded} from './world.js'

// The large set pieces use the exact positions of their collision footprints.
// Static geometry is baked in small clusters for frustum culling.
export function buildLaneArt(scene,{group,box,beam,stone,leaf,pole,mesh,bake,torch,flowers,barrel,occluders,targets}){
 const r=seeded(96215),pick=a=>a[Math.floor(r()*a.length)],pi=Math.PI
 const oak=0x5c361c,elm=0x9a602f,pine=0xc28b46,iron=0x474044,linen=0xe6d6ad,gold=0xf6bf46,red=0x972d20
 const crew=[]
 function put(src,x=0,z=0,w=0,d=0,h=0){
  const g=bake(src);g.position.set(x,0,z);scene.add(g)
  if(h)occluders.push({g,x,z,w,d,h})
  return g
 }
 function link(g,t){
  g.userData.target=t;targets.push(g)
 }
 function sign(g,x,z,text,w,y=2.8,angle=0,c=0x412814){
  const a=group(g,x,0,z);a.rotation.y=angle
  for(const s of [-1,1])box(a,oak,s*w*.396,y/2,0,.135,y+.65,.155)
  box(a,elm,0,y,0,w+.18,1.08,.184)
  box(a,gold,0,y,0,w+.03,.92,.19)
  const cv=document.createElement('canvas');cv.width=256;cv.height=64
  const ctx=cv.getContext('2d')
  ctx.fillStyle='#'+c.toString(16).padStart(6,'0');ctx.fillRect(0,0,256,64)
  ctx.font='bold 41px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillStyle='#ffe7a4';ctx.fillText(text,128,34,239)
  const map=new T.CanvasTexture(cv)
  map.magFilter=T.NearestFilter;map.colorSpace=T.SRGBColorSpace
  const m=new T.MeshBasicMaterial({map})
  for(const s of [-1,1]){
   const f=mesh(a,new T.PlaneGeometry(w,.84),m,0,y,s*.103)
   f.rotation.y=s===1?0:pi
  }
  return a
 }
 function banner(g,x,z,y,c,a=0){
  const b=group(g,x,0,z);b.rotation.y=a
  pole(b,oak,0,y/2,0,.071,y,.054);pole(b,gold,0,y+.142,0,.147,.31,.014,5)
  box(b,iron,0,y-.16,0,1.47,.084,.093)
  box(b,c,0,y-1.11,0,1.15,1.82,.096)
  for(const s of [-1,1]){
   box(b,gold,s*.537,y-1.11,0,.046,1.82,.102)
   box(b,gold,s*.254,y-.97,0,.161,.401,.111).rotation.z=s*.37
  }
  box(b,gold,0,y-.929,0,.146,.507,.12)
  box(b,gold,0,y-1.242,0,.631,.136,.12)
  box(b,c,0,y-2.023,0,.804,.804,.084).rotation.z=pi/4
 }
 function rack(g,x,z){
  const a=group(g,x,0,z)
  for(let i=0;i<4;i++)box(a,pine,i-1.5,.4,0,.98,.69,1.25)
  for(const s of [-1,1])box(a,oak,0,.55,s*.61,4,.63,.11)
  for(let i=0;i<13;i++)box(a,0x467c79,(i-6)*.278,.789,0,.288,.066,.99)
  for(const s of [-1,1])for(const d of [-1,1])box(a,elm,s*1.94,.5,d*.62,.147,1.02,.148)
 }
 function basket(g,x,z,c=red,y=0){
  pole(g,elm,x,.26+y,z,.37,.52,.52,9)
  for(const h of [.202,.475])pole(g,oak,x,h+y,z,h>.3?.533:.46,.061,undefined,9)
  for(let j=0;j<13;j++){
   const a=j*2.39,b=.095*Math.sqrt(j)
   leaf(g,j%4?c:0xc49127,x+Math.sin(a)*b,y+.61-b*.23,z+Math.cos(a)*b,.162,.169,.153)
  }
 }
 function feast(g,x,z){
  const a=group(g,x,0,z)
  for(let k=-1;k<=1;k++)box(a,k?elm:pine,0,.91,.35*k,3.54,.135,.343)
  for(const s of [-1,1]){
   box(a,elm,0,.48,s*.995,3.38,.123,.36)
   for(const v of [-1,1]){
    box(a,oak,v*1.32,.42,s*.333,.176,.92,.169)
    box(a,oak,v*1.32,.23,s*.995,.186,.48,.204)
    pole(a,0xb79c70,v*1.195,1.146,s*.252,.139,.349,.161)
    pole(a,linen,v*1.195,1.33,s*.252,.149,.032,.141)
   }
  }
  stone(a,linen,0,.99,0,.544,.101,.419)
  stone(a,0xbf6125,0,1.128,0,.432,.207,.28)
 }
 // The crown's roadblock on West Street.
 const fort=group()
 for(let n=0;n<26;n++){
  const z=-58.5+n*.93,h=1.84+r()*.45
  pole(fort,n%2?oak:elm,-78,h/2,z,.33,h,.268,6)
  pole(fort,pine,-78,h+.226,z,.268,.46,.022,6)
  if(n%3===0)beam(fort,oak,[-78,1.25,z],[-77.355,.04,z],.234)
 }
 for(const y of [.41,1.23])box(fort,elm,-77.76,y,-46.8,.18,.252,24.62)
 for(const z of [-55,-47]){
  banner(fort,-77.49,z,4.85,0x243b71,pi/2)
  torch(fort,-76.3,z)
 }
 for(const z of [-49,-51,-53]){
  const a=group(fort,-77.55,1.36,z);a.rotation.y=pi/2
  pole(a,0x293f78,0,0,.102,.724,.218,.724,8).rotation.x=pi/2
  pole(a,gold,0,0,.227,.259,.091,.213,8).rotation.x=pi/2
 }
 sign(fort,-77.6,-51,'KING’S GUARD',5.1,3.41,pi/2,0x263967)
 const tent=group(fort,-72,0,-42)
 box(tent,0x213766,0,1.06,0,4.8,2.1,3.6)
 for(let i=-1;i<=1;i++)for(const s of [-1,1]){
  const roof=box(tent,i?0x344c84:linen,s*1.25,2.26,i*1.27,2.97,.176,1.26)
  roof.rotation.z=-s*.56
 }
 for(const s of [-1,1]){
  box(tent,linen,s*1.54,1.1,-1.826,1.79,2.16,.113)
  barrel(fort,-72+1.66*s,-44.3)
 }
 box(tent,0x251d16,0,1.02,-1.835,1.26,2.04,.116)
 put(fort)
 // The boundary cuts across the narrow end of the pub yard. A pair of
 // red flags can be seen far ahead, before a visitor crosses it.
 const yard=group()
 for(let i=0;i<boundary.south-boundary.north;i++){
  const z=boundary.north+.5+i
  box(yard,0x5f2619,boundary.line,.004,z,.421,.041,.984)
  box(yard,0xe34024,boundary.line,.031,z,.312,.045,.821)
  if(i%2===0)for(const d of [-1,1])box(yard,0xffcb70,boundary.line+.108*d,.033,z,.071,.043,.773)
 }
 for(const z of [-72,-81.4,-92.6])banner(yard,boundary.line+.1,z,3.86,red,-pi/2)
 sign(yard,38,-82.55,'BRAWL',3.65,2.39,pi/4,0x761c1a)
 for(const [x,z] of [[36,-86],[31,-86],[48,-83]])feast(yard,x,z)
 for(const x of [29,38]){
  barrel(yard,x,-72);barrel(yard,x+.758,-71.53)
  flowers(yard,x+.8,1.056,-71.55,12)
 }
 // Hanging gilded crossed keys, with separate bows and wards.
 const plaque=group(yard,27.95,4.04,-72.12)
 plaque.rotation.y=pi
 box(plaque,oak,0,.78,-.52,.111,.154,1.92)
 box(plaque,0x392012,0,0,0,1.58,1.51,.173)
 box(plaque,0x742028,0,0,.085,1.41,1.39,.087)
 for(const s of [-1,1]){
  const k=group(plaque,0,0,.19+s*.04);k.rotation.z=s*.73
  mesh(k,new T.TorusGeometry(.181,.059,5,11),gold,0,.421,0)
  box(k,gold,0,-.153,0,.109,.855,.078)
  box(k,gold,s*.125,-.495,0,.192,.172,.074)
 }
 // A little brewer’s yard with flagstones, bunting, and spilled drinks.
 for(let j=0;j<7;j++)for(let i=0;i<8;i++){
  const dye=pick([0x897761,0x917d69,0x837259,0x83725e])
  box(yard,dye,29+i*1.25+(j%2)*.48,-.049,-82.69-j*.96,1.206,.056,.904)
 }
 const colors=[linen,0x963824,0x29496b,0xcca548]
 for(const x of [28.27,38.72])pole(yard,oak,x,1.97,-89,.071,4.02)
 for(let i=0;i<15;i++){
  const height=n=>3.94-Math.sin(pi*n/15)*.59
  const x=28.27+i*.697
  beam(yard,oak,[x,height(i),-89],[x+.697,height(i+1),-89],.042)
  pole(yard,colors[i%4],x+.335,height(i+.5)-.27,-89,.025,.52,.281,4).scale.z=.172
 }
 for(const x of [26,50]){
  const z=x===26?-73:-93
  for(const s of [-1,1])barrel(yard,x+s*.42,z+.437)
  barrel(yard,x,z-.35)
  flowers(yard,x,1.035,z-.35,21)
 }
 for(let i=0;i<8;i++)flowers(yard,27.7+i*1.55,.059,-91.6,9,.684)
 for(let i=0;i<28;i++){
  const t=r()*pi*2,d=Math.sqrt(r())*5.36
  leaf(yard,pick([0x776038,0x866b3b,0x725926]),46+Math.sin(t)*d,-.076,-80.5+Math.cos(t)*d,1.17,.029+r()*.02,.64)
 }
 for(const [x,z] of [[35,-81],[50,-75],[42,-83]]){
  const tank=group(yard,x,.163,z);tank.rotation.z=pi/2;tank.rotation.y=r()*pi
  pole(tank,elm,0,0,0,.151,.44,.173)
  for(const h of [-.164,.164])pole(tank,iron,0,h,0,.179,.063)
  box(tank,elm,0,0,.202,.084,.173,.124)
  for(let i=0;i<5;i++)leaf(yard,0xb89c54,x+r()-.1,.002,z+r()*.29,.131,.014,.101)
 }
 put(yard)
 // Portlands Alley and a second-hand goods fair between the stables and mill.
 const fair=group()
 for(const x of [-43.25,-38.81])for(let i=0;i<5;i++){
  const z=-43.7+i*2.05
  if(i%2===0)flowers(fair,x,.066,z,9,.329)
  stone(fair,i%2?0x576127:0x485621,x,.283,z, .52,.621,1.22)
 }
 sign(fair,-41,-44.35,'PORTLANDS ALLEY',4.53,3.61)
 sign(fair,-33,1.37,'HORSE FAIR',4.87,3.45)
 for(const x of [-43.5,-38.5])torch(fair,x,-44.97)
 for(const [x,z] of [[-36,-24],[-41.5,-24],[-30,-14],[-27,-14],[-30,-2],[-38,-29],[-23,-24],[-42,-5]])barrel(fair,x,z)
 rack(fair,-38,-15)
 rack(fair,0,150)
 rack(fair,56,17)
 rack(fair,50,20)
 put(fair)
 for(const [i,[x,z,c]] of pitches.entries()){
  const a=group(),b=group(a);if(z>-16)b.rotation.y=pi
  for(const side of [-1,1])for(const end of [-1,1]){
   box(b,oak,side*2.07,1.52,end*1.15,.122,3.14,.135)
   box(b,elm,0,1.016,end*.81,4.53,.168,.363)
  }
  box(b,oak,0,.505,.72,4.41,1,.47)
  box(b,pine,0,1.025,.55,4.55,.14,1.31)
  for(let j=-4;j<=4;j++){
   const dye=j%2?c:linen
   for(const d of [-1,1])box(b,dye,j*.526,3.27,d*.77,.523,.132,1.736).rotation.x=d*.458
   box(b,dye,j*.526,2.69,1.495,.521,.401,.096)
  }
  if(i%2===0)for(let j=-1;j<=1;j++)basket(b,1.35*j,.54,j?red:0x799533,1.1)
  else for(let j=-2;j<=2;j++){
   for(let k=0;k<3;k++)box(b,[0xac4324,0xd1a449,0x3e6682,0x4c6351,0x8b567c][(j+2+k)%5],j*.812,1.19+k*.192,.56,.728,.159,.91)
  }
  const stand=put(a,x,z,2.34,1.54,3.72)
  link(stand,actors.find(v=>v.job==='market'&&v.x<0&&(v.z< -16)===(z< -16)))
 }
 for(const [x,z,rot] of parked){
  // The horse breathes and flicks its tail even while the cart is parked.
  const g=makeCart(),anchor=new T.Object3D()
  for(const z of [-1.96,.45]){
   const shade=new T.Mesh(new T.CircleGeometry(1,10),new T.MeshBasicMaterial({color:0x201e12,opacity:.261,transparent:true,depthWrite:false}))
   shade.rotation.x=-pi/2;shade.position.set(0,.026,z);shade.scale.set(.94,1.29,1);g.add(shade)
  }
  anchor.add(g);anchor.position.set(x,.004,z);anchor.rotation.y=rot;scene.add(anchor)
  crew.push({anchor,g,x,z})
 }
 // Apple trees have grafted trunks, lower boughs and red fruit.
 for(const [x,z] of orchard){
  const a=group()
  pole(a,oak,0,.85,0,.256,1.8,.142,7)
  const phase=r()*pi
  for(let j=0;j<4;j++){
   const t=phase+j*pi/2,u=.775*Math.sin(t),v=.775*Math.cos(t),h=1.96+r()*.43
   beam(a,oak,[0,1.013,0],[u,h,v],.158)
   stone(a,j%2?0x657724:0x546424,u,h,v,1.04,1.027,1.038)
   for(let k=0;k<4;k++){
    const s=t+k*.61-.97
    leaf(a,k?0xa82e16:0xd35e11,u+.894*Math.sin(s),h+r()*.54-.39,v+.894*Math.cos(s),.15,.17,.15)
   }
  }
  stone(a,0x78872e,0,3.042,0,1.26,1.123,1.323)
  put(a,x,z,1.42,1.42,3.9)
 }
 const press=group()
 for(const s of [-1,1]){
  box(press,oak,s*1.06,1.41,0,.221,2.84,.26)
  box(press,oak,s*1.06,.165,0,.271,.313,1.81)
 }
 box(press,elm,0,2.615,0,2.64,.308,.32)
 pole(press,iron,0,2.35,0,.137,2.48)
 box(press,oak,0,3.42,0,1.79,.138,.136)
 for(let i=0;i<20;i++){
  const a=pi*.1*i
  box(press,i%2?elm:pine,.881*Math.sin(a),.701,.881*Math.cos(a),.241,1.212,.114).rotation.y=a
 }
 for(const y of [.35,1.065])pole(press,iron,0,y,0,.963,.123,.963,14)
 pole(press,red,0,1.267,0,.841,.13)
 pole(press,oak,0,1.537,0,.856,.205)
 for(let i=0;i<3;i++)basket(press,-1.49+i*.13,-.82+i*.76)
 link(put(press,63,38,1.86,1.23,3.53),actors.find(a=>a.job==='orchard'))
 const field=group()
 for(const x of [51.5,52.4])for(const z of [36.5,37.42])barrel(field,x,z)
 basket(field,52,36.98,red,.94)
 sign(field,60.1,34.07,'CIDER ORCHARD',4.91,3.42,0,0x40531c)
 for(const [x,z] of [[57,34],[63,34],[58,53],[64,53]])flowers(field,x,.048,z,21,.747)
 for(const x of [49,52,55,58])for(const z of [8,15,21,24]){
  for(let j=0;j<5;j++)box(field,0xb09746,x+r()*1.3,.011,z+r()*.83,.192,.023,.042).rotation.y=r()*pi
 }
 // Inverted clinker shells on trestles in Rowing Meadow.
 for(const x of [69,72,75]){
  const a=group(field,x,0,66.2)
  for(const z of [-1.6,1.6])box(a,oak,0,.285,z,1.486,.52,.294)
  for(let j=-5;j<=5;j++){
   const w=.43*(1-(j/5.6)**2)
   box(a,j%2?elm:pine,0,.631,j*.65,w*2,.412,.66)
   box(a,x===72?red:0x285682,0,.859,j*.65,w*1.684,.066,.66)
  }
 }
 put(field)
 const mine=group()
 for(let i=0;i<12;i++){
  const x=r()*5.28-2.64,z=r()*1.34-.72
  stone(mine,pick([0x60594e,0x6d6453,0x736f68]),x,.292,z,1.26,1.44+r()*2.2,1.21)
 }
 box(mine,0x1f1918,0,1.45,1.42,2.88,2.94,.204)
 for(const s of [-1,1]){
  box(mine,oak,s*1.419,1.454,1.646,.342,2.98,.401)
  beam(mine,elm,[s*1.404,1.606,1.648],[s*.567,2.718,1.648],.212)
  torch(mine,s*2.308,1.31)
 }
 box(mine,elm,0,2.887,1.646,3.795,.49,.468)
 for(let i=0;i<5;i++)box(mine,oak,0,i*.512+.3,1.716,2.787,.24,.086).rotation.z=Math.sin(i)*.163
 put(mine,-93,-23,3.62,1.81,3.69)
 const fringe=group()
 for(const [x,z] of [[-80,-29],[-96,-16],[-95,-26],[-76,-8],[-95,-32],[-79,-4],[74,-25],[72,-13],[57,-31]]){
  for(let i=0;i<15;i++){
   const t=pi*i*.74
   stone(fringe,i%2?0x746657:0x62584d,x+Math.sin(t)*(.33+i*.123),.013,z+Math.cos(t)*(.33+i*.123),.168+r()*.391,.22,.355)
  }
 }
 for(const x of [-103,83])for(let z=-57;z<=73;z+=2.76){
  const y=1.16+r()*1.72
  stone(fringe,pick([0x3c551b,0x4b6124,0x5c6627]),x+r()-.5,.47,z,2.114,y,2.58)
 }
 for(let x=-100;x<=-81;x+=2.74)stone(fringe,0x4b6124,x,.491,-36,2.254,1.73+r()*.8,1.859)
 put(fringe)
 return (time,look)=>{
  for(const {anchor,g,x,z} of crew){
   anchor.visible=Math.hypot(x-look.x,z-look.z)<44
   if(anchor.visible)poseCart(g,time+x*.8,0)
  }
 }
}
