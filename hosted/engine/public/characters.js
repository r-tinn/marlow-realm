import * as THREE from './vendor/three.module.min.js'
import {stroke,grip} from './river.js'
import { dragon, flame, demon, poseBeast } from './beasts.js'

// Coordinates in each part are relative to its joint. All the rigid pieces of
// an actor share a single skinned mesh, including the face and costume details.
const cloth = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })
const gold = 0xcb9b38, bronze = 0x854d23, steel = 0xbcc0bc, iron = 0x686e7c
const ink = 0x211c18, belt = 0x3c291a, leather = 0x774627, ivory = 0xd8c79c
const shade = (color, amount) => new THREE.Color(color).multiplyScalar(amount).getHex()
const tau = Math.PI * 2

export class Sculpt {
  vertices = []
  colors = []
  joints = []
  weights = []
  bones = []
  origin = [0, 0, 0]
  index = -1

  joint(parent, x = 0, y = 0, z = 0) {
    const b = new THREE.Bone()
    b.position.set(x, y, z)
    parent?.add(b)
    const [u, v, w] = parent?.userData.origin || [0, 0, 0]
    b.userData.origin = [x + u, y + v, z + w]
    this.bones.push(b)
    this.use(b)
    return b
  }

  use(b) {
    this.origin = b.userData.origin
    this.index = this.bones.indexOf(b)
  }

  triangle(rgb, a, d, e) {
    const [x,y,z] = this.origin
    for (const p of [a, d, e]) {
      this.vertices.push(x + p[0], y + p[1], z + p[2])
      this.colors.push(Math.round(255*rgb.r), Math.round(255*rgb.g), Math.round(255*rgb.b))
      if (this.index >= 0) {
        this.joints.push(this.index, 0, 0, 0)
        this.weights.push(1, 0, 0, 0)
      }
    }
  }

  membrane(color, a, b, c) {
    const rgb = new THREE.Color(color)
    this.triangle(rgb,a,b,c)
    this.triangle(rgb,a,c,b)
  }

  // Lofts use rings ordered clockwise as seen from the positive end.
  loft(color, rings) {
    const rgb = new THREE.Color(color)
    const tri = (a, d, e) => this.triangle(rgb,a,d,e)
    const n = rings[0].length
    const last = rings[rings.length - 1]
    for (let j = 1; j < n - 1; j++) {
      tri(rings[0][0], rings[0][j], rings[0][j + 1])
      tri(last[0], last[j + 1], last[j])
    }
    for (let row = 1; row < rings.length; row++) {
      const lo = rings[row - 1], hi = rings[row]
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n
        tri(lo[i], hi[i], hi[k])
        tri(lo[i], hi[k], lo[k])
      }
    }
  }

  // Each cross section gives height, half-width, half-depth and optional x,z.
  lathe(color, sections, n = 8) {
    const step = tau / n
    const radius = 1 / Math.cos(step / 2)
    this.loft(color, sections.map(([h, w, d, x = 0, z = 0]) =>
      Array.from({ length: n }, (_, j) => {
        const a = step * (j + .5)
        return [x + Math.cos(a) * w * radius, h, z + Math.sin(a) * d * radius]
      })))
  }

  box(c, x, y, z, w, h, d) {
    this.lathe(c, [[y - h/2, w/2, d/2, x, z], [y + h/2, w/2, d/2, x, z]], 4)
  }

  bead(c, x, y, z, w, h, d, n = 5) {
    this.lathe(c, [[y - h, w*.5, d*.5, x, z], [y - h*.3, w, d, x, z],
      [y + h*.35, w, d, x, z], [y + h, w*.5, d*.5, x, z]], n)
  }

  rod(c, a, b, r, end = r, n = 5) {
    const v = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).normalize()
    const u = new THREE.Vector3(0, 0, 1)
    if (Math.abs(v.z) > .95) u.set(0, 1, 0)
    const x = new THREE.Vector3().crossVectors(v, u).normalize()
    const z = new THREE.Vector3().crossVectors(x, v)
    this.loft(c, [a, b].map(([px, py, pz], idx) => Array.from({ length: n }, (_, j) => {
      const radius = idx === 0 ? r : end
      const u = radius * Math.cos(j * tau / n), w = radius * Math.sin(j * tau / n)
      return [px + x.x*u + z.x*w, py + x.y*u + z.y*w, pz + x.z*u + z.z*w]
    })))
  }

  geometry() {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.vertices, 3))
    geo.setAttribute('color', new THREE.Uint8BufferAttribute(this.colors, 3, true))
    if (this.joints.length) {
      geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.joints, 4))
      geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.weights, 4))
    }
    geo.computeVertexNormals()
    return geo
  }

  rig(radius=2) {
    const mesh = new THREE.SkinnedMesh(this.geometry(), cloth)
    mesh.add(this.bones[0])
    mesh.bind(new THREE.Skeleton(this.bones))
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), radius)
    return mesh
  }
}

const items = new Map()
const flameMaterial = new THREE.MeshBasicMaterial({vertexColors:true})
let flameGeometry
const both = [-1, 1]
const wood = 0x67421e
const ash = 0x93643a
const midnight = 0x202035
const brass = 0x957247
const mail = 0x6a7281
const bone = 0xc7b99b
const linen = 0xddd4bb
const shoe = 0x282625

