import * as THREE from './vendor/three.module.min.js'

// One vertex-coloured mesh per moving part, shared between passing carts.
const cloth = new THREE.MeshLambertMaterial({vertexColors:true, flatShading:true})
const tau = 2*Math.PI, both = [-1,1]
const bay = 0x934626, darkBay = 0x6d311c
const mane = 0x291b18, ink = 0x1e1915, ivory = 0xe9dbb9, harness = 0x3e2418
const gold = 0xd8a140, iron = 0x433f37, leather = 0x553321
const wine = 0x863627, oak = 0x84532a, elm = 0xab713a, timber = 0x53321a
const wheelR = .526, axleZ = -1.952
const cache = new Map(), carts = new WeakMap()

class Model {
  points = []
  colors = []
  faces = []
  color = new THREE.Color()

  point(x,y,z) {
    this.points.push(x,y,z)
    this.colors.push(this.color.r,this.color.g,this.color.b)
  }
  // Polygon sections about an arbitrary axis. Sections give length, two radii
  // and a shift in the two transverse axes. Adjacent sections share vertices.
  loft(c,sections,n=8,axis='y',angle=Math.PI/n) {
    this.color.setHex(c)
    const start=this.points.length/3, end=start+(sections.length-1)*n
    for(const [h,a,b,x=0,y=0] of sections)for(let i=0;i<n;i++) {
      const t=angle+tau*i/n, u=x+a*Math.cos(t), v=y+b*Math.sin(t)
      if(axis==='y') this.point(u,h,v)
      else if(axis==='z') this.point(u,v,h)
      else this.point(h,u,v)
    }
    for(let j=start;j<end;j+=n)for(let i=0;i<n;i++){
      const a=j+i,b=j+(i+1)%n
      if(axis==='y')this.faces.push(a,a+n,b+n,a,b+n,b)
      else this.faces.push(a,b,b+n,a,b+n,a+n)
    }
    for(let i=1;i<n-1;i++){
      if(axis==='y')this.faces.push(start,start+i,start+i+1,end,end+i+1,end+i)
      else this.faces.push(start,start+i+1,start+i,end,end+i,end+i+1)
    }
  }
  box(c,x,y,z,w,h,d){
    const a=w/Math.SQRT2,b=d/Math.SQRT2
    this.loft(c,[[y-h/2,a,b,x,z],[y+h/2,a,b,x,z]],4)
  }
  rod(c,start,end,r,r2=r,n=6) {
    const p=new THREE.Vector3(...start),q=new THREE.Vector3(...end)
    const v=q.clone().sub(p).normalize()
    const turn=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v)
    const first=this.points.length
    this.loft(c,[[0,r,r],[p.distanceTo(q),r2,r2]],n)
    for(let i=first;i<this.points.length;i+=3){
      v.fromArray(this.points,i).applyQuaternion(turn).add(p).toArray(this.points,i)
    }
  }
  rim(c,x,width,inner,outer){
    const n=16,base=this.points.length/3
    this.color.setHex(c)
    for(let i=0;i<n;i++){
      const a=i*tau/n
      for(const [side,r] of [[-1,inner],[-1,outer],[1,outer],[1,inner]])
        this.point(x+side*width/2,r*Math.cos(a),r*Math.sin(a))
    }
    for(let i=0;i<n;i++)for(let j=0;j<4;j++) {
      const a=base+4*i,b=base+4*((i+1)%n),k=(j+1)%4
      this.faces.push(a+j,b+j,b+k,a+j,b+k,a+k)
    }
  }
  geometry(){
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(this.points,3))
    geo.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3))
    geo.setIndex(this.faces)
    geo.computeVertexNormals()
    return geo
  }
}
function piece(parent,key,build,x=0,y=0,z=0) {
  if(!cache.has(key)){
    const model=new Model()
    build(model)
    cache.set(key,model.geometry())
  }
  const mesh=new THREE.Mesh(cache.get(key),cloth)
  mesh.name=key
  mesh.position.set(x,y,z)
  mesh.castShadow=mesh.receiveShadow=true
  parent.add(mesh)
  return mesh
}