// Shared silhouettes are deliberately broad enough to survive a 50 pixel
// full-body view. The grip of every prop is its local origin.
function prop(id) {
  if (items.has(id)) return items.get(id)
  const g = new Sculpt()
  if (id.startsWith('sword') || id === 'sabre' || id === 'shiv') {
    const tier = Number(id[5]) || 0
    const short = id === 'shiv'
    const h = short ? .48 : .95 + tier*.065
    const bend = id === 'sabre' ? -.17 : 0
    const base = [iron,0xa96a3b,steel][tier], trim = tier === 2 ? gold : bronze
    const w = short ? .044 : .072
    g.rod(belt,[0,-.17,0],[0,.128,0],.039)
    g.lathe(base,[[.11,w,.021],[h*.76,w*.87,.019],[h,.001,.001,bend]],4)
    for (const s of both) {
      g.rod(tier===1 ? 0xdfa461 : 0xd1d4ce,[s*w,.12,0],[s*w*.87,h*.76,0],.012,.013,4)
      g.rod(trim,[0,.109,0],[s*(short?.09:.165),.143,0],.034,.022,4)
    }
    g.box(trim,0,-.145,0,.082,.068,.07)
    if (bend) g.rod(trim,[-.16,.145,0],[-.038,-.135,0],.022)
  } else if (id === 'bell') {
    g.rod(belt,[0,-.57,0],[0,1.02,0],.044)
    g.lathe(brass,[[.444,.202,.202],[.498,.159,.159],[.763,.109,.109],[.841,.08,.08]])
    g.lathe(gold,[[.407,.227,.227],[.475,.203,.203]])
    g.lathe(gold,[[.63,.151,.151],[.67,.147,.147]])
    g.bead(bronze,0,.37,0,.067,.077,.067)
    g.rod(0x802524,[0,.864,0],[0,1.05,0],.066,.028)
  } else if (id === 'chop' || id === 'mine' || id === 'hammer') {
    const pick = id === 'mine', smith = id === 'hammer'
    const h = pick ? .8 : smith ? .44 : .63
    g.rod(wood,[0,-.21,0],[0,h+.086,0],.042,.038)
    g.box(iron,0,h,0,.13,.137,smith?.346:.153)
    if (pick) {
      for (const s of both) {
        g.rod(iron,[0,h,0],[0,h-.065,s*.21],.081,.059,4)
        g.rod(steel,[0,h-.065,s*.21],[0,h-.22,s*.39],.062,.006,4)
      }
    } else if (!smith) {
      g.lathe(iron,[[.397,.03,.067,0,.207],[.536,.047,.171,0,.115],[.69,.048,.172,0,.117],[.735,.02,.08,0,.18]],4)
      g.lathe(steel,[[.397,.028,.034,0,.263],[.579,.029,.039,0,.275],[.731,.026,.032,0,.252]],4)
    }
  } else if (id === 'cast' || id === 'curse') {
    g.rod(wood,[0,-.92,0],[0,.82,0],.043,.049)
    g.rod(brass,[0,.796,0],[0,.919,0],.069,.055)
    const jewel = id==='cast' ? 0x49b6c4 : 0x962639
    g.bead(jewel,0,.978,0,.113,.124,.113,6)
    for (const s of both) g.rod(brass,[0,.831,0],[s*.14,.986,0],.043,.013)
  } else if (id === 'pike' || id === 'fork') {
    g.rod(wood,[0,-.913,0],[0,1.025,0],.036,.039)
    g.rod(iron,[0,.93,0],[0,1.08,0],.056,.059)
    if (id==='pike') {
      g.lathe(steel,[[1.026,.03,.034],[1.129,.098,.047],[1.365,.004,.004]],4)
      g.rod(steel,[0,1.13,0],[0,1.38,0],.053,.004,4)
    } else {
      g.box(iron,0,.971,0,.31,.043,.039)
      for (const x of [-.134,0,.134]) g.rod(iron,[x,.97,0],[x,1.286,0],.021,.009)
    }
  } else if (id === 'club') {
    g.lathe(wood,[[-.24,.067,.052],[.25,.065,.059],[.67,.148,.142,.019],[.927,.133,.119,.047]],6)
    for (const h of [.602,.828]) g.lathe(0x514d45,[[h,.154,.155,.029],[h+.054,.154,.15,.029]],6)
    for(const s of both)g.rod(wood,[s*.089,.72,0],[s*.207,.805,.059],.067,.046)
  } else if (id === 'fish') {
    g.rod(wood,[0,-.217,0],[0,1.88,0],.038,.017)
    g.rod(ash,[0,1.88,0],[0,2.38,.074],.018,.011)
    g.rod(0xcbbf96,[0,2.38,.074],[0,1.52,1.893],.01,.012,4)
    g.bead(0xc8391e,0,1.52,1.893,.058,.081,.058)
  } else if (id === 'bury') {
    g.rod(ivory,[-.169,0,0],[.169,0,0],.036)
    for(const s of both)for(const d of both)g.bead(ivory,s*.168,.036*d,0,.044,.045,.045,4)
  } else if (id === 'eat' || id === 'bake') {
    g.bead(0xb67533,0,.071,0,.114,.105,.18)
    for(const z of [-.08,0,.08])g.box(0xd1a053,0,.168,z,.087,.013,.028)
  } else if (id === 'cook') {
    g.rod(ink,[0,0,0],[0,0,.356],.031)
    g.lathe(0x363330,[[-.011,.168,.168,0,.454],[.069,.214,.214,0,.454]])
    g.bead(0x986436,0,.079,.454,.157,.041,.09)
  } else if (id === 'fire') {
    g.rod(wood,[0,-.1,0],[0,.309,0],.038,.049)
    g.rod(0xbb4816,[0,.25,0],[0,.531,.017],.087,.009)
  } else if (id === 'count') {
    for(let i=0;i<4;i++){
      const x=i%2*.017
      g.lathe(i%2?0xefbc2e:0xc38d1f,[[.048+i*.028,.076,.076,x],[.077+i*.028,.076,.076,x]])
    }
  } else if (id === 'harvest') {
    g.rod(wood,[0,-.101,0],[0,.307,0],.036)
    g.rod(iron,[0,.27,0],[0,.459,.021],.064,.045)
    g.rod(steel,[0,.459,.021],[0,.524,.146],.046,.043)
    g.rod(steel,[0,.524,.146],[0,.481,.316],.043,.031)
    g.rod(steel,[0,.481,.316],[0,.326,.383],.031,.003)
  } else if (id === 'shield1' || id === 'shield2') {
    const rare = id==='shield2'
    for (const [c,x,w] of [[rare ? gold : iron,.094,.247],[rare ? 0x77231c : 0x82441e,.115,.211]]) {
      g.lathe(c,[[-w*1.52,.022,.021,x],[-w*.38,.026,w,x],[w*.996,.027,w,x],[w*1.13,.027,w*.31,x]],4)
    }
    g.bead(rare?gold:brass,.145,0,0,.049,.097,.097)
  } else if (id === 'helm1' || id === 'helm2') {
    const rare = id==='helm2'
    g.lathe(rare ? mail : 0x94542e,[[.184,.172,.181],[.306,.17,.178],[.384,.122,.135],[.402,.031,.035]])
    g.lathe(rare ? gold : 0xb88452,[[.183,.171,.171],[.223,.167,.165]])
    g.rod(rare ? gold : brass,[0,.082,.172],[0,.344,.128],.024)
    if (rare) g.rod(0x982e1c,[0,.383,0],[0,.532,-.114],.052,.08)
  }
  const geo=g.geometry()
  items.set(id,geo)
  return geo
}

function socket(parent, y = 0) {
  const mesh = new THREE.Mesh(prop('sword0'), cloth)
  mesh.visible = false
  mesh.position.y = y
  parent.add(mesh)
  return mesh
}
function equip(mesh, id) {
  mesh.visible = Boolean(id)
  if (id) mesh.geometry = prop(id)
}

// Coat, facing, complexion, hair and silhouette.
const costumes = {
  knight:     [0x16676b, 0x9debd9, 0x172b32, ink, 'bald'],
  brawler:    [0x7d3931, brass, 0xc48163, 0x381d19, 'short'],
  player:     [0x18736c, belt, 0xd7986e, 0x4a2d18, 'short'],
  guard:      [0x5c6982, 0xb48c39, 0xb18656, 0x4e3a24, 'beard'],
  priest:     [0x574331, 0xbfa875, 0xc5966c, 0xa39a8b, 'beard'],
  innkeeper:  [0x713221, linen, 0xd4a170, 0x713119, 'beard'],
  wizard:     [0x384581, 0x727cad, 0xb7845a, 0xc9c6ae, 'beard'],
  merchant:   [0x763449, 0xba8952, 0xc0875a, 0x39211d, 'braid'],
  angler:     [0x4c603c, 0xbd9258, 0xd5a36d, 0x935329, 'long'],
  highwayman: [0x312c29, 0x81201e, 0xb68154, 0x281e19, 'long'],
  goblin:     [0x634429, 0x874325, 0x6b963b, 0x3c422d, 'bald'],
  ghoul:      [0x413b4a, 0x655b67, 0x828774, 0x38334c, 'bald'],
  warden:     [0x621f29, 0xb6984a, 0xc1b48f, 0x291e34, 'bald'],
  skeleton:   [0x342c28, 0x94573e, bone, 0x412c23, 'bald'],
  giant:      [0x51341e, 0x84613c, 0xb17a4f, 0x523018, 'bald'],
  farmer:     [0x90885d, 0x84542c, 0xbe8458, 0x664326, 'beard'],
  baker:      [0x8e452a, linen, 0xd3a772, 0x653317, 'short'],
  miner:      [0x56514a, 0xc18a38, 0xaa7345, 0x2d2119, 'beard'],
  woodcutter: [0x864028, 0x392c1f, 0xce8762, 0x8b441e, 'beard'],
  banker:     [0x45335b, 0xc19948, 0xba835a, 0x9f907a, 'short'],
  darkmage:   [0x302a37, 0x61242d, 0x3a2e29, ink, 'bald']
}
const townsfolk = new Map([
  ['Ned Knuckles', [0x56693e, gold, 0x9a5d48, 0x331d17, 'beard']],
  ['Bess the Bold', [0x864362, linen, 0xb47642, 0xb04b24, 'braid']],
  ['Bill the Barrel', [0x304050, linen, 0xe7a37a, 0x543322, 'bald']],
  ['Sergeant Hart', [0x263e72, gold, 0xc59269, 0x3b2420, 'beard']],
  ['The Oarsman', [0x571e25, gold, 0xcd9271, 0x51311d, 'beard']],
  ['Cecily Presswell', [0x6a4236, gold, 0xb8775c, 0x7c2d1f, 'braid']],
  ['Bess Flint', [0x42495b, bronze, 0xd6956f, 0x713119, 'braid']],
  ['Molly Coppice', [0x536e3c, 0x303b1e, 0xaf7347, 0x301b14, 'long']],
  ['Ned the Collector', [0x25445d, gold, 0xa36943, 0x331e14, 'beard']],
  ['Elsie Spender', [0x8c4a31, gold, 0xd09d72, 0xb19a74, 'long']],
  ['Jasper the Factor', [0x345041, gold, 0x98603f, 0x281710, 'beard']],
  ['Town crier', [0x773938, gold, 0xce9368, 0x854628, 'short']],
  ['Bridge watch', [0x345854, gold, 0xb5714d, 0x3c2a22, 'beard']],
  ['Tess the Smith', [0x404550, bronze, 0xb57b52, 0x422321, 'braid']],
  ['Mara the Factor', [0x51426b, 0xb78544, 0xb96f43, 0x311f16, 'long']],
  ['Edwin Fairprice', [0x64692d, 0x958354, 0xc98e52, 0xa59575, 'beard']],
  ['Jory of Spittal', [0x45617c, 0xb78544, 0xd19156, 0x753315, 'short']],
  ['Sainsbury’s', [0xa44f16, gold, 0xba7148, 0x39211d, 'short']],
  ['The Coach', [0x65303b, gold, 0xce8356, 0x53342c, 'beard']],
  ['The Ivy Marlow Garden', [0x305343, gold, 0xca9964, 0x774227, 'braid']],
  ['The Old Brewery', [0x4c6059, gold, 0xde9b6c, 0xbba284, 'beard']],
  ['The Chequers', [0x9c3827, gold, 0xaf7347, 0x382720, 'long']],
  ['Churchill Tap', [0x403541, gold, 0xd5a66c, 0x342633, 'short']],
  ['George & Dragon', [0x274062, gold, 0xb9865a, 0xc99c5a, 'braid']]
])
function head(g,r,colors) {
  const {kind:k}=r
  const [coat,trim,skin,hair,cut]=colors
  const goblin=k==='goblin', giant=k==='giant', wizard=k==='wizard'
  const undead=k==='skeleton'||k==='ghoul'||k==='warden'
  const bandit=k==='highwayman', dark=k==='darkmage', guard=k==='guard'||k==='knight'
  const shadeSkin=shade(skin,.7)
  const h=r.head=g.joint(r.body,0,.701,goblin?.174:undead?.119:giant?.146:.039)
  g.lathe(skin,[[0,.079,.075,0,.043],[.069,.121,.121,0,.018],[.19,.137,.134],[.279,.119,.118],[.318,.088,.082]])
  if(goblin||giant){
    g.lathe(skin,[[-.032,.107,.079,0,.106],[.063,.139,.128,0,.089],[.109,.117,.127,0,.072]],6)
    g.box(ink,0,.063,.226,.173,.018,.011)
    for(const s of both)g.rod(ivory,[s*.088,.04,.219],[s*.084,.127,.237],.021,.003,4)
  }
  for(const s of both) {
    if(goblin){
      g.rod(skin,[s*.101,.14,-.009],[s*.324,.269,-.11],.074,.003,4)
      g.rod(0x918345,[s*.138,.151,.021],[s*.264,.237,-.064],.034,.006)
    }else if(!undead&&!dark)g.box(shadeSkin,s*.138,.126,.018,.031,.067,.048)
    if(undead||dark){
      g.box(ink,s*.061,.144,.129,.072,.062,.025)
      if(k!=='skeleton')g.box(dark?0xc2523a:0xb6b95d,s*.057,.146,.146,.034,.019,.02)
    }else{
      g.box(goblin?0xe1b726:ink,s*.054,.14,.132,.034,.047,.021)
      const angry=goblin||giant||bandit
      g.rod(angry?shadeSkin:hair,[s*.019,.171,.136],[s*.108,angry?.208:.176,.128],.018,.011,4)
    }
  }
  if(undead){
    g.box(ink,0,.083,.137,.03,.046,.026)
    g.box(ink,0,.044,.138,.143,.029,.021)
    for(let i=-2;i<3;i++)g.box(skin,i*.027,.049,.153,.017,.024,.016)
  }else if(!dark){
    g.rod(shadeSkin,[0,.14,.134],[0,.099,goblin?.251:giant?.228:.174],goblin?.051:.022,goblin?.021:.033)
    if(!goblin&&!giant)g.box(0x71412c,0,.061,.14,.082,.016,.009)
  }
  if(cut!=='bald'&&!guard&&!bandit){
    g.lathe(hair,[[.206,.14,.137,0,-.013],[.286,.146,.148,0,-.012],[.356,.103,.101,0,-.018]])
    g.lathe(hair,[[.056,.117,.06,0,-.083],[.242,.151,.081,0,-.08]],6)
    for(const s of both){
      g.rod(hair,[s*.122,.257,.047],[s*.119,.13,.076],.044,.022,4)
      if(cut==='long'||cut==='braid')g.rod(hair,[s*.118,.218,-.044],[s*.144,-.091,-.127],.079,.066)
    }
    if(!wizard){
      g.rod(hair,[.03,.298,.092],[-.117,.18,.1],.057,.011,4)
      g.rod(hair,[.055,.292,.11],[.094,.193,.111],.053,.014,4)
    }
    if(cut==='braid'){
      for(let j=0;j<4;j++)g.bead(hair,.155+.012*(j%2),.086-.064*j,.041+.029*j,.041,.051,.056)
      g.box(trim,.155,-.157,.151,.058,.035,.057)
    }
  }
  const thick=cut==='beard'||giant
  if(thick||cut==='short'&&k==='player'){
    const d=giant?.096:0
    g.lathe(hair,[[wizard?-.234:thick?-.095:-.02,thick?.049:.035,.033,0,.122+d],[.029,thick?.126:.066,.065,0,.086+d],[.067,thick?.121:.058,.061,0,.085+d]])
    for(const s of both)g.rod(hair,[0,.083,.144+d],[s*(thick?.12:.061),.049,.135+d],.019,.014)
  }
  if(k==='knight'){
    g.lathe(0x1e424a,[[-.024,.144,.158],[.15,.202,.187],[.31,.182,.183],[.41,.091,.102]])
    g.lathe(brass,[[.184,.207,.198],[.227,.205,.199]])
    g.lathe(0x18202d,[[.094,.208,.192],[.172,.212,.194]])
    for(const s of both){
      g.box(0x99fffa,.074*s,.139,.201,.079,.025,.02)
      g.rod(brass,[.154*s,.26,0],[.294*s,.51,-.14],.053,.008)
    }
    for(let i=0;i<7;i++)g.rod(i%2?0x4ab4ac:trim,[0,.36,-.043],[0,.66-i*.043,.086-i*.068],.055,.035)
  }else if(guard){
    g.lathe(mail,[[.179,.162,.174],[.282,.158,.167],[.363,.11,.11],[.391,.039,.037]])
    g.lathe(steel,[[.176,.168,.18],[.211,.169,.177]])
    g.rod(steel,[0,.096,.18],[0,.32,.107],.02)
    g.lathe(iron,[[.031,.163,.098,0,-.05],[.212,.163,.101,0,-.05]])
  }else if(bandit){
    g.lathe(trim,[[0,.121,.112,0,.024],[.11,.144,.143,0,.012]])
    g.lathe(ink,[[.223,.299,.262],[.256,.316,.284],[.267,.169,.169],[.403,.155,.14]])
    g.lathe(trim,[[.278,.172,.177],[.322,.168,.17]])
    g.rod(ivory,[-.14,.28,0],[-.295,.54,-.174],.043,.007)
  }else if(wizard){
    g.lathe(coat,[[.194,.297,.291],[.247,.31,.294],[.259,.177,.177],[.51,.114,.11,-.028],[.703,.01,.01,.083,-.084]])
    g.lathe(trim,[[.275,.18,.18],[.336,.167,.167]])
  }else if(k==='miner'){
    g.lathe(iron,[[.202,.243,.211],[.242,.234,.205],[.303,.165,.168],[.383,.111,.104]])
    g.lathe(belt,[[.241,.185,.184],[.297,.174,.181]])
    g.bead(bronze,0,.276,.181,.074,.071,.044)
    g.bead(0xffdf7c,0,.276,.215,.05,.05,.023)
  }else if(k==='woodcutter'){
    g.lathe(0x485635,[[.218,.167,.171],[.291,.176,.173],[.393,.116,.122,.023],[.427,.053,.069,.089]])
    g.lathe(trim,[[.211,.172,.177],[.266,.173,.18]])
  }else if(k==='banker'){
    g.lathe(coat,[[.227,.195,.184],[.282,.211,.174],[.411,.142,.135,0,-.037]])
    g.lathe(trim,[[.226,.191,.185],[.249,.199,.182]])
    for(const s of both)g.box(brass,s*.055,.117,.141,.091,.012,.017)
  }else if(k==='baker'){
    g.lathe(linen,[[.193,.153,.165],[.277,.158,.165],[.328,.227,.197],[.433,.198,.177],[.452,.137,.129]])
  }else if(k==='farmer'||k==='angler'){
    g.lathe(0xbe9053,[[.19,.266,.246],[.232,.294,.259],[.245,.181,.182],[.363,.158,.168],[.401,.096,.117]])
    g.lathe(belt,[[.242,.179,.176],[.297,.176,.173]])
  }else if(k==='warden'){
    g.lathe(trim,[[.199,.166,.171],[.28,.173,.178]])
    for(let i=0;i<8;i++){
      const x=.148*Math.sin(i*tau/8),z=.15*Math.cos(i*tau/8)
      g.rod(gold,[x,.258,z],[x*1.12,i%2?.38:.468,z*1.12],.051,.004,4)
    }
  }else if(dark||k==='ghoul'){
    g.lathe(coat,[[-.057,.193,.093,0,-.078],[.224,.197,.129,0,-.068],[.259,.185,.183],[.393,.117,.126,0,-.03],[.446,.021,.021,0,-.105]])
    for(const s of both)g.rod(coat,[s*.15,.224,.103],[s*.146,-.072,.083],.061,.053)
  }
}