function horse(g) {
  // Chestnut cob, with a round barrel, narrow flanks and powerful shoulders.
  g.loft(bay,[[-.374,.129,.19,0,1.235],[-.256,.295,.33,0,1.24],[.018,.369,.401,0,1.21],
    [.306,.362,.355,0,1.185],[.59,.396,.377,0,1.192],[.893,.357,.389,0,1.222],
    [1.12,.286,.311,0,1.221],[1.194,.197,.193,0,1.232]],10,'z')
  g.loft(wine,[[.146,.398,.179,0,1.343],[.777,.418,.191,0,1.345]],8,'z')
  for(const z of [.19,.723])g.loft(0xc89142,[[z-.017,.413,.195,0,1.343],[z+.017,.416,.196,0,1.343]],8,'z')
  g.loft(harness,[[.482,.403,.396,0,1.192],[.586,.414,.409,0,1.192]],10,'z')
  // Padded collar and mirrored hames. The shafts sit just outside the flanks.
  for(const s of both) {
    g.rod(ink,[s*.251,1.565,.88],[s*.349,1.113,1.092],.099,.103)
    g.rod(harness,[s*.349,1.114,1.092],[s*.134,.976,1.142],.102,.085)
    g.rod(gold,[s*.292,1.584,.88],[s*.412,1.119,1.115],.039,.044)
    g.rod(leather,[s*.397,1.213,.503],[s*.422,1.181,-.012],.045,.042,4)
    g.rod(harness,[s*.422,1.181,-.012],[s*.286,1.194,-.263],.041,.039,4)
    g.rod(harness,[s*.294,1.194,-.263],[s*.061,1.248,-.382],.04,.04,4)
    for(const z of [.534,1.091])g.rod(gold,[s*.385,1.21,z],[s*.446,1.21,z],.081,.065,8)
    g.box(gold,s*.347,1.129,.536,.054,.084,.085)
  }
}
function head(g){
  // Neck, poll, muzzle and forelock. Origin at the base of the withers.
  g.loft(bay,[[-.143,.238,.206,0,.082],[.074,.304,.324,0,.057],[.321,.227,.268,0,.132],
    [.578,.166,.228,0,.209],[.732,.141,.174,0,.302]],8)
  g.loft(darkBay,[[.246,.112,.109,0,.729],[.386,.122,.147,0,.656],[.546,.182,.218,0,.474],
    [.721,.175,.192,0,.389],[.834,.124,.144,0,.353]],8)
  g.loft(bay,[[.286,.106,.134,0,.746],[.535,.156,.186,0,.566],[.779,.127,.148,0,.423]],6)
  g.loft(0x513328,[[.171,.091,.106,0,.804],[.228,.14,.141,0,.789],[.35,.122,.139,0,.724]],8)
  g.rod(ivory,[0,.761,.568],[0,.354,.863],.058,.039,5)
  g.rod(ink,[-.11,.202,.843],[.11,.202,.843],.017)
  for(const s of both) {
    g.rod(bay,[s*.091,.784,.335],[s*.137,1.036,.35],.081,.01,5)
    g.rod(0x502723,[s*.105,.85,.394],[s*.134,1.004,.372],.039,.006,4)
    g.rod(ink,[s*.132,.62,.535],[s*.176,.636,.55],.039,.029,6)
    g.box(0xdac29e,s*.179,.648,.552,.009,.011,.014)
    g.rod(ink,[s*.078,.268,.872],[s*.118,.289,.873],.029,.025)
    g.rod(harness,[s*.142,.8,.34],[s*.182,.487,.524],.027,.036,4)
    g.rod(harness,[s*.182,.487,.524],[s*.126,.321,.725],.036,.033,4)
    g.rod(gold,[s*.105,.302,.743],[s*.171,.302,.743],.058,.047,8)
    g.rod(harness,[s*.131,.311,.751],[s*.038,.343,.882],.029,.03,4)
    g.rod(harness,[s*.159,.716,.464],[0,.718,.613],.026,.028,4)
    g.rod(gold,[s*.145,.734,.467],[s*.176,.734,.467],.035,.035)
  }
  g.loft(mane,[[.109,.12,.099,0,-.213],[.448,.136,.105,0,-.085],[.686,.112,.123,0,.039],[.841,.081,.099,0,.26]],6)
  for(let i=0;i<6;i++) {
    const y=.188+i*.108, z=-.192+i*.067
    g.rod(i%2?mane:0x3b241b,[.028,y+.094,z],[.147,y-.138,z-.071],.098,.009,5)
  }
  g.rod(mane,[0,.834,.362],[.037,.685,.607],.117,.01,5)
}
function tail(g){
  g.loft(mane,[[-.929,.061,.041,0,-.198],[-.693,.123,.114,0,-.209],[-.422,.11,.094,0,-.119],[-.181,.119,.127,0,-.092],[0,.079,.081]],7)
  for(const s of both)g.rod(0x3c271c,[s*.061,-.53,-.154],[s*.109,-.867,-.252],.043,.009,4)
}

function leg(g,front,upper,sock) {
  // The bone geometry has unit length along -Y. poseCart scales to each joint.
  if(upper){
    const w=front?.141:.171
    g.loft(front?bay:darkBay,[[-1,.077,.081],[-.744,.078,.099],[-.312,w,w*1.25],[.064,w*1.043,w*1.17],[.352,.087,.141]],7)
  }else{
    g.loft(darkBay,[[-.98,.058,.062],[-.676,.049,.051],[-.317,.059,.063],[-.064,.077,.086],[.106,.07,.07]],6)
    g.loft(sock?ivory:mane,[[-1.056,.061,.063],[-.862,.069,.077],[sock?-.481:-.764,.056,.059]],6)
  }
}
function hoof(g){
  g.loft(0x382a23,[[-.13,.089,.111,0,.033],[-.093,.085,.099,0,.022],[-.017,.067,.075],[.028,.051,.054]],7)
  g.loft(ink,[[-.136,.09,.114,0,.035],[-.111,.09,.114,0,.035]],7)
}

function wheelset(g) {
  // The two spoked wheels are locked to a common axle.
  g.rod(iron,[-.829,0,0],[.829,0,0],.066,.066,8)
  for(const side of both) {
    const x=side*.748
    g.rod(timber,[x-.09,0,0],[x+.09,0,0],.133,.133,10)
    g.rod(gold,[x+side*.086,0,0],[x+side*.124,0,0],.08,.059,8)
    for(let i=0;i<10;i++){
      const a=tau*i/10
      g.rod(elm,[x,0,0],[x,.482*Math.cos(a),.482*Math.sin(a)],.038,.029,4)
    }
    g.rim(oak,x,.093,wheelR-.099,wheelR-.023)
    g.rim(iron,x,.106,wheelR-.023,wheelR)
  }
}
function crate(g,x,y,z,w,h,d) {
  g.box(0x996028,x,y+h/2,z,w,h,d)
  for(const s of both){
    for(const t of both)g.box(timber,x+s*w*.463,y+h*.5,z+t*d*.462,.051,h+.04,.051)
    for(const v of [.047,h-.047]) {
      g.box(elm,x,y+v,z+s*d/2,w,.065,.037)
      g.box(elm,x+s*w/2,y+v,z,.037,.065,d)
    }
    g.rod(0xc48949,[x-w*.44,y+.074,z+s*d*.523],[x+w*.44,y+h-.066,z+s*d*.523],.052,.052,4)
    g.rod(0xc48949,[x+s*w*.529,y+.069,z-d*.431],[x+s*w*.529,y+h-.067,z+d*.431],.051,.051,4)
  }
  g.rod(elm,[x-w*.454,y+h+.021,z-d*.463],[x+w*.454,y+h+.021,z+d*.463],.046,.046,4)
}
function wagon(g) {
  // Slatted wagon with swept-up shafts, footboard, padded bench and cargo.
  g.box(timber,0,.686,-1.939,1.27,.16,1.851)
  g.box(elm,0,.771,-1.952,1.221,.054,1.798)
  for(const s of both){
    const x=s*.581
    for(const z of [-2.782,-2.131,-1.482])g.box(timber,x,.999,z,.081,.681,.083)
    for(let j=0;j<3;j++){
      const y=.817+j*.146
      g.box(j===1?oak:elm,x,y,-2.148,.067,.114,1.448)
      g.box(j===1?oak:elm,0,y,-2.818,1.25,.114,.064)
    }
    g.box(iron,x,1.334,-2.781,.101,.084,.092)
    g.rod(oak,[x,.702,-1.668],[s*.459,1.169,1.104],.062,.056,4)
    for(const z of [.518,1.03])g.rod(iron,[s*.482,1.134+.167*(z-1.03),z-.028],[s*.479,1.144+.167*(z-1.03),z+.04],.078,.078)
    g.rod(gold,[s*.456,1.17,1.084],[s*.454,1.189,1.184],.069,.044,6)
    g.box(timber,s*.422,.947,-1.346,.094,.319,.313)
    g.rod(timber,[s*.423,.688,-1.112],[s*.423,.563,-.836],.043,.043,4)
  }
  g.box(oak,0,.55,-.804,1.078,.067,.268)
  g.box(oak,0,1.087,-1.374,1.237,.109,.412)
  g.box(0x653625,0,1.16,-1.373,1.043,.065,.385)
  crate(g,-.258,.797,-2.396,.477,.583,.686)
  crate(g,.254,.797,-2.38,.467,.484,.668)
  crate(g,-.258,1.414,-2.401,.423,.389,.547)
  for(const s of both){
    const x=s*.258
    g.loft(0xbc9b62,[[.812,.179,.159,x,-1.813],[1.104,.263,.236,x,-1.831],[1.367,.189,.161,x,-1.815],[1.441,.072,.062,x+.035,-1.835],[1.549,.119,.108,x+.033,-1.827]],7)
    g.rod(timber,[x+.032,1.424,-1.834],[x+.034,1.47,-1.834],.086)
  }
}
function driver(g) {
  const coat=0x335743,skin=0xc18a60,hair=0x653e29,pants=0x544634
  g.loft(coat,[[-.031,.207,.185],[.18,.174,.141],[.394,.243,.139,0,.042],[.52,.194,.132,0,.066],[.559,.102,.106,0,.071]])
  g.loft(leather,[[.097,.203,.163],[.167,.191,.157]])
  g.box(gold,0,.137,.16,.099,.063,.022)
  for(const s of both) {
    const x=s*.153
    g.rod(pants,[s*.108,.049,.025],[x,-.018,.384],.133,.103)
    g.rod(pants,[x,-.018,.384],[x,-.283,.418],.108,.084)
    g.rod(harness,[x,-.19,.416],[x,-.527,.444],.097,.069)
    g.rod(leather,[x,-.176,.415],[x,-.24,.42],.105,.103)
    g.box(harness,x,-.548,.505,.147,.114,.261)
    g.rod(coat,[s*.201,.419,.042],[s*.26,.214,.185],.11,.087)
    g.rod(coat,[s*.26,.214,.185],[s*.199,.346,.431],.087,.077)
    g.rod(leather,[s*.217,.31,.375],[s*.191,.356,.446],.089,.079)
    g.rod(0x84502f,[s*.191,.356,.446],[s*.171,.363,.508],.078,.066)
  }
  g.loft(wine,[[.477,.19,.143,0,.073],[.56,.171,.144,0,.073],[.609,.101,.119,0,.086]])
  g.rod(wine,[.111,.532,.162],[.041,.263,.186],.062,.043,4)
  g.loft(skin,[[.569,.079,.073,0,.139],[.663,.135,.13,0,.097],[.794,.138,.131,0,.09],[.877,.118,.117,0,.077]])
  g.loft(hair,[[.568,.106,.083,0,.018],[.715,.146,.11,0,.038],[.806,.151,.133,0,.078]])
  g.loft(hair,[[.482,.043,.071,0,.197],[.635,.129,.106,0,.167],[.673,.129,.088,0,.154]],6)
  for(const s of both) {
    g.box(ink,s*.061,.727,.219,.034,.045,.02)
    g.rod(hair,[s*.019,.771,.222],[s*.11,.772,.189],.013,.018,4)
  }
  g.rod(0xb6754f,[0,.722,.211],[0,.67,.273],.027,.032,5)
  g.loft(0x67472c,[[.804,.248,.251,0,.094],[.842,.237,.241,0,.093],[.862,.156,.169,0,.088],[.991,.139,.128,.018,.062]],10)
  g.loft(wine,[[.86,.163,.169,0,.089],[.911,.156,.163,.008,.077]],10)
  g.rod(gold,[.117,.86,.177],[.228,1.107,-.017],.039,.011,4)
}