function torso(g,r,colors) {
  const [coat,trim,skin]=colors
  const {kind:k,robe,apron,smith}=r
  const skeleton=k==='skeleton', goblin=k==='goblin', giant=k==='giant', guard=k==='guard'||k==='knight', ghoul=k==='ghoul'
  const bandit=k==='highwayman', civilian=k==='player'||k==='farmer'||k==='angler'
  r.hip=g.joint(null,0,1.04,0)
  r.body=g.joint(r.hip)
  if(skeleton){
    g.rod(bone,[0,-.081,0],[0,.774,.057],.045,.047)
    g.bead(bone,0,.03,0,.172,.084,.093)
    for(const s of both){
      g.rod(bone,[0,.526,0],[s*.239,.562,0],.039)
      for(let j=0;j<4;j++){
        const y=.223+j*.072,x=s*(.129+j*.021)
        g.rod(bone,[0,y,.128],[x,y+.027,0],.023,.024,4)
        g.rod(bone,[x,y+.027,0],[0,y+.054,-.082],.023,.024,4)
      }
    }
    g.rod(bone,[0,.207,.131],[0,.527,.134],.037)
    return
  }
  const clothColor=giant||goblin?skin:guard?mail:coat
  g.lathe(clothColor,[[-.017,.19,.128],[.16,.152,.108],[.48,.239,.159],[.578,.242,.132],[.663,.108,.103]])
  g.rod(skin,[0,.583,0],[0,.799,goblin||giant?.093:.029],.086,.081,6)
  if(goblin||giant){
    g.lathe(coat,[[-.173,.236,.179],[.089,.181,.129]])
    for(let i=-1;i<=1;i++)g.rod(trim,[i*.143,-.115,.124],[i*.168,-.268+.049*i,.17],.079,.005,4)
    g.rod(belt,[-.214,.566,.124],[.14,.123,.119],.041,.046,4)
    g.rod(belt,[-.214,.566,-.124],[.14,.123,-.119],.041,.046,4)
    if(giant)for(let i=-1;i<=1;i++)g.rod(bone,[i*.067,.451,.16],[i*.092,.371,.176],.024,.007)
  }else if(k==='player'&&r.jerkin){
    // Leave the sleeves and collar in the player's chosen colour.
    g.lathe(0x99512c,[[.064,.194,.137],[.18,.179,.131],[.49,.258,.177],[.57,.252,.153],[.622,.171,.124]])
    g.lathe(belt,[[.065,.199,.141],[.104,.198,.142]])
    for(const s of both){
      g.rod(leather,[s*.157,.601,.102],[s*.066,.422,.181],.038,.031,4)
      g.rod(0x6a371c,[s*.155,.594,-.118],[-s*.087,.14,-.121],.03,.026,4)
      for(let j=0;j<3;j++)g.rod(0xe4b274,[s*.044,.247+j*.059,.153+j*.01],[-s*.044,.285+j*.059,.159+j*.01],.008,.008,4)
    }
    g.box(gold,0,.084,.144,.078,.054,.021)
  }else if(robe){
    g.lathe(coat,[[-.843,.261,.191,0,.018],[-.284,.209,.154],[.136,.16,.122]])
    g.lathe(trim,[[-.862,.272,.2,0,.018],[-.807,.266,.199,0,.019]])
    for(const s of both)g.rod(trim,[s*.095,.606,.107],[0,.388,.166],.018,.016,4)
    if(k==='priest'){
      g.box(gold,0,.342,.178,.031,.161,.019)
      g.box(gold,0,.366,.178,.108,.028,.022)
    }else if(k==='banker'){
      g.lathe(linen,[[.428,.034,.017,0,.162],[.601,.094,.026,0,.108]],4)
      for(let j=0;j<3;j++)g.box(gold,0,.196+.072*j,.14+j*.011,.033,.033,.024)
    }
  }else if(k==='woodcutter'||k==='miner'){
    for(const s of both)g.rod(belt,[s*.135,.606,.127],[s*.103,.084,.093],.029,.026,4)
    if(k==='woodcutter')for(const y of [.191,.32,.443])g.lathe(trim,[[y,.17+(y-.19)*.286,.127+(y-.19)*.134],[y+.033,.18+(y-.19)*.286,.134+(y-.19)*.134]])
    if(k==='miner')g.box(0x392a1b,.133,.085,.12,.143,.162,.065)
  }else if(apron){
    const c=smith?0x4f3023:linen
    g.lathe(c,[[-.449,.23,.184,0,.026],[.116,.168,.142,0,.009]])
    g.lathe(c,[[.063,.139,.021,0,.129],[.508,.13,.022,0,.149]],4)
    for(const s of both)g.rod(c,[s*.106,.473,.155],[s*.104,.634,.067],.027)
  }else if(ghoul){
    for(let j=-2;j<=2;j++)g.rod(coat,[j*.076,0,.085],[j*.082,-.243-j*.029,.152],.066,.007)
  }else if(guard||bandit){
    g.lathe(coat,[[-.249,.243,.169],[.071,.198,.133]])
    g.lathe(trim,[[-.252,.246,.174],[-.219,.245,.173]])
    g.lathe(iron,[[.579,.159,.178],[.643,.166,.172],[.7,.111,.117]])
  }
  if(k==='knight'){
    g.lathe(0x274551,[[.079,.195,.134],[.459,.273,.184],[.547,.256,.168],[.612,.169,.145]])
    for(const s of both){
      g.rod(brass,[s*.22,.502,.123],[0,.236,.18],.029)
      g.rod(coat,[s*.19,.539,.147],[0,.347,.204],.054)
    }
    g.bead(trim,0,.428,.21,.062,.088,.035)
  }
  g.lathe(civilian?0x553821:belt,[[.012,.192,.141],[civilian?.057:.089,.185,.131]])
  if(!civilian)g.box(brass,0,.05,.145,.08,.063,.018)
  if(guard||bandit||k==='warden'||k==='wizard'){
    const cape=r.cape=g.joint(r.body,0,.597,-.123)
    const fabric=guard?(r.name==='Captain Wren'?0x83231d:coat):bandit?0x231e1a:shade(coat,.6)
    g.lathe(fabric,[[-1.147,.281,.026,0,-.135],[-.434,.239,.031,0,-.068],[.025,.201,.026]],4)
    g.lathe(trim,[[-1.161,.284,.029,0,-.137],[-1.105,.28,.029,0,-.135]],4)
    for(const s of both)g.rod(trim,[s*.181,.012,-.01],[s*.279,-1.147,-.151],.013,.018,4)
  }
}