// Links are authored down the local Y axis. A single rotation suffices for
// each leg, while the reins run from the driver's gloves to the moving bit.
function legLink(mesh,x,y,z,dy,dz) {
  mesh.position.set(x,y,z)
  mesh.scale.y=Math.hypot(dy,dz)
  mesh.rotation.x=Math.atan2(-dz,-dy)
}
const down=new THREE.Vector3(0,-1,0),v=new THREE.Vector3()
function rein(mesh,x,y,z,X,Y,Z){
  mesh.position.set(x,y,z)
  v.set(X-x,Y-y,Z-z)
  mesh.scale.y=v.length()
  mesh.quaternion.setFromUnitVectors(down,v.normalize())
}

export function makeCart() {
  const g=new THREE.Group()
  g.name='Market cart'
  const body=piece(g,'Chestnut cob',horse)
  const neck=piece(body,'Bridle',head,0,1.241,.89)
  const r={body,neck,legs:[],reins:[],last:null,travel:0,phase:0,
    tail:piece(body,'Tail',tail,0,1.397,-.296),
    wheels:piece(g,'Wheels',wheelset,0,wheelR,axleZ),
    wagon:piece(g,'Wagon',wagon),
    driver:piece(g,'Carter',driver,0,1.213,-1.36)}
  for(const s of both) {
    for(const front of [false,true]) {
      const sock=(s>0)===front
      r.legs.push({s,front,
        upper:piece(g,front?'Shoulder':'Haunch',m=>leg(m,front,true,sock)),
        lower:piece(g,sock?'Stocking':'Cannon',m=>leg(m,front,false,sock)),
        foot:piece(g,'Hoof',hoof)})
    }
    for(let i=0;i<2;i++)r.reins.push(piece(g,'Rein',m=>m.box(mane,0,-.5,0,.024,1,.024)))
  }
  carts.set(g,r)
  poseCart(g,0,0)
  r.last=null
  return g
}

export function poseCart(g,timeSeconds,speed=2.5) {
  const r=carts.get(g)
  if(!r)return
  const t=timeSeconds
  const move=Math.min(1,Math.abs(speed)/1.25)
  const stride=1.72*move
  if(r.last!==null&&move){
    const distance=(t-r.last)*speed
    r.travel+=distance
    r.phase=(r.phase+distance/stride)%1
  }
  r.last=t
  const phase=r.phase,beat=tau*phase
  const bob=move*.029*Math.cos(2*beat+.46)+(1-move)*.009*Math.sin(t*2.35)
  r.body.position.y=bob
  r.neck.rotation.x=.058*move*Math.sin(beat*2-.25)+.032*Math.sin(t*1.57)
  r.neck.rotation.y=(1-move)*.104*Math.sin(t*1.31)
  r.tail.rotation.z=.214*Math.sin(t*3.39)+move*.112*Math.sin(beat)
  r.tail.rotation.x=.073+.048*Math.sin(t*2.1)+move*(.061+.071*Math.sin(beat*2))
  r.wheels.rotation.x=(r.travel/wheelR)%tau
  r.wagon.position.y=move*.008*Math.sin(beat*3)
  r.driver.position.y=1.213+r.wagon.position.y
  r.driver.rotation.x=move*.037*Math.sin(beat*2-.38)+.009*Math.sin(t*2.11)
  const a=r.driver.rotation.x
  let i=0
  for(const s of both) {
    const handY=r.driver.position.y+.363*Math.cos(a)-.508*Math.sin(a)
    const handZ=-1.36+.363*Math.sin(a)+.508*Math.cos(a)
    const x=s*.354,y=1.432+bob,z=.593
    rein(r.reins[i++],s*.171,handY,handZ,x,y,z)
    v.set(s*.16,.302,.743).applyQuaternion(r.neck.quaternion).add(r.neck.position)
    rein(r.reins[i++],x,y,z,v.x,v.y+bob,v.z)
  }
  for(const {s,front,upper,lower,foot} of r.legs){
    // Diagonal pairs alternate. During stance the hoof is stationary in world
    // space; in flight the hoof accelerates through and the knee folds.
    const u=(phase+1+((s>0)===front ? .5 : 0))%1
    const swing=Math.max(0,(u-.45)/.55)
    const lift=move*Math.sin(Math.PI*swing)**2
    const reach=stride*(u<.45?.225-u:.45*swing-.225-Math.sin(tau*swing)/tau)
    const x=s*(front?.203:.213),y=1.058+bob,z=front?.91:0
    const dy=.136+.201*lift-y,dz=reach+(front?.039:-.047)
    const dist=Math.hypot(dy,dz)
    const length=front?.478:.507
    const bend=(front?1:-1)*Math.sqrt(Math.max(.003,length*length-dist*dist*.25))
    const ky=.5*dy+bend*dz/dist,kz=.5*dz-bend*dy/dist
    legLink(upper,x,y,z,ky,kz)
    legLink(lower,x,y+ky,z+kz,dy-ky,dz-kz)
    foot.position.set(x,y+dy,z+dz)
    foot.rotation.x=lift*(.41+.266*Math.cos(Math.PI*swing))
  }
}