function biped(g,r,colors){
  const [coat,trim,skin]=colors
  const k=r.kind
  const guard=k==='guard'||k==='knight',bandit=k==='highwayman',goblin=k==='goblin',skeleton=k==='skeleton',ghoul=k==='ghoul',giant=k==='giant'
  r.smith=r.name==='Tess the Smith'
  r.robe=['priest','wizard','darkmage','warden','banker'].includes(k)
  r.apron=['innkeeper','merchant','baker'].includes(k)
  torso(g,r,colors)
  head(g,r,colors)
  if(k==='player')r.helm=socket(r.head)
  const bare=goblin||giant||ghoul
  const pants=bare?skin:bandit?0x34302b:guard?0x414458:k==='player'?0x5c472b:0x493a2a
  for(const s of both){
    const leg=g.joint(r.hip,s*.098,.005,0)
    if(skeleton)g.rod(skin,[0,.02,0],[0,-.459,0],.044,.029)
    else g.lathe(pants,[[-.482,.076,.084],[-.186,.097,.113],[.051,.102,.107]],6)
    const knee=g.joint(leg,0,-.46,0)
    if(skeleton){
      g.bead(skin,0,0,0,.056,.064,.067)
      for(const x of [-.023,.023])g.rod(skin,[x,0,0],[x,-.467,0],.023,.019,4)
      g.bead(skin,0,-.508,.052,.082,.078,.161)
    }else{
      g.lathe(guard?iron:pants,[[-.426,.068,.07],[-.146,.092,.091],[.029,.079,.088]],6)
      const c=ghoul?skin:guard||bandit||goblin||giant?belt:shoe
      g.lathe(c,[[-.525,.076,.082],[-.4,.067,.071],[guard?-.273:-.36,.081,.088]],6)
      g.lathe(c,[[-.581,.091,.143,0,.069],[-.492,.09,.13,0,.064],[-.448,.073,.081,0,.017]])
      if(guard)g.lathe(steel,[[-.126,.101,.099],[-.048,.088,.097]],6)
    }
    const arm=g.joint(r.body,s*.254,.549,0)
    if(skeleton){
      g.bead(skin,0,0,0,.076,.076,.072)
      g.rod(skin,[0,0,0],[0,-.325,0],.041,.035)
    }else{
      const sleeve=giant||goblin||k==='miner'?skin:r.apron?linen:guard?mail:coat
      g.lathe(sleeve,[[-.211,.096,.097],[-.056,.112,.118],[.062,.081,.08],[.083,.054,.047]],6)
      g.lathe(guard?steel:r.robe||bandit?coat:skin,[[-.355,.068,.071],[-.162,.08,.082]],6)
      if(k==='woodcutter')g.lathe(trim,[[-.217,.1,.102],[-.161,.107,.108]],6)
      if(guard||giant||k==='warden'||goblin&&s<0){
        const metal=bare?leather:guard?mail:iron
        g.lathe(metal,[[-.12,.121,.132],[.023,.117,.126],[.093,.079,.081]],6)
        g.lathe(trim,[[-.128,.128,.139],[-.091,.127,.138]],6)
      }
    }
    const elbow=g.joint(arm,0,-.323,0)
    if(skeleton)for(const x of [-.025,.025])g.rod(skin,[x,0,0],[x,-.282,0],.023,.02,4)
    else{
      const cloth=r.robe||bandit?coat:guard?steel:skin
      g.lathe(cloth,[[-.28,r.robe?.118:.05,r.robe?.119:.054],[-.059,.078,.078],[.019,.064,.069]],6)
      if(giant||bandit||guard||r.robe){
        g.lathe(giant||bandit?belt:trim,[[-.269,r.robe?.123:.075,r.robe?.124:.079],[-.204,r.robe?.112:.083,r.robe?.114:.09]],6)
      }
    }
    if(k==='brawler'){
      g.lathe(linen,[[-.313,.084,.093],[-.182,.082,.08]],6)
      g.bead(skin,0,-.339,.04,.087,.109,.089)
    }
    const fist=guard||bandit?belt:skin
    g.lathe(fist,[[-.408,.056,.051],[-.292,.063,.074],[-.244,.052,.05]],6)
    g.box(fist,-s*.041,-.304,.066,.048,.077,.045)
    if(ghoul)for(let j=-1;j<=1;j++)g.rod(ivory,[j*.041,-.38,0],[j*.053,-.537,.083],.028,.004,4)
    r.limbs.push({s,leg,knee,arm,elbow})
    if(s<0)r.hand=socket(elbow,-.325)
    else if(k==='player')r.shield=socket(elbow,-.204)
    else if(k==='banker'||k==='merchant')r.ledger=socket(elbow,-.325)
  }
}
function animal(g,r) {
  const k=r.kind, duck=k==='duck', hen=k==='hen', bird=duck||hen,cow=k==='cow'
  const wool=0xd4cbb6,patch=0x493423,orange=0xc4812b
  const shoulder=duck?.208:hen?.304:cow?1.014:.71
  const body=r.hip=g.joint(null,0,shoulder,0)
  if(bird){
    const c=hen?linen:0x958876
    g.lathe(c,[[-.156,.116,.198],[.002,.177,.305],[.114,.144,.247,0,.044]],6)
    g.rod(hen?linen:patch,[0,.02,-.149],[0,hen?.291:.114,-.411],.117,.039)
    for(const s of both){
      g.bead(hen?0xbca888:0x5c5148,s*.14,.021,-.021,.067,.111,.214)
      if(!hen)g.bead(0x414763,s*.194,.01,-.109,.021,.047,.093)
    }
    const lift=hen?.234:.13
    g.rod(hen?wool:0x793d25,[0,0,.117],[0,lift,.211],.131,.088)
    r.head=g.joint(body,0,lift,.206)
    g.bead(hen?wool:0x1e5938,0,.081,.013,.105,.119,.133,6)
    g.rod(orange,[0,.051,.106],[0,.03,hen?.221:.309],.061,hen?.012:.038)
    if(hen){
      g.lathe(0x982c1d,[[.146,.029,.094],[.249,.025,.068],[.267,.012,.043]],4)
      g.bead(0x9d3021,0,-.013,.111,.034,.071,.044)
    }
    for(const s of both)g.box(ink,s*.091,.108,.071,.022,.035,.038)
  }else if(cow){
    g.lathe(wool,[[-.346,.219,.511],[-.197,.34,.741],[.231,.326,.761],[.402,.204,.62]])
    g.bead(patch,.01,.056,-.377,.398,.38,.38,8)
    g.bead(patch,-.247,.184,.174,.153,.245,.242)
    g.bead(patch,.29,.087,.344,.114,.211,.174)
    g.rod(wool,[0,.11,.52],[0,.19,.903],.329,.219,6)
    r.tail=g.joint(body,0,.195,-.718)
    g.rod(wool,[0,0,0],[0,-.647,-.073],.031,.026)
    g.bead(patch,0,-.684,-.079,.054,.143,.054)
    r.head=g.joint(body,0,.163,.757)
    g.lathe(wool,[[-.231,.167,.134,0,.396],[-.082,.199,.267,0,.269],[.177,.23,.218,0,.167],[.303,.143,.15,0,.143]])
    g.bead(patch,.129,.117,.211,.126,.176,.198)
    g.bead(0xb37261,0,-.161,.49,.204,.13,.138,6)
    for(const s of both){
      g.rod(patch,[s*.199,.135,.104],[s*.408,.166,.081],.082,.044)
      g.rod(ivory,[s*.146,.224,.128],[s*.273,.408,.096],.064,.007)
      g.box(ink,s*.167,.094,.367,.043,.063,.071)
      g.box(ink,s*.092,-.132,.61,.039,.037,.021)
    }
  }else{
    g.lathe(wool,[[-.267,.205,.384],[.067,.32,.501],[.266,.214,.421]],6)
    for(let i=-1;i<=1;i++){
      for(const s of both)g.bead(wool,s*.211,.047,i*.235,.133,.207,.241)
      g.bead(wool,0,.19,i*.227,.221,.129,.219,6)
    }
    r.tail=g.joint(body,0,.056,-.489)
    g.bead(wool,0,-.018,-.028,.081,.118,.081)
    r.head=g.joint(body,0,.133,.389)
    g.bead(patch,0,.005,.156,.148,.182,.205,6)
    g.bead(patch,0,-.09,.322,.111,.089,.129)
    g.bead(wool,0,.164,.13,.166,.111,.158)
    for(const s of both){
      g.rod(patch,[s*.125,.091,.147],[s*.307,.047,.114],.053,.032)
      g.box(ink,s*.103,.056,.3,.046,.054,.05)
    }
  }
  for(const s of both)for(const z of bird?[1]:both){
    const leg=g.joint(body,s*(bird?.078:cow?.211:.171),0,bird?0:z*(cow?.482:.289))
    if(bird){
      g.rod(orange,[0,0,0],[0,-shoulder+.016,0],.024,.016)
      g.bead(orange,0,-shoulder+.017,.038,.053,.024,.077)
    }else{
      const w=cow?.081:.053
      g.lathe(cow?wool:patch,[[-shoulder+.05,w*.71,w*.71],[-shoulder*.54,w,w],[-.078,w*1.73,w*1.81]],6)
      g.lathe(ink,[[-shoulder,w,w*1.29,0,.024],[-shoulder+.128,w*.92,w*.93]],6)
    }
    r.limbs.push({s:s*z,leg})
  }
}

const basicTool={ knight:'sword2',guard:'pike',goblin:'shiv',skeleton:'sabre',highwayman:'sabre',wizard:'cast',darkmage:'curse',angler:'fish',warden:'bell',farmer:'fork',giant:'club',miner:'mine',woodcutter:'chop' }
const specialTools=new Set(['chop','mine','fish','cast','bury','eat','cook','fire','harvest','bake','hammer','count'])
const hiddenTools=new Set(['wave','dance','pray'])
const rigs=new WeakMap()
let npcSequence=0
export function makeActor(kind,color,name='',appearance={},jerkin=false){
  const group=new THREE.Group(),g=new Sculpt()
  group.name=String(name||kind)
  const r={kind,name,jerkin,limbs:[],tier:0,phase:kind==='player'?0:++npcSequence}
  for(const c of group.name)r.phase=(r.phase*31+c.charCodeAt(0))%997
  r.phase*=tau/997
  if(kind==='dragon'){
    dragon(g,r)
    flameGeometry??=flame(new Sculpt())
    r.flame=new THREE.Mesh(flameGeometry,flameMaterial)
    r.flame.position.set(0,-.261,.592)
    r.head.add(r.flame)
  }else if(kind==='demon')demon(g,r)
  else if(['cow','sheep','duck','hen'].includes(kind))animal(g,r)
  else{
    const palette=[...(kind==='player'?costumes.player:townsfolk.get(name)||costumes[kind]||costumes.player)]
    if(kind==='player'){
      if(color)palette[0]=color
      if(appearance.skin)palette[2]=appearance.skin
      if(appearance.hair)palette[3]=appearance.hair
      if(appearance.style)palette[4]=appearance.style
    }
    biped(g,r,palette)
  }
  const mesh=g.rig(kind==='dragon'?5:kind==='demon'?3.1:2);group.add(mesh)
  if(kind==='goblin')mesh.scale.set(.94,.815,.9)
  if(kind==='ghoul')mesh.scale.set(1.02,1.04,1.05)
  if(kind==='knight')mesh.scale.set(1.73,1.55,1.68)
  if(kind==='brawler')mesh.scale.set(1.26,1.05,1.17)
  if(kind==='warden')mesh.scale.set(1.3,1.23,1.23)
  if(kind==='giant')mesh.scale.set(2.42,1.92,2.38)
  if(kind==='innkeeper')mesh.scale.set(1.1,.976,1.05)
  if(kind==='player'){
    group.userData.setTier=tier=>{
      r.tier=Math.min(2,Math.max(0,tier|0))
      equip(r.helm,r.tier&&'helm'+r.tier)
      equip(r.shield,r.tier&&'shield'+r.tier)
      equip(r.hand,r.tier&&'sword'+r.tier)
    }
  }
  group.userData.dispose=()=>{mesh.geometry.dispose();mesh.skeleton.dispose();rigs.delete(group)}
  rigs.set(group,r)
  pose(group)
  return group
}

const ramp=(t,a,b)=>{
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return x*x*(3-2*x)
}

// Turn an oar's handle into a pair of shoulder and elbow angles. All
// lengths match the arm bones, so both hands stay attached to the oars.
function rower(r,time){
  const cycle=stroke(time),hand=grip(cycle),pitch=.083+.263*cycle.reach
  const dy=hand.y-.562,dz=hand.z
  const fwd=dz*Math.cos(pitch)-dy*Math.sin(pitch)
  const down=.549-dy*Math.cos(pitch)-dz*Math.sin(pitch)
  const bend=Math.acos(Math.min(1,Math.hypot(fwd,down)/.646))
  const swing=bend-Math.atan2(fwd,down)
  r.hip.position.set(0,.562,0)
  r.hip.rotation.set(0,0,0)
  r.body.rotation.set(pitch,0,0)
  r.head.rotation.set(-pitch*.7,.135*Math.sin(time*.74),0)
  equip(r.hand,'')
  equip(r.shield,'')
  for(const {s,leg,knee,arm,elbow} of r.limbs){
    leg.rotation.set(-1.39-.2*cycle.reach,0,s*.046)
    knee.rotation.x=1.39+.2*cycle.reach-.565
    arm.rotation.set(swing,0,0)
    elbow.rotation.x=-2*bend
  }
}

export function pose(group,timeSeconds=0,motion=0,action='',progress=0){
  const r=rigs.get(group)
  if(!r)return
  const {kind:k,hip,head,body,limbs}=r,{sin,cos,PI}=Math
  const walk=Math.max(0,Math.min(1,motion))
  if(k==='player'&&action==='row')return rower(r,timeSeconds)
  const t=timeSeconds+r.phase
  const p=Math.max(0,Math.min(1,progress||0))
  if(k==='dragon'||k==='demon')return poseBeast(r,t,walk,action,p)
  const bird=k==='duck'||k==='hen'
  const stride=t*(bird?14:k==='giant'?7.5:10)
  const step=sin(stride)*walk,breath=sin(t*2.7),wave=sin(t*9)
  const restY=hip.userData.origin[1]
  if(!body){
    const graze=Math.pow(Math.max(0,sin(t*(k==='hen'?3.71:.98))),3)*(1-walk)
    hip.position.y=restY+.021*Math.abs(step)+.006*breath
    hip.rotation.z=step*(bird?.114:.036)
    head.rotation.set(.078*breath+graze*(bird?1.97:1.04),.243*sin(t*1.13),.04*cos(t*2))
    if(r.tail)r.tail.rotation.z=.306*sin(3.21*t)+.154*sin(t*7)
    for(const {s,leg} of limbs)leg.rotation.x=s*step*(bird?.67:.296)
    return
  }
  const pulse=sin(p*PI)
  const counting=action==='count', coin=(1-cos(p*PI*6))*.5
  const ghoul=k==='ghoul',goblin=k==='goblin',giant=k==='giant'
  const civilian=k==='player'
  const tool=hiddenTools.has(action)?'':k==='darkmage'?'curse':specialTools.has(action)?action:
    civilian?(action==='attack'||r.tier?'sword'+r.tier:''):r.smith?'hammer':basicTool[k]
  const fishing=tool==='fish',harvest=action==='harvest'
  const staff=['pike','fork','curse','cast','bell'].includes(tool)
  const mining=action==='mine'||action==='hammer',chopping=action==='chop'
  const strike=action==='attack'&&k!=='darkmage'||mining||chopping||harvest
  const cycle=mining||chopping?p*2%1:p
  const wind=strike?ramp(cycle,0,.28)*(1-ramp(cycle,.28,.54)):0
  const hit=strike?ramp(cycle,.28,.54)*(1-ramp(cycle,.59,1)):0
  const reach=action==='cast'||k==='darkmage'&&action==='attack'?pulse:0
  const bow=action==='bury'||action==='fire'?pulse:harvest?.73*pulse:0
  const pray=action==='pray'?ramp(p,0,.29)*(1-ramp(p,.73,1)):0
  const dance=action==='dance'?1:0,eat=action==='eat'?pulse:0
  const back=ghoul?.421:goblin?.452:giant?.155:.011
  const flex=.767*bow+1.191*pray
  hip.position.y=restY-(goblin?.042:giant?.009:0)+.008*breath+walk*(.053*Math.abs(cos(stride))-.009)
    -.926*(1-cos(flex))+dance*.123*Math.abs(wave)
  hip.position.x=dance*.134*wave
  hip.rotation.set(0,dance*.4*wave,-.026*step-dance*.158*wave)
  body.rotation.set(back+walk*.047+.733*bow+.36*pray+.313*hit-.162*wind+.014*breath,
    .129*step-.65*wind+.5*hit+.282*reach+.027*sin(t*.97),-.018*breath-.106*wind)
  head.rotation.set(-.132-body.rotation.x*.74+.019*sin(t*1.8)+.836*bow+.741*pray+.188*hit+.169*dance*wave,
    -.65*body.rotation.y+.117*sin(t*1.19),.021*cos(t*1.46)-dance*.16*wave)
  if(counting)head.rotation.x+=.487+.104*coin
  if(r.cape)r.cape.rotation.x=.114+.038*sin(t*3.1)+.32*walk+.115*step+.126*hit
  equip(r.hand,tool)
  if(r.ledger)equip(r.ledger,counting&&'count')
  if(r.shield)equip(r.shield,r.tier&&!specialTools.has(action)&&!hiddenTools.has(action)&&'shield'+r.tier)
  for(const {s,leg,knee,arm,elbow} of limbs){
    const right=s<0,lift=Math.max(0,s*cos(stride))*walk
    const crouch=goblin?.29:giant?.134:0
    leg.rotation.set(-s*step*.57-.431*lift-flex-crouch-dance*.686*Math.max(0,-s*wave),0,s*(.035+.097*bow))
    knee.rotation.x=.826*lift+2*flex+2*crouch+dance*.468*Math.max(0,-s*wave)
    let upper=s*step*.529-.009*breath
    let lower=-.136-.078*Math.abs(step)
    let spread=.094+.021*breath,yaw=0
    if(ghoul){upper-=1.46+.158*s*breath;lower-=.217}
    if(goblin||giant){upper-=.44;lower-=.27;spread+=.119}
    if(right){
      upper-=2.005*wind+.99*hit+1.243*reach+1.075*eat+.897*bow
      lower-=.48*wind+.204*reach+1.938*eat
      spread+=.186*wind+.142*reach-.654*eat-.16*bow
      yaw=.579*eat
      if(staff){lower-=1.054;spread+=.143}
      if(action==='wave'){upper=-2.709;lower=-.41;spread=.464+.38*wave}
      if(fishing||action==='cook'||action==='bake'){upper=-1.047-.043*breath;lower=-.326;spread=.01}
      if(action==='bake'){upper-=.72*pulse;lower+=.353*pulse}
    }else{
      upper-=.626*wind+.386*hit+1.323*reach+.934*bow+(fishing?.719:0)
      lower-=.321*wind+.334*reach
      spread+=.437*hit+.219*reach
    }
    upper-=.312*pray;lower-=1.904*pray
    spread-=.545*pray;yaw-=s*.311*pray
    if(dance){upper=-2.268+s*.661*wave;lower=-.848+.328*cos(t*9);spread=.717+s*.264*wave}
    if(counting){
      upper=-.316
      lower=right?-1.07-.467*coin:-1.187
      spread=-.157
      yaw=right?.131+.422*coin:-.133
    }
    if(k==='brawler'){
      const jab=right?hit:wind
      upper=-.7-jab*.82+.08*step
      lower=-1.52+jab*1.35+.06*breath
      yaw=-s*.18;spread=.15
    }
    arm.rotation.set(upper,yaw,s*spread,'YXZ')
    elbow.rotation.x=lower
    if(right){
      let pitch=1.156+1.622*hit-.123*wind,roll=.342-.257*hit
      if(mining||chopping){pitch+=.228*hit;roll=.087}
      else if(staff){pitch=-upper-lower-body.rotation.x+.045+reach*1.235+hit*1.26;roll=.088}
      else if(fishing||action==='cook'||action==='bake'){
        pitch=(fishing?1.109:.021)-upper-lower-body.rotation.x;roll=0
      }else if(bow||eat){pitch=1.703+eat*1.45;roll=0}
      if(counting){pitch=-upper-lower;roll=-spread}
      r.hand.rotation.set(pitch,0,roll)
    }else if(r.ledger)r.ledger.rotation.set(-upper-lower,0,-spread)
  }
}
